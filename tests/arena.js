import assert from 'node:assert/strict'
import {maps,edge,blocked,ground} from '../maps.js'
import {game,tick} from '../sim.js'

assert.deepEqual(maps.map(m=>m.name),['Cherrywood Japan'])
assert.equal(edge,225)
const fresh=game()
assert.deepEqual([fresh.mode,fresh.time,fresh.bots,fresh.bikes.length],['timed',60,2,3])
assert.equal(game(9,0,{mode:'rush'}).map,0)
assert.equal(game(9,0,{mode:'rush'}).mode,'timed')
for(let bots=0;bots<=9;bots++){
 const round=game(0,0,{bots})
 for(const b of round.bikes){
  assert(Math.max(Math.abs(b.x),Math.abs(b.z))<edge)
  assert(!blocked(0,b.x,b.z,3))
  for(const other of round.bikes)if(other!==b)assert(Math.hypot(b.x-other.x,b.z-other.z)>=40)
 }
}
for(const mode of ['timed','survival']){
 const g=game(0,0,{mode,bots:1})
 assert.equal(g.lives,mode==='survival'?5:0)
 Object.assign(g.bikes[0],{v:12,x:edge-.01,a:Math.PI/2})
 tick(g,[0,0])
 assert.equal(g.bikes[0].reason,'OUT OF BOUNDS')
}
function positions(seed){
 const g=game(0,0,{bots:0})
 g.seed=seed
 const spots=new Set()
 let peak=0
 while(g.time>0){
  tick(g,[0])
  const live=g.items.filter(item=>!item.cd)
  peak=Math.max(peak,live.length)
  for(const {x,z,type} of live){
   assert.equal(type,2)
   assert(Math.max(Math.abs(x),Math.abs(z))<=edge-16&&!blocked(0,x,z,9))
   spots.add([x,z].join())
  }
  if(live.length===2)assert(Math.hypot(live[0].x-live[1].x,live[0].z-live[1].z)>=60)
 }
 assert.equal(peak,2)
 assert(spots.size>=4)
 return spots
}
assert.deepEqual(positions(17),positions(17))
assert.notDeepEqual(positions(17),positions(42))
console.log('Cherrywood defaults, spawn clearance, boundaries and random beacon rotation passed')

// Steering or hopping in place cannot avoid the three-second idle penalty.
for(const mode of ['timed','survival']){
 const g=game(0,0,{mode,bots:1})
 const [p,q]=g.bikes
 const run=(ticks,keys=0)=>{for(let i=0;i<ticks;i++)tick(g,[keys,0])}
 g.slow=2
 run(179,16|2)
 assert.equal(p.v,0)
 assert.equal(p.deaths,0)
 assert.equal(p.trail.length,0)
 run(1)
 assert.equal(p.reason,'STALLED')
 assert.equal(p.deaths,1)
 assert(p.dead&&!p.out)
 assert.equal(q.score,0)
 while(p.dead)run(1)
 assert.equal(p.v,0)
 assert.equal(p.idleTicks,1)
 run(178)
 assert.equal(p.idleTicks,179)
 run(1,32)
 assert(p.v>0&&!p.dead)
 assert.equal(p.idleTicks,0)
 run(60,32)
 run(60,8)
 assert.equal(p.v,0)
 assert(p.trail.length>0)
 run(179-p.idleTicks)
 assert.equal(p.deaths,1)
 if(g.lives)p.deaths=g.lives-1
 run(1)
 assert.equal(p.reason,'STALLED')
 assert.equal(p.trail.length,0)
 assert.equal(p.out,mode==='survival')
 assert.equal(g.time===0,p.out)
}
console.log('Three-second idle crash, moving reset, braking, respawn and last life passed')

for(let x=-edge;x<=edge;x+=5)for(let z=-edge;z<=edge;z+=5){
 assert.equal(ground(0,x,z),0)
}
for(const direction of [1,2]){
 const round=game(0,0,{bots:0})
 const rider=round.bikes[0]
 Object.assign(rider,{x:0,z:0,a:0,v:160/3.6})
 for(let i=0;i<60;i++)tick(round,[32|direction])
 const angle=rider.a*(direction===1?-1:1)
 assert(angle>.84&&angle<.89,'W + steering should turn about 49 degrees in one second')
 assert(!rider.dead&&rider.air===0)
}
console.log('Flat arena and full-throttle left and right steering passed')
