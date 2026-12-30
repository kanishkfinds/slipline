import './tests/arena.js'
import './tests/drive.js'
import assert from 'node:assert/strict'
import {game,tick,move,step,spawn} from './sim.js'
import {WebSocket} from 'ws'
import {once} from 'node:events'
let p=Object.assign(spawn(0),{v:32,energy:1,hop:true})
for(let i=0;i<60;i++)move(p,4,step)
assert(p.v>53&&p.v<=54.75&&p.energy<.7)
for(let i=0;i<20;i++)move(p,16,step)
assert(p.air>1.4)
let g=game()
p=g.bikes[0]
Object.assign(p,{x:0,z:.7,a:0,shield:0})
g.bikes[1].trail=[[-3,0,301,0],[3,0,300.5,0]]
tick(g,{0:0,1:0})
assert(p.dead>0&&g.bikes[1].score===1)
for(let i=0;i<100;i++)tick(g,{0:0})
assert(!p.dead&&p.shield>0)
console.log('Boost, jump, collision, scoring and respawn passed')
if(process.argv.includes('--online')){
 const url='ws://localhost:'+(process.env.PORT||4173)+'/?map=9&room=test'+Date.now()
 let clients=Array.from({length:8},(_,i)=>new WebSocket(url+'&bike='+(3-i%4)))
 let ids=await Promise.all(clients.map(async (s,i)=>{
 const {id,g}=JSON.parse((await once(s,'message'))[0])
 assert.equal(g.map,0)
 assert.equal(g.bikes[id].kind,3-i%4)
 return id
 }))
 assert.equal(new Set(ids).size,8)
 let extra=new WebSocket(url)
 assert.equal((await once(extra,'close'))[0],4000)
 const snapshot=async()=>JSON.parse((await once(clients[1],'message'))[0])
 let data=await snapshot()
 assert(!data.bikes[ids[0]].boost)
 assert(data.bikes[ids[0]].hop)
 assert.equal(data.bikes[ids[0]].energy,1)
 assert(!data.bikes[ids[0]].boost)
 clients[0].send('0')
 await snapshot();await snapshot()
 clients[0].send('4')
 for(let n=0;n<10&&!data.bikes[ids[0]].boost;n++)data=await snapshot()
 assert.equal(data.players.length,8)
 assert(data.bikes[ids[0]].boost&&data.bikes[ids[0]].boostCD>0)
 clients[0].send('0')
 for(let n=0;n<10&&data.bikes[ids[0]].boost;n++)data=await snapshot()
 const saved=data.bikes[ids[0]].energy
 assert(saved>0&&saved<1&&!data.bikes[ids[0]].boost)
 assert.equal((await snapshot()).bikes[ids[0]].energy,saved)
 ids.forEach((id,i)=>assert.equal(data.bikes[id].kind,3-i%4))
 clients.forEach(s=>s.close())
 console.log('Eight clients, full-room rejection and synchronized boost passed')
}
import {maps,blocked} from './maps.js'
for(let i=0;i<maps.length;i++){
 const round=game(i,5)
 for(const b of round.bikes){
 assert(!blocked(i,b.x,b.z))
 for(const other of round.bikes)if(other!==b)assert(Math.hypot(b.x-other.x,b.z-other.z)>50)
 }
 for(const item of round.items)assert(item.type===2&&!blocked(i,item.x,item.z))
 round.bikes[0].zoned=true
 tick(round,{0:64})
 assert(round.slow>0)
 for(let k=0;k<179;k++)tick(round,{0:128})
 assert.equal(round.bikes[0].v,40/3.6)
 round.bikes[0].kind=3
 for(let k=0;k<210;k++)tick(round,{0:0})
 assert(!round.bikes[0].dead)
 assert.equal(round.bikes[0].kind,3)
}
g=game(1,5)
Object.assign(g.bikes[0],{x:0,z:.7,a:0,shield:0,deaths:4})
g.bikes[1].trail=[[-3,0,301],[3,0,300.5]]
tick(g,{0:0})
assert(g.bikes[0].out&&g.bikes[0].reason==='TRAIL HIT')
g=game()
let refill=g.items.find(i=>i.type===2)
Object.assign(refill,{cd:0,remaining:20})
Object.assign(g.bikes[0],{x:refill.x,z:refill.z,energy:0})
tick(g,{0:0})
assert(g.bikes[0].zoned&&refill.cd>0)
console.log('Cherrywood, slow motion, cruise, elimination and pickup passed')

