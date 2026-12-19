import {blocked} from './maps.js'
import {ride} from './handling.js'
import {carryCooldowns} from './powers.js'

// Rounded perimeter clears the obstacle layouts on all twelve arenas.
export const course=[
 [-375,-190],[-363,-330],[-313,-375],[0,-375],
 [190,-375],[330,-363],[375,-313],[375,0],
 [375,190],[363,330],[313,375],[0,375],
 [-190,375],[-330,363],[-375,313],[-375,0]
]
export const gateRadius=32
export function gateHeading(i){
 const [x,z]=course[i%course.length],next=course[(i+1)%course.length]
 return Math.atan2(next[0]-x,z-next[1])
}
export function beginCircuit(g){
 g.circuit=true;g.items=[];g.elapsed=0;g.winner=null
 g.bikes.forEach((b,i)=>{
  b.x=-375+((i%3)-1)*8;b.z=16*Math.floor(i/3);b.a=0
  b.gate=0;b.v=18;b.split=0
 })
}
function navigate(b,level){
 const [cx,cz]=course[b.gate],line=(b.id-2.5)*3.4
 const x=cx+line*Math.cos(gateHeading(b.gate)),z=cz+line*Math.sin(gateHeading(b.gate))
 const heading=Math.atan2(x-b.x,b.z-z)
 const d=Math.atan2(Math.sin(heading-b.a),Math.cos(heading-b.a))
 const bend=Math.abs(Math.sin(gateHeading(b.gate)-heading))
 const steering=d-b.yaw*.28+b.slip*.6
 const distance=Math.hypot(x-b.x,z-b.z)
 const limit=distance<100-6*level+3*b.id&&bend>.38?20+level*2-b.id*.47:Math.abs(d)>.45?27:40+level*2-b.id*.85
 return (Math.abs(steering)<.032?0:steering>0?2:1)|
  (b.v>limit+2?8:b.v<limit?32:0)|(distance>230-level*24+b.id*5&&Math.abs(d)<.08&&b.energy===1?4:0)
}
function recover(g,b,spawn){
 const last=(b.gate+course.length-1)%course.length
 const [x,z]=course[last]
 const next=spawn(b.id,0,b.deaths,g.map)
 Object.assign(b,next,carryCooldowns(b),{x,z,a:gateHeading(last),v:16})
}
export function orderCircuit(b){
 if(b.gate>=course.length)return Infinity
 const [x,z]=course[b.gate]
 return b.gate*1500-Math.hypot(x-b.x,z-b.z)
}
export function circuitTick(g,inputs,step,spawn){
 g.elapsed++
 g.time=Math.max(0,g.duration-g.elapsed/60)
 let first=Infinity
 for(const b of g.bikes){
  if(b.dead){
   b.dead-=step
   if(b.dead<1e-8)recover(g,b,spawn)
   continue
  }
  b.keys=inputs[b.id]??navigate(b,g.level)
  ride(b,b.keys,step)
  if(Math.max(Math.abs(b.x),Math.abs(b.z))>=450||blocked(g.map,b.x,b.z)){
   b.deaths++;b.dead=1.6;b.reason='OFF COURSE · RECOVERING';b.trail=[];b.boost=false
   continue
  }
  if(g.elapsed%3===0)b.trail.push([b.x,b.z,g.time,+b.boost])
  if(b.trail.length>40)b.trail.shift()
  const [x,z]=course[b.gate]
  const distance=Math.hypot(x-b.x,z-b.z)
  if(distance<=gateRadius){
   b.gate++;b.split=g.elapsed
   if(b.gate===course.length&&distance<first){g.winner=b.id;first=distance}
  }
 }
 if(g.winner!==null)g.time=0
}
export function lapTime(ticks){
 const centis=Math.round(ticks*100/60)
 return Math.floor(centis/6000)+':'+String(Math.floor(centis/100)%60).padStart(2,'0')+'.'+String(centis%100).padStart(2,'0')
}
