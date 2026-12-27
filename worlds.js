import {meadow} from './meadow.js'
import {rainField} from './rain.js'
import * as T from 'three'
import {daylight,swatch} from './pigment.js'

const sky=daylight(),paint=swatch()
const daylightPalette=['#ffe5b0','#ffd795','#b0d4dd',.14,'petals']
const rgb=c=>new T.Color(c).convertLinearToSRGB()
const horizon=`
uniform sampler2D atlas;
uniform float storm;
uniform vec3 haze;
vec3 skyColor(vec3 ray){
 vec2 uv=vec2(.5+atan(ray.x,-ray.z)*.15915494,.5-asin(clamp(ray.y,-1.,1.))*.31830989);
 return texture2D(atlas,uv).rgb;
}`

export function world(scene,floor){
 const skyLight=new T.HemisphereLight(0xfff3ef,0x9389b0,1.45)
 const sun=new T.DirectionalLight(0xffffff,2.4),rim=new T.DirectionalLight(0xffffff,1.2),fill=new T.DirectionalLight(0xd3f5ff,1.45)
 sun.position.set(3,6,-4);rim.position.set(1,3,-4);fill.position.set(-6,2,3)
 scene.add(skyLight,sun,rim,fill)
 const uniforms={inverseClip:{value:new T.Matrix4()},highBeam:{value:0},storm:{value:0},atlas:{value:sky},haze:{value:new T.Color()},
 albedo:{value:paint},wet:{value:0}}
 Object.assign(floor.uniforms,uniforms)
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:horizon+`
 varying vec2 v;
 uniform mat4 inverseClip;
 void main(){
 vec4 point=inverseClip*vec4(v*2.-1.,1.,1.);
 vec3 ray=normalize(point.xyz/point.w-cameraPosition);
 vec3 air=skyColor(ray);
 gl_FragColor=vec4(mix(air,air*.41+vec3(.08,.09,.12),storm),1.);
 }`}))
 // Reconstruct the ray from whichever camera is being rendered, including the mirror.
 bg.onBeforeRender=(_renderer,_scene,cam)=>uniforms.inverseClip.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
 bg.frustumCulled=false;bg.renderOrder=-100;scene.add(bg)
 const grass=meadow(scene,floor)
 const flecks=weather(scene),rain=rainField(scene)
 let finish=0,lighting=1,particle='clear',lastKind=''
 return {
 select(){
 const [a,b,c,wet,kind]=daylightPalette
 sun.color.set(a);rim.color.set(b)
 skyLight.color.set(a).lerp(new T.Color(0xe8f4ff),.62);skyLight.groundColor.set(c)
 sun.intensity=2.65
 skyLight.intensity=1.45
 uniforms.haze.value=rgb(c);uniforms.wet.value=wet
 floor.uniforms.accent.value=rgb(b)
 scene.fog=new T.Fog(c,65,620)
 finish=wet;lighting=sun.intensity;particle=kind
 lastKind=kind;flecks.select(kind)
 },
 update(camera,angle,t,playing,density=1,bike=null,height=720){
 const storm=bike?.rain||0,water=bike?.wet||0
 const kind=!bike?particle:particle==='rain'||storm>.12?'clear':particle
 if(lastKind!==kind){flecks.select(kind);lastKind=kind}
 uniforms.wet.value=bike?finish*.36+water*.84:finish
 uniforms.storm.value=storm
 sun.intensity=lighting*(1-.51*storm)
 scene.fog.far=620-315*storm
 grass(t,density)
 rain(bike,t,density,height)
 flecks.update(camera,t,playing,density)
 }
 }
}

