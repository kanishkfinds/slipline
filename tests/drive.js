import {strict as assert} from 'node:assert'
import {Group} from 'three'
import {game,tick,step,move,spawn} from '../sim.js'
import {course} from '../circuit.js'
import {circuitView} from '../circuit-view.js'
import {roadState} from '../road.js'
import {BikeMotor} from '../motor.js'
import {powerBank,PowerUnit} from '../vendor/strada/power.js'

for(const rate of [44100,48000]){
 const synth=new BikeMotor(rate,powerBank(rate),PowerUnit)
 const left=new Float32Array(128),right=left.slice()
 for(let kind=0;kind<4;kind++){
  const state=synth.target.slice()
  state[0]=3900+kind*900;state[1]=state[2]=state[10]=1;state[29]=kind;state[82]=3
  synth.set(state)
  let energy=0
  for(let i=0;i<120;i++){
   synth.render(left,right)
   for(let j=0;j<128;j++)energy+=left[j]**2+right[j]**2
  }
  assert(energy>1&&energy<30720)
 }
}
const dry=spawn(0,0,0,11),wet={...dry,wet:1}
for(let i=0;i<40;i++){
 move(dry,10,step);move(wet,10,step)
}
assert(wet.v>dry.v&&wet.a<dry.a)
assert(roadState(1,0,39).rain===0&&roadState(1,0,39).wet>.5)
const rider=spawn(0,0,0,11)
move(rider,0,step)
const initial=rider.gear
move(rider,1024,step)
assert.equal(rider.gear,initial+1)
for(let i=0;i<330;i++)move(rider,0,step)
assert(!rider.manual)
for(let i=0;i<12;i++){
 const g=game(i,0,{mode:'race',bots:5,weather:i%5,level:i%4})
 while(g.time)tick(g,{})
 assert(g.winner!==null)
 assert.equal(g.bikes[g.winner].gate,course.length)
}
const records=new Map()
globalThis.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}
const scene=new Group(),view=circuitView(scene,()=>0)
const lap=game(11,0,{mode:'trial',weather:2})
view.begin(lap)
while(lap.time){tick(lap,{});view.tick(lap,false)}
assert.equal(records.size,1)
const next=game(11,0,{mode:'trial',weather:2})
view.begin(next)
for(let i=0;i<68;i++)tick(next,{})
view.draw(next,0)
const ghost=scene.children[0].children[0]
assert(ghost.visible)
assert(Math.hypot(ghost.position.x-next.bikes[0].x,ghost.position.z-next.bikes[0].z)<.25)
delete globalThis.localStorage
console.log('Stereo bike audio, wet grip, shifting, 12 circuits and recorded ghost playback passed')
