import {groundContact} from './contact.mjs';
import {T,configure,model,release,swing} from './models.mjs';
import {FT,dist,lerp} from './layout.mjs';

export function stage(canvas,overlay){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  configure(renderer.capabilities.getMaxAnisotropy());
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.08,1200);
  const map=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
  const sun=new T.DirectionalLight(0xfff3d8,2.75);
  const sky=new T.HemisphereLight(0xf1f6ff,0xc9ba9d,1.12);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00025;
  sun.shadow.normalBias=.012;
  const shade=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.ShadowMaterial({opacity:.34}));
  shade.rotation.x=-Math.PI/2;
  shade.position.y=-.012;shade.receiveShadow=true;
  scene.add(sky,sun,sun.target,shade);
  const grid=new T.GridHelper(800,160,0x92aaa0,0xc9d7cb);
  grid.position.y=-.025;scene.add(grid);
  // Sky, tree line and broad highlights for gloss and metal, never in the camera background.
  const skyMap=document.createElement('canvas');skyMap.width=512;skyMap.height=256;
  const paint=skyMap.getContext('2d'),fill=paint.createLinearGradient(0,0,0,256);
  for(const [y,c] of [[0,'#88b1e0'],[.4,'#f7fcff'],[.5,'#88977c'],[.6,'#565c4a'],[1,'#998d70']])fill.addColorStop(y,c);
  paint.fillStyle=fill;paint.fillRect(0,0,512,256);
  paint.fillStyle='white';paint.fillRect(60,58,54,58);paint.fillRect(300,50,90,72);
  const env=new T.CanvasTexture(skyMap);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
  scene.environment=env;
  const contact=groundContact(T,renderer,scene);
  let shadowSpan=20;
  function lightDirection(){
    const radians=(settings?.sun??-55)*Math.PI/180;
    sun.position.copy(sun.target.position).addScaledVector(new T.Vector3(Math.sin(radians),1.35,Math.cos(radians)),shadowSpan);
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  const g=overlay.getContext('2d');
  let camera=eye,w=0,h=0,group=new T.Group(),plan={pts:[]},mode='sample',settings,view={x:0,z:-18,size:48},angle=0;
  let dirty=false,ink=[],showing=false,placing=false;
  function invalidate(light=false){
    if(light)renderer.shadowMap.needsUpdate=true;
    if(!dirty){dirty=true;requestAnimationFrame(render);}
  }
  function size(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio,2);
    overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);
    renderer.setSize(w,h,false);
    perspective();
  }
  function perspective(){
    if(!settings||!w||!h)return;
    lightDirection();
    const flat=mode==='plan';
    grid.visible=flat;scene.background=flat?new T.Color(0xe7eee2):null;
    shade.material.opacity=flat?.16:.34;
    camera=flat?map:eye;
    if(flat){
      const unit=view.size/Math.min(w*.85,h*.50);
      Object.assign(map,{left:-w*unit/2,right:w*unit/2,top:h*unit/2,bottom:-h*unit/2});
      map.up.set(0,0,-1);map.position.set(view.x,700,view.z+h*unit*.07);
      map.lookAt(view.x,0,map.position.z);map.updateProjectionMatrix();
    }else if(mode!=='native'){
      const aspect=w/h;
      const ratio=Math.min(1,settings.ratio/aspect);
      const vfov=2*Math.atan(Math.tan(settings.fov*Math.PI/360)*ratio);
      eye.matrixAutoUpdate=true;eye.matrixWorldAutoUpdate=true;
      eye.fov=vfov*180/Math.PI;eye.aspect=aspect;
      eye.position.set(0,settings.height,0);
      eye.rotation.set(Math.atan((settings.horizon-.5)*2*Math.tan(vfov/2)),0,0);
      eye.updateProjectionMatrix();
    }
    camera.updateMatrixWorld(true);invalidate(true);
  }
  function pose({viewMatrix,projection,light}){
    if(mode!=='native')return;
    eye.matrixAutoUpdate=false;eye.matrixWorldAutoUpdate=false;
    eye.projectionMatrix.fromArray(projection);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const m=eye.matrixWorldInverse.fromArray(viewMatrix);
    m.elements[12]/=FT;m.elements[13]/=FT;m.elements[14]/=FT;
    eye.matrixWorld.copy(m).invert();
    eye.matrix.copy(eye.matrixWorld);
    eye.matrixWorld.decompose(eye.position,eye.quaternion,eye.scale);
    if(light>0) sky.intensity+=.12*(Math.max(.63,Math.min(1.65,light/900))-sky.intensity);
    invalidate();
  }
  function fit(pts){
    const b=new T.Box3().setFromPoints(pts.map(p=>new T.Vector3(p.x,0,p.z)));
    if(!pts.length){view={x:0,z:-18,size:48};}
    else view={x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,size:Math.max(22,b.max.x-b.min.x+6,b.max.z-b.min.z+6)};
    perspective();
  }
  function point(x,y){
    ray.setFromCamera({x:2*x/w-1,y:1-2*y/h},camera);
    const v=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!v||(!grid.visible&&v.distanceTo(eye.position)>160))return null;
    return {x:v.x,z:v.z};
  }
  function pixel(p){
    const v=new T.Vector3(p.x,.04,p.z).project(camera);
    if(v.z>1||v.z< -1)return null;
    return {x:(v.x+1)*w/2,y:(1-v.y)*h/2};
  }
  function line(pts,preview){
    const pixels=pts.map(pixel);
    g.lineJoin='round';g.lineWidth=preview?3:1.5;
    g.setLineDash(preview?[6,4]:[]);
    for(let i=1;i<pts.length;i++){
      const a=pixels[i-1],b=pixels[i];if(!a||!b)continue;
      g.strokeStyle=preview?'#d9fa91':'#fff9';
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
      if(!preview&&ink.length||Math.hypot(b.x-a.x,b.y-a.y)<62)continue;
      const c=pixel(lerp(pts[i-1],pts[i],.5));if(!c)continue;
      const label=+dist(pts[i-1],pts[i]).toFixed(1)+' ft';
      g.font='600 12px Archivo, sans-serif';g.textAlign='center';
      const bw=g.measureText(label).width+16;
      g.fillStyle='#092c26dc';g.beginPath();g.roundRect(c.x-bw/2,c.y+10,bw,23,9);g.fill();
      g.fillStyle='white';g.fillText(label,c.x,c.y+26);
    }
    g.setLineDash([]);
    for(const [i,p] of pixels.entries()){
      if(!p||preview&&i>0&&i<pixels.length-1)continue;
      g.beginPath();g.arc(p.x,p.y,preview?5:7,0,Math.PI*2);
      g.fillStyle=i===pixels.length-1||preview?'#d9fa91':'#fff';
      g.strokeStyle='#123c34';g.lineWidth=2.5;g.fill();g.stroke();
    }
  }
  function render(){
    dirty=false;
    contact.update(group,mode!=='plan');renderer.render(scene,camera);g.clearRect(0,0,w,h);
    if(!showing){if(!placing)line(plan.pts,false);if(ink.length)line(ink,true);}
  }
  function set(next){
    const replacement=model(next);
    scene.remove(group);release(group);group=replacement;scene.add(group);plan=next;
    swing(group,angle);
    const mid=new T.Vector3(),box=new T.Box3().setFromObject(group);
    box.getCenter(mid);mid.y=0;
    const span=Math.max(15,box.getSize(new T.Vector3()).length()*.6+6);
    Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:.1,far:span*6});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(mid);shadowSpan=span;lightDirection();contact.change();
    invalidate(true);
  }
  function capture(image,split=0){
    const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
    const ctx=out.getContext('2d');
    if(image){
      const iw=image.videoWidth||image.naturalWidth,ih=image.videoHeight||image.naturalHeight;
      const s=Math.max(out.width/iw,out.height/ih);
      ctx.drawImage(image,(out.width-iw*s)/2,(out.height-ih*s)/2,iw*s,ih*s);
    }
    contact.update(group,mode!=='plan');renderer.render(scene,camera);
    const cut=Math.round(split*out.width);
    ctx.save();ctx.beginPath();ctx.rect(cut,0,out.width-cut,out.height);ctx.clip();
    ctx.drawImage(canvas,0,0);ctx.restore();
    if(cut>0&&cut<out.width){ctx.fillStyle='#fff';ctx.fillRect(cut-1,0,2,out.height);}
    return out;
  }
  new ResizeObserver(size).observe(canvas);size();
  return {point,pixel,set,fit,capture,pose,get group(){return group;},
    use(source,values){mode=source;settings=values;
      if(mode!=='native')sky.intensity=1.12;
      renderer.toneMappingExposure=values.light;perspective();},
    gates(value){contact.change();angle=value;swing(group,value);invalidate(true);},
    placing(value){placing=value;group.visible=!value;invalidate(true);},
    preview(pts){ink=pts;invalidate();},present(value){showing=value;invalidate();},
    zoom(k){view.size=Math.max(10,Math.min(500,view.size*k));perspective();},
    pan(dx,dz){view.x+=dx;view.z+=dz;perspective();}
  };
}
