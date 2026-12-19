import {installMotor} from './motor.js'
let engineVoice,rainfall,spray
// Lightweight procedural effects. No audio files or network fetches.
let ctx,master,motor,whine,rev,wind,noise,prev={},muted=false
let ambience,tread,turbine,bass,passing,pan,passLevel,rush
function filteredNoise(type,freq,q){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
 src.buffer=noise;src.loop=true
 filter.type=type;filter.frequency.value=freq;filter.Q.value=q
 level.gain.value=0
 src.connect(filter).connect(level).connect(effects)
 src.start(0,Math.random()*.9)
 return {filter,level}
}
export function unlock(){
 if(!window.AudioContext)return
 if(ctx){ctx.resume();return}
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=muted?0:mix.master*.007;const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-10;limiter.ratio.value=5;limiter.attack.value=.004
 effects=ctx.createGain();music=ctx.createGain()
 effects.connect(master);music.connect(master);volume(mix)
 master.connect(limiter).connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 rev=ctx.createGain();rev.gain.value=0;rev.connect(effects)
 function loop(type){
 const o=ctx.createOscillator();o.type=type;o.connect(rev);o.start();return o
 }
 motor=loop('triangle');whine=loop('sine');bass=loop('sine')
 installMotor(ctx,effects).then(voice=>{engineVoice=voice}).catch(()=>{ /* Oscillator fallback */ })
 rainfall=filteredNoise('highpass',3100,.55)
 spray=filteredNoise('bandpass',1200,.9)
 ambience=filteredNoise('bandpass',500,.6)
 wind=filteredNoise('lowpass',900,.5)
 tread=filteredNoise('bandpass',1650,2.8)
 rush=filteredNoise('bandpass',420,.8)
 turbine=loop('sine')
 passing=ctx.createOscillator();passing.type='triangle'
 pan=ctx.createStereoPanner();passLevel=ctx.createGain();passLevel.gain.value=0
 passing.connect(passLevel).connect(pan).connect(effects);passing.start()

}
export function toggle(value=!muted){
 muted=value
 if(ctx)master.gain.setTargetAtTime(muted?0:mix.master*.007,ctx.currentTime,.018)
 return muted
}
function tone(f,to,d,v,type='sine',delay=0){
 if(!ctx||muted)return
 const t=ctx.currentTime+delay,env=ctx.createGain(),src=type==='noise'?ctx.createBufferSource():ctx.createOscillator()
 let pitch
 if(type==='noise'){
 src.buffer=noise
 let lp=ctx.createBiquadFilter();src.connect(lp).connect(env);pitch=lp.frequency
 }else{src.type=type;src.connect(env);pitch=src.frequency}
 pitch.setValueAtTime(f,t);pitch.exponentialRampToValueAtTime(to,t+d)
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+d)
 env.connect(effects);src.start(t);src.stop(t+d+.02)
}
export function burstSound(distance){
 let v=1/(1+distance*.085)
 tone(185,27,.78,.88*v,'triangle');tone(7000,90,.98,.8*v,'noise');tone(82,30,.65,.42*v,'sine',.06)
 for(let i=0;i<5;i++)tone(1600+500*i,120,.13,v*.15,'noise',.04*i)
}
export function sound(p,slow,time,helmet=false,rival=null,heading=0,victory=false,world=-1){
 if(!ctx)return
 let t=ctx.currentTime,alive=p&&!p.dead&&time>0
 const set=(param,value,tau=.055)=>param.setTargetAtTime(value,t,tau)
 const speed=alive?p.v/73:0,rate=slow?.61:1
 const slip=alive&&!p.air?Math.min(1,Math.abs(p.slip)*5+p.pressure*.78+p.compression*.6+(p.drift?.45:0)):0
 const detailed=engineVoice?.(alive?p:null,helmet,rate)
 set(rainfall.level.gain,alive?(p.rain||0)*(helmet?.053:.105):0,.14)
 set(spray.level.gain,alive&&!p.air?(p.wet||0)*speed*(.35+slip*.42):0)
 set(spray.filter.frequency,650+speed*2300)
 set(rev.gain,alive&&!detailed?(helmet?.064:.049)*(p.boost?1.22:1):0,.034)
 set(ambience.level.gain,alive?(world===9?.095:.035)*(helmet?.55:1):0,.19)
 set(ambience.filter.frequency,world===1?3700:world===9?148:world===2?640:900,.24)
 set(wind.level.gain,speed*speed*(helmet?.38:.28))
 set(wind.filter.frequency,(430+speed*1370)*rate)
 set(tread.level.gain,alive&&!p.air?(.028+slip*.48)*Math.sqrt(speed):0,.025)
 set(tread.filter.frequency,(590+speed*900+slip*1450)*rate,.036)
 set(rush.level.gain,alive&&p.boost?.48:0,.08)
 set(rush.filter.frequency,(280+speed*830)*rate)
 let volume=0
 if(alive&&rival&&!rival.dead){
  const x=rival.x-p.x,z=rival.z-p.z,d=Math.max(1,Math.hypot(x,z))
  if(d<48){
   const closing=((p.v*Math.sin(p.a)-rival.v*Math.sin(rival.a))*x+(rival.v*Math.cos(rival.a)-p.v*Math.cos(p.a))*z)/d
   set(passing.frequency,(83+2.7*rival.v)*rate*340/(340-closing),.04)
   set(pan.pan,Math.max(-1,Math.min(1,(x*Math.cos(heading)+z*Math.sin(heading))/d)),.03)
   volume=.19*(1-d/48)**2
  }
 }
 set(passLevel.gain,volume,.04)
 if(!p){prev={};return}
 if(alive&&mix.music&&t>=next&&!muted){
  const root=[55,55,41.2,49][(beat>>3)%4]
  const osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.type='triangle';osc.frequency.value=root*[1,2,3,4,1,3,2,6][beat%8]
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.19,t+.015)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.62)
  osc.connect(gain).connect(music);osc.start(t);osc.stop(t+.65)
  beat++;next=Math.max(t,next)+.25
 }
 const gear=p.gear||1
 if(alive&&prev.gear>0&&gear!==prev.gear&&t>shift){
  tone(gear>prev.gear?170:84,gear>prev.gear?58:240,.105,.11,'triangle');shift=t+.16
 }
 const f=(35+105*(p.rev||.4))*rate*[1,1.6,.59,1.23][p.kind]
 if(prev.kind!==p.kind)motor.type=['sine','triangle','triangle','sine'][p.kind]
 set(motor.frequency,f,.06);set(whine.frequency,f*(p.kind===2?1.09:2.03),.09)
 set(bass.frequency,f*.503,.08)
 set(turbine.frequency,f*(p.boost?4.01:1.012),.12)
 if(alive&&prev.boost&&!p.boost)tone(2100,180,.4,.18,'noise')
 if(alive&&slip>.75&&!(prev.slip>.75))tone(3300,720,.19,.15,'noise')
 if(p.boost&&!prev.boost){tone(500,6800,.65,.35,'noise');tone(85,880,.57,.24,'triangle')}
 if(p.air&&!prev.air)tone(190,950,.33,.24)
 if(!p.air&&prev.air&&!p.dead){
  tone(118,38,.32,.29+.25*p.compression)
  tone(4200,180,.22,.31,'noise')
  tone(265,85,.14,.15,'triangle',.065)
 }
 if(slow&&!prev.slow)tone(920,56,1,.25)
 if(!p.dead&&prev.dead)tone(220,660,.48,.18)
 if(p.brake&&!prev.brake)tone(1500,140,.52,.24,'noise')
 if((p.pick||0)>(prev.pick||0)||p.score>prev.score)[440,660,880].forEach((n,i)=>tone(n,n,.31,.19,'sine',i*.075))
 if(time===0&&prev.time>0)(victory?[330,440,550,660]:[330,294,220,165]).forEach((n,i)=>tone(n,n,.75,.22,'triangle',i*.14))
 prev={gear,slip,kind:p.kind,boost:p.boost,air:p.air,slow,dead:p.dead,score:p.score,pick:p.pick,brake:p.brake,time}
}

let music,effects,mix={master:82,music:22,effects:90},next=0,beat=0,shift=0
export function volume(values){
 mix=values
 if(!ctx)return
 for(const [bus,target] of [[master,muted?0:mix.master*.007],[effects,mix.effects*.01],[music,mix.music*.01]])
  bus.gain.setTargetAtTime(target,ctx.currentTime,.025)
}
export function cue(n=0){
 tone(n===0?740:n===1?990:440, n===0?510:n===1?1320:440,.11,n?.17:.055)
}