export const pavement=horizon+`
 varying vec3 pos;
 uniform float menu,wet,tier,zone,highBeam;
 uniform vec4 lamp,rivals[3];
 uniform vec3 blast,team,spill,spillPosition;
 uniform sampler2D albedo,shadowMask;
 uniform vec3 heroAxis;
 uniform sampler2D mirrorMap;uniform mat4 mirrorVP;uniform float hasMirror;
 void main(){
 vec3 ray=pos-cameraPosition;
 float d=length(ray);
 vec2 uv=pos.xz;
 vec4 fleck=texture2D(albedo,uv/6.);
 vec4 wash=texture2D(albedo,uv/39.);
 vec4 meadow=texture2D(albedo,uv/148.);
 float grain=fleck.a,rough=fleck.b;
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 n=normalize(n+vec3(fleck.r-.5,0.,fleck.g-.5)*.84);
 float sun=dot(n,normalize(vec3(.52,1.,-.74)));
 float variegation=meadow.a*.54+wash.a*.34+grain*.12;
 vec3 col=mix(vec3(.235,.478,.26),vec3(.585,.784,.31),smoothstep(.27,.74,variegation));
 col*=.827+.21*smoothstep(.38,.74,sun)+.66*(grain-.5);
 // Scuffed warm clay between strips of grass. Contours follow the hills.
 float track=abs(sin(uv.x*.045+sin(uv.y*.059)*.49))+.26*abs(sin(uv.y*.041+.4));
 float earth=1.-smoothstep(.27,.39,track+pos.y*.13+.82*(wash.a-.5)+.42*(grain-.5));
 col=mix(col,vec3(.92,.788,.548)*(.76+.46*grain),earth*.85);
 float puddle=clamp(wet+(.78-rough)*.65,0.,1.);
 vec3 reflectDir=reflect(normalize(ray),n);
 vec3 skyLight=sqrt(max(vec3(0.),skyColor(reflectDir)));
 if(menu>.5){
  col=mix(col,vec3(.87,.758,.557)*(.69+.6*grain),1.-smoothstep(2.8,5.,length(uv)+wash.a));
 }
 vec4 mirrored=mirrorVP*vec4(pos,1.);
 vec2 st=.5+.5*mirrored.xy/max(.01,mirrored.w);
 vec3 reflection=skyLight;
 if(hasMirror>.5&&all(lessThan(abs(st-.5),vec2(.5)))){
  vec4 sampleColor=texture2D(mirrorMap,st+(fleck.rg-.5)*.042);
  reflection=mix(skyLight,sqrt(max(vec3(0.),sampleColor.rgb)),sampleColor.a);
 }
 col=mix(col,reflection,clamp((.025+earth*.07+puddle*.39+menu*.08)*(1.3-rough)*1.55,0.,.42));
 if(menu>.5){
 vec2 local=mat2(heroAxis.x,heroAxis.y,-heroAxis.y,heroAxis.x)*pos.xz;
 col+=team*exp(-abs(local.y)*2.-abs(local.x)*.7)*.12;
 float frontPool=exp(-pow(abs(local.x-3.8)/2.,2.)-pow(abs(local.y)/1.3,2.));
 col+=vec3(1.,.95,.82)*frontPool*.1;
 col+=vec3(.67,.045,.007)*exp(-length(local+vec2(1.4,0.))*2.);
 
 col+=team*.5*exp(-abs(local.y)*8.)*step(local.x,-1.);
 col*=.21+.79*smoothstep(.0,.53,abs(local.y)+max(0.,abs(local.x)-1.21));
 col*=.5+.5*smoothstep(0.,.36,abs(abs(local.x)-1.)+abs(local.y));
 }else{
 float shade=texture2D(shadowMask,vec2(.5)+pos.xz/450.).a;
 col*=mix(vec3(1.),vec3(.55,.65,.73),shade);
 vec2 rel=pos.xz-lamp.xy,dir=lamp.zw;
 float front=dot(dir,rel),side=abs(dot(vec2(-dir.y,dir.x),rel));
 float beam=length(dir)*smoothstep(0.,2.,front)*exp(-abs(front-6.)*.153)*exp(-pow(side/(.72+max(front,0.)*.49),2.));
 if(highBeam>.5){
  float spread=1.9+max(front,0.)*.18;
  beam+=length(dir)*smoothstep(2.,9.,front)*exp(-abs(front-18.)*.068-side*side/(spread*spread));
 }
 float pool=length(dir)*exp(-pow(abs(front-4.9)/4.1,2.)-pow(side/3.95,2.));
 col+=vec3(1.,.97,.9)*(.12*beam+.04*pool)*(.55+grain*.98);
 // The bike casts a soft directional silhouette beyond its tire contact.
 vec2 axis=rel-vec2(-.48,.61);
 float occlusion=dot(axis,vec2(-dir.y,dir.x));
 float lengthwise=dot(axis,dir);
 col*=1.-.39*length(dir)*exp(-occlusion*occlusion*3.8-lengthwise*lengthwise*.77);
 float bikeLight=exp(-side*side*2.9-abs(front)*.76);
 col+=team*.22*bikeLight;
 // Wet asphalt stretches the lamps into broken, grazing reflections.
 float film=smoothstep(.28,.94,puddle)*(.65+grain*.66);
 float smear=exp(-abs(front+2.)*.36-side*side*1.75);
 col+=film*(team*.54+vec3(.61,.045,.009))*smear*length(dir);
 col+=film*vec3(.3,.38,.48)*beam;

 // Sweeping pools from the closest rival headlights.
 for(int i=0;i<3;i++){
 if(float(i)>=tier+1.)break;
 vec4 l=rivals[i];vec2 q=pos.xz-l.xy;
 float a=dot(q,l.zw),b=dot(q,vec2(-l.w,l.z));
 col*=1.-.53*length(l.zw)*exp(-a*a-3.2*b*b);
 col+=vec3(.85,.9,1.)*.09*exp(-.052*(a-5.)*(a-5.)-.114*b*b)*length(l.zw);
 }
 col+=spill*.36*exp(-distance(pos.xz,spillPosition.xz)*.39);
 col+=vec3(.54,.035,.005)*exp(-abs(front+1.36)*2.9-side*side*5.)*length(dir);
 col*=.25+.75*smoothstep(.0,.67,side+max(0.,abs(front)-1.1)+1.-length(dir));
 col+=vec3(1.,.52,.22)*blast.z*exp(-distance(pos.xz,blast.xy)*.28);
 col+=vec3(.0091)*abs(pos.y);
 }
 col=mix(col,haze,smoothstep(.25,1.,d/(menu>.5?57.:600.-storm*280.))*.75);
 if(zone>0. && menu<.5){
  float margin=zone-max(abs(pos.x),abs(pos.z));
  col=mix(col,vec3(.68,.025,.085),.68*(1.-smoothstep(-1.,.0,margin)));
  col+=vec3(1.,.19,.07)*(1.-smoothstep(.25,1.6,abs(margin)));
 }
 gl_FragColor=vec4(col*col,1.);
 }`

