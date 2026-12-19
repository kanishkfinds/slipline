import {rainField} from './rain.js'
import * as T from 'three'
import east from './assets/horizon1.webp'
import west from './assets/horizon2.webp'
import dusk from './assets/twilight.webp'
import road from './assets/road.webp'

// Direct light, rim, atmosphere, pavement, reflectivity, airborne particle
const settings=[
 ['#ffddbb','#ff80ad','#a87790','#594451',.48,'petals'],
 ['#70dfff','#ff3599','#395482','#242a45',.92,'rain'],
 ['#ffde94','#ff7336','#c57446','#a17350',.08,'dust'],
 ['#cce8ff','#46ffba','#476b85','#33455c',.64,'snow'],
 ['#ffd098','#ed6cb6','#a6678d','#534157',.48,'gold'],
 ['#ffe198','#618fff','#3a4169','#343140',.83,'stars'],
 ['#fff3dc','#a9dcff','#8cb1c9','#72757c',.3,'pollen'],
 ['#ff7844','#fc3225','#502530','#322932',.27,'embers'],
 ['#c7cfff','#ff90b9','#6b6381','#685f71',.07,'clear'],
 ['#8896ff','#496beb','#10152e','#434967',.14,'mist']
]
const loader=new T.TextureLoader()
const skies=[east,west,dusk].map(url=>loader.load(url)),asphalt=loader.load(road)
asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping
const rgb=c=>new T.Color(c).convertLinearToSRGB()

// Sample a full turning horizon. Two mirrored sweeps join at the sides of each panorama.
const horizon=`
uniform sampler2D atlas;
uniform float row,storm;
uniform float yaw;
uniform float garage;
uniform vec3 haze;
vec3 skyColor(float x,float y) {
 x=1.-abs(mod(x,2.)-1.);
 if(row< -1.5)return mix(vec3(.002,.005,.023),vec3(.038,.085,.19),clamp(y,0.,1.));
 float v=(.012+.976*clamp(y,0.,1.)+row)*.25;
 return texture2D(atlas,vec2(x,1.-(row<0.?clamp(y,0.,1.):v))).rgb;
}
float longitude(vec3 ray){
 return atan(ray.x,-ray.z)/3.14159265+.46;
}`

export function world(scene,floor){
 const skyLight=new T.HemisphereLight(0xfff3ef,0x9389b0,1.45)
 const sun=new T.DirectionalLight(0xffffff,2.4),rim=new T.DirectionalLight(0xffffff,3.4),fill=new T.DirectionalLight(0xd3f5ff,1.45)
 sun.position.set(3,6,4);rim.position.set(1,3,-4);fill.position.set(-6,2,3)
 scene.add(skyLight,sun,rim,fill)
 const uniforms={circuit:{value:0},highBeam:{value:0},storm:{value:0},atlas:{value:skies[0]},row:{value:0},yaw:{value:0},garage:floor.uniforms.menu,haze:{value:new T.Color()},
 albedo:{value:asphalt},roadTint:{value:new T.Color()},wet:{value:0},aspect:{value:1},focal:{value:1},pitch:{value:0},horizonRoll:{value:new T.Vector2(1,0)}}
 Object.assign(floor.uniforms,uniforms)
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:horizon+`
 varying vec2 v;
 uniform float aspect,focal,pitch;uniform vec2 horizonRoll;
 void main(){
 float w=aspect<1.?.66:1.;
 float u=(v.x-.5)*w+.5;
 float y=(1.-v.y)/(aspect<1.?.21:(row<0.?.299:.335));
 if(garage<.5){
 vec2 screen=(v-.5)*vec2(aspect,1.);
 vec2 local=mat2(horizonRoll,vec2(-horizonRoll.y,horizonRoll.x))*screen;
 u=longitude(vec3(local.x*focal,0.,-1.))+yaw/3.14159265;
 y=(.5-local.y)/max(.2,(row<0.?.505:.54)-pitch/focal);
 }
 vec3 sky=mix(skyColor(u,y),haze,smoothstep(.87,1.4,y)*.46);
 gl_FragColor=vec4(mix(sky,sky*.49+vec3(.04,.063,.095),storm),1.);
 }`}))
 bg.frustumCulled=false;bg.renderOrder=-100;scene.add(bg)
 const flecks=weather(scene),rain=rainField(scene)
 let finish=0,lighting=1,particle='clear',lastKind=''
 return {
 select(i){
 const [a,b,c,d,wet,kind]=settings[i]
 sun.color.set(a);rim.color.set(b)
 skyLight.color.set(a).lerp(new T.Color(0xe8f4ff),.62);skyLight.groundColor.set(c)
 sun.intensity=i>=8?1.45:wet>.7?1.8:2.65
 skyLight.intensity=i>=8?.92:1.45
 uniforms.row.value=i>=8?7-i:i%4;uniforms.atlas.value=skies[i>>2]
 uniforms.haze.value=rgb(c);uniforms.roadTint.value=rgb(d);uniforms.wet.value=wet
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
 rain(bike,t,density,height)
 uniforms.yaw.value=angle;uniforms.aspect.value=camera.aspect
 uniforms.focal.value=2*Math.tan(camera.fov*Math.PI/360)
 const m=camera.matrixWorld.elements
 uniforms.pitch.value=m[9]
 uniforms.horizonRoll.value.set(m[5],m[1]).normalize()
 flecks.update(camera,t,playing,density)
 }
 }
}

