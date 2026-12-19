import {photoMode} from './photo.js'
import {circuitView} from './circuit-view.js'
import {conditions} from './road.js'
import {powers,available,PowerLatch,refreshSeconds} from './powers.js'
import {platform as portal,track} from './platform.js'
import {padInput,steering} from './controls.js'
import {raceRenderer,openStudio,presets} from './engine.js'
import {cockpit} from './cockpit.js'
import {modes,times,levels,botStyles,formatTime} from './rules.js'
import {openRoom,roomCode} from './rooms.js'
import {Orbit} from './orbit.js'
import {follow} from './handling.js'
import * as T from 'three'
import {game,tick,move,step,colors,names,edge} from './sim.js'
import {maps,ground} from './maps.js'
import {terrainProps,explosions,itemColors,tireSparks} from './effects.js'
import {unlock,toggle,sound,cue,volume} from './audio.js'
let selected=9,props,shake=0,notify='',until=0
const height=(x,z)=>ground(selected,x,z)
import {bikeBloom} from './glow.js'
import {world,pavement} from './worlds.js'
import {racer,rides,distantRacer} from './model.js'
const $=s=>document.querySelector(s),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.08,1500)
const renderer=raceRenderer($('#world'))
renderer.toneMapping=T.ACESFilmicToneMapping
const bloom=bikeBloom(renderer)
const arena=new T.Group(),hero=new T.Group()
scene.add(hero,arena)
let mobile=false,playing=false,g,id=0,keys=0,online=false,socket,players=[],angle=0
let selectedBike=0, garageBike, drag=null,garageYaw=-.27,view=0
const floorMat=new T.ShaderMaterial({uniforms:{rivals:{value:Array.from({length:3},()=>new T.Vector4(0,0,0,0))},spillPosition:{value:new T.Vector3()},spill:{value:new T.Color(0)},team:{value:new T.Color()},heroAxis:{value:new T.Vector3()},blast:{value:new T.Vector3(0,0,0)},lamp:{value:new T.Vector4()},accent:{value:new T.Color()},menu:{value:1}},vertexShader:`
varying vec3 pos;
void main(){pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}
`,fragmentShader:pavement})
floorMat.uniforms.zone={value:0}
floorMat.uniforms.tier={value:2}
const backdrop=world(scene,floorMat)
function deck(size,n,play){
 let geo=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2),p=geo.attributes.position
 if(play)for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)))
 return new T.Mesh(geo,floorMat)
}
const shadowCanvas=document.createElement('canvas')
shadowCanvas.width=shadowCanvas.height=1024
const shadow=new T.CanvasTexture(shadowCanvas)
shadow.flipY=false
floorMat.uniforms.shadowMask={value:shadow}
function bakeShadows(){
 const resolution=presets[tier][4]
 if(shadowCanvas.width!==resolution){
  shadow.dispose()
  shadowCanvas.width=shadowCanvas.height=resolution
 }
 const c=shadowCanvas.getContext('2d')
 c.clearRect(0,0,resolution,resolution)
 c.save()
 c.scale(resolution/1024,resolution/1024)
 c.translate(512,512);c.scale(1024/900,1024/900)
 c.fillStyle='#000';c.shadowBlur=resolution/170;c.shadowColor='#000'
 for(let [x,z,w,d] of maps[selected].blocks){
 const h=[10,23,8,10,12,25,10,14,7,8][maps[selected].world]
 for(let k=0;k<h;k+=2)c.fillRect(x-w/2-k*.65,z-d/2-k,w,d)
 }
 for(let [x,z,w] of maps[selected].gates){
 c.fillRect(-w/2-w*.37+x,z-w*.54,w,w*.05)
 }
 c.restore();shadow.needsUpdate=true
}
const platform=deck(145,1,false)
scene.add(platform)
const circuit=circuitView(arena,height)
let terrain
function choose(n){
 selected=(n+maps.length)%maps.length
 const a=maps[selected],words=a.name.toUpperCase().split(' ')
 $('#picker label').textContent='ARENA '+String((selected+2)%maps.length+1).padStart(2,'0')+' / '+maps.length
 $('h1').style.setProperty('--letters',Math.max(6,...words.map(w=>w.length)))
 document.title='Slipline • '+a.name
 $('h1').innerHTML=words[0]+' <br><span>'+(words[1]||'')+'</span>'
 $('#hint').textContent=a.hint
 const c=$('#layout').getContext('2d')
 c.clearRect(0,0,240,240)
 c.save();c.scale(240/900,240/900);c.translate(450,450)
 for(let x=-450;x<450;x+=15)for(let z=-450;z<450;z+=15){
 c.fillStyle='rgba(196,201,230,'+(.06+height(x,z)*.027)+')'
 c.fillRect(x,z,14,14)
 }
 c.fillStyle='#ff71ad'
 for(let [x,z,w,h] of a.blocks)c.fillRect(x-w/2,z-h/2,w,h)
 c.strokeStyle='#fff';c.lineWidth=4;c.strokeRect(-449,-449,898,898);c.restore()
 
 backdrop.select(a.world)

}
$('#prev').onclick=()=>{choose(selected-1);savePrefs()}
$('#next').onclick=()=>{choose(selected+1);savePrefs()}
for(let i=0;i<4;i++){
 let wall=new T.Group();wall.rotation.y=i*Math.PI/2;arena.add(wall)
 for(let y of [.1,1.7,2]){
 let mesh=new T.Mesh(new T.BoxGeometry(900,.11,.14),new T.MeshBasicMaterial({color:0xff397f}));mesh.position.set(0,y,450);wall.add(mesh)
 }
}
const glow=document.createElement('canvas');glow.width=glow.height=128
let ctx=glow.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'white');grad.addColorStop(.25,'#ffffff68');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let map=new T.CanvasTexture(glow)
function flare(parent,color,x,y,z,w,h,opacity=1,flat=false){
 let opts={map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}
 let f=flat?new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(opts)):new T.Sprite(new T.SpriteMaterial(opts))
 if(flat)f.rotation.x=-Math.PI/2
 f.scale.set(w,h,1);f.position.set(x,y,z);parent.add(f);return f
}
const fx=explosions(arena,flare),sparks=tireSparks(arena)
const bars=cockpit(),eye=new T.Vector3()
arena.add(bars);bars.visible=false
let highBeam=false,hideInstruments=false
let zoom=0,requestedZoom=0,first=false,tipUntil=0,previousZoom=0
function resetRoundView(){
 view=0
 hideInstruments=highBeam=false
 $('#hud').classList.remove('minimal')
 zoom=requestedZoom=previousZoom=0
 orbit.reset()
 setMapSize(false)
 tipUntil=performance.now()+6000
 $('#fppTip').hidden=false
}
function setMapSize(large){
 const map=$('#radar')
 map.classList.toggle('expanded',large)
 map.setAttribute('aria-expanded',String(large))
}
function toggleMap(){
 if(playing&&g.time&&!paused)setMapSize(!$('#radar').classList.contains('expanded'))
}
$('#radar').onclick=toggleMap
function adjustZoom(amount){
 requestedZoom=Math.max(-1,Math.min(1,requestedZoom+amount))
}

function lights(m,col){
 flare(m,0xff1903,-1.31,1.057,0,.93,.71,1.25)
 flare(m,0xff400a,-1.295,1.053,0,.61,.34,.78)
 flare(m,0xffffde,1.173,1.045,0,.62,.39,.61)
 for(let x of [-1,1])flare(m,col,x,.02,0,1.68,1.17,.52,true)
}

