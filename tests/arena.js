import assert from 'node:assert/strict'
import {maps,edge,blocked,ground} from '../maps.js'
import {game,tick} from '../sim.js'

assert.deepEqual(maps.map(m=>m.name),['Cherrywood Japan'])
assert.equal(edge,126.5625)
const fresh=game()
assert.deepEqual([fresh.mode,fresh.time,fresh.bots,fresh.bikes.length],['survival',300,7,8])
assert.equal(game(9,0,{mode:'rush'}).map,0)
assert.equal(game(9,0,{mode:'rush'}).mode,'survival')
for(let humans=1;humans<=8;humans++){
 const round=game(0,0,{mode:'survival'},humans)
 assert.equal(round.bikes.length,8)
 assert.equal(round.bots,8-humans)
 assert.equal(round.lives,5)
 for(const b of round.bikes){
  assert(Math.hypot(b.x,b.z)<edge)
  assert(!blocked(0,b.x,b.z,3))
  for(const other of round.bikes)if(other!==b)assert(Math.hypot(b.x-other.x,b.z-other.z)>=40)
 }
}
for(const mode of ['teams','survival']){
 const g=game(0,0,{mode,bots:1})
 assert.equal(g.lives,mode==='survival'?5:0)
 Object.assign(g.bikes[0],{v:12,z:0,x:edge-.51,shield:0,a:Math.PI/2})
 tick(g,[0,0])
 assert(!g.bikes[0].dead&&Math.sin(g.bikes[0].a)<0&&g.bikes[0].x<edge)
}
function positions(seed){
 const g=game(0,0,{})
 g.seed=seed
 const spots=new Set()
 let peak=0
 while(g.time>0){
  tick(g,[0])
  const live=g.items.filter(item=>!item.cd)
  peak=Math.max(peak,live.length)
  for(const {x,z,type} of live){
   assert.equal(type,2)
   assert(Math.hypot(x,z)<=edge-16&&!blocked(0,x,z,9))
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

for(const [x,z,w] of [...maps[0].blocks,...maps[0].posts]){
 const g=game(0,0,{}),p=g.bikes[0]
 Object.assign(p,{x:x-w/2-.51,z,a:Math.PI/2,shield:0})
 tick(g,[0])
 assert(!p.dead&&Math.abs(Math.sin(p.a)+.5)<1e-6&&!blocked(0,p.x,p.z))
}
for(const input of [0,8,128]){
 const g=game(0,0,{}),p=g.bikes[0]
 assert.equal(p.v,80/3.6)
 Object.assign(p,{x:0,z:0,a:0,trail:[],shield:30})
 for(let i=0;i<300;i++)tick(g,[input])
 assert.equal(p.v,(input?40:80)/3.6)
 assert.equal(p.deaths,0)
 const age=p.trail[0][2]-g.time
 assert(age<=3.5&&age>=3.45-1e-8)
}
console.log('Obstacle rebounds and minimum cruising speed passed')

for(let x=-edge;x<=edge;x+=5)for(let z=-edge;z<=edge;z+=5){
 assert.equal(ground(0,x,z),0)
}
for(const direction of [1,2]){
 const round=game(0,0,{})
 const rider=round.bikes[0]
 Object.assign(rider,{x:0,z:0,a:0,v:160/3.6})
 for(let i=0;i<60;i++)tick(round,[32|direction])
 const angle=rider.a*(direction===1?-1:1)
 assert(angle>.84&&angle<.89,'W + steering should turn about 49 degrees in one second')
 assert(!rider.dead&&rider.air===0)
}
console.log('Flat arena and full-throttle left and right steering passed')