export const pavement=horizon+`
 varying vec3 pos;
 uniform float menu,wet,tier,zone,highBeam,circuit;
 uniform vec4 lamp,rivals[3];
 uniform vec3 blast,accent,roadTint,team,spill,spillPosition;
 uniform sampler2D albedo,shadowMask;
 uniform vec3 heroAxis;
 void main(){
 vec3 ray=pos-cameraPosition;
 float d=length(ray);
 vec2 p=pos.xz/(menu>.5?1.35:4.5);
 vec2 grid=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));
 float f=min(grid.x,grid.y);
 float grain=texture2D(albedo,pos.xz/(menu>.5?2.2:5.)).r;
 float broad=texture2D(albedo,pos.xz/23.).r;
 float puddle=clamp(wet+(broad-.4)*.56,0.,1.);
 float u=longitude(ray);
 if(menu>.5)u=gl_FragCoord.x/max(1.,heroAxis.z);
 vec3 refl=skyColor(u+(grain-.4)*.042,1.02-clamp(-ray.y/d,0.,1.)*2.2+(grain-.4)*.24);
 if(tier>2.5){
  vec3 soft=skyColor(u-(grain-.4)*.022,1.02-clamp(-ray.y/d,0.,1.)*2.2);
  refl=mix(refl,soft,.42);
 }
 vec3 col=roadTint*(.50+grain*.67+(broad-.4)*.34);
 col=mix(col,refl,clamp((.17+puddle*.77)*exp(2.*ray.y/d),0.,.79)*mix(.47,1.,menu));
 col*=1.+(grain-.42)*.73;
 // Recessed corners on the nearby plates give the rider a speed cue.
 if(menu<.5){
 vec2 edge=abs(fract(p-.5)-.5);
 float notch=abs(max(edge.x,edge.y)-.064);
 col*=1.-.29*(1.-smoothstep(.002,.012,notch))*(1.-smoothstep(9.,24.,d));
 }
 col*=1.-(row<0.?.35:.38)*exp(-f*1.8);
 col+=(.09+accent*.1)*(row<0.?.76:1.)*exp(-abs(f-1.3)*2.1)*exp(-d*.026);
 if(menu>.5){
 vec2 local=mat2(heroAxis.x,heroAxis.y,-heroAxis.y,heroAxis.x)*pos.xz;
 col+=team*exp(-abs(local.y)*2.-abs(local.x)*.7)*.67;
 float frontPool=exp(-pow(abs(local.x-3.8)/2.,2.)-pow(abs(local.y)/1.3,2.));
 col+=vec3(1.,.95,.82)*frontPool*.82;
 col+=vec3(.67,.045,.007)*exp(-length(local+vec2(1.4,0.))*2.);
 
 col+=team*.5*exp(-abs(local.y)*8.)*step(local.x,-1.);
 col*=.21+.79*smoothstep(.0,.53,abs(local.y)+max(0.,abs(local.x)-1.21));
 col*=.5+.5*smoothstep(0.,.36,abs(abs(local.x)-1.)+abs(local.y));
 }else{
 // The rounded circuit is painted on the deck so banks, reflections
 // and headlights share the original surface without a second mesh.
 if(circuit>.5){
  vec2 q=abs(pos.xz)-310.;
  vec2 arc=max(q,vec2(0.));
  float lane=length(arc)+min(max(q.x,q.y),0.)-65.;
  float across=abs(lane);
  float aa=max(.04,fwidth(lane));
  float along=q.x>q.y?pos.z:pos.x;
  if(min(q.x,q.y)>0.)along=65.*atan(arc.y,arc.x);
  float tarmac=1.-smoothstep(19.-aa,19.+aa,across);
  vec3 asphalt=mix(col*.38,vec3(.078,.089,.112),.36)+vec3(grain*.052);
  asphalt+=refl*(.06+.29*puddle)*exp(1.9*ray.y/d);
  float racingLine=exp(-.14*pow(abs(across-2.8),2.));
  asphalt*=1.-.23*racingLine;
  col=mix(col,asphalt,tarmac);
  float stripe=1.-smoothstep(.13,.13+aa,abs(across-18.2));
  float dash=step(.56,fract(along/10.))*(1.-smoothstep(.08,.08+aa,abs(across-6.)));
  float curb=1.-smoothstep(.92,.92+aa,abs(across-20.));
  vec3 paint=mix(vec3(.85,.054,.076),vec3(.94,.98,1.),step(.5,fract(along/7.)));
  float clarity=1.-smoothstep(95.,225.,d);
  col=mix(col,paint,curb*clarity*.9);
  col=mix(col,vec3(.93,.97,.99),max(stripe,dash*.63)*clarity);
  col+=accent*.57*exp(-2.*abs(across-21.25))*clarity;
  if(pos.x<0.&&abs(pos.z)<2.4&&across<18.){
   float check=mod(floor(lane/1.2)+floor(pos.z/1.2),2.);
   col=mix(col,vec3(.024+.9*check),.86);
  }
 }
 col*=1.-.52*texture2D(shadowMask,vec2(.5)+pos.xz/900.).a;
 vec2 rel=pos.xz-lamp.xy,dir=lamp.zw;
 float front=dot(dir,rel),side=abs(dot(vec2(-dir.y,dir.x),rel));
 if(row<0.){
 col*=.76;
 col+=vec3(.035,.021,.027)*smoothstep(1.,18.,d);
 if(row< -1.5)col+=vec3(.14,.16,.185)*exp(-d*.009);
 }
 float beam=length(dir)*smoothstep(0.,2.,front)*exp(-abs(front-6.)*.153)*exp(-pow(side/(.72+max(front,0.)*.49),2.));
 if(highBeam>.5){
  float spread=1.9+max(front,0.)*.18;
  beam+=length(dir)*smoothstep(2.,9.,front)*exp(-abs(front-18.)*.068-side*side/(spread*spread));
 }
 float pool=length(dir)*exp(-pow(abs(front-4.9)/4.1,2.)-pow(side/3.95,2.));
 col+=vec3(1.,.97,.9)*(.52*beam+.49*pool)*(.55+grain*.98);
 float bikeLight=exp(-side*side*2.9-abs(front)*.76);
 col+=team*1.25*bikeLight;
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
 col+=vec3(.85,.9,1.)*.66*exp(-.052*(a-5.)*(a-5.)-.114*b*b)*length(l.zw);
 }
 col+=spill*.36*exp(-distance(pos.xz,spillPosition.xz)*.39);
 col+=vec3(.54,.035,.005)*exp(-abs(front+1.36)*2.9-side*side*5.)*length(dir);
 col*=.4+.6*smoothstep(.0,.67,side+max(0.,abs(front)-1.1)+1.-length(dir));
 col+=vec3(1.,.52,.22)*blast.z*exp(-distance(pos.xz,blast.xy)*.28);
 vec2 major=abs(fract(pos.xz/35.-.5)-.5)/max(fwidth(pos.xz/35.),vec2(.0001));
 col+=accent*(row<0.?.05:.35)*exp(-min(major.x,major.y)*.52-d*.013);
 col+=(row< -1.5?vec3(-.011):row<0.?vec3(.034,.035,.05):vec3(.0091))*abs(pos.y);
 }
 col=mix(col,haze,smoothstep(.25,1.,d/(menu>.5?57.:600.-storm*280.))*.75);
 if(zone>0. && menu<.5){
  float margin=zone-max(abs(pos.x),abs(pos.z));
  col=mix(col,vec3(.68,.025,.085),.68*(1.-smoothstep(-1.,.0,margin)));
  col+=vec3(1.,.19,.07)*(1.-smoothstep(.25,1.6,abs(margin)));
 }
 gl_FragColor=vec4(col,1.);
 }`

// One instanced pass for all weather. Wrap particles in camera space without re-seeding on turns.
function weather(scene){
 const data={
 petals:[0xffadc9,.11,.09,1.35,1.07,.96,740],rain:[0xc0e7ff,.013,.54,.9,16,.43,1300],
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
 }`,fragmentShader:'uniform vec3 color;uniform float opacity;varying float alpha;void main(){gl_FragColor=vec4(color,opacity*alpha);}' }))
 m.frustumCulled=false;m.renderOrder=5;scene.add(m)
 return {
 select(kind){m.visible=kind!=='clear';if(!m.visible)return;const [color,w,h,dx,dy,opacity,n]=data[kind];this.total=n;u.size.value.set(w,h);u.flow.value.set(dx,dy);u.color.value=rgb(color);u.opacity.value=opacity},
 update(camera,t,playing,density){geo.instanceCount=Math.min(1300,Math.floor((this.total||0)*density));u.t.value=t*(playing?.001:.00042);u.extent.value=playing?40:13}
 }
}