// Long Walls keeps 14 seconds at 20 samples/s, plus the interpolated tip.
const trailCapacity=288
function ribbon(color){
 let geo=new T.BufferGeometry(),points=new Float32Array(trailCapacity*4*3),uv=[],indices=[]
 for(let i=0;i<trailCapacity;i++){
 for(let y of [0,.07,.94,1])uv.push(0,y)
 for(let j=0;j<3&&i;j++){let k=i*4+j;indices.push(k-4,k,k+1,k-4,k+1,k-3)}
 }
 geo.setIndex(indices);geo.setAttribute('position',new T.BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 let m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{tint:{value:new T.Vector3(...color.slice(1).match(/../g).map(v=>parseInt(v,16)/255))},time:{value:0},life:{value:7}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 varying vec2 v;varying float dist;
 void main(){v=uv;dist=distance(cameraPosition,position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 v;varying float dist;uniform vec3 tint;uniform float time;
 void main(){
 float e=abs(v.y-.5)*2.;
 float pulse=step(1.,v.x)*pow(max(0.,cos(v.x*170.-time*10.+e*4.)),6.);
 vec3 c=tint*(.48+e*.38)+vec3(.66)*smoothstep(.9,1.,e)+pulse;
 if(tint.r>.98&&tint.g>.77&&tint.b<.15)c=vec3(1.,.42,.015)*(.21+e*.12+smoothstep(.92,1.,e)*.46)+pulse;
 gl_FragColor=vec4(c,clamp(fract(v.x)*4.,0.,1.)*min(1.,dist*.4));
 }`}))
 m.frustumCulled=false
 m.draw=(t,time,life=7)=>{
 let n=0
 m.material.uniforms.life.value=life
 for(let i=0;i<t.length;i++){
 const [x,z,b,boost]=t[i]
 // Taper into the contact patch instead of sticking through a banked rider.
 const fade=i===t.length-1?0.76:1
 const h=trailHeights[i]=height(x,z)
 for(let y of [0,.07,.94,1]){
 geo.attributes.position.setXYZ(n,x,h+.03+y*(boost?1.45:1.23)*fade,z)
 geo.attributes.uv.setX(n++,Math.max(.001,.96-(b-time)*(.945/life))+boost)
 }}
 geo.attributes.position.needsUpdate=geo.attributes.uv.needsUpdate=true;geo.setDrawRange(0,Math.max(0,t.length-1)*18);m.material.uniforms.time.value=performance.now()/1000
 }
 return m
}
const trailHeights=new Float32Array(trailCapacity)
const streak=ribbon(colors[0])
streak.draw([[-17,0,6,0],[-1.24,0,0,0]],0)
streak.scale.y=.765
hero.add(streak)
function detach(parent,model){
 if(!model)return
 parent.remove(model)
 model.traverse(node=>{
 if(node.isMesh)node.geometry.dispose()
 node.material?.dispose()
 })
}
function bikeSelect(i){
 selectedBike=(i+rides.length)%rides.length
 const [name,type,col]=rides[selectedBike]
 $('#bikeName').textContent=name
 $('#className').textContent=type
 detach(hero,garageBike)
 garageBike=racer(col,true,selectedBike,floorMat.uniforms)
 hero.add(garageBike);lights(garageBike,col)
 streak.material.uniforms.tint.value.set(...new T.Color(col).convertLinearToSRGB().toArray())
 floorMat.uniforms.team.value.set(col).convertLinearToSRGB()
 garageYaw=-.27
 document.body.style.setProperty('--cyan',col)
}
$('#leftBike').onclick=()=>{bikeSelect(selectedBike-1);savePrefs()}
$('#rightBike').onclick=()=>{bikeSelect(selectedBike+1);savePrefs()}
const canvas=renderer.domElement,orbit=new Orbit()
let cameraBoxes=[]
canvas.addEventListener('wheel',e=>{
 if(!playing||e.ctrlKey)return
 e.preventDefault()
 adjustZoom(-Math.sign(e.deltaY)*Math.min(.2,Math.abs(e.deltaY)*(e.deltaMode?.05:.002)))
},{passive:false})
$('#zoomIn').onclick=()=>adjustZoom(.2)
$('#zoomOut').onclick=()=>adjustZoom(-.2)

// A locked mouse sends relative deltas even after the button is released.
// Keep pointer dragging for touch and browsers without pointer lock.
const mouseLook='locked-mouse'
const locked=()=>document.pointerLockElement===canvas
function releaseMouse(){
 if(locked())document.exitPointerLock()
 orbit.release(mouseLook)
}
function canLook(){return playing&&g.time&&!paused}
document.addEventListener('pointerlockchange',()=>{
 if(!locked()){orbit.release(mouseLook);return}
 if(!canLook()){releaseMouse();return}
 orbit.release(orbit.pointer)
 orbit.start(mouseLook,0,0,first?watched().a:drawRig.heading??rig.heading)
})
document.addEventListener('mousemove',e=>{
 if(locked()&&orbit.pointer===mouseLook)
  orbit.move(mouseLook,orbit.lastX+e.movementX,orbit.lastY+e.movementY,innerWidth,innerHeight,true,first)
})
canvas.onpointerdown=e=>{
 if(e.button!==0||orbit.pointer!==null)return
 if(playing)orbit.start(e.pointerId,e.clientX,e.clientY,first?watched().a:drawRig.heading??rig.heading)
 else drag=e.clientX
 canvas.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse'&&canLook()&&canvas.requestPointerLock){
  // Older browsers report a rejected request only via pointerlockerror.
  canvas.requestPointerLock()?.catch(()=>{})
 }
}
canvas.onpointermove=e=>{
 if(playing)orbit.move(e.pointerId,e.clientX,e.clientY,innerWidth,innerHeight,e.pointerType==='mouse',first)
 if(drag!==null&&!playing){garageYaw+=(e.clientX-drag)*.009;drag=e.clientX}
}
canvas.onlostpointercapture=e=>{drag=null;orbit.release(e.pointerId)}

// A horizontal strip keeps the light wall visible from directly behind.
function wake(color){
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(trailCapacity*6),3),uv=new T.BufferAttribute(new Float32Array(trailCapacity*4),2),indices=[]
 for(let k=2;k<trailCapacity*2;k+=2)indices.push(k-2,k-1,k,k-1,k+1,k)
 geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 const m=new T.Mesh(geo,new T.ShaderMaterial({
 uniforms:{tint:{value:new T.Color(color)},now:{value:0},life:{value:7}},transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float now;uniform float life;
 void main(){
 float x=abs(v.x),pulse=pow(max(0.,cos(v.y*25.-now*14.+x*3.)),4.);
 vec3 col=tint*(1.-x*x)+vec3(.8)*(exp(-x*18.)+exp(-abs(x-.78)*38.)+pulse*step(15.,v.y)*.55);
 if(tint.r>.98&&tint.g>.57&&tint.b<.1){
 col=vec3(1.,.43,.01)*(.085+.25*exp(-abs(x-.93)*35.)+.46*pulse*step(15.,v.y));
 }
 gl_FragColor=vec4(col,1.-smoothstep(life-2.,life,mod(v.y,20.)));
 }`
 }))
 m.frustumCulled=false
 m.draw=(t,time,life=7)=>{
 let k=0
 m.material.uniforms.life.value=life
 for(let i=0;i<t.length;i++){
 const [x,z,stamp,boost]=t[i],q=t[i+1]||t[i-1]||t[i]
 const dx=q[0]-x,dz=q[1]-z
 const scale=(i===t.length-1?-1:1)*(boost?.68:.24)/(Math.sqrt(dx*dx+dz*dz)||1)
 const h=trailHeights[i]+.12
 for(let side of [-1,1]){
 pos.setXYZ(k,x-side*scale*dz,h,z+side*scale*dx)
 uv.setXY(k++,side,stamp-time+boost*20)
 }
 }
 geo.setDrawRange(0,Math.max(0,k-2)*3);pos.needsUpdate=uv.needsUpdate=true;m.material.uniforms.now.value=performance.now()/1000
 }
 return m
}
const shieldBand=new T.RingGeometry(1.56,1.65,48)
const bikes=colors.map(col=>{
 const strip=wake(col),trail=ribbon(col)
 const ring=new T.Mesh(shieldBand,new T.MeshBasicMaterial({color:0x8effef,side:T.DoubleSide,transparent:true,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 ring.visible=false
 arena.add(trail,strip,ring)
 return {trail,strip,ring}
})
function loadBike(b){
 const slot=bikes[b.id],kind=b.kind,detail=b.id===id
 // Keep the local solo rider distinct from bots with similar paint.
 const matching=[5,2,3,9][selectedBike]
 const col=socket||room?colors[b.id]:detail?rides[kind][2]:colors[b.id===matching?0:b.id]
 if(slot.kind===kind&&slot.col===col&&slot.detail===detail&&slot.low===(tier===0&&detail))return
 detach(arena,slot.m)
 detach(arena,slot.far)
 slot.far=distantRacer(col)
 arena.add(slot.far)
 const m=racer(col,detail&&tier>0,kind,floorMat.uniforms)
 lights(m,col)
 const brakeLight=flare(m,0xff1605,-1.33,kind===2?.865:1.057,0,1.45,.75,0)
 const jet=flare(m,col,-1.58,.69,0,2.6,2.6)
 arena.add(m)
 Object.assign(slot,{low:tier===0&&detail,kind,m,col,detail,jet,brakeLight})
 slot.strip.material.uniforms.tint.value.set(col)
 slot.trail.material.uniforms.tint.value.set(...new T.Color(col).convertLinearToSRGB().toArray())
}
let pixelScale=1,baseScale=1,measure=0,elapsed=0
let tier=2,recovery=0
function applyTier(n){
 tier=n
 floorMat.uniforms.tier.value=n
 pixelScale=1;elapsed=measure=recovery=0
 if(playing)bakeShadows()
 size()
}
function quality(dt){
 if(document.hidden||inspecting||dt<=0)return
 elapsed+=dt
 if(++measure<12)return
 const fps=measure/elapsed
 measure=elapsed=0
 if(prefs.tier===-1&&fps<26&&tier>0){
  applyTier(fps<16?0:tier-1)
  return
 }
 if(!playing)return
 recovery=fps>56?recovery+1:0
 const next=fps<30?Math.max(.62,pixelScale-.19):recovery>=4?Math.min(1,pixelScale+.05):pixelScale
 if(next!==pixelScale){
  pixelScale=next;recovery=0
  renderer.setPixelRatio(baseScale*pixelScale)
 }
}
function size(){
 mobile=innerWidth<=innerHeight
 baseScale=Math.min(devicePixelRatio,presets[tier][0],Math.sqrt(presets[tier][1]/(innerWidth*innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(baseScale*(playing?pixelScale:1))
 camera.aspect=innerWidth/innerHeight;camera.clearViewOffset()
 if(!playing){
 camera.fov=36
 let d=mobile?Math.max(7.6,6.1/camera.aspect):Math.max(6.02,9.15/camera.aspect)
 camera.position.set(-d*.54,1+d*(mobile?.078:.135),d*.842)
 camera.lookAt(0,1,0)
 if(!inspecting)camera.setViewOffset(innerWidth,innerHeight,mobile?0:-innerWidth*.176,innerHeight*(mobile?.193:.025),innerWidth,innerHeight)
 }
 camera.updateProjectionMatrix()
}
let inspecting=false,studioDraw=null
$('#bay').onclick=async()=>{
 inspecting=true;$('#backBay').hidden=false;document.body.classList.add('inspect');size()
 const draw=await openStudio($('#studio'))
 if(inspecting&&draw){studioDraw=draw;$('#studio').hidden=false}
}
$('#backBay').onclick=()=>{
 inspecting=false;document.body.classList.remove('inspect')
 $('#studio').hidden=true;$('#backBay').hidden=true;size()
}
onresize=size
function display(run){
 orbit.reset();drag=null;bars.visible=false;first=false;sparks.update(1)
 floorMat.uniforms.spill.value.set(0)
 measure=elapsed=0;playing=run;arena.visible=run;hero.visible=platform.visible=streak.visible=!run
 floorMat.uniforms.menu.value=run?0:1
 $('main').hidden=$('footer').hidden=run
 $('#garage').hidden=$('#layout').hidden=run;$('#hud').hidden=$('#home').hidden=!run
 $('#touch').hidden=!run||!matchMedia('(pointer:coarse)').matches
 document.body.classList.toggle("menu",!run);buttons=keys=touchDir=0;pad=padInput(null);size()
}
let acc=0,wait=0
const rig={},prior={},drawRig={}
const rigKeys=['x','z','heading','bank','offset','lift','back','base','aim','fov']
const poseKeys=['x','z','a','air','roll','pitch','vy','pressure','compression','slip']
function savePose(b){
 const slot=bikes[b.id]
 slot.prev??={};slot.visual??={}
 for(const key of poseKeys)slot.prev[key]=b[key]
}
function blendPose(b,t){
 const {prev,visual}=bikes[b.id]
 if(Math.hypot(prev.x-b.x,prev.z-b.z)>15)t=1
 for(const key of poseKeys)visual[key]=prev[key]+(b[key]-prev[key])*t
 return visual
}
let tape,replaying=false,cursor=0,beep=-1
$('#replay').onclick=()=>{
 if(!tape||room||socket||g.time)return
 g=game(selected,0,tape.rules);g.bikes[0].kind=tape.kind;g.seed=tape.seed
 replaying=true;begin()
}
function begin(){
 running=true;portal('gameplayStart')
 if(!replaying){
  if(firstMatch)track('first_match_started')
  firstMatch=false;track('mode_selected',{mode:g.mode})
  if(room||socket)track('multiplayer_connected')
 }
 $('#config').hidden=!!(room||socket)
 $('#config').textContent='Pause'

 localTaps.pending=0
 for(const guest of guests.values())guest.taps.pending=0
 cursor=0;beep=-1
 $('#replay').hidden=!!(room||socket)
 if(!replaying&&!room&&!socket){
  g.seed=Math.floor(Math.random()*4294967296)
  tape={rules:{...soloRules},seed:g.seed,kind:selectedBike,inputs:new Uint16Array(120*g.duration+4)}
 }

 choose(g.map)
 circuit.begin(g)
 floorMat.uniforms.circuit.value=g.circuit?1:0
 cameraBoxes=maps[selected].blocks.concat(maps[selected].posts)
 if(terrain){arena.remove(terrain);terrain.geometry.dispose()}
 bakeShadows();terrain=deck(900,225,true);arena.add(terrain)
 props?.dispose();props=terrainProps(arena,g,height)
 for(const b of bikes){
  b.dead=false;b.ring.visible=false
  if(b.m){b.m.visible=false;b.far.visible=false}
  b.trail.visible=b.strip.visible=bikes.indexOf(b)<g.bikes.length
 }
 for(const b of g.bikes)loadBike(b)
 document.body.style.setProperty('--cyan',bikes[id].col)
 shake=until=previousPick=previousScore=0;lastBoard='';floorMat.uniforms.blast.value.z=0;fx.update(2)
 resetRoundView()
 $('#finish').hidden=true;$('#again').disabled=false
 camera.fov=62

 rig.id=-1
 follow(rig,watched(),step,view,height,g.slow)
 Object.assign(prior,rig)
 for(const b of g.bikes)savePose(b)
 angle=g.bikes[id].a;acc=0;wait=0;display(true);ui(g.bikes[id])
}
function leave(msg=''){
 photo.close()
 stopMatch(false);$('#config').hidden=false;$('#config').textContent='Settings'
 replaying=false;tape=null
 if(room){room.close();room=null}
 countdown=0;lobby.close()
 if(socket){socket.onclose=null;socket.close();socket=null}
 $('#finish').hidden=true
 $('#note').textContent=msg;$('#start').disabled=false;display(false);bikeSelect(selectedBike)
}
$('#home').onclick=$('#toMenu').onclick=()=>leave()
const prefKey='slipline.prefs.v1'
const soloRules={mode:'timed',minutes:3,bots:9,level:1,botStyle:0}
const duelRules={seats:2,mode:'timed',minutes:3,bots:0,level:1,botStyle:0}
function sanitizeRules(src,dst,maxBots){
 if(!src||typeof src!=='object')return
 if(Object.hasOwn(modes,src.mode))dst.mode=src.mode
 if([2,3,4].includes(src.seats))dst.seats=src.seats
 if(Number.isInteger(src.weather)&&conditions[src.weather])dst.weather=src.weather
 if(times.includes(src.minutes))dst.minutes=src.minutes
 if(Number.isInteger(src.bots))dst.bots=Math.min(maxBots,Math.max(0,src.bots))
 if(Number.isInteger(src.level)&&levels[src.level])dst.level=src.level
 if(Number.isInteger(src.botStyle)&&botStyles[src.botStyle])dst.botStyle=src.botStyle
}
try{
 const saved=JSON.parse(localStorage.getItem(prefKey)||'null')
 if(saved){
  if(Number.isInteger(saved.map))selected=((saved.map%maps.length)+maps.length)%maps.length
  if(Number.isInteger(saved.bike))selectedBike=((saved.bike%rides.length)+rides.length)%rides.length
  sanitizeRules(saved.solo,soloRules,9)
  sanitizeRules(saved.duel,duelRules,8)
 }
}catch{}
function savePrefs(){
 try{localStorage.setItem(prefKey,JSON.stringify({map:selected,bike:selectedBike,solo:soloRules,duel:duelRules}))}catch{}
}
const current=()=>online?duelRules:soloRules
let room=null,countdown=0,lastBoard=''
const guests=new Map()
const humanCount=()=>duelRules.mode==='cycle'?duelRules.seats:2
const codeField=$('#room'),lobby=$('#lobby')
function fill(selector,entries){
 const select=$(selector)
 select.replaceChildren(...entries.map(([value,label])=>new Option(label,value)))
}
fill('#rule',Object.entries(modes).map(([value,[label]])=>[value,label]))
fill('#weather',conditions.map((label,i)=>[i,label]))
fill('#minutes',times.map(n=>[n,formatTime(n)]))
fill('#difficulty',levels.map((v,i)=>[i,v]))
fill('#botStyle',botStyles.map((v,i)=>[i,v]))
function refresh(){
 const choice=current()
 const joining=online&&codeField.value.length
 const cpuLabel=choice.bots?choice.bots+' CPU · '+levels[choice.level]:'0 CPU'
 $('#mode').textContent=joining?'Host sets the rules':modes[choice.mode][0]+(online&&choice.mode==='cycle'?' × '+humanCount():'')+' · '+formatTime(choice.minutes)+' · '+cpuLabel
 $('#mode').disabled=!!joining
 $('#start').lastChild.textContent=online?joining?'JOIN ROOM':'CREATE ROOM':'PLAY'
 $('#publicRoom').hidden=choice.mode==='cycle'||!online||location.protocol!=='http:'||!!joining
 $('#room').hidden=!online
 $('#solo').setAttribute('aria-pressed',!online);$('#net').setAttribute('aria-pressed',online)
}
function describe(){
 const rule=$('#rule').value
 const course=rule==='race'||rule==='trial'
 const cycle=rule==='cycle'
 $('#minutes').disabled=course
 if(course)$('#minutes').value=3
 $('#bots').disabled=rule==='trial'
 $('#seatRow').hidden=!online||!cycle
 const humans=online?(cycle?+$('#seats').value:2):1
 const min=course?Number(rule==='race'):cycle?Math.max(0,2-humans):0
 const max=course?(rule==='race'?5:0):(cycle?4:10)-humans
 const chosen=Math.min(max,Math.max(min,+$('#bots').value))
 for(const opt of $('#bots').options)opt.disabled=+opt.value<min||+opt.value>max
 $('#bots').value=chosen
 const bots=+$('#bots').value,lvl=+$('#difficulty').value,style=+$('#botStyle').value
 $('#difficulty').disabled=!bots;$('#botStyle').disabled=course||!bots
 $('#description').textContent=modes[$('#rule').value][1]
 $('#lineup').textContent=course?'Solo · 3 minute limit · Non-lethal trails':online
  ?cycle?humans+' human riders · '+bots+' CPU · Starts when everyone joins.':(bots?'2 players + '+bots+' '+levels[lvl]+' ('+botStyles[style]+') CPU riders.':'1v1 · Just you and your friend.')
  :(bots?'You + '+bots+' '+levels[lvl]+' ('+botStyles[style]+') CPU riders.':'Practice alone. Select Timed, Overdrive, or Long Walls.')
 const alone=!online&&!bots
 for(const opt of $('#rule').options)opt.disabled=online?['race','trial'].includes(opt.value):alone&&!['cycle','timed','rush','maze','race','trial'].includes(opt.value)
 if($('#rule').selectedOptions[0]?.disabled){$('#rule').value='timed';$('#description').textContent=modes.timed[1]}
}
$('#mode').onclick=()=>{
 const c=current()
 fill('#bots',Array.from({length:online?9:10},(_,i)=>[i,i||'Off']))
 $('#weather').value=c.weather||0
 $('#seats').value=c.seats||2
 $('#rule').value=c.mode;$('#minutes').value=c.minutes
 $('#bots').value=c.bots;$('#difficulty').value=c.level;$('#botStyle').value=c.botStyle
 describe();$('#options').showModal()
}
$('#seats').onchange=$('#rule').onchange=$('#bots').onchange=$('#difficulty').onchange=$('#botStyle').onchange=describe
$('#options form').onsubmit=()=>{
 Object.assign(current(),{weather:+$('#weather').value,seats:+$('#seats').value,mode:$('#rule').value,minutes:+$('#minutes').value,bots:+$('#bots').value,level:+$('#difficulty').value,botStyle:+$('#botStyle').value})
 savePrefs();refresh()
}
function parseRoom(raw){
 const m=raw.match(/(?:room=)([A-Z2-9]{7})/i)
 return (m?m[1]:raw).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7)
}
codeField.oninput=()=>{codeField.value=parseRoom(codeField.value);refresh()}
$('#solo').onclick=$('#net').onclick=e=>{
 online=e.currentTarget.id==='net'
 $('#note').textContent=''
 refresh()
}
const invite=new URLSearchParams(location.hash.slice(1)).get('room')||new URLSearchParams(location.search).get('room')
if(invite&&/^[A-Z2-9]{7}$/i.test(invite)){online=true;codeField.value=invite.toUpperCase()}
refresh()
$('#cancel').onclick=()=>leave()
lobby.oncancel=e=>{e.preventDefault();leave()}
addEventListener('pagehide',()=>{if(room||socket)leave()})
lobby.oncancel=e=>{e.preventDefault();leave()}
$('#copy').onclick=async()=>{
 if(!room)return
 const link=new URL(location.href);link.hash='room='+room.code
 try{
  await navigator.clipboard.writeText(location.protocol==='file:'?room.code:link.href)
  $('#copy').textContent='Copied!'
 }catch{$('#copy').textContent='Share the code above'}
}
function startDuelRound(){
 id=0;players=Array.from({length:humanCount()},(_,i)=>i)
 g=game(selected,0,duelRules,players.length)
 g.bikes[0].kind=selectedBike
 for(const [i,guest] of guests)g.bikes[i].kind=guest.bike
 for(const [i] of guests)room.send({g,id:i,players},i)
 countdown=3;lobby.close();begin()
}
function joinMatch(){
 const host=!codeField.value,code=codeField.value||roomCode()
 if(!/^[A-Z2-9]{7}$/.test(code)){$('#note').textContent='Enter a seven-character room code.';return}
 $('#status').textContent=host?'Creating room':'Joining room'
 $('#pin').textContent=code
 $('#copy').hidden=true
 $('#summary').textContent=host?maps[selected].name+' · '+$('#mode').textContent:'The host chooses the map and rules.'
 lobby.showModal()
 guests.clear()
 const receive=(data,seat)=>{
  if(!room)return
  if(host){
   if(Number.isInteger(data?.bike)&&(!playing||!g.time)){
    guests.set(seat,{bike:data.bike&3,input:0,taps:new PowerLatch()})
    $('#status').textContent=(guests.size+1)+' / '+humanCount()+' riders connected'
    if(!playing&&guests.size+1===humanCount())startDuelRound()
   }else if(Number.isInteger(data)&&guests.has(seat)){
    const guest=guests.get(seat)
    if(!countdown)guest.taps.update(data,guest.input)
    guest.input=data&2047
   }
  }else if(data?.g){
   g=data.g;id=data.id??1;players=data.players??[0,1];countdown=3;lobby.close();begin()
  }else if(playing&&data?.bikes){countdown=data.countdown;sync(data)}
 }
 const status=state=>{
  if(state==='waiting'){
   $('#status').textContent='Waiting for a friend'
   $('#copy').hidden=false;$('#copy').textContent=location.protocol==='file:'?'Copy code':'Copy invite link'
  }else if(!host)room.send({bike:selectedBike})
 }
 try{room=openRoom(host,code,receive,status,msg=>leave(msg),host?humanCount():2)}catch{leave('WebRTC unavailable in this browser.')}
}
$('#start').onclick=()=>{
 unlock()
 if(online)return joinMatch()
 id=0;players=[0];g=game(selected,0,soloRules);g.bikes[0].kind=selectedBike;begin()
}
$('#again').onclick=()=>{
 if(!playing||g.time>0)return
 replaying=false
 if(room?.host)startDuelRound()
 else if(!room&&!socket){id=0;players=[0];g=game(selected,0,soloRules);g.bikes[0].kind=selectedBike;begin()}
}
function hostTick(){
 if(countdown>0)countdown=Math.max(0,countdown-step)
 else {
  const inputs={0:localTaps.read(keys)}
  for(const [i,guest] of guests)inputs[i]=guest.taps.read(guest.input)
  tick(g,inputs)
 }
 if(++room.frame%3===0)room.send({time:g.time,trailClock:g.trailClock,zone:g.zone,sudden:g.sudden,winner:g.winner,countdown,slow:g.slow,elim:g.elim,bountyId:g.bountyId,players,cd:g.items.map(v=>v.cd),
  bikes:g.bikes.map(({trail,...b})=>({...b,tails:trail.slice(-2)}))})
}
$('#publicRoom').onclick=()=>{
 unlock()
 $('#start').disabled=true;$('#note').textContent='Connecting…'
 socket=new WebSocket('ws://'+location.host+'/?bike='+selectedBike+'&map='+selected)
 socket.onclose=e=>leave(e.code===4000?'Room full.':'Server unavailable.')
 socket.onmessage=e=>{
 const data=JSON.parse(e.data)
 if(data.g){g=data.g;id=data.id;begin();return}
 sync(data)
 }
}
function sync(data){
 players=data.players
 let reset=!g.cycle&&data.time>g.time
 if(g.cycle)for(const field of ['zone','sudden','winner','trailClock'])g[field]=data[field]
 if(reset&&socket){resetRoundView();running=true;portal("gameplayStart")}
 g.time=data.time;g.slow=data.slow
 if(data.elim!==undefined)g.elim=data.elim
 if(data.bountyId!==undefined)g.bountyId=data.bountyId
 g.items.forEach((v,i)=>v.cd=data.cd[i])
 const life=g.trailLife||7
 data.bikes.forEach((b,i)=>{
 let p=g.bikes[i],t=p.trail
 const tails=b.tails||(b.tail?[b.tail]:[])
 if(!tails.length||reset||p.deaths!==b.deaths)t.length=0
 for(const pt of tails)if(!t.length||pt[2]<t.at(-1)[2])t.push(pt)
 while(t.length&&t[0][2]-(g.trailClock??g.time)>=life-1e-9)t.shift()
 if(!reset&&!b.dead&&Math.hypot(p.x-b.x,p.z-b.z)<6){
 for(let key of ['x','z','a'])b[key]+=(p[key]-b[key])*.55
 }
 Object.assign(p,b)
 })
}
const codes={KeyZ:512,KeyX:1024,KeyE:64,KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,ShiftLeft:4,ShiftRight:4,KeyS:8,ArrowDown:8,Space:16,KeyW:32,ArrowUp:32,ControlLeft:256,ControlRight:256}
const steerTick=steering(),localTaps=new PowerLatch()
let buttons=0,pad={mask:0,steer:0},touchDir=0,sensitivity=1
function press(k,on){
 buttons=on?buttons|k:buttons&~k
 applyKeys()
}
function applyKeys(turn=keys&3){
 const next=buttons|pad.mask|(buttons&3?0:touchDir||pad.steer?turn:0)
 if(next===keys)return
 if(playing&&!countdown)localTaps.update(next,keys)
 keys=next
 if(room&&!room.host)room.send(keys)
 if(socket?.readyState===1)socket.send(String(keys))
}
onkeydown=e=>{
 if(photo.active){photo.key(e);return}
 if(e.code==='KeyO'&&!e.repeat&&playing){startPhoto();return}
 if(e.code==='KeyP'&&playing&&!e.repeat){settingsPanel.open?settingsPanel.close():pause();return}
 if(settingsPanel.open)return
 if(inspecting&&e.code==='Escape')return $('#backBay').click()
 if($('#options').open||lobby.open)return
 if(e.code==='Escape'&&playing){releaseMouse();return}
 if(playing&&!g.time&&e.code==='Enter'&&!$('#again').disabled){$('#again').click();return}
 if(!playing){
 if(e.target.tagName!=='INPUT'&&e.code==='ArrowLeft'){bikeSelect(selectedBike-1);savePrefs()}
 if(e.target.tagName!=='INPUT'&&e.code==='ArrowRight'){bikeSelect(selectedBike+1);savePrefs()}
 return
 }
 if(e.code==='KeyH'&&!e.repeat)$('#hud').classList.toggle('minimal',hideInstruments=!hideInstruments)
 if(e.code==='KeyL'&&!e.repeat)highBeam=!highBeam
 if(e.code==='KeyR'&&g.circuit&&!replaying&&!e.repeat){
  id=0;g=game(selected,0,soloRules);g.bikes[0].kind=selectedBike;begin();return
 }
 if(e.code==='KeyQ')orbit.rear=true
 if(e.code==='KeyC'&&!e.repeat){view=(view+1)%3;requestedZoom=0}
 if(e.code==='KeyM'&&!e.repeat)toggleMap()
 if(e.code==='KeyF'&&!e.repeat){
  if(requestedZoom>.95)requestedZoom=previousZoom
  else{previousZoom=requestedZoom;requestedZoom=1}
 }
 if(e.code==='Equal'||e.code==='NumpadAdd')adjustZoom(.2)
 if(e.code==='Minus'||e.code==='NumpadSubtract')adjustZoom(-.2)
 if(e.ctrlKey&&!(keys&256))press(256,true)
 if(codes[e.code]){e.preventDefault();if(!e.repeat)press(codes[e.code],true)}
}
onkeyup=e=>{if(e.code==='KeyQ')orbit.rear=false;if(codes[e.code])press(codes[e.code],false);if(!e.ctrlKey&&(keys&256))press(256,false)}
onblur=()=>{releaseMouse();pad=padInput(null);touchDir=0;press(2047,false);orbit.reset()}
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.classList.add("active");if(+b.dataset.k<=2){touchDir=+b.dataset.k===1?-1:1;applyKeys(+b.dataset.k)}
 else press(+b.dataset.k,true)}
 b.onlostpointercapture=()=>{b.classList.remove("active");if(+b.dataset.k<=2){if(+b.dataset.k===(touchDir<0?1:2))touchDir=0;applyKeys()}
 else press(+b.dataset.k,false)}
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const settingsPanel=$('#settings')
const prefs={mph:false,tier:-1,master:82,effects:90,music:22,exposure:100,response:100,reduce:matchMedia('(prefers-reduced-motion:reduce)').matches}
try{
 const data=JSON.parse(localStorage.getItem('slipline.blackout'))
 for(const k in prefs)if(typeof data?.[k]===typeof prefs[k])prefs[k]=data[k]
}catch{}
function saveSettings(){
 try{localStorage.setItem('slipline.blackout',JSON.stringify(prefs))}catch{}
}
for(const [k,label] of Object.entries({master:'Master',music:'Music',effects:'Effects',exposure:'Bike light',response:'Touch / stick'})){
 const row=document.createElement('label')
 row.innerHTML=label+'<input type="range" min="'+(k==='response'||k==='exposure'?40:0)+'" max="'+(k==='exposure'?160:100)+'"><output></output>'
 $('#mixers').append(row)
 const slider=row.querySelector('input')
 slider.value=prefs[k]
 slider.oninput=()=>{
  row.lastChild.value=slider.value
  prefs[k]=+slider.value;sensitivity=prefs.response/100
  renderer.toneMappingExposure=prefs.exposure/100
  volume(prefs);saveSettings()
 }
 slider.oninput()
}
for(const k of ['reduce','mph']){
 const input=$('#'+k)
 input.checked=prefs[k]
 input.onchange=()=>{prefs[k]=input.checked;saveSettings()}
}
let running=false,firstMatch=true,paused=false
const photo=photoMode(canvas,(focus,yaw,pitch,distance,lens,roll)=>{
 const a=focus.a+yaw
 const dx=-Math.sin(a)*Math.cos(pitch)*distance,dz=Math.cos(a)*Math.cos(pitch)*distance
 const x=focus.x+dx,z=focus.z+dz,y=height(focus.x,focus.z)+focus.air+1
 camera.position.set(x,Math.max(height(x,z)+.22,y+Math.sin(pitch)*distance),z)
 camera.lookAt(focus.x,y,focus.z);camera.rotateZ(roll*Math.PI/180)
 camera.fov=lens;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 bars.visible=false
 const subject=bikes[focus.id].m
 subject.userData.upper.visible=true
 if(subject.userData.screenMaterial)subject.userData.screenMaterial.visible=true
 props.update(focus.t,camera)
 backdrop.update(camera,Math.atan2(-camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]),focus.t,true,presets[tier][3],focus.b,canvas.height)
 renderer.render(scene,camera);bloom(subject,camera,false)
},()=>{renderer.setPixelRatio(baseScale*pixelScale);last=performance.now();paused=false;portal('resume')})
function startPhoto(){
 if(!playing||!g.time||room||socket||watched().dead)return
 if(settingsPanel.open)settingsPanel.close()
 if(!paused)portal('pause')
 paused=true;releaseMouse();orbit.reset();press(2047,false);localTaps.pending=0;sound(null)
 renderer.setPixelRatio(Math.min(Math.max(baseScale,1),Math.sqrt(2400000/(innerWidth*innerHeight))))
 photo.open(watched(),last)
}
$('#photoStart').onclick=startPhoto
function pause(){
 if(photo.active||settingsPanel.open||room||socket||inspecting||lobby.open||$('#options').open)return
 paused=playing
 $('#photoStart').hidden=!playing||!g.time||!!watched().dead
 if(paused){releaseMouse();localTaps.pending=0;press(2047,false);sound(null);portal('pause')}
 $('#panelTitle').textContent=paused?'Paused':'Settings'
 $('#done').textContent=paused?'Resume':'Done'
 settingsPanel.showModal()
}
settingsPanel.onclose=()=>{
 if(photo.active)return
 if(paused){last=performance.now();paused=false;portal('resume')}
}
$('#config').onclick=pause
function mute(value){
 const muted=toggle(value)
 $('#sound').setAttribute('aria-pressed',String(muted))
 $('#waves').setAttribute('d',muted?'m17 9 6 6m-6 0 6-6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 portal('mute',muted)
}
$('#sound').onclick=()=>{unlock();mute()}
window.Slipline={pause,resume:()=>settingsPanel.close(),mute}
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('#sound')){unlock();cue()}
},true)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){onblur();if(playing&&g.time)pause();sound(null)}
})
function stopMatch(completed){
 if(!running)return
 releaseMouse()
 running=false;portal('gameplayStop')
 if(replaying)return
 track(completed?'match_completed':'match_abandoned',{mode:g.mode})
 if(completed)portal('adOpportunity','round_end')
}
const radar=$('#radar').getContext('2d')
radar.scale(2,2)
function rankBikes(list){
 return [...list].sort((a,b)=>{
  if(g.lives||g.mode==='elim'){
   if(a.out!==b.out)return a.out?1:-1
   if(a.out&&b.out&&a.elimOrder!==b.elimOrder)return b.elimOrder-a.elimOrder
   if(g.lives&&a.deaths!==b.deaths)return a.deaths-b.deaths
  }
  return (b.score-a.score)||(a.deaths-b.deaths)||(a.id-b.id)
 })
}
function riderLabel(b){
 if(b.id===id)return 'You'
 if(room&&players.includes(b.id))return players.length===2?'Rival':'Rider '+(b.id+1)
 if(socket&&players.includes(b.id))return 'Player '+(b.id+1)
 return names[b.id]||'CPU'
}
const slots=powers.map(({name,color,key,bit,path})=>{
 const badge=document.createElement('div'),touch=$('[data-k="'+bit+'"]')
 badge.style.setProperty('--light',color)
 touch.style.setProperty('--light',color)
 badge.innerHTML='<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+path+'"/></svg>'+name+' <small>'+key+'</small>'
 $('#inventory').append(badge)
 return {badge,touch,hint:badge.querySelector('small'),key,name}
})
function updateInventory(p){
 slots.forEach(({badge,touch,hint,key,name},i)=>{
  const armed=!!available(p,i)&&!p.dead
  const active=i===0?p.boost:i===1?!!p.air:!!g.slow
  const remaining=i===0?p.boostCD:i===1?p.hopCD:0
  const wait=remaining>0&&!p.dead?Math.ceil(remaining*10)/10:0
  const label=wait?wait.toFixed(1)+'s':key
  if(hint.textContent!==label)hint.textContent=label
  const button=wait?name+' '+Math.ceil(wait)+'s':name
  if(touch.textContent!==button)touch.textContent=button
  badge.classList.toggle('ready',armed)
  touch.classList.toggle('ready',armed)
  badge.classList.toggle('using',active)
 })
 const bounty=g.mode==='bounty'&&g.bountyId>=0
 $('#power').textContent=g.slow?'ZONED  /  '+g.slow.toFixed(1)+' s':bounty?(g.bountyId===p.id?'YOU ARE BOUNTY (+2 KO)':'Bounty · '+riderLabel(g.bikes[g.bountyId])):p.zoned||p.air||p.dead?'':'Collect a violet beacon for slow motion'
}
function ui(p){
 const seconds=Math.ceil(g.time)
 $('#clock').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 $('#hud').classList.toggle('slow',g.slow>0)
 updateInventory(p)
 const info=$('#cycleInfo')
 info.hidden=!g.cycle||!g.time
 if(g.cycle){
  if(g.sudden&&g.time){
   $('#clock').textContent='SUDDEN DEATH · '+Math.ceil(g.zone*2)+' m'
   if(!p.dead&&!g.slow)$('#power').textContent='Stay inside the red perimeter'
  }
  info.classList.toggle('exposed',!p.shield)
  info.textContent='Trail '+g.trailLife+'s · '+(p.out?'OUT':p.dead?'Respawn '+p.dead.toFixed(1)+'s':p.shield?'Shield '+(Math.ceil(p.shield*10)/10).toFixed(1)+'s':'Shield off')
 }
 const livesLeft=g.cycle&&p.out?0:g.sudden?1:Math.max(0,g.lives-p.deaths)
 $('#stats').textContent=p.score+' KOs · '+(g.lives?livesLeft+(livesLeft===1?' life':' lives'):g.mode==='elim'?'Elim '+Math.ceil(g.elim)+'s':(socket?players.length+' online':(room?'1v1 · ':'')+g.bots+' CPU'))
 const gear=$('#gear')
 gear.textContent=p.dead?'':((p.manual>0?'M':'G')+(p.gear||1)+' · '+Math.round((p.rev||0)*[11900,13200,9200,10600][p.kind]/100)*100+' RPM'+(p.tc>.2?' · TC':p.wet>.45?' · WET':''))
 $('#tach').style.setProperty('--empty',(100-Math.round((p.rev||0)*100))+'%')
 gear.style.color=p.tc>.2?'#ffbb4e':p.rev>.92?'#ff6752':'var(--cyan)'
 $('#unit').textContent=prefs.mph?'MPH':'KM/H'
 $('b').textContent=Math.round(p.dead?0:p.v*(prefs.mph?2.236936:3.6))
 $('#charge').style.width=(p.dead?0:p.boost?p.energy:1-p.boostCD/refreshSeconds)*100+'%';$('#charge').style.background=itemColors[0]
 $('#fuel').textContent=p.boost?'BOOST '+(p.energy*(g.cycle?.boostDuration??3)).toFixed(1)+'s':''
 $('#jump').textContent=g.cycle&&p.air?'HOP':p.brake?'SLOW':p.drift?(p.driftCharge>=.45?'DRIFT FIRE!':'DRIFT'):p.air?'HOP':''
 const look=$('#look')
 look.hidden=!(replaying||orbit.rear||orbit.pointer!==null)||!!p.dead
 if(!look.hidden)look.textContent=locked()?'FREE LOOK · ESC TO RELEASE':replaying?'REPLAY':orbit.rear?'REAR VIEW':'FREE LOOK'
 $('#fppTip').hidden=!g.time||performance.now()>=tipUntil
 if(!g.time)setMapSize(false)
 $('#hud').classList.toggle('finished',!g.time)
 $('#finish').hidden=!!g.time
 if(!g.time){
 const ranked=rankBikes(g.bikes)
 const best=ranked[0]
 const win=g.cycle?g.winner===p.id:best.id===p.id||(best.score===p.score&&best.deaths===p.deaths&&best.out===p.out)
 const rank=1+ranked.indexOf(p)
 $('#message').innerHTML=(win?'VICTORY':'ROUND OVER')+'<small>Rank '+rank+' / '+ranked.length+'　·　'+p.score+' KOs　·　'+p.deaths+' crashes</small>'
 if(g.cycle){
  const winner=g.bikes[g.winner]
  $('#message').innerHTML=(win?'VICTORY':riderLabel(winner)+' WINS')+'<small>'+(p.reason?p.reason+' · ':'')+'Rank '+rank+' / '+ranked.length+' · '+p.score+' KOs</small>'
 }
 const rows=ranked.slice(0,4)
 if(!rows.includes(p))rows[3]=p
 const key=rows.map(b=>b.id+':'+b.score+':'+b.deaths).join('|')
 if(key!==lastBoard){
  lastBoard=key
  $('#board').innerHTML=rows.map((b,i)=>{
   const pos=1+ranked.indexOf(b)
   const tag=g.cycle&&b.out?'OUT':g.cycle&&g.sudden?'1♥':g.lives?(Math.max(0,g.lives-b.deaths)+'♥'):b.out?'OUT':(b.score+' KO')
   return '<div class="row'+(b.id===id?' me':'')+'"><span><i class="dot" style="background:'+bikes[b.id].col+'"></i>'+pos+'. '+riderLabel(b)+'</span><span>'+tag+' · '+b.deaths+'✕</span></div>'
  }).join('')
 }
 if(room){
  $('#again').disabled=!room.host
  $('#again').textContent=room.host?'Rematch ('+Math.max(1,Math.ceil(6-wait))+'s)':'Host rematch…'
 }else if(socket){
  $('#again').disabled=true
  $('#again').textContent='Next round…'
 }else{
  $('#again').disabled=false
  $('#again').textContent='Rematch'
 }
 }else{
 $('#message').textContent=countdown>0?Math.ceil(countdown):p.out?(g.cycle?p.reason+' · ':'')+'OUT · Watching '+riderLabel(watched()):p.dead?p.reason:performance.now()<until?notify:''
 }
 if(g.circuit)circuit.hud(g,p,$,riderLabel)
 radar.fillStyle='#0b0927';radar.fillRect(0,0,280,280);radar.strokeStyle='#a558bc';radar.strokeRect(1,1,278,278)
 radar.save();radar.translate(140,140);radar.scale(.31,.31)
 if(g.sudden){
  radar.strokeStyle='#ff5040';radar.lineWidth=8;radar.strokeRect(-g.zone,-g.zone,2*g.zone,2*g.zone)
 }
 radar.fillStyle='#b15487'
 for(let [x,z,w,h] of maps[selected].blocks)radar.fillRect(x-w/2,z-h/2,w,h)
 if(g.circuit)circuit.radar(radar,p)
 for(let v of g.items)if(!v.cd){radar.fillStyle=itemColors[v.type];radar.fillRect(v.x-6,v.z-6,12,12)}
 for(let b of g.bikes){
 if(b.dead)continue
 radar.strokeStyle=bikes[b.id].col;radar.lineWidth=5;radar.beginPath()
 for(let [x,z] of b.trail)radar.lineTo(x,z)
 radar.stroke()
 if(g.cycle&&b.shield){radar.strokeStyle='#95ffef';radar.beginPath();radar.arc(b.x,b.z,20,0,Math.PI*2);radar.stroke()}
 radar.fillStyle=bikes[b.id].col;radar.fillRect(b.x-10,b.z-10,20,20)
 if(g.mode==='bounty'&&b.id===g.bountyId){radar.strokeStyle='#ffd84d';radar.lineWidth=4;radar.strokeRect(b.x-18,b.z-18,36,36)}
 }
 radar.translate(p.x,p.z);radar.rotate(p.a);radar.beginPath();radar.moveTo(0,-40);radar.lineTo(-24,24);radar.lineTo(24,24);radar.fillStyle='white';radar.fill();radar.restore()
}
function watched(){return g.bikes[id].out?g.bikes.find(b=>!b.dead)||g.bikes[id]:g.bikes[id]}
// Select the closest opposing trail and share its reflected light across the
// material shaders. Only one local light is needed even with ten riders.
const reflectedColor=new T.Color()
function lightFromTrail(p,dt){
 const uniforms=floorMat.uniforms,life=g.trailLife||7
 let near=12*12
 reflectedColor.set(0)
 for(const b of g.bikes){
 if(b===p)continue
 for(let i=0;i<b.trail.length;i++){
 const [x,z,time]=b.trail[i]
 const d=(x-p.x)**2+(z-p.z)**2
 if(d>=near)continue
 near=d
 reflectedColor.set(bikes[b.id].col).multiplyScalar((1-Math.sqrt(d)/12)*Math.min(1,life-(time-(g.trailClock??g.time))))
 uniforms.spillPosition.value.set(x,height(x,z)+.84,z)
 }
 }
 uniforms.spill.value.lerp(reflectedColor,1-Math.exp(-dt*20))
}
const visibleTrail=[],trailTip=[0,0,0,0]
// Aim nearer the rider in the default chase so the rear tire clears the lower HUD.
const chaseAim=4
let last=0,frame=0,previousPick=0,previousScore=0
function render(t){
 if(!playing&&!inspecting&&t-last<30)return
 if(photo.active){photo.draw();return}
 if(paused||document.hidden&&!socket&&!room){last=t;return}
 if(inspecting&&studioDraw&&!$('#studio').hidden){
  try{studioDraw(selectedBike,t,prefs.reduce,prefs.exposure/100);return}catch{track('loading_failure',{stage:'studio_draw'});studioDraw=null;$('#studio').hidden=true}
 }
 let dt=Math.min(.12,(t-last)/1000);last=t;quality(dt)
 if(!playing)sound(null)
 if(playing){
 try{pad=padInput(navigator.getGamepads?.()?.[0],sensitivity)}catch{pad=padInput(null)}
 acc+=dt
 while(acc>=step){
 applyKeys(steerTick(touchDir?touchDir*Math.min(1,sensitivity):pad.steer))
 for(const b of g.bikes)savePose(b)
 Object.assign(prior,rig)
 if(room?.host)hostTick()
 else if(!socket&&!room){
  if(g.time){
   if(!replaying){
    if(cursor===tape.inputs.length){
     const larger=new Uint16Array(cursor*2);larger.set(tape.inputs);tape.inputs=larger
    }
    tape.inputs[cursor]=localTaps.read(keys)
   }
   tick(g,{0:tape.inputs[cursor++]})
   if(g.circuit)circuit.tick(g,replaying)
  }
 }
 else if(!countdown&&g.time)for(let b of g.bikes)if(!b.dead)move(b,b.id===id?keys:b.keys||0,step*(g.slow?(g.cycle?.slowScale??.5):1),g.cycle)
 const subject=watched()
 follow(rig,subject,step*(g.slow?(g.cycle?.slowScale??.5):1),view,height,g.slow)
 if(rig.id!==prior.id||Math.hypot(rig.x-prior.x,rig.z-prior.z)>15)Object.assign(prior,rig)
 acc-=step
 }
 if(!g.time)stopMatch(true)
 if(!g.time&&room?.host){wait+=dt;if(wait>6)startDuelRound()}
 const alpha=acc/step
 if(g.circuit)circuit.draw(g,alpha)
 for(const k of rigKeys)drawRig[k]=prior[k]+(rig[k]-prior[k])*alpha
 let p=watched(),me=g.bikes[id]
 const pose=blendPose(p,alpha)
 zoom+=(requestedZoom-zoom)*(1-Math.exp(-dt*10))
 first=zoom>.935&&!p.dead
 lightFromTrail(p,dt)
 const nearest=g.bikes.filter(b=>b!==p&&!b.dead).sort((a,b)=>((a.x-p.x)**2+(a.z-p.z)**2)-((b.x-p.x)**2+(b.z-p.z)**2))
 if(countdown>0&&beep!==Math.ceil(countdown)){beep=Math.ceil(countdown);cue(2)}
 if(!countdown&&beep>0){beep=0;cue(1)}
 sound(p,g.slow,g.time,first,nearest[0],angle,!g.time&&(g.circuit?g.winner===id:rankBikes(g.bikes)[0]===me),maps[selected].world)
 floorMat.uniforms.rivals.value.forEach((u,i)=>{
 const b=nearest[i]
 if(b)u.set(b.x,b.z,Math.sin(b.a),-Math.cos(b.a))
 else u.set(0,0,0,0)
 })
 floorMat.uniforms.team.value.set(bikes[p.id].col).convertLinearToSRGB()
 if(me.pick>previousPick||me.score>previousScore){
 notify=me.score>previousScore?(me.score-previousScore>=2?'+2 BOUNTY KO':'+1 KO'):powers[me.reward].name.toUpperCase()+' READY'
 until=t+950
 }
 if(until>t&&notify.endsWith(' READY')&&(me.dead||!available(me,me.reward)||(me.reward===0&&me.boost)))until=0
 previousPick=me.pick||0;previousScore=me.score
 fx.update(dt)
 floorMat.uniforms.zone.value=g.zone||0
 floorMat.uniforms.highBeam.value=highBeam?1:0
 floorMat.uniforms.lamp.value.set(pose.x,pose.z,p.dead?0:Math.sin(pose.a),p.dead?0:-Math.cos(pose.a))
 floorMat.uniforms.blast.value.z*=Math.exp(-dt*5)
 for(let b of g.bikes){
 loadBike(b)
 let {m,trail,jet,far}=bikes[b.id]
 if(b.dead&&!bikes[b.id].dead){
 let dist=Math.hypot(b.x-p.x,b.z-p.z)
 if(dist<170)fx.explode(b.x,height(b.x,b.z)+b.air,b.z,bikes[b.id].col,dist,b.a)
 if(dist<18){
 shake=.33/(1+dist)
 floorMat.uniforms.blast.value.set(b.x,b.z,3)
 }
 }
 bikes[b.id].dead=!!b.dead
 const distant=(p.x-b.x)**2+(p.z-b.z)**2>(pixelScale*presets[tier][2])**2
 m.visible=!b.dead&&!distant
 far.visible=!b.dead&&distant
 jet.visible=b.boost||!!b.drift;jet.scale.x=(b.boost?2.6:1.9)+Math.sin(t*.05)*.3
 jet.material.color.set(b.drift?0xff6a14:bikes[b.id].col)
 const v=blendPose(b,alpha)
 const ring=bikes[b.id].ring
 ring.visible=!!(g.cycle&&b.shield&&!b.dead)
 if(ring.visible){
  ring.position.set(v.x,height(v.x,v.z)+.24+v.air,v.z)
  ring.material.opacity=.78+.21*Math.cos(t*.012)
 }
 bikes[b.id].brakeLight.material.opacity=v.pressure*2.1
 if(m.userData.screenMaterial)m.userData.screenMaterial.visible=!(first&&b===p)
 m.userData.upper.visible=!(first&&b===p)
 if(m.visible)m.userData.pose(v.roll/.8,b.boost,t,b.v*dt*(g.slow?(g.cycle?.slowScale??.5):1),v.pressure,v.compression,b.turn)
 const dx=Math.sin(v.a),dz=-Math.cos(v.a)
 if(m.visible&&(p===b||(p.x-v.x)**2+(p.z-v.z)**2<30*30))
 sparks.emit(v,b,dx,dz,height,dt*(g.slow?(g.cycle?.slowScale??.5):1),pixelScale*presets[tier][3]*(p===b?1:.58),maps[selected].world)
 const front=height(v.x+dx,v.z+dz),rear=height(v.x-dx,v.z-dz)
 const slope=Math.atan((front-rear)*.5)
 const lift=.16*Math.abs(Math.sin(v.roll))
 m.position.set(v.x,(front+rear)*.5+.025+lift+v.air-.056*v.compression,v.z)
 m.rotation.set(v.roll,Math.PI/2-v.a,slope*Math.exp(-v.air*2)+v.pitch+v.vy*.012-.046*v.compression,'YZX')
 if(far.visible){far.position.copy(m.position);far.quaternion.copy(m.quaternion)}
 // End the visible wall at the interpolated rear axle. Preserve simulation
 // samples for collisions, radar and the next frame.
 const path=b.trail
 visibleTrail.length=0
 if(path.length){
 const offset=g.cycle?.rearOffset??1.04,tx=v.x-dx*offset,tz=v.z-dz*offset
 let end=path.length
 while(end&&(path[end-1][0]-tx)*dx+(path[end-1][1]-tz)*dz>0)end--
 for(let i=Math.max(0,end-trailCapacity+1);i<end;i++)visibleTrail.push(path[i])
 trailTip[0]=tx;trailTip[1]=tz;trailTip[2]=g.trailClock??g.time;trailTip[3]=b.boost?1:0
 visibleTrail.push(trailTip)
 }
 trail.draw(visibleTrail,g.trailClock??g.time,g.trailLife||7);bikes[b.id].strip.draw(visibleTrail,g.trailClock??g.time,g.trailLife||7)
 }
 sparks.update(dt*(g.slow?(g.cycle?.slowScale??.5):1))
 $("#speed").hidden=first&&Math.abs(orbit.yaw)<.7
 const rush=$('#rush')
 rush.hidden=prefs.reduce||!!p.dead||p.v<45
 if(!rush.hidden)rush.style.opacity=String(Math.min(.78,(p.v-45)/32))
 const crash=p.dead?Math.min(1,(1.6-p.dead)*2):0
 $("#hud").classList.toggle('crashed',!!p.dead)
 const r=drawRig
 if((pad.lookX||pad.lookY)&&!locked()){
  if(orbit.pointer===null)orbit.start('stick',0,0,first?pose.a:r.heading)
  if(orbit.pointer==='stick')orbit.move('stick',orbit.lastX+pad.lookX*dt*440,orbit.lastY+pad.lookY*dt*210,1000,600,true,first)
 }else if(orbit.pointer==='stick')orbit.release('stick')
 orbit.update(first?pose.a:r.heading,dt)
 bars.visible=first
 if(first){
  const model=bikes[p.id].m
  bars.position.copy(model.position);bars.quaternion.copy(model.quaternion)
  bars.update(p,bikes[p.id].col,prefs.mph)
  const classic=p.kind===2
  eye.set(classic?-.19:.035,classic?1.81:1.62,0).applyQuaternion(model.quaternion).add(model.position)
  camera.position.copy(eye)
  angle=pose.a+orbit.yaw
  const pitch=-.135+orbit.pitch+model.rotation.z*.78
  camera.rotation.set(pitch,-angle,-pose.roll*(prefs.reduce?.1:.66)*Math.cos(orbit.yaw),'YXZ')
  camera.fov=74+(r.fov-54)*(prefs.reduce?.12:.55)
  shake*=Math.exp(-dt*6)
 }else{
 const wide=p.dead?0:Math.max(0,-zoom),close=p.dead?0:Math.max(0,zoom)

 angle=r.heading+crash*.46+orbit.yaw+(replaying&&!prefs.reduce?.68*Math.sin(cursor/185)*(1-orbit.mix):0)
 const x=Math.sin(angle),z=-Math.cos(angle)
 const free=orbit.mix
 const px=r.x+(pose.x-r.x)*free,pz=r.z+(pose.z-r.z)*free
 const distance=r.back+wide*12-close*(r.back-3.85)
 const back=distance*Math.cos(orbit.pitch)
 const clearance=orbit.avoid(px,pz,-x*back,-z*back,cameraBoxes,dt)
 const cx=px-x*back*clearance,cz=pz-z*back*clearance
 const cy=Math.max(r.base+r.lift+wide*6-close*(r.lift-1.86)+distance*Math.sin(orbit.pitch),height(cx,cz)+1.28)
 camera.position.set(cx,cy,cz)
 const aim=clearance*(1-free)
 const aheadDistance=view===0?chaseAim:11
 const offset=r.offset*(back+aheadDistance)/(back+11)
 camera.lookAt(px+(x*aheadDistance-z*offset)*aim,r.aim+.92-.37*aim,pz+(z*aheadDistance+x*offset)*aim)
 shake*=Math.exp(-dt*6)
 if(prefs.reduce)shake=0
 camera.rotateZ(-(prefs.reduce?.18:1)*r.bank*(1-free)+shake*(Math.random()-.5)*.25)
 camera.position.y+=shake*(Math.random()-.5)
 camera.fov=(prefs.reduce?56+(r.fov-56)*.22:r.fov)+wide*21+close*9
 }
 camera.updateProjectionMatrix()
 if(frame++%2===0||!g.time)ui(me)
 }else{
 streak.material.uniforms.time.value=t*.001
 if(inspecting&&drag===null&&!prefs.reduce)garageYaw+=dt*.19
 hero.rotation.y=garageYaw
 garageBike.userData.pose(0,false,t)
 floorMat.uniforms.heroAxis.value.set(Math.cos(garageYaw),Math.sin(garageYaw),canvas.width)
 streak.visible=Math.cos(garageYaw)>.8
 
 }
 if(playing)props.update(t,camera)
 camera.updateMatrixWorld()
 backdrop.update(camera,playing?Math.atan2(-camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]):0,t,playing,presets[tier][3],playing?watched():null,canvas.height)
 renderer.render(scene,camera)
 if(!first&&(!playing||tier>0&&pixelScale>.65))bloom(playing?bikes[watched().id].m:garageBike,camera,!playing)
}
const deviceTier=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=2?0:matchMedia('(pointer:coarse)').matches?1:2
if(![-1,0,1,2,3].includes(prefs.tier))prefs.tier=-1
$('#tier').value=prefs.tier
$('#tier').onchange=()=>{
 prefs.tier=+$('#tier').value;saveSettings()
 applyTier(prefs.tier<0?deviceTier:prefs.tier)
 track('quality_selected',{tier:prefs.tier})
}
track('device_category',{tier:deviceTier})
applyTier(prefs.tier<0?deviceTier:prefs.tier)
choose(selected);bikeSelect(selectedBike);display(false);renderer.setAnimationLoop(render)

portal('loadingComplete');track('game_loaded')
