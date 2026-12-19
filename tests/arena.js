import assert from 'node:assert/strict'
import {maps,edge,blocked} from '../maps.js'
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
 Object.assign(g.bikes[0],{x:edge-.01,a:Math.PI/2})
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
