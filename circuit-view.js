import * as T from 'three'
import {course,gateRadius,gateHeading,lapTime,orderCircuit} from './circuit.js'
import {distantRacer} from './model.js'
import {cue} from './audio.js'

// Personal laps are sampled at 10 Hz and never enter the collision system.
export function circuitView(root,height){
 const group=new T.Group()
 root.add(group)
 const ghost=distantRacer('#bbfaff')
 for(const mesh of ghost.children)Object.assign(mesh.material,{color:new T.Color('#9fefff'),transparent:true,depthWrite:false,opacity:.38})
 group.add(ghost)
 const posts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),80)
 posts.frustumCulled=false
 group.add(posts)
 const obj=new T.Object3D(),color=new T.Color()
 let key,best,samples,gate,record,saveFailed
 function paint(current){
  let n=0
  for(let i=0;i<course.length;i++){
   const [x,z]=course[i],a=gateHeading(i),prev=gateHeading((i+course.length-1)%course.length)
   const mid=prev+Math.atan2(Math.sin(a-prev),Math.cos(a-prev))*.5
   const c=Math.cos(mid),s=Math.sin(mid),high=height(x,z)+10
   const active=i===current
   color.set(active?'#ffff75':i<current?'#536886':'#32e8ff')
   obj.rotation.y=-mid
   for(const side of [-1,1]){
    const px=x+c*gateRadius*side,pz=z+s*gateRadius*side
    const base=height(px,pz)
    obj.position.set(px,(base+high)/2,pz)
    obj.scale.set(.66,Math.max(1,high-base),.66)
    obj.updateMatrix();posts.setMatrixAt(n,obj.matrix);posts.setColorAt(n++,color)
   }
   obj.position.set(x,high,z);obj.scale.set(2*gateRadius+.65,active?1.15:.38,.62)
   obj.updateMatrix();posts.setMatrixAt(n,obj.matrix);posts.setColorAt(n++,color)
   if(active){
    // A floating chevron marks the centre of the next gate.
    for(const side of [-1,1]){
     obj.rotation.set(0,-mid,side*.64,'YXZ')
     obj.position.set(x+1.5*c*side,high-3,z+1.5*s*side)
     obj.scale.set(4.1,.74,.5);obj.updateMatrix()
     posts.setMatrixAt(n,obj.matrix);posts.setColorAt(n++,color)
    }
    obj.rotation.z=0
   }
  }
  posts.count=n;posts.instanceMatrix.needsUpdate=posts.instanceColor.needsUpdate=true
 }
 function sample(b){return b.dead?null:[+b.x.toFixed(2),+b.z.toFixed(2),+b.a.toFixed(3),+b.roll.toFixed(3),+b.air.toFixed(2)]}
 function begin(g){
  group.visible=!!g.circuit
  if(!group.visible)return
  key='slipline.lap.v1.'+g.map+'.'+g.weather
  best=null;record=false;saveFailed=false;gate=0;ghost.visible=false
  if(g.mode==='trial')try{
   const data=JSON.parse(localStorage.getItem(key))
   if(data?.ticks>0&&Array.isArray(data.frames))best=data
  }catch{}
  samples=[sample(g.bikes[0])]
  paint(0)
 }
 function tick(g,replay){
  const p=g.bikes[0]
  if(p.gate!==gate){gate=p.gate;paint(gate);cue(1)}
  if(g.mode!=='trial'||replay)return
  if(g.elapsed%6===0)samples.push(sample(p))
  if(g.winner===0&&(!best||g.elapsed<best.ticks)){
   record=true
   try{localStorage.setItem(key,JSON.stringify({ticks:g.elapsed,frames:samples}))}catch{saveFailed=true}
  }
 }
 function draw(g,alpha){
  ghost.visible=false
  if(!best||!g.time)return
  const t=(g.elapsed+alpha)/6,i=Math.floor(t),a=best.frames[i],b=best.frames[i+1]
  if(!a||!b||Math.hypot(a[0]-b[0],a[1]-b[1])>12)return
  const mix=k=>a[k]+(b[k]-a[k])*(t-i)
  const x=mix(0),z=mix(1)
  ghost.position.set(x,height(x,z)+mix(4),z)
  ghost.rotation.set(mix(3),Math.PI/2-mix(2),0,'YZX')
  ghost.visible=true
 }
 function hud(g,p,$,label){
  const order=[...g.bikes].sort((a,b)=>a.id===g.winner?-1:b.id===g.winner?1:orderCircuit(b)-orderCircuit(a))
  const left=course.length-p.gate
  $('#stats').textContent=(g.mode==='race'?'P'+(order.indexOf(p)+1)+' / '+order.length:best?'Best '+lapTime(best.ticks):'Time trial')+' · '+p.gate+' / 16'
  if(g.time){
   const [x,z]=course[p.gate]
   $('#clock').textContent=lapTime(g.elapsed)
   const dir=Math.atan2(x-p.x,p.z-z)-p.a
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(dir*4/Math.PI)%8+8)%8]
   $('#power').textContent=arrow+'  '+(left===1?'Finish':'Gate '+(p.gate+1))+' · '+Math.round(Math.hypot(x-p.x,z-p.z))+' m'
  }else{
   const title=g.winner===null?'TIME UP':g.winner===0?record?'PERSONAL BEST':'FINISH':label(order[0])+' WINS'
   $('#message').innerHTML=title+'<small>'+lapTime(g.elapsed)+' · '+p.gate+' / 16 gates</small>'
   $('#board').textContent=saveFailed?'Ghost storage unavailable':g.mode==='trial'?(record?'Ghost saved locally':best?'Best '+lapTime(best.ticks):'Complete the lap to save a ghost'):order.map((b,i)=>(i+1)+'. '+label(b)).join('  ·  ')
  }
 }
 function radar(ctx,p){
  ctx.beginPath()
  for(const [x,z] of course)ctx.lineTo(x,z)
  ctx.closePath();ctx.strokeStyle='#abdcff';ctx.lineWidth=5;ctx.stroke()
  if(course[p.gate]){
   const [x,z]=course[p.gate]
   ctx.fillStyle='#fff557';ctx.fillRect(x-24,z-24,48,48)
  }
 }
 return {begin,tick,draw,hud,radar}
}
