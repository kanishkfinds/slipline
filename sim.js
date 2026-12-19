import {beginCircuit,circuitTick} from './circuit.js'
import {cycleTick,prepareCycle} from './cycle.js'
import {available,powerMask,recharge,carryCooldowns,zonedSeconds} from './powers.js'
import {settings} from './rules.js'
import {ride,brakeDeceleration} from './handling.js'
import {conditions,setRoad} from './road.js'
import {blocked,pickups,maps} from './maps.js'
export const colors=['#ffdd08','#ff337e','#ff941a','#b07aff','#baff26','#18edff','#388aff','#27ffa1','#ff4945','#ff6dfd']
export const names=['Echo','Viper','Blaze','Flux','Volt','Nova','Drift','Ghost','Axel','Pixel']
export const edge=450,step=1/60
 export function spawn(id,score=0,deaths=0,map=0,others=[],count=10){
  let a=id*2*Math.PI/count+deaths*1.94,r=deaths?275:180
  for(let i=0;i<128;i++){
  const x=-Math.sin(a)*r,z=Math.cos(a)*r
  if(![0,12,24,36,48].some(d=>blocked(map,x+Math.sin(a+.13)*d,z-Math.cos(a+.13)*d,6))&&
  !others.some(b=>b.id!==id&&!b.dead&&Math.hypot(b.x-x,b.z-z)<54))break
  a+=.13
  if(i%22===21)r=195+(i%5)*32
  }
  return {map,gear:0,manual:0,previousPaddle:0,rev:0,shift:0,down:false,cut:0,tc:0,load:0,compression:0,grade:0,held:0,queued:0,hop:true,hopCD:0,boostCD:0,zoned:false,brake:0,hard:false,pressure:0,roll:0,rollRate:0,pitch:0,yaw:0,slip:0,drift:0,driftDir:0,driftCharge:0,reason:'',out:false,elimOrder:0,keys:0,think:0,id,x:-Math.sin(a)*r,z:Math.cos(a)*r,a:a+.13,v:32,turn:0,energy:1,boost:false,air:0,vy:0,shield:2,dead:0,score,deaths,trail:[]}
 }
 export function game(map=0,lives=0,options={},humans=1){
  const rules=settings(lives?{...options,mode:lives===1?'knockout':'survival'}:options,humans)
  const count=humans+rules.bots
  const bikes=[]
  for(let i=0;i<count;i++)bikes.push({...spawn(i,0,0,map,bikes,count),kind:i%4})
  if(rules.cycle)for(const p of bikes)prepareCycle(p,rules.cycle)
  // A visible first target in each clear starting lane, equally accessible.
  const items=pickups(map)
  for(const b of bikes){
   const x=b.x+Math.sin(b.a)*48,z=b.z-Math.cos(b.a)*48
   if(!blocked(map,x,z,5)&&!items.some(q=>Math.hypot(q.x-x,q.z-z)<12))
    items.push({x,z,type:2,cd:0})
  }
  const weather=Number.isInteger(options.weather)&&conditions[options.weather]?options.weather:0
  const state={map,weather,...rules,items,slow:0,phase:0,elim:rules.mode==='elim'?25:0,elimCount:0,bountyId:-1,time:rules.duration,bikes}
  if(['trial','race'].includes(rules.mode))beginCircuit(state)
  setRoad(state,maps[map].world)
  return state
 }
 export const move=ride
 function updateBounty(g){
  if(g.mode!=='bounty'){g.bountyId=-1;return}
  let top=null
  for(const b of g.bikes){
   if(b.out||b.score<=0)continue
   if(!top||b.score>top.score||(b.score===top.score&&(b.deaths<top.deaths||(b.deaths===top.deaths&&b.id<top.id))))top=b
  }
  g.bountyId=top?top.id:-1
 }
 // Solo recordings isolate AI decisions from cosmetic randomness.
 function roll(g){
  if(g.seed===undefined)return Math.random()
  g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0
  return g.seed/4294967296
 }
 function bot(p,g){
  const lvl=Math.min(3,Math.max(0,g.level|0))
  const style=Math.min(2,Math.max(0,g.botStyle|0))
  const styleSeek=[1,1.35,.72][style]
  let to=Math.atan2(-p.x,p.z)
  const r=Math.hypot(p.x,p.z)
  // Choose a reachable point ahead of a nearby opponent, favouring broadside passes.
  let best=[75,155,225,310][lvl]*styleSeek
  let target=null
  if(r<340)for(const q of g.bikes){
    if(p===q||q.dead||q.out||q.shield>.4)continue
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
    const weighted=(g.mode==='bounty'&&q.id===g.bountyId)?d*.65:d
    if(d<10||weighted>=best)continue
    const lead=Math.min(62,q.v*(.22+d/(p.v+q.v*.65)))
    const a=Math.atan2(dx+lead*Math.sin(q.a),-dz+lead*Math.cos(q.a))
    if(Math.cos(a-p.a)<(style===1?-.52:-.36))continue
    best=weighted;to=a;target=q
  }
  if(style===2&&target&&Math.hypot(target.x-p.x,target.z-p.z)<42){
   // Evasive bots veer slightly wide instead of diving into close-quarters trails.
   to+=(Math.sin(to-p.a)>=0?1:-1)*.45
  }
  // Divert to useful pickups in the forward field without ignoring walls.
  let closest=style===1?38:68
  for(const item of g.items){
   if(item.cd||available(p,item.type))continue
   const dx=item.x-p.x,dz=item.z-p.z,d=Math.hypot(dx,dz)
   if(d<closest&&dx*Math.sin(p.a)-dz*Math.cos(p.a)>d*.78){
    closest=d;to=Math.atan2(dx,-dz)
   }
  }
  if(roll(g)<.008)p.bias=(roll(g)-.5)*1.9
  let diff=to+(p.bias||0)*(best<158?.08:r>310?.25:1)+.15*Math.sin(g.time+p.id)-p.a
  let s=Math.sin(p.a),c=Math.cos(p.a),danger=false,trailSide=0
  const lookDist=[10,16,22,28][lvl]*(style===2?1.25:style===1?.9:1)
  for(let b of g.bikes)for(let i=b.trail.length-1;i>=0;i-=2){
   let q=b.trail[i],x=q[0]-p.x,z=q[1]-p.z,d=s*x-c*z,lat=x*c+z*s
   if(d>2&&d<lookDist&&Math.abs(lat)<(style===2?3.4:2.7)){danger=true;trailSide=lat>=0?-1:1;break}
  }
  // A boost can take more than 80 metres to brake. Probe the approach
  // at intervals short enough to catch narrow walls before committing.
  // Allow more clearance through the narrow Solar chicanes.
  const horizon=(g.map===2?85:18)+p.v*.36+p.v*p.v/(2*brakeDeceleration)
  function obstructed(x,z){
   return Math.max(Math.abs(x),Math.abs(z))>(g.zone??edge)-9||blocked(g.map,x,z,5)
  }
  let free=8
  while(free<horizon+32&&!obstructed(p.x+s*free,p.z-c*free))free+=10
  if(free<=horizon){
   // Score curved escape paths on both sides. Hold a line in a tie.
   let score=0
   for(let d=12;d<=52;d+=10){
    const ahead=Math.min(free*.5,d*.67)
    const x=p.x+s*ahead,z=p.z-c*ahead
    score+=Number(obstructed(x-c*d,z-s*d))-Number(obstructed(x+c*d,z+s*d))
   }
   const turn=score?score>0?2:1:Math.abs(p.turn)>.3?p.turn>0?2:1:-(p.x*c+p.z*s)>0?2:1
   return turn|(p.v>22?8:0)
  }
  let steer=Math.abs(Math.sin(diff))<.055&&Math.cos(diff)>0?0:Math.sin(diff)>0?2:1
  let jump=0
  if(danger){
   if(p.hop&&p.air===0)jump=16
   else steer=trailSide>0?2:1
  }
  const wantBoost=(r>160||best<62)&&p.energy===1&&free>horizon+22&&(!danger||jump>0)
  const wantGas=!danger&&Math.abs(Math.sin(diff))<.42&&lvl>=(style===1?0:1)
  const wantDrift=lvl>=2&&!danger&&steer>0&&p.v>24&&Math.abs(Math.sin(diff))>.62
  return steer|jump|(p.zoned&&danger&&!jump&&!g.slow?64:0)|(wantBoost?4:0)|(wantGas?32:0)|(wantDrift?256:0)
 }
 export function tick(g,inputs){
  if(g.time<=0)return
  setRoad(g,maps[g.map].world)
  for(const p of g.bikes)if(!p.out)recharge(p,step)
  if(g.circuit)return circuitTick(g,inputs,step,spawn)
  if(g.cycle)return cycleTick(g,inputs,step,bot,spawn)
  if(g.slow>0){
   g.slow=Math.max(0,Math.round(g.slow*60)-1)/60
   if(++g.phase%2){
    for(const p of g.bikes)if(!p.dead)p.queued|=inputs[p.id]&powerMask
    return
   }
  }
  for(const item of g.items)item.cd=Math.max(0,item.cd-step)
  g.time=Math.max(0,g.time-step)
  if(g.mode==='elim'&&g.time>0){
   g.elim-=step
   if(g.elim<=0){
    const active=g.bikes.filter(b=>!b.out)
    if(active.length>1){
     active.sort((a,b)=>(a.score-b.score)||(b.deaths-a.deaths)||(b.id-a.id))
     const victim=active[0]
     victim.out=true;victim.dead=1.6;victim.reason='ELIMINATED';victim.trail=[];victim.boost=false
     victim.elimOrder=++g.elimCount
    }
    g.elim=25
   }
  }
  const trailLife=g.trailLife||7
  for(let p of g.bikes){
   if(p.out)continue
   if(p.dead>0){p.dead-=step;if(p.dead<=0)Object.assign(p,spawn(p.id,p.score,p.deaths,g.map,g.bikes,g.bikes.length),carryCooldowns(p));continue}
   if(inputs[p.id]==null&&(!p.think||--p.think<=0)){p.keys=bot(p,g);p.think=[12,6,3,2][Math.min(3,g.level|0)]}
   p.keys=(inputs[p.id]??p.keys)|p.queued
   p.queued=0
   if((p.keys&64)&&!(p.held&64)&&p.zoned&&!g.slow){g.slow=zonedSeconds;g.phase=0;p.zoned=false}
   move(p,p.keys,step)
   for(const item of g.items)if(!item.cd&&!available(p,item.type)&&(p.x-item.x)**2+(p.z-item.z)**2<28){
    item.cd=g.mode==='rush'?4:12;p.pick=(p.pick||0)+1;p.reward=item.type
    p.zoned=true
   }
   const t=p.trail
   while(t.length&&t[0][2]-g.time>trailLife)t.shift()
   if(!t.length||t.at(-1)[2]-g.time>.049)t.push([p.x,p.z,g.time,p.boost?1:0])
  }
  const impacts=[]
  for(let p of g.bikes){
   if(p.dead)continue
   p.reason=p.v<1.5?'STALLED':Math.max(Math.abs(p.x),Math.abs(p.z))>edge?'OUT OF BOUNDS':blocked(g.map,p.x,p.z)?'IMPACT':''
   let hit=p.reason?p:null
   if(!hit&&!p.shield&&p.air<1.28)outer:for(let b of g.bikes){
    let t=b.trail
    for(let i=1;i<t.length;i++){
     let [x,z,time]=t[i]
     if(p===b&&time-g.time<.45)break
     let u=p.x-x,v=p.z-z
     if(Math.abs(u)>5||Math.abs(v)>5)continue
     let dx=t[i-1][0]-x,dz=t[i-1][1]-z,h=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
     if((u-h*dx)**2+(v-h*dz)**2<.64){hit=b;break outer}
    }
   }
   if(!hit&&!p.shield)for(const q of g.bikes){
     if(q===p||q.dead||q.shield||Math.abs(q.air-p.air)>1.25)continue
     const dx=p.x-q.x,dz=p.z-q.z
     if(dx*dx+dz*dz<1.56){
       if(Math.cos(p.a-q.a)<-.45){hit=p;p.reason='HEAD ON';break}
       // Separate glancing contacts and scrub forward speed.
       const nx=Math.cos(p.a),nz=Math.sin(p.a)
       const side=Math.sign(dx*nx+dz*nz)||1
       p.x+=nx*side*.15;p.z+=nz*side*.15;p.v*=.975
       p.slip-=side*.045
     }
   }
   if(hit)impacts.push([p,hit])
  }
  for(const [p,hit] of impacts){
   p.reason||=hit===p?'OWN TRAIL':'TRAIL HIT'
   if(hit!==p)hit.score+=g.mode==='bounty'&&p.id===g.bountyId?2:1
   p.energy=0;p.hop=p.zoned=false;p.dead=1.6;p.deaths++;p.out=!!g.lives&&p.deaths>=g.lives;p.trail=[];p.boost=false
   if(p.out&&!p.elimOrder)p.elimOrder=++g.elimCount
  }
  updateBounty(g)
  if(g.mode==='sprint'&&g.bikes.some(b=>b.score>=5))g.time=0
  if((g.lives||g.mode==='elim')&&g.bikes.filter(p=>!p.out).length<=1)g.time=0
 }
