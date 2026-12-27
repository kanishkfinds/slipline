import * as T from 'three'

// Wind-bent blades and tiny flower heads. Recycle a camera-local patch while
// rooting each tuft at a fixed world coordinate, including the rolling banks.
export function meadow(scene,floor){
 const g=new T.InstancedBufferGeometry(),tri=[]
 for(let i=-1;i<=1;i++){
  const x=i*.19
  tri.push(x-.13,0,0,x+.13,0,0,x*2.56+.38,1-.19*Math.abs(i),0)
 }
 tri.push(.11,.83,1,.43,.93,1,.21,1.15,1)
 g.setAttribute('position',new T.Float32BufferAttribute(tri,3))
 const seeds=new Float32Array(8400*3)
 let s=7162
 for(let i=0;i<seeds.length;i++)seeds[i]=(s=s*16807%2147483647)/2147483647
 g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3))
 const u={time:{value:0},menu:floor.uniforms.menu,paint:floor.uniforms.albedo}
 const mat=new T.ShaderMaterial({uniforms:u,depthWrite:false,side:T.DoubleSide,vertexShader:`
 attribute vec3 seed;
 uniform float time,menu;
 uniform sampler2D paint;
 varying vec3 pigment;
 float ridge(float x){
  x=abs(x);
  float u=min(x,min(abs(x-70.),abs(x-150.)));
  float c=cos(min(18.,u)*.08726646);
  return c*c;
 }
 void main(){
  vec2 q=mod(seed.xy*38.-cameraPosition.xz+19.,38.)-19.;
  vec2 p=q+cameraPosition.xz;
  float patchiness=texture2D(paint,p/17.).a;
  float h=(.041+seed.z*.16)*smoothstep(.32,.6,patchiness)*(1.-smoothstep(12.,18.9,length(q)));
  float y=0.;
  if(menu>.5)h*=smoothstep(3.2,5.8,length(p));
  else {
   y=3.*ridge(p.x)*ridge(p.y)*step(30.,length(p));
   h*=smoothstep(.12,.4,abs(sin(p.x*.045+sin(p.y*.059)*.49))+.36*abs(sin(p.y*.041+.4)));
  }
  if(h<.011||max(abs(p.x),abs(p.y))>225.||(position.z>0.&&seed.z<.945)){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 v=viewMatrix*vec4(p.x,y-.015,p.y,1.);
  v.xy+=h*vec2(position.x+position.y*.42*sin(time+p.x*1.3+p.y),position.y);
  pigment=mix(vec3(.051,.18,.042),vec3(.47,.71,.095),seed.z*.45+position.y*.54);
  if(position.z>0.)pigment=seed.z>.975?vec3(1.,.94,.74):vec3(1.,.61,.05);
  gl_Position=projectionMatrix*v;
 }`,fragmentShader:'varying vec3 pigment;void main(){gl_FragColor=vec4(pigment,1.);}'})
 const field=new T.Mesh(g,mat);field.renderOrder=2;field.frustumCulled=false;scene.add(field)
 return (t,density)=>{g.instanceCount=Math.min(8400,Math.round(7400*density));u.time.value=t*.0017}
}
