// SI units except the three speed settings, which are in km/h.
import {blocked} from './maps.js'
import {available} from './powers.js'
import {ride} from './handling.js'

export const cycleRules=Object.freeze({
 minSpeed:22, speed:100, boostSpeed:135, spawnSpeed:68,
 acceleration:12, braking:14, boostAcceleration:26, boostDuration:2,
 hopDuration:.55, hopHeight:2.35, clearance:1.28, zonedDuration:5, slowScale:.7,
 yaw:2.95, cornerSpeed:25, lives:3, shield:2, respawn:1.6,
 trailLife:5, trailWidth:1, trailInterval:.05, rearOffset:1.04,
 pickupDelay:12, pickupRadius:5.3, spawnClearance:9, spawnDistance:42,
 zoneMin:40, zoneRate:6, boundary:450
})

export function prepareCycle(p,c){
 p.v=c.spawnSpeed/3.6
 p.shield=c.shield
 p.boostLeft=p.hopLeft=0
 return p
}

function collect(g,p,c){
 for(const item of g.items){
  if(item.cd||available(p,item.type)||Math.hypot(item.x-p.x,item.z-p.z)>c.pickupRadius)continue
  item.cd=c.pickupDelay
  p.pick=(p.pick||0)+1
  p.reward=item.type
  if(item.type===0)p.energy=1
  else if(item.type===1)p.hop=true
  else p.zoned=true
 }
}

// A decreasing game clock keeps trail ages continuous through overtime.
function emitTrail(g,p,c){
 const t=p.trail,now=g.trailClock
 while(t.length&&t[0][2]-now>=c.trailLife-1e-9)t.shift()
 if(!t.length||t.at(-1)[2]-now>=c.trailInterval-1e-9){
  t.push([p.x-c.rearOffset*Math.sin(p.a),p.z+c.rearOffset*Math.cos(p.a),now,+p.boost])
 }
}

function distance2(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1]
 const f=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
 return (u-dx*f)**2+(v-dz*f)**2
}
function side(a,b,q){return (b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])}
// Test the whole step against the trail capsule, even for narrow custom widths.
function touches(a,b,u,v,r){
 if(Math.max(a[0],b[0])+r<Math.min(u[0],v[0])||Math.min(a[0],b[0])-r>Math.max(u[0],v[0])||
    Math.max(a[1],b[1])+r<Math.min(u[1],v[1])||Math.min(a[1],b[1])-r>Math.max(u[1],v[1]))return false
 return (side(a,b,u)*side(a,b,v)<0&&side(u,v,a)*side(u,v,b)<0)||
  Math.min(distance2(...a,u,v),distance2(...b,u,v),distance2(u[0],u[1],a,b),distance2(v[0],v[1],a,b))<=r*r
}
function collision(g,p,from,c){
 if(Math.max(Math.abs(p.x),Math.abs(p.z))>=g.zone)return [g.sudden?'OUTSIDE ZONE':'ARENA BOUNDARY']
 if(blocked(g.map,p.x,p.z))return ['WALL IMPACT']
 if(p.shield>0||p.air>=c.clearance)return
 const end=[p.x,p.z]
 for(const owner of g.bikes){
  const t=owner.trail
  for(let i=1;i<t.length;i++){
   // The newest rear-axle sample trails the bike. Don't sweep backwards
   // through the segment just emitted during this very step.
   if(owner===p&&t[i][2]===g.trailClock)continue
   if(touches(from,end,t[i-1],t[i],c.trailWidth/2))
    return owner===p?['OWN TRAIL']:['RIVAL TRAIL',owner]
  }
 }
}

function respawn(g,p,c,spawn){
 // Reject occupied lanes and lanes that cross an existing trail, even
 // though the shield would otherwise mask a bad spawn.
 for(let i=0;i<32;i++){
  const next=spawn(p.id,p.score,p.deaths+i,g.map,g.bikes,g.bikes.length)
  const a=[next.x,next.z],b=[next.x+Math.sin(next.a)*c.spawnDistance,next.z-Math.cos(next.a)*c.spawnDistance]
  if(blocked(g.map,...a,c.spawnClearance)||g.bikes.some(q=>!q.dead&&(
    distance2(q.x,q.z,a,b)<c.spawnClearance**2||
    q.trail.some((v,j,t)=>j&&touches(a,b,t[j-1],v,c.spawnClearance)))))continue
  Object.assign(p,prepareCycle(next,c),{deaths:p.deaths,pick:p.pick||0})
  return
 }
 // The next tick retries if no clear lane exists.
 p.dead=.1
}
function eliminate(g,p,reason){
 p.out=true;p.reason=reason;p.dead=g.cycle.respawn;p.trail=[]
 p.elimOrder=++g.elimCount
}
function loseLife(g,p,[reason,owner]){
 if(owner)owner.score++
 p.deaths++;p.reason=reason;p.dead=g.cycle.respawn;p.trail=[]
 p.boost=p.hop=p.zoned=false;p.energy=p.shield=p.air=0
 if(g.sudden||p.deaths>=g.lives)eliminate(g,p,reason)
}
function overtime(g,leaders){
 g.sudden=true;g.time=1;g.zone=g.cycle.boundary
 for(const p of g.bikes){
  if(!p.out&&!leaders.includes(p))eliminate(g,p,'FEWER LIVES')
 }
}
function resolve(g,entrants,spawn){
 const active=g.bikes.filter(p=>!p.out)
 if(!active.length){
  // Simultaneous last-life losses replay the deciding heat without
  // awarding the round to whichever ID happened to be processed last.
  overtime(g,entrants)
  for(const p of entrants){
   p.deaths=g.lives-1;p.out=false;p.elimOrder=0
   respawn(g,p,g.cycle,spawn)
  }
  return
 }
 if(active.length>1&&(g.sudden||g.time>0))return
 const fewest=Math.min(...active.map(p=>p.deaths))
 const leaders=active.filter(p=>p.deaths===fewest)
 if(leaders.length>1)return overtime(g,leaders)
 g.winner=leaders[0].id
 g.time=0
}

export function cycleTick(g,inputs,step,bot,spawn){
 const c=g.cycle,entrants=g.bikes.filter(p=>!p.out)
 const dt=step*(g.slow>0?c.slowScale:1)
 g.slow=Math.max(0,g.slow-step)
 if(g.slow<1e-9)g.slow=0
 g.trailClock-=dt
 if(g.sudden)g.zone=Math.max(c.zoneMin,g.zone-c.zoneRate*dt)
 else g.time=g.time-dt<1e-9?0:g.time-dt
 for(const item of g.items)item.cd=item.cd-dt<1e-9?0:item.cd-dt
 const paths=[]
 for(const p of entrants){
  if(p.dead){
   p.dead-=dt
   if(p.dead<1e-9)respawn(g,p,c,spawn)
   continue
  }
  if(inputs[p.id]==null&&(!p.think||--p.think<=0)){
   p.keys=bot(p,g);p.think=[12,6,3,2][g.level]
  }
  p.keys=inputs[p.id]??p.keys
  if((p.keys&64)&&!(p.held&64)&&p.zoned&&!g.slow){p.zoned=false;g.slow=c.zonedDuration}
  paths.push([p,[p.x,p.z]])
  ride(p,p.keys,dt,c)
  emitTrail(g,p,c)
 }
 // All riders collide against the same snapshot before any trail vanishes.
 const impacts=paths.map(([p,a])=>[p,collision(g,p,a,c)])
 for(const [p,hit] of impacts)if(hit)loseLife(g,p,hit)
 else collect(g,p,c)
 resolve(g,entrants,spawn)
}
