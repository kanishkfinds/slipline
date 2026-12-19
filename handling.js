import {ground} from './maps.js'
// Fixed-step arcade dynamics. Bank loads the tires before the heading changes.
export const ease=(rate,dt)=>1-Math.exp(-rate*dt)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const gravity=17.5
// Shared speed targets in km/h and rates in m/s².
export const driveRules=Object.freeze({
 minSpeed:22, cruiseSpeed:40, speed:150, boostSpeed:220,
 acceleration:12, braking:14, coast:6.5, boostAcceleration:40
})
const previousMass=1.25
const mass=previousMass*1.25
export const brakeDeceleration=driveRules.braking
export function ride(p,k,dt,c=null){
 const braking=!!(k&8),grounded=p.air===0
 const steer=Number(!!(k&2))-Number(!!(k&1))
 const driftKey=!!(k&256)
 p.driftDir??=0;p.driftCharge??=0
 if(driftKey&&!braking&&p.v>14){
  if(!p.driftDir&&steer)p.driftDir=steer
  if(p.driftDir&&grounded){
   p.driftCharge=Math.min(1,p.driftCharge+dt*(.65+.35*(steer===p.driftDir?1:0)))
  }
 }else{
  p.driftDir=0;p.driftCharge=0
 }
 const drifting=!!p.driftDir&&grounded
 p.drift=drifting?p.driftDir:0
 const effTurn=drifting?p.driftDir*(.58+.44*(steer*p.driftDir)):steer
 const counter=effTurn*p.yaw<0
 p.turn+=(effTurn-p.turn)*ease(!effTurn?7:counter?17:11,dt)
 p.brake=braking?p.brake+dt:0
 p.pressure+=((braking?1:0)-p.pressure)*ease(braking?15:22,dt)
 // A pickup arms one press. Holding a key across a pickup cannot spend it.
 const pressed=k&~p.held
 p.held=k
 if(c){
  if((pressed&4)&&p.energy===1&&!p.boost)p.boostLeft=c.boostDuration
  p.boost=p.boostLeft>0
  if(p.boost){
   p.boostLeft=Math.max(0,p.boostLeft-dt)
   if(p.boostLeft<1e-9)p.boostLeft=0
   p.energy=p.boostLeft/c.boostDuration
  }
 }else{
  if(braking&&p.boost)p.energy=0
  p.boost=!braking&&p.energy>0&&(p.boost||!!(pressed&4))
  if(p.boost){
   p.energy=Math.max(0,p.energy-dt/3)
   if(p.energy<1e-8)p.energy=0
  }
 }
 const v=p.v
 const base=ground(p.map,p.x,p.z)
 const drive=c??driveRules
 const target=(braking?drive.minSpeed:p.boost?drive.boostSpeed:k&32?drive.speed:drive.cruiseSpeed)/3.6
 const rate=braking?drive.braking:p.boost?drive.boostAcceleration:v>target?drive.coast:drive.acceleration
 const cap=(p.boost?drive.boostSpeed:drive.speed)/3.6
 p.v=clamp(v+clamp(target-v,-rate*dt,rate*dt),drive.minSpeed/3.6,cap)
 const accel=(p.v-v)/dt
 // Steer into a bank, then build cornering force as the tires load up.
 // A quick tap moves the rider without snapping the bike around.
 // Braking tightens a bend as weight moves forward. At boost speeds
 // preserve a wider line so a correction cannot pivot the bike in place.
 const corner=drifting?1.32:1+.17*p.pressure*clamp((p.v-10)/15,0,1)
 const limit=c?c.yaw/(1+(p.v/c.cornerSpeed)**2):Math.min(p.v*.32,corner*2.62/(1+(p.v/36)**1.85))
 const fullBank=Math.atan(limit*p.v/182)
 const bank=grounded?fullBank*p.turn:p.roll*.78
 p.rollRate+=((bank-p.roll)*154-21*p.rollRate)*dt/mass
 p.roll+=p.rollRate*dt
 const load=clamp(p.roll/Math.max(.18,fullBank),-1,1)
 // At speed, extra momentum widens the line even after the rider has banked.
 const turnRate=limit/(1+.125*clamp((p.v-12)/30,0,1))
 const targetYaw=grounded?turnRate*(counter?.64*p.turn+.36*load:.33*p.turn+.67*load):0
 p.yaw+=(targetYaw-p.yaw)*ease(grounded?(counter?22:17):5,dt/mass)
 p.pitch+=(clamp(accel*.00135,-.065,.046)-p.pitch)*ease(10,dt)
 // Relax lateral tire slip more slowly under braking. In flight retain
 // the take-off direction while the chassis can still rotate slightly.
 const gripRate=grounded?(drifting?5.2:counter?21:15-6*p.pressure):0
 p.slip+=p.yaw*dt
 p.slip*=Math.exp(-gripRate*dt)

 const bearing=p.a+p.yaw*dt*.5-p.slip
 p.a+=p.yaw*dt
 p.x+=Math.sin(bearing)*(v+p.v)*.5*dt
 p.z-=Math.cos(bearing)*(v+p.v)*.5*dt
 const floor=ground(p.map,p.x,p.z)
 const rise=(floor-base)/dt
 // Suspension follows the surface through convex crests. Only a collected
 // Hop separates the tires from it, with a bounded arc relative to the deck.
 p.compression*=Math.exp(-dt*8)
 if(c){
  if(grounded&&(pressed&16)&&p.hop){
   p.hop=false;p.hopLeft=c.hopDuration
  }
  p.hopLeft=Math.max(0,p.hopLeft-dt)
  if(p.hopLeft<1e-9)p.hopLeft=0
  const f=p.hopLeft/c.hopDuration
  p.air=4*c.hopHeight*f*(1-f)
  p.vy=f?4*c.hopHeight*(2*f-1)/c.hopDuration:0
  if(!grounded&&!f)p.compression=.85
 }else{
  if(grounded){
   p.vy=0
   if((pressed&16)&&p.hop){
    p.hop=false
    p.vy=9
   }else{
    p.compression=Math.max(p.compression,clamp((rise-p.grade)/12,0,.38))
   }
  }
  if(p.vy||!grounded){
   p.air=Math.max(0,p.air+p.vy*dt-.5*gravity*dt*dt)
   p.vy-=gravity*dt
   if(!p.air){
    p.compression=clamp(-p.vy/12,0,1)
    p.vy=0
   }
  }
 }
 if(c&&p.boost&&!p.boostLeft){
  p.boost=false
  p.v=Math.min(p.v,c.speed/3.6)
 }
 p.grade=rise
 p.shield=p.shield-dt<1e-9?0:p.shield-dt
}

