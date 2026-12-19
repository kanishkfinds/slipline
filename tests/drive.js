import {strict as assert} from 'node:assert'
import {step,move,spawn} from '../sim.js'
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
const dry={...spawn(0),v:32},wet={...dry,wet:1}
for(let i=0;i<40;i++){
 move(dry,10,step);move(wet,10,step)
}
assert(wet.v>dry.v&&wet.a<dry.a)
assert(roadState(1,0,39).rain===0&&roadState(1,0,39).wet>.5)
const rider=spawn(0)
move(rider,0,step)
const initial=rider.gear
move(rider,1024,step)
assert.equal(rider.gear,initial+1)
for(let i=0;i<330;i++)move(rider,0,step)
assert(!rider.manual)