import {racer,rides} from './model.js'
for(const [kind,[, ,color]] of rides.entries()){
 const bike=racer(color,true,kind)
 const wheels=bike.children.filter(m=>m.name==='wheel')
 assert.equal(wheels.length,2)
 for(const wheel of wheels)for(const child of wheel.children){
 const pos=child.geometry.attributes.position
 let radius=0
 for(let i=0;i<pos.count;i++)radius=Math.max(radius,Math.hypot(pos.getX(i),pos.getY(i)))
 assert(radius<=.49,'Wheel contains fixed chassis on bike '+kind)
 }
}
console.log('All four wheel assemblies stay within their rotating envelopes')

import {follow} from './handling.js'
function replay(fps,map){
 const p={...spawn(0,0,0,map),v:32},camera={},samples=[]
 let pending=0,n=0
 for(let frame=0;frame<fps*4;frame++){
  pending+=1/fps
  while(pending>=step-1e-10){
   const input=n<60?2:n<120?9:n<180?32:0
   move(p,input,step)
   follow(camera,p,step,0,()=>0,false)
   if(++n%60===0)samples.push([p.x,p.z,p.v,p.roll,camera.heading,camera.bank,camera.fov])
   pending-=step
  }
 }
 return samples
}
for(const map of maps.keys()){
 const samples=replay(60,map)
 for(const fps of [20,30,45,90,144])assert.deepEqual(replay(fps,map),samples)
 assert(Math.abs(samples[3][5])<.01)
}
const baseline=replay(60,10)
assert.equal(baseline[1][2],40/3.6)
assert(baseline[0][3]>.20&&baseline[0][3]<.28&&baseline[1][3]<0&&Math.abs(baseline[2][3])<.01)
assert(Math.abs(baseline[2][5])<.07)
console.log('Matched four-second slalom and camera samples at 20–144 FPS')

for(const head of [true,false]){
 const round=game(),[a,b]=round.bikes
 Object.assign(a,{x:0,z:head?1:0,a:0,v:32,shield:0})
 Object.assign(b,{x:head?0:1,z:head?-1:0,a:head?Math.PI:0,v:32,shield:0})
 tick(round,{0:0,1:0})
 if(head)assert(!a.dead&&!b.dead&&Math.cos(a.a)<0&&Math.cos(b.a)>0)
 else assert(!a.dead&&!b.dead&&b.x-a.x>1&&a.v<32)
}
let launch=Object.assign(spawn(0),{x:70,z:114,a:0,v:54.75,energy:1}),peak=0
for(let i=0;i<210;i++){move(launch,4,step);peak=Math.max(peak,launch.air)}
assert.equal(peak,0)
console.log('Head-on impact, glancing contact and level Cherrywood ground passed')

