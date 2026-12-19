import {ground} from './maps.js'
// Fixed-step arcade dynamics. Bank loads the tires before the heading changes.
export const ease=(rate,dt)=>1-Math.exp(-rate*dt)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const gravity=17.5
// Relative to the original chassis. Keep gravity and steady-state speeds unchanged.
const previousMass=1.25
const mass=previousMass*1.25
export const brakeDeceleration=34/mass
export function ride(p,k,dt){
 const hard=!!(k&128),braking=hard||!!(k&8),grounded=p.air===0
 const steer=Number(!!(k&2))-Number(!!(k&1))
 const driftKey=!!(k&256)
 p.driftDir??=0;p.driftCharge??=0
 if(driftKey&&!braking&&p.v>14){
  if(!p.driftDir&&steer)p.driftDir=steer
  if(p.driftDir&&grounded){
   p.driftCharge=Math.min(1,p.driftCharge+dt*(.65+.35*(steer===p.driftDir?1:0)))
   p.energy=clamp(p.energy+dt*.1,0,1)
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
 p.hard=hard
 p.pressure+=((braking?1:0)-p.pressure)*ease(braking?15:22,dt)
 p.zone=Math.max(0,p.zone-dt)
 const manualBoost=!braking&&!!(k&4)&&p.energy>0&&!p.empty
 p.boost=manualBoost
 p.energy=clamp(p.energy+dt*(manualBoost?-.34:.115),0,1)
 if(!p.energy)p.empty=true
 if(p.energy>.22)p.empty=false
 const v=p.v
 const base=ground(p.map,p.x,p.z)
 const slope=(ground(p.map,p.x+Math.sin(p.a),p.z-Math.cos(p.a))-base)
 if(grounded){
   if(braking){
     // A service brake holds a rolling speed. Only a full stop can stall.
     p.v=Math.max(hard?0:Math.min(v,9),v-dt*p.pressure*(hard?53/mass:brakeDeceleration))
   }else{
     // Separate rolling drag from scrub under load. Releasing boost
     // leaves a coast phase rather than snapping back to cruise speed.
     const cruise=p.boost?73:drifting?(k&32?48:41):(k&32?45:36)
     const drag=2.3+.0026*v*v
     const scrub=Math.abs(p.yaw)*v*(drifting?.03:.083+.29*Math.abs(p.slip))
     const drive=clamp((cruise-v)*(p.boost?3.6:2.5)+2.3+.0026*cruise*cruise,0,p.boost?83:34)
     // Match the existing straight-line boost curve within the same energy budget.
     const thrust=drive-drag
     p.v+=dt*(thrust/(p.boost&&thrust>0?previousMass:mass)-scrub/mass)
   }
   if(!braking)p.v-=slope/Math.sqrt(1+slope*slope)*gravity*dt
 }
 const accel=(p.v-v)/dt
 // Steer into a bank, then build cornering force as the tires load up.
 // A quick tap moves the rider without snapping the bike around.
 // Braking tightens a bend as weight moves forward. At boost speeds
 // preserve a wider line so a correction cannot pivot the bike in place.
 const corner=drifting?1.32:1+.17*p.pressure*clamp((p.v-10)/15,0,1)
 const limit=Math.min(p.v*.32,corner*2.62/(1+(p.v/36)**1.85))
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
 if((k&16)&&grounded&&p.cool<=0){p.vy=8.7+Math.min(6,Math.max(0,rise));p.cool=3}
 else if(grounded){
   // Launch at a convex crest instead of gluing the tires to a falling deck.
   p.vy=p.grade>1.2&&rise<p.grade-gravity*dt?Math.min(15,p.grade):rise
 }
 p.air=Math.max(0,p.air+(p.vy-rise)*dt-.5*gravity*dt*dt)
 // Dissipate the normal component on touchdown. Preserve forward momentum.
 p.compression=(p.compression||0)*Math.exp(-dt*8)
 if(!grounded&&!p.air){
   const impact=clamp((rise-p.vy)/32,0,1)
   p.compression=impact
   p.v*=1-.085*impact*impact
 }
 p.vy=p.air?Math.max(-30,p.vy-gravity*dt):0
 p.grade=grounded?rise:0
 p.cool=Math.max(0,p.cool-dt);p.shield=Math.max(0,p.shield-dt)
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
