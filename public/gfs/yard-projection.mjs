const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180;
function nearest(lines,x,z){
 let found=null;
 for(const line of lines){const dx=line.x2-line.x1,dz=line.z2-line.z1,len=Math.hypot(dx,dz);if(!len)continue;
  const at=Math.max(0,Math.min(len,((x-line.x1)*dx+(z-line.z1)*dz)/len));
  const px=line.x1+dx*at/len,pz=line.z1+dz*at/len,distance=Math.hypot(px-x,pz-z);
  if(!found||distance<found.distance)found={line,len,at,ux:dx/len,uz:dz/len,distance};
 }return found;
}
export function yardProjection(points){
  const origin={lat:points.reduce((n,p)=>n+p.lat,0)/points.length,lng:points.reduce((n,p)=>n+p.lng,0)/points.length};
  const scale=6378137*Math.PI/180/.3048,cos=Math.cos(origin.lat*Math.PI/180);
  return p=>({x:(p.lng-origin.lng)*scale*cos,z:-(p.lat-origin.lat)*scale});
}
// Keep coordinates in the estimator. Only local feet go into the viewer.
export function parcelPaths(drawing, rings) {
  if (!drawing?.lines?.length || !rings?.length) return [];
  const project = yardProjection(drawing.lines.flat());
  return rings.filter(r => r?.length >= 3 && r.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1])))
    .map(ring => ring.map(([lng,lat]) => project({lat,lng})));
}

export function projectDrawing(drawing){
  const spec={lines:[],gates:[]};
  if(drawing.lines.length>100||drawing.lines.some(line=>!Array.isArray(line)||line.length<2||!line.every(validPoint)))throw Error('The drawing needs review before it can be shown in 3D.');
  const points=drawing.lines.flat();if(points.length>3000)throw Error('Please simplify the drawing first.');
  const project=yardProjection(points);
  for(const run of drawing.lines)for(let i=1;i<run.length;i++){const a=project(run[i-1]),b=project(run[i]);const ft=Math.hypot(b.x-a.x,b.z-a.z);if(ft>.01)spec.lines.push({x1:a.x,z1:a.z,x2:b.x,z2:b.z,ft});}
  for(const gate of drawing.gates||[]){
   if(!validPoint(gate))throw Error('A gate location needs review.');
   const point=project(gate),near=nearest(spec.lines,point.x,point.z),d=gate.type==='drive'||gate.d===true;
   const ft=Number(gate.widthFt)||(d?10:4);if(!near||near.distance>6||ft<=0||ft>near.len)throw Error('Place each gate on a fence run long enough for its opening.');
   const start=Math.max(0,Math.min(near.len-ft,near.at-ft/2));
   spec.gates.push({x:near.line.x1+near.ux*start,z:near.line.z1+near.uz*start,rot:Math.atan2(near.uz,near.ux),ft,d});
  }
  return spec;
}
