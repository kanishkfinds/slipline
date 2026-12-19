import * as T from 'three'

// Camera-relative precipitation using the apparent velocity technique from
// Strada's src/weather.js. One draw call and no per-drop CPU updates.
export function rainField(scene){
 const count=7800
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 geometry.setIndex([0,1,2,2,3,0])
 const seed=new Float32Array(count*4)
 let state=823
 for(let i=0;i<seed.length;i++){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  seed[i]=state/4294967296
 }
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 const u={clock:{value:0},velocity:{value:new T.Vector3()},strength:{value:0},resolution:{value:1}}
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 seed;
   uniform vec3 velocity;
   uniform float clock,resolution,strength;
   varying vec2 local;
   varying float fade;
   void main(){
    vec3 box=vec3(30.,16.,30.);
    vec3 drift=vec3(1.8+seed.w,-10.-seed.w*4.,.65);
    vec3 rel=mod(seed.xyz*box+drift*clock-cameraPosition,box)-.5*box;
    vec3 eye=mat3(viewMatrix)*rel;
    vec3 motion=mat3(viewMatrix)*(drift-velocity);
    vec3 side=normalize(cross(motion,eye)+vec3(.0001));
    float depth=length(eye);
    float radius=max(.003,1.32*max(.1,-eye.z)/(projectionMatrix[1].y*resolution));
    fade=smoothstep(1.1,3.,depth)*(1.-smoothstep(7.,14.,depth))*(.18+.26*seed.w)*strength;
    local=position.xy;
    eye+=side*radius*local.x+motion*local.y*(.004+.005*seed.w);
    gl_Position=projectionMatrix*vec4(eye,1.);
   }`,
  fragmentShader:`
   varying vec2 local;
   varying float fade;
   void main(){
    float glow=(1.-abs(local.x))*(1.-local.y*local.y);
    gl_FragColor=vec4(.74,.86,1.,fade*glow);
   }`})
 material.forceSinglePass=true
 const drops=new T.Mesh(geometry,material)
 drops.frustumCulled=false;drops.visible=false;drops.renderOrder=9
 scene.add(drops)
 return (bike,t,density,height)=>{
  const amount=bike?.rain||0
  drops.visible=amount>.01
  if(!drops.visible)return
  const speed=bike.dead?0:bike.v
  const a=bike.a-bike.slip
  u.velocity.value.set(speed*Math.sin(a),bike.vy,-speed*Math.cos(a))
  u.clock.value=t*.001
  u.resolution.value=height
  u.strength.value=.68+.32*amount
  geometry.instanceCount=Math.floor(count*amount*Math.min(1,density))
 }
}
