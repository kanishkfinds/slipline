import {ease} from './handling.js'
const short=a=>Math.atan2(Math.sin(a),Math.cos(a))
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// World-space drag lets the bike turn underneath a stationary camera.
// On release, blend back via the shortest arc, even after multiple spins.
export class Orbit {
 constructor(){this.reset()}
 reset(){
  this.pointer=null
  this.rear=false
  this.yaw=this.pitch=this.goal=this.tilt=this.mix=this.delay=0
  this.clearance=1
 }
 start(id,x,y,heading){
  if(this.pointer!==null)return
  this.pointer=id
  this.lastX=x;this.lastY=y
  this.goal=heading+this.yaw;this.tilt=this.pitch
 }
 // Helmet mouse look follows the cursor. Preserve the existing stick and touch axes.
 move(id,x,y,w,h,mouse=false,first=false){
  if(this.pointer!==id)return
  const dx=x-this.lastX,dy=y-this.lastY
  const stick=id==='stick'
  this.goal+=(stick&&first?-dx:dx)*Math.PI*2/(w*.78)
  this.tilt=clamp(this.tilt+(mouse&&(!first||stick)?dy:-dy)*2/h,-.22,.83)
  this.lastX=x;this.lastY=y
 }
 release(id){
  if(this.pointer!==id)return
  this.pointer=null;this.delay=.32
 }
 update(heading,dt){
  this.delay=Math.max(0,this.delay-dt)
  const held=this.pointer!==null
  const active=held||this.rear||this.delay>0
  const target=held?this.goal-heading:this.rear?Math.PI:active?this.yaw:0
  const k=ease(held?20:this.rear?13:5,dt)
  this.yaw=short(this.yaw+short(target-this.yaw)*k)
  this.pitch+=((held?this.tilt:active&&!this.rear?this.pitch:0)-this.pitch)*k
  this.mix+=((active?1:0)-this.mix)*k
 }
 // Shorten the boom immediately at walls, then ease out into open space.
 avoid(x,z,dx,dz,boxes,dt){
  let limit=1
  for(const [cx,cz,w,h] of boxes){
   const u=cx-x,v=cz-z,a=w*.5+.38,b=h*.5+.38
   if(Math.abs(u)>a+Math.abs(dx)||Math.abs(v)>b+Math.abs(dz))continue
   const x1=(u-a)/(dx||1e-8),x2=(u+a)/(dx||1e-8)
   const z1=(v-b)/(dz||1e-8),z2=(v+b)/(dz||1e-8)
   const hit=Math.max(0,Math.min(x1,x2),Math.min(z1,z2))
   if(hit<=Math.min(Math.max(x1,x2),Math.max(z1,z2)))limit=Math.min(limit,hit)
  }
  this.clearance=Math.min(limit,this.clearance+(1-this.clearance)*ease(7,dt))
  return this.clearance
 }
}
