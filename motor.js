import {PowerUnit,powerBank} from './vendor/strada/power.js'

// Transmit bike state at graphics rate, interpolate it inside the audio thread.
export class BikeMotor {
 constructor(rate,cars,Unit){
  const sine=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
  this.unit=new Unit(rate,{sine,cars})
  this.x=new Float32Array(103)
  this.x[0]=1500;this.x[19]=1
  this.target=this.x.slice()
  this.delta=new Float32Array(103)
  this.rate=rate
 }
 set(data){
  if(data[29]!==this.unit.carId)this.unit.select(data[29])
  this.target.set(data)
 }
 render(left,right){
  const n=left.length,x=this.x,y=this.target
  if(!y[10]&&x[10]<.0001){left.fill(0);right.fill(0);return}
  const slew=(1-Math.exp(-n*85/this.rate))/n
  for(let i=0;i<x.length;i++)this.delta[i]=(y[i]-x[i])*slew
  this.unit.process(left,right,x,this.delta)
  for(let i=0;i<x.length;i++)x[i]+=n*this.delta[i]
 }
}

export async function installMotor(ctx,output){
 if(!ctx.audioWorklet)return
 const source=`
 const Unit=${PowerUnit.toString()}
 const Motor=${BikeMotor.toString()}
 class Processor extends AudioWorkletProcessor {
  constructor(o){
   super()
   this.motor=new Motor(sampleRate,o.processorOptions,Unit)
   this.port.onmessage=e=>this.motor.set(e.data)
  }
  process(inputs,outputs){
   this.motor.render(outputs[0][0],outputs[0][1])
   return true
  }
 }
 registerProcessor('slipline-motor',Processor)`
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 try{
  await ctx.audioWorklet.addModule(url)
  const cars=powerBank(ctx.sampleRate)
  const node=new AudioWorkletNode(ctx,'slipline-motor',{numberOfInputs:0,outputChannelCount:[2],processorOptions:cars})
  const level=ctx.createGain()
  level.gain.value=.57
  node.connect(level).connect(output)
  const data=new Float32Array(103)
  let active=false,failed=false
  node.onprocessorerror=()=>{failed=true;node.disconnect()}
  return (p,helmet,rate)=>{
   if(failed)return false
   if(!p&&!active)return true
   active=!!p
   data[10]=p?1:0
   if(p){
    const kind=p.kind||0
    data[0]=(p.rev||.52)*cars[kind].rpm*rate
    data[1]=p.boost||p.keys&32?1:p.pressure>.1?0:.23
    data[2]=p.load||0
    data[3]=p.v/73
    data[9]=p.cut||0
    data[14]=helmet?1:0
    data[19]=helmet?.9:1
    data[29]=kind
    data[33]=p.tc||0
    data[82]=p.gear||1
    data[84]=p.down?1:0
    data[85]=p.pressure
   }
   node.port.postMessage(data)
   return true
  }
 }finally{URL.revokeObjectURL(url)}
}