const rider={...spawn(0),v:32},rig={}
const startHeading=rider.a
function drive(frames,keys){
 for(let i=0;i<frames;i++){
  move(rider,keys,step)
  follow(rig,rider,step,0,()=>0,false)
 }
}
drive(10,2)
assert(rider.roll>.09&&rider.a-startHeading<.1,'lean must lead the turn')
drive(50,2)
assert(rig.bank>.08&&rig.bank<.14&&rider.a-rig.heading>.30)
const turnBank=rig.bank
drive(20,0)
assert(rider.roll<.09&&rig.bank>turnBank,'camera should settle after the rider')
const cruisingFov=rig.fov
rider.energy=1
drive(65,4)
assert(Math.abs(rig.bank)<.04&&rig.fov>cruisingFov+10)
console.log('Turn entry, camera recovery and boost framing passed')
for(const hop of [false,true]){
 const jump=Object.assign(spawn(0),{x:92,z:185,a:0,v:54.75,energy:1,hop})
 let airborne=0,peak=0
 for(let i=0;i<185;i++){
  move(jump,4|16,step)
  if(jump.air)airborne++
  peak=Math.max(peak,jump.air)
 }
 assert.equal(jump.air,0)
 assert.equal(airborne,hop?61:0)
 assert(hop?peak>2&&peak<2.4:peak===0)
}
console.log('Cherrywood rider stays planted and deliberate Hop clears the surface')

import {Orbit} from './orbit.js'
// Reverse a sustained turn, with the camera continuing through the apex.
const flick={...spawn(0),v:32},chase={}
let crossed=0
for(let n=0;n<100;n++){
 move(flick,n<60?2:1,step)
 follow(chase,flick,step,0,()=>0,false)
 if(n>=60&&!crossed&&flick.yaw<0){
  crossed=n-59
  assert(chase.bank>0&&chase.orbit>0)
 }
}
assert(crossed>=5&&crossed<=9&&chase.orbit<0)
console.log('Switchback reversed yaw after',Math.round(crossed*1000/60),'ms')

for(const chase of [true,false])for(const direction of [-1,1]){
 const orbit=new Orbit()
 orbit.start('mouse',0,0,0)
 orbit.move('mouse',direction*50,direction*30,1000,600,true,!chase)
 orbit.update(0,1/30)
 const lateral=(chase?-1:1)*Math.sin(orbit.yaw)
 assert.equal(Math.sign(lateral),chase?-direction:direction)
 assert.equal(Math.sign(orbit.pitch),chase?direction:-direction)
}
console.log('Helmet mouse look follows both axes and chase controls stay unchanged')

for(const fps of [15,30,60,120]){
 const orbit=new Orbit()
 orbit.start(1,0,0,0)
 let swept=0,prev=0
 for(let i=1;i<=fps*2;i++){
  orbit.move(1,780*i/(fps*2),-400,1000,400)
  orbit.update(0,1/fps)
  const delta=orbit.yaw-prev
  swept+=Math.atan2(Math.sin(delta),Math.cos(delta))
  prev=orbit.yaw
 }
 for(let i=0;i<fps;i++)orbit.update(.7,1/fps)
 assert(swept>5.9&&Math.abs(orbit.yaw+.7)<.001&&orbit.pitch<=.83)
 orbit.release(1)
 for(let i=0;i<fps*2;i++)orbit.update(.7,1/fps)
 assert(Math.abs(orbit.yaw)+Math.abs(orbit.pitch)<.001)
 orbit.rear=true
 for(let i=0;i<fps;i++)orbit.update(.7,1/fps)
 assert(Math.abs(Math.abs(orbit.yaw)-Math.PI)<.001)
 const hit=orbit.avoid(0,0,0,7,[[0,5,5,2]],1/fps)
 assert(hit>.48&&hit<.55)
 for(let i=0;i<fps;i++)orbit.avoid(0,0,0,7,[],1/fps)
 assert(orbit.clearance>.999)
}
console.log('360° drag, world heading, recenter, rear view and wall clearance passed')

