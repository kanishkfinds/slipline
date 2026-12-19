import {boostRefresh,hopRefresh} from './powers.js'
import {drivetrain} from './road.js'
import {ground} from './maps.js'
// Fixed-step arcade dynamics. Bank loads the tires before the heading changes.
export const ease=(rate,dt)=>1-Math.exp(-rate*dt)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const gravity=17.5
// Speeds in m/s. Boost retains its original three-second power curve.
export const cruiseSpeed=10/3.6
const throttleSpeed=160/3.6
const previousMass=1.25
const mass=previousMass*1.25
export const brakeDeceleration=34/mass
export function ride(p,k,dt,c=null){
 const hard=!!(k&128),braking=hard||!!(k&8),grounded=p.air===0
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
 p.hard=!c&&hard
 p.pressure+=((braking?1:0)-p.pressure)*ease(braking?15:22,dt)
 // Recharge never triggers a held action. Wait for a fresh press.
 const pressed=k&~p.held
 p.held=k
 const wasBoosting=p.boost
 if(grounded&&(pressed&16)&&p.hop)p.hopCD=hopRefresh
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
 if(!wasBoosting&&p.boost)p.boostCD=boostRefresh
 const grip=drivetrain(p,k,dt)
 const powerBand=p.manual&&!p.boost?.62+.38*Math.sin(Math.min(1,p.rev)*2.15):1
 const delivery=(1-.23*p.cut)*(1-.38*p.tc)*powerBand
 const v=p.v
 const base=ground(p.map,p.x,p.z)
 const slope=(ground(p.map,p.x+Math.sin(p.a),p.z-Math.cos(p.a))-base)
 if(c){
  const drive=braking?-c.braking:p.boost?c.boostAcceleration:k&32?c.acceleration:0
  p.v=clamp(v+drive*dt*(drive>0?1-.38*p.tc:grip),c.minSpeed/3.6,(p.boost?c.boostSpeed:c.speed)/3.6)
 }else if(grounded){
   if(braking){
     // A service brake holds a rolling speed. Only a full stop can stall.
     p.v=Math.max(hard?0:Math.min(v,cruiseSpeed),v-dt*p.pressure*(1-.17*(p.wet||0))*(hard?53/mass:brakeDeceleration))
   }else{
     // Separate rolling drag from scrub under load. Releasing boost
     // leaves a coast phase rather than snapping back to cruise speed.
     const cruise=p.boost?73:k&32?throttleSpeed:cruiseSpeed
     const drag=2.3+.0026*v*v
     const scrub=Math.abs(p.yaw)*v*(drifting?.03:.083+.29*Math.abs(p.slip))
     const drive=clamp((cruise-v)*(p.boost?3.6:2.5)+2.3+.0026*cruise*cruise,0,p.boost?83:20)
     // Match the existing straight-line boost curve within the same energy budget.
     // Engine braking eases off as the bike reaches the selected speed.
     const coast=Math.min(12,Math.max(0,v-cruise)*2)
     const thrust=(drive-drag)*(drive>drag?delivery:1)-coast
     p.v+=dt*(thrust/(p.boost&&thrust>0?previousMass:mass)-scrub/mass)
   }
   if(!braking)p.v-=slope/Math.sqrt(1+slope*slope)*gravity*dt
   if(!hard){
    // Allow excess boost speed to bleed off without snapping to the cap.
    p.v=clamp(p.v,cruiseSpeed,p.boost?73:Math.max(v,throttleSpeed))
   }
 }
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
 const turnRate=limit*grip/(1+.125*clamp((p.v-12)/30,0,1))
 const targetYaw=grounded?turnRate*(counter?.64*p.turn+.36*load:.33*p.turn+.67*load):0
 p.yaw+=(targetYaw-p.yaw)*ease(grounded?(counter?22:17):5,dt/mass)
 p.pitch+=(clamp(accel*.00135,-.065,.046)-p.pitch)*ease(10,dt)
 // Relax lateral tire slip more slowly under braking. In flight retain
 // the take-off direction while the chassis can still rotate slightly.
 const gripRate=grounded?(drifting?5.2:counter?21:15-6*p.pressure):0
 p.slip+=p.yaw*dt
 p.slip*=Math.exp(-gripRate*grip*dt)

 const bearing=p.a+p.yaw*dt*.5-p.slip
 p.a+=p.yaw*dt
 p.x+=Math.sin(bearing)*(v+p.v)*.5*dt
 p.z-=Math.cos(bearing)*(v+p.v)*.5*dt
 const floor=ground(p.map,p.x,p.z)
 const rise=(floor-base)/dt
 // Suspension follows the surface through convex crests. Only a deliberate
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