// The boom follows the line of travel. A separate damped pivot coasts
// through direction changes and can move off the rider's centerline.
export function follow(r,p,dt,view,height,slow){
 const reset=r.id!==p.id||Math.hypot(r.x-p.x,r.z-p.z)>15
 const heading=p.a-p.slip,dx=Math.sin(heading),dz=-Math.cos(heading)
 const speed=clamp((p.v-9)/64,0,1),rush=clamp((p.v-41)/32,0,1)
 const ground=height(p.x,p.z),y=ground+p.air
 const look=clamp(p.v*.17,2,10)
 const rise=height(p.x+dx*look,p.z+dz*look)-ground
 if(reset){
   r.heading=heading;r.orbit=0
   r.x=p.x;r.z=p.z;r.vx=dx*p.v;r.vz=dz*p.v
 }
 const delta=heading-r.heading
 const gap=Math.atan2(Math.sin(delta),Math.cos(delta))
 // Allow a little overshoot on a switchback. Catch up on hairpins
 // without dragging the camera sideways across the rider.
 const catchUp=clamp((Math.abs(gap)-.32)*2.6,0,1)
 r.orbit+=(gap*(42+32*catchUp)-r.orbit*(10.4+3*catchUp))*dt
 r.heading+=r.orbit*dt
 // Follow velocity instead of copying the bike's coordinates every tick.
 const vx=p.dead?0:dx*p.v,vz=p.dead?0:dz*p.v
 r.vx+=((p.x-r.x-vx*dt)*135+(vx-r.vx)*18)*dt
 r.vz+=((p.z-r.z-vz*dt)*135+(vz-r.vz)*18)*dt
 // Integrate about the current sample, with no forward bias at high speed.
 r.x+=r.vx*dt;r.z+=r.vz*dt;r.id=p.id
 function track(key,target,rate){
   r[key]=reset?target:r[key]+(target-r[key])*ease(rate,dt)
 }
 track('bank',clamp(r.orbit*p.v*.0039,-.19,.19),2.3)
 track('offset',clamp(r.orbit*.92+p.yaw*.38+p.slip*1.4,-1.8,1.8),4.6)
 track('back',p.dead?8:[6.56,5.08,8.5][view]+.48*speed+.24*rush-p.pressure*.35,4)
 track('lift',p.dead?4.7:[2.86,2.1,5.3][view]+.14*p.pressure-.28*speed-.18*(p.compression||0),6)
 track('base',y,15)
 track('aim',y+rise*.38*Math.exp(-p.air)-Math.min(1.6,p.air*.15),11)
 track('fov',p.dead?71:slow?48:47+speed*19+5*rush+(p.boost?2:0)-p.pressure*2.4,4.6)
}
