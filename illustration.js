import * as T from 'three'
import {boostSpeed} from './handling.js'

// Combine depth ink, small-scale occlusion, sun shafts and the print grade in one pass.
export function illustration(renderer,scene,floor){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
 const reflection=new T.WebGLRenderTarget(1,1)
 const mirror=new T.PerspectiveCamera(),toward=new T.Vector3(),up=new T.Vector3()
 const surface=floor.uniforms
 Object.assign(surface,{mirrorMap:{value:reflection.texture},mirrorVP:{value:new T.Matrix4()},hasMirror:{value:0}})
 const uniforms={
  paper:{value:target.texture},depthMap:{value:target.depthTexture},
  texel:{value:new T.Vector2()},sunUV:{value:new T.Vector3()},quality:{value:1},
  rain:surface.storm,rush:{value:0},exposure:{value:1}
 }
 const print=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
  uniform sampler2D paper,depthMap;
  uniform vec2 texel;
  uniform vec3 sunUV;
  uniform float quality,rush,rain,exposure;
  varying vec2 v;
  float depth(vec2 p){return 1.-texture2D(depthMap,p).r;}
  vec3 readColor(vec2 p){return texture2D(paper,p).rgb;}
  float tone(vec3 c){return dot(c,vec3(.26,.62,.12));}
  float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  void main(){
   vec3 color=readColor(v);
   float z=depth(v),lum=tone(color);
   vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
   vec4 around=vec4(depth(v-dx),depth(v+dx),depth(v-dy),depth(v+dy));
   vec4 diff=(around-z)/max(.00014,z);
   float bend=max(abs(diff.x+diff.y),abs(diff.z+diff.w));
   float edge=smoothstep(.055,.34,bend);
   vec3 lap=readColor(v-dx)+readColor(v+dx)+readColor(v-dy)+readColor(v+dy)-4.*color;
   float stroke=smoothstep(.34,1.2,length(lap));
   float ink=max(edge*.88,stroke*.68)*smoothstep(.00006,.00045,z);
   ink*=mix(.45,1.,smoothstep(.18,.5,bend+length(lap)*.6));
   float grain=noise(gl_FragCoord.xy);
   float ao=0.;
   if(quality>.5&&z>.00016){
    // Sample a spiral of nearer surfaces, rejecting separated depth layers.
    for(int i=0;i<8;i++){
     float a=float(i)*2.4+grain*.42;
     vec2 delta=vec2(cos(a),sin(a))*texel*(2.+float(i)*1.24);
     float dz=(depth(v+delta)-z)/z;
     ao+=smoothstep(.01,.09,dz)*(1.-smoothstep(.12,.46,dz));
    }
   }
   vec2 off=v-vec2(.5,.56);
   // Extend the streaks to peripheral scenery under boost. Keep the rider and sky clear.
   float burst=smoothstep(.52,1.25,rush);
   float speed=rush*smoothstep(.19,.63-.11*burst,length(off))*smoothstep(.001-.00083*burst,.004-.0028*burst,z);
   if(speed>.01){
    vec3 streak=vec3(0.);
    for(int i=1;i<=5;i++)streak+=readColor(v-off*float(i)*.013*speed);
    color=mix(color,streak*.2,speed*.8);
   }
   // Blend the sharpest stair steps before laying the ink down.
   color+=lap*.048*smoothstep(.42,1.45,length(lap))*(1.-speed*.8);
   color*=1.-ao*.049;
   color=mix(color,vec3(.009,.013,.022),ink*max(0.,1.-speed*.82));
   // Integrate illuminated air toward the sun. Geometry interrupts the shafts.
   vec2 light=sunUV.xy*.5+.5;
   if(sunUV.z>0.&&quality>.5&&length(light-.5)<.89){
    float air=0.;
    for(int i=0;i<10;i++){
     vec2 p=mix(v,light,.069*(float(i)+grain));
     air+=step(depth(p),.000002);
    }
    color+=vec3(1.,.8,.42)*air*.022*(1.-rain)*exp(-length(light-v)*4.);
   }
   vec3 paint=pow(max(color*exposure,vec3(0.)),vec3(.4545));
   paint=mix(vec3(tone(paint)),paint,.95);
   paint=paint*vec3(.98,.962,.92)+vec3(.018,.024,.049);
   paint+=vec3(.023,.015,-.014)*smoothstep(.3,.94,tone(paint));
   paint*=1.-.12*dot(off,off);
   gl_FragColor=vec4(paint+(grain-.5)*.022,1.);
  }`
 }))
 print.frustumCulled=false
 const rotate=new T.Matrix3()
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 return (camera,ground,quality,speed,boosting=false)=>{
  const {width:w,height:h}=renderer.domElement
  // A low-resolution mirrored view is enough for the rough, rippled surface.
  const reflect=quality>=2||surface.wet.value>.3&&quality>0
  surface.hasMirror.value=+reflect
  if(reflect){
   reflection.setSize(Math.min(512,Math.ceil(w/3)),Math.min(320,Math.ceil(h/3)))
   const level=0
   mirror.projectionMatrix.copy(camera.projectionMatrix)
   mirror.position.copy(camera.position);mirror.position.y=level*2-mirror.position.y
   camera.getWorldDirection(toward);toward.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
   mirror.up.copy(up);mirror.lookAt(toward.add(mirror.position));mirror.updateMatrixWorld()
   surface.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   ground.visible=false
   renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
   ground.visible=true
  }
  target.setSize(w,h)
  uniforms.texel.value.set(1/w,1/h)
  // Scale by the new cap so full boost still gives a visible rush.
  uniforms.rush.value=boosting?1.25*T.MathUtils.smoothstep(speed,12,boostSpeed):T.MathUtils.smoothstep(speed,27,70)
  uniforms.exposure.value=renderer.toneMappingExposure
  uniforms.quality.value=quality
  const sunlight=uniforms.sunUV.value
  sunlight.set(.376,.117,-.919).applyMatrix3(rotate.setFromMatrix4(camera.matrixWorldInverse))
  const front=-sunlight.z
  sunlight.applyMatrix4(camera.projectionMatrix);sunlight.z=front
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(print,flat)
 }
}