import {Group} from 'three'
import {tireSparks} from './effects.js'
const sparkRoot=new Group(),pool=tireSparks(sparkRoot)
const sliding=Object.assign(spawn(0),{v:32,pressure:1})
function sparkFrame(){
 pool.emit(sliding,sliding,0,-1,()=>0,1/30,1)
 pool.update(1/30)
 return sparkRoot.children[0].visible
}
assert(sparkFrame())
pool.update(1)
sliding.air=2
assert(!sparkFrame())
sliding.air=0
sliding.dead=1
assert(!sparkFrame())
for(const [kind,[,,color]] of rides.entries()){
 const {pose,upper}=racer(color,true,kind).userData
 pose(0,false,0)
 pose(.3,true,70,2,0,0,1)
 assert(upper.rotation.x>0&&upper.rotation.z<0)
 assert(upper.children.some(m=>m.isGroup&&m.rotation.y<0))
}
console.log('Tire spark ground contact, expiry and rider articulation passed')

import {modes,teamScores,levels,botStyles,settings} from './rules.js'
assert.deepEqual(Object.keys(modes),['survival','teams'])
assert.equal(settings({minutes:1}).duration,300)
for(const humans of [1,2,4,8]){
 const match=game(0,0,{mode:'teams'},humans)
 assert.equal(match.bikes.length,8)
 assert.equal(match.bots,8-humans)
 assert.equal(match.lives,0)
 assert.equal(match.duration,300)
 const [blue,red,ally]=match.bikes
 Object.assign(blue,{x:0,z:.6,a:0,shield:0})
 ally.trail=[[-3,0,301],[3,0,300.5]]
 tick(match,[0])
 assert(!blue.dead)
 red.trail=[[-3,0,301],[3,0,300.5]]
 tick(match,[0])
 assert(blue.dead)
 assert.deepEqual(teamScores(match.bikes),[0,1])
}
for(const team of [0,1]){
 const match=game(0,0,{mode:'teams'})
 const scorer=match.bikes[team],victim=match.bikes[1-team]
 scorer.score=19
 match.bikes[team+2].score=20
 tick(match,[])
 assert(match.time>0)
 Object.assign(victim,{x:0,z:.6,a:0,shield:0})
 scorer.trail=[[-3,0,301],[3,0,300.5]]
 tick(match,[])
 assert.equal(teamScores(match.bikes)[team],40)
 assert.equal(match.time,0)
}
assert.equal(levels.length,4)
assert.equal(botStyles.length,3)
assert.equal(settings({mode:'survival',minutes:.5,bots:99,level:3,botStyle:2},2).bots,6)
for(let level=0;level<levels.length;level++)for(let botStyle=0;botStyle<botStyles.length;botStyle++){
 const sim=game(0,0,{mode:'survival',minutes:1,bots:3,level,botStyle})
 for(let i=0;i<90;i++)tick(sim,{0:32})
 assert(sim.bikes.slice(1).every(b=>Number.isInteger(b.keys)))
}
console.log('Game modes, five-minute clock, bot counts, bot skills and bot styles passed')

for(const dir of [1,2]){
 const drifter={...spawn(0),v:36}
 for(let i=0;i<60;i++)move(drifter,dir|256|32,step)
 assert.equal(drifter.drift,dir===1?-1:1)
 assert(Math.abs(drifter.slip)>.14&&drifter.v>34&&drifter.driftCharge>.45)
 move(drifter,0,step)
 assert.equal(drifter.boost,false)
 for(let i=0;i<60;i++){
  move(drifter,0,step)
  assert.equal(drifter.boost,false)
 }
 move(drifter,4,step)
 assert.equal(drifter.boost,true)
}
const fireRoot=new Group(),firePool=tireSparks(fireRoot)
const driftBike=Object.assign(spawn(0),{v:32,drift:1,driftCharge:.9,slip:.25})
firePool.emit(driftBike,driftBike,0,-1,()=>0,1/30,1)
firePool.update(1/30)
assert(fireRoot.children[0].visible&&fireRoot.children[1].visible)
firePool.update(1)
assert(!fireRoot.children[0].visible&&!fireRoot.children[1].visible)
console.log('Drifting mechanics, manual-only boost, fire sparks and fiery steam passed')

