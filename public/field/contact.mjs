// A shallow orthographic pass from grade measures the actual underside of the
// assembled fence. Cache until geometry moves, including the moving gate leaf.
// No simulated shadow across an open gate or between the legs of a split rail.
export function groundContact(T,renderer,scene){
  const size=512;
  const buffer=new T.WebGLRenderTarget(size,size);
  const floor=new T.OrthographicCamera(-1,1,1,-1,.999,2.25);
  floor.up.set(0,0,1);
  const depth=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`void main(){
      float occlusion=1.-smoothstep(0.,1.,gl_FragCoord.z);
      gl_FragColor=vec4(occlusion,0.,0.,1.);
    }`
  });
  const blur=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.BackSide,
    uniforms:{mask:{value:buffer.texture},spread:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform sampler2D mask;
      uniform float spread;
      void main(){
        float a=texture2D(mask,v).r*4.;
        vec2 x=vec2(spread,0.), y=x.yx;
        a+=2.*(texture2D(mask,v+x).r+texture2D(mask,v-x).r+texture2D(mask,v+y).r+texture2D(mask,v-y).r);
        a+=texture2D(mask,v+x+y).r+texture2D(mask,v-x-y).r+texture2D(mask,v+x-y).r+texture2D(mask,v-x+y).r;
        gl_FragColor=vec4(.025,.042,.035,a*.020);
      }`
  });
  const patch=new T.Mesh(new T.PlaneGeometry(1,1),blur);
  patch.rotation.x=Math.PI/2;patch.visible=false;
  scene.add(patch);
  const pass=new T.Scene();pass.overrideMaterial=depth;
  let dirty=true;
  return {
    change(){dirty=true;},
    update(group,visible){
      patch.visible=visible&&group.visible&&group.children.length>0;
      if(!patch.visible||!dirty)return;
      const box=new T.Box3().setFromObject(group),mid=box.getCenter(new T.Vector3());
      const span=2+Math.max(box.max.x-box.min.x,box.max.z-box.min.z);
      patch.scale.set(span,span,1);
      patch.position.set(mid.x,-.002,mid.z);
      blur.uniforms.spread.value=Math.max(.1/span,.85/size);
      Object.assign(floor,{left:-span/2,right:span/2,bottom:-span/2,top:span/2});
      floor.position.set(mid.x,-1,mid.z);floor.lookAt(mid.x,0,mid.z);
      floor.updateProjectionMatrix();
      const target=renderer.getRenderTarget(),enabled=renderer.shadowMap.enabled;
      try{
        pass.add(group);renderer.shadowMap.enabled=false;
        renderer.setRenderTarget(buffer);renderer.render(pass,floor);
        dirty=false;
      }finally{
        scene.add(group);renderer.setRenderTarget(target);renderer.shadowMap.enabled=enabled;
      }
    }
  };
}