// One instanced pass for all weather. Wrap particles in camera space without re-seeding on turns.
function weather(scene){
 const data={
 petals:[0xff91ad,.135,.126,1.35,1.07,.96,740],rain:[0xc0e7ff,.013,.54,.9,16,.43,1300],
 dust:[0xffc07d,.048,.026,4,.35,.54,530],snow:[0xd9efff,.063,.064,.48,1.45,.8,930],
 mist:[0xc0daff,.48,.23,.47,-.32,.068,125],
 gold:[0xffce77,.04,.034,.44,.22,.84,310],stars:[0xffefbc,.031,.031,0,-.4,.75,290],
 pollen:[0xffffc1,.04,.031,.57,.22,.81,300],embers:[0xff6835,.066,.056,.86,-1.4,.94,700]
 }
 const geo=new T.InstancedBufferGeometry()
 const petal=new T.Shape()
 petal.moveTo(0,-.7);petal.bezierCurveTo(-.9,-.07,-.5,.99,0,.42);petal.bezierCurveTo(.5,1.,.9,-.07,0,-.7)
 geo.copy(new T.ShapeGeometry(petal,4))
 geo.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:1300*3},()=>Math.random()),3))
 const u={t:{value:0},size:{value:new T.Vector2()},flow:{value:new T.Vector2()},color:{value:null},opacity:{value:1},extent:{value:1}}
 const m=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,
 vertexShader:`
 attribute vec3 seed;
 uniform vec2 size,flow;
 uniform float t,extent;
 varying float alpha;
 void main(){
 vec3 bounds=extent*vec3(1.,.55,1.);
 float a=seed.x*100.+t*(1.2+seed.z*1.6);
 vec3 travel=vec3(flow.x*t+.38*sin(a),-flow.y*t+.25*cos(a*.61),sin(a*.4));
 vec3 local=mod(seed*bounds+travel-cameraPosition+bounds*.5,bounds)-bounds*.5;
 vec4 v=viewMatrix*vec4(cameraPosition+local,1.);
 float spin=size.y>.2?.08:a;
 vec2 p=position.xy*size*min(extent*.03,1.);
 p.x*=.2+.8*abs(sin(a*.83));
 v.xy+=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
 alpha=smoothstep(.025,.14,-v.z/extent)*(1.-smoothstep(.32,.51,length(local)/extent))*(.65+.35*seed.z);
 gl_Position=projectionMatrix*v;
 }`,fragmentShader:'uniform vec3 color;uniform float opacity;varying float alpha;void main(){gl_FragColor=vec4(color*color,opacity*alpha);}' }))
 m.frustumCulled=false;m.renderOrder=5;scene.add(m)
 return {
 select(kind){m.visible=kind!=='clear';if(!m.visible)return;const [color,w,h,dx,dy,opacity,n]=data[kind];this.total=n;u.size.value.set(w,h);u.flow.value.set(dx,dy);u.color.value=rgb(color);u.opacity.value=opacity},
 update(camera,t,playing,density){geo.instanceCount=Math.min(1300,Math.floor((this.total||0)*density));u.t.value=t*(playing?.001:.00042);u.extent.value=playing?40:13}
 }
}