import {padInput,steering} from './controls.js'
const pad=padInput({axes:[-.56],buttons:[{pressed:true}]},1)
const turnTick=steering()
assert.equal(pad.mask,4)
assert.equal(Array.from({length:60},()=>turnTick(pad.steer)).filter(Boolean).length,30)
assert.equal(turnTick(1),2)
for(let n=0;n<maps.length;n++){
 const run=()=>{
  const match=game(n,0,{minutes:.5,bots:3})
  match.seed=48381
  let frame=0
  while(match.time&&frame++<18002)tick(match,{0:frame%180<60?258:4})
  assert.equal(match.time,0)
  return match
 }
 assert.deepEqual(run(),run())
}
console.log('Analog steering and seeded full-round replays across all arenas passed')

for(const bots of [2,9]){
 const cherry=game(0,0,{mode:'survival',bots})
 assert.equal(cherry.bikes.length,8)
 cherry.seed=1
 for(let i=0;i<300;i++)tick(cherry,{0:0})
 assert(cherry.time>0,'Cherrywood bots should survive the opening crests')
}
console.log('5 Lives keeps eight riders even with legacy bot counts')

// A quarter more mass changes response time without changing the speed targets.
for(const [keys,force] of [[8,-34],[128,-53],[32,20-2.3-.0026*32**2]]){
 const bike=Object.assign(spawn(0),{v:32,pressure:1})
 move(bike,keys,step)
 assert(Math.abs(bike.v-(32+force*step/(1.25*1.25)))<1e-8)
}
for(const [keys,target] of [[0,80/3.6],[32,160/3.6],[4,54.75]]){
 const bike=Object.assign(spawn(0),{v:target,energy:1})
 move(bike,keys,step)
 assert.equal(bike.v,target)
}
console.log('Heavier chassis response and steady cruising, throttle and boost speeds passed')

// Sample a flat lane at one-second intervals, including a throttle release.
const throttle={...spawn(0),x:80,z:30,a:0}
const speeds=[]
for(const input of [0,32,32,32,32,32,32,0,0,0,0,0,0]){
 for(let tick=0;tick<60;tick++)move(throttle,input,step)
 speeds.push(Math.round(throttle.v*3.6))
}
assert.equal(speeds[0],80)
assert.equal(speeds[6],160)
assert.equal(speeds[12],80)
for(let i=1;i<=6;i++)assert(speeds[i]>=speeds[i-1]&&speeds[i]-speeds[i-1]<50)
for(let i=7;i<=12;i++)assert(speeds[i]<=speeds[i-1])
console.log('Rolling start, gradual W acceleration and coast-down passed',speeds.join(' '))

const flatBike=()=>Object.assign(spawn(0,0,0,0),{x:190,z:0,a:0,v:36})
const stopping=flatBike(),turning=flatBike(),boosting=Object.assign(flatBike(),{energy:1})
for(let i=0;i<165;i++){
 if(stopping.v>40/3.6)move(stopping,8,step)
 if(i<60)move(turning,2,step)
 move(boosting,4,step)
}
assert.equal(stopping.v,40/3.6)
assert(-stopping.z>29&&-stopping.z<31)
assert(turning.a>1.29&&turning.a<1.37)
assert(boosting.v>54.74&&boosting.v<=54.75)
console.log('Braking distance, loaded turn and full boost speed passed')

