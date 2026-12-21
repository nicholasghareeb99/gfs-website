// Layout coordinates and the Executive builder are in feet. ARKit uses metres.
export const FT = .3048;
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const lerp = (a,b,t) => ({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
export const total = pts => pts.slice(1).reduce((s,b,i) => s+dist(pts[i],b),0);
export function foot(p,a,b) {
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return {t,d:dist(p,lerp(a,b,t))};
}
// Simplify in ground units, so camera distance doesn't set the number of corners.
export function simplify(points, tolerance=.55) {
  if (points.length<3) return points;
  let k=0, max=tolerance;
  for (let i=1;i<points.length-1;i++) {
    const d=foot(points[i],points[0],points.at(-1)).d;
    if(d>max){max=d;k=i;}
  }
  if(!k) return [points[0],points.at(-1)];
  return [...simplify(points.slice(0,k+1),tolerance).slice(0,-1),...simplify(points.slice(k),tolerance)];
}
export function append(pts,stroke) {
  const next=pts.slice();
  for(const p of simplify(stroke)) {
    if(!next.length||dist(next.at(-1),p)>=1.5) next.push(p);
  }
  return next;
}
// Gate locations are fractions of specific segments. Never silently move one across a corner.
export function openings(pts,gates) {
  const offsets=[0];
  for(let i=1;i<pts.length;i++) offsets.push(offsets.at(-1)+dist(pts[i-1],pts[i]));
  const result=gates.map(({i,t,ft})=>{
    const length=offsets[i+1]-offsets[i], room=ft/2+.75;
    if(!Number.isInteger(i)||!Number.isFinite(length)||![4,10].includes(ft)||!Number.isFinite(t)||Math.min(t,1-t)*length<room-.001)
      throw Error('Leave at least 9 inches on each side of the gate.');
    return {at:offsets[i]+t*length,ft,double:ft===10};
  }).sort((a,b)=>a.at-b.at);
  for(let i=1;i<result.length;i++){
    const a=result[i-1],b=result[i];
    if(b.at-a.at<(a.ft+b.ft)/2+1.5)throw Error('Leave more room between gates.');
  }
  return result;
}
export function validate({pts,gates}){
  if(pts.length>48||total(pts)>400)throw Error('Keep this presentation under 400 ft and 48 points.');
  pts.forEach((p,i)=>{
    if(!Number.isFinite(p.x)||!Number.isFinite(p.z))throw Error('Invalid ground point.');
    if(i&&dist(pts[i-1],p)<1.49)throw Error('Leave at least 18 inches between corners.');
  });
  return openings(pts,gates);
}
export function atGate(pts,gates,p,ft) {
  let nearest;
  for(let i=0;i<pts.length-1;i++){
    const {t,d}=foot(p,pts[i],pts[i+1]);
    if(!nearest||d<nearest.d)nearest={i,t,d};
  }
  if(!nearest||nearest.d>3)throw Error('Tap the fence line at ground level.');
  const {i,t}=nearest, length=dist(pts[i],pts[i+1]);
  const existing=gates.find(g=>g.i===i && Math.abs(t-g.t)*length<=g.ft/2);
  if(existing)return gates.filter(g=>g!==existing);
  const margin=(ft/2+.75)/length;
  if(margin>.5)throw Error('Choose a section at least '+(ft+1.5)+' ft long.');
  const next=[...gates,{i,ft,t:Math.max(margin,Math.min(1-margin,t))}];
  openings(pts,next);
  return next;
}

// A saved line stores shape, never a reusable physical location. Anchor its
// first post at the origin, then turn the whole fence without rescaling it.
export function orient(pts,direction){
  if(!pts.length)return [];
  const a=pts[0],b=pts[1];
  const angle=direction&&b?Math.atan2(direction.z,direction.x)-Math.atan2(b.z-a.z,b.x-a.x):0;
  const c=Math.cos(angle),s=Math.sin(angle);
  return pts.map(p=>({x:(p.x-a.x)*c-(p.z-a.z)*s,z:(p.x-a.x)*s+(p.z-a.z)*c}));
}

// Place from a measured first post and bearing. The second touch specifies
// direction only. A short sight line must never shrink the fence or its gates.
export function placeAt(pts,origin,target){
  if(dist(origin,target)<1.5)throw Error('Aim farther along the first run.');
  return orient(pts,{x:target.x-origin.x,z:target.z-origin.z})
    .map(p=>({x:p.x+origin.x,z:p.z+origin.z}));
}

// Tap placement may square a nearly perpendicular return. Bound both the
// angle and the displacement so long runs cannot snap several feet away.
export function squareReturn(pts,p){
  if(pts.length<2)return p;
  const a=pts.at(-2),b=pts.at(-1),run=dist(a,b),len=dist(b,p);
  if(!run||len<1.5)return p;
  const dx=(b.x-a.x)/run,dz=(b.z-a.z)/run;
  const offset=(p.x-b.x)*dx+(p.z-b.z)*dz;
  if(Math.abs(offset)>Math.min(.65,len*Math.sin(Math.PI/36)))return p;
  return {x:p.x-offset*dx,z:p.z-offset*dz};
}