for(const mode of Object.keys(modes)){
 const match=game(0,0,{mode,bots:1}),[bike,other]=match.bikes
 Object.assign(bike,{x:-105,z:30,a:0,shield:30})
 Object.assign(other,{x:80,z:30,a:0})
 const drive=(n,key=0)=>{for(let i=0;i<n;i++)tick(match,[key,0])}
 assert(match.items.length&&match.items.every(item=>item.type===2))
 match.items=[]
 assert(bike.energy===1&&bike.hop&&!bike.zoned)
 drive(1,4|64);assert(bike.boost&&!match.slow&&bike.boostCD===15)
 drive(29,4)
 drive(1,4|16);assert(bike.air&&!bike.hop&&bike.hopCD===5)
 const item={x:bike.x,z:bike.z,type:2,cd:0,remaining:20}
 match.items=[item];drive(1,4|16)
 assert(item.cd>=4&&item.cd<=9)
 assert(bike.zoned)
 drive(1,4|16|64);assert.equal(match.slow,2);assert(!bike.zoned)
 const start=match.time
 drive(119,84);assert(match.slow>0)
 drive(1,84);assert.equal(match.slow,0)
 assert(Math.abs(start-match.time-2)<1e-7)
 drive(147,84);assert(bike.boostCD>0&&!bike.energy)
 drive(1,84);assert(bike.energy===0&&!bike.boost&&!bike.hop)
 drive(29,84);assert(!bike.hop)
 drive(1,84);assert(bike.hop&&!bike.air)
 const wait=Math.round(bike.boostCD*60)
 drive(wait-1,0);assert(!bike.energy&&bike.boostCD>0)
 drive(1,0);assert(bike.energy===1&&!bike.boost)
 while(bike.dead&&match.time)drive(1,0)
 drive(1,20);assert(bike.boost&&bike.air)
}
for(const mode of ['survival','teams']){
 const match=game(0,0,{mode,bots:1}),bike=match.bikes[0]
 Object.assign(bike,{v:12,x:0,z:.7,a:0,shield:0})
 match.bikes[1].trail=[[-3,0,301],[3,0,300.5]]
 tick(match,[20,0]);assert(bike.dead)
 for(let i=0;i<105;i++)tick(match,[0,0])
 assert(!bike.dead&&!bike.hop&&bike.energy>0&&bike.energy<1&&bike.boostCD>13)
}
for(const hop of [true,false]){
 const match=game(0,0,{bots:1})
 const [a,b]=match.bikes
 Object.assign(a,{x:0,z:14,v:32,a:0,shield:0,hop})
 b.trail=[[-4,0,301,0],[4,0,300.5,0]]
 for(let i=0;i<32;i++)tick(match,{0:hop?16:0,1:0})
 assert.equal(!!a.dead,!hop)
}
console.log('Fifteen-second Boost and five-second Hop refresh, two-second Zoned, respawn and trail clearance passed')

import {PowerLatch} from './powers.js'
const taps=new PowerLatch()
taps.update(16,0);taps.update(0,16)
const slowed=game(0,0,{bots:0})
slowed.slow=2;slowed.bikes[0].hop=true
tick(slowed,{0:taps.read(0)})
assert.equal(slowed.bikes[0].air,0)
assert.equal(taps.read(0),0)
tick(slowed,{0:0})
assert(slowed.bikes[0].air>0&&!slowed.bikes[0].hop)
console.log('Short tap during a skipped Zoned tick activates Hop once')

for(const mode of ['survival','teams']){
 const match=game(0,0,{mode,bots:1})
 const [rider]=match.bikes
 Object.assign(rider,{x:-105,z:30,a:0,shield:30})
 const drive=(n,keys)=>{for(let i=0;i<n;i++)tick(match,[keys,0])}
 drive(60,4)
 assert(rider.boost&&Math.abs(rider.energy-2/3)<1e-8)
 const saved=rider.energy
 drive(60,0)
 assert(!rider.boost&&rider.energy===saved)
 drive(30,4)
 assert(rider.boost&&Math.abs(rider.energy-.5)<1e-8)
 const remaining=rider.energy
 drive(1,8)
 assert(!rider.boost&&rider.energy===remaining)
 drive(898,0)
 assert.equal(rider.energy,remaining)
 drive(1,0)
 assert.equal(rider.energy,1)
 assert.equal(rider.boostCD,0)
}
const holdOnly=new PowerLatch()
holdOnly.update(4,0);holdOnly.update(0,4)
assert.equal(holdOnly.read(0),0)
console.log('Hold, release, partial reuse, braking and 900-tick refill passed')
