import {available,powerMask,recharge,carryCooldowns,zonedSeconds} from './powers.js'
import {settings,trailLife,teamTarget,teamScores} from './rules.js'
import {ride,brakeDeceleration,cruiseSpeed} from './handling.js'
import {conditions,setRoad} from './road.js'
import {blocked,edge,maps} from './maps.js'
export const colors=['#ffdd08','#ff337e','#ff941a','#b07aff','#baff26','#18edff','#388aff','#27ffa1','#ff4945','#ff6dfd']
export const names=['Echo','Viper','Blaze','Flux','Volt','Nova','Drift','Ghost','Axel','Pixel']
export {edge}
export const step=1/60
 export function spawn(id,score=0,deaths=0,map=0,others=[],count=10){
  let a=id*2*Math.PI/count+deaths*1.94
  const r=edge-15
  // The outer ring is clear of scenery. Prefer a clear approach on respawn.
  if(deaths){
   let best=-1,angle=a
   for(let i=0;i<64;i++){
    const candidate=a+i*Math.PI/32,x=-Math.sin(candidate)*r,z=Math.cos(candidate)*r
    const clearance=Math.min(50,...others.filter(b=>b.id!==id&&!b.dead).map(b=>Math.hypot(b.x-x,b.z-z)))
    if(clearance>best){best=clearance;angle=candidate}
    if(best===50)break
   }
   a=angle
  }
  return {map,gear:0,manual:0,previousPaddle:0,rev:0,shift:0,down:false,cut:0,tc:0,load:0,compression:0,grade:0,held:0,queued:0,hop:true,hopCD:0,boostCD:0,zoned:false,brake:0,hard:false,pressure:0,roll:0,rollRate:0,pitch:0,yaw:0,slip:0,drift:0,driftDir:0,driftCharge:0,reason:'',out:false,elimOrder:0,keys:0,think:0,id,x:-Math.sin(a)*r,z:Math.cos(a)*r,a:a+.13,v:cruiseSpeed,turn:0,energy:1,boost:false,air:0,vy:0,shield:2,dead:0,score,deaths,trail:[]}
 }
 export function game(map=0,lives=0,options={},humans=1){
  map=0
  const rules=settings(lives?{...options,mode:'survival'}:options,humans)
  const count=humans+rules.bots
  const bikes=[]
  for(let i=0;i<count;i++)bikes.push({...spawn(i,0,0,map,bikes,count),kind:i%4})
  // Keep stable slot references for the instanced renderer and network updates.
  const items=[1,3].map(cd=>({x:0,z:0,type:2,cd}))
  const weather=Number.isInteger(options.weather)&&conditions[options.weather]?options.weather:0
  const state={map,weather,...rules,items,slow:0,phase:0,elimCount:0,time:rules.duration,bikes}
  setRoad(state,maps[map].world)
  return state
 }
 export function move(p,k,dt,c){
  p.lastX=p.x;p.lastZ=p.z
  ride(p,k,dt,c)
 }
 function hidePickup(g,item){
  item.remaining=0
  item.cd=item.delay=4+roll(g)*5
 }
 function updatePickups(g){
  for(const item of g.items){
   if(!item.cd){
    if((item.remaining-=step)<=0)hidePickup(g,item)
    continue
   }
   item.cd=Math.max(0,item.cd-step)
   if(item.cd)continue
   for(let attempt=0;attempt<32;attempt++){
    const x=(roll(g)*2-1)*(edge-16),z=(roll(g)*2-1)*(edge-16)
    if(Math.hypot(x,z)>edge-16||blocked(g.map,x,z,9))continue
    if(g.bikes.some(b=>!b.dead&&!b.out&&Math.hypot(b.x-x,b.z-z)<22))continue
    if(g.items.some(q=>q!==item&&!q.cd&&Math.hypot(q.x-x,q.z-z)<60))continue
    Object.assign(item,{x,z,remaining:14+roll(g)*8})
    break
   }
   if(!(item.remaining>0))item.cd=.5
  }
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
  if(r<170)for(const q of g.bikes){
    if(p===q||g.mode==='teams'&&p.id%2===q.id%2||q.dead||q.out||q.shield>.4)continue
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)

    if(d<10||d>=best)continue
    const lead=Math.min(62,q.v*(.22+d/(p.v+q.v*.65)))
    const a=Math.atan2(dx+lead*Math.sin(q.a),-dz+lead*Math.cos(q.a))
    if(Math.cos(a-p.a)<(style===1?-.52:-.36))continue
    best=d;to=a;target=q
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
  let diff=to+(p.bias||0)*(best<158?.08:r>155?.25:1)+.15*Math.sin(g.time+p.id)-p.a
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
   return Math.hypot(x,z)>edge-9||blocked(g.map,x,z,5)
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
  const wantBoost=(r>100||best<62)&&p.energy>0&&free>horizon+22&&(!danger||jump>0)
  const wantGas=!danger&&(p.v<18||Math.abs(Math.sin(diff))<.42&&lvl>=(style===1?0:1))
  const wantDrift=lvl>=2&&!danger&&steer>0&&p.v>24&&Math.abs(Math.sin(diff))>.62
  return steer|jump|(p.zoned&&danger&&!jump&&!g.slow?64:0)|(wantBoost?4:0)|(wantGas?32:0)|(wantDrift?256:0)
 }
 // Return half the normal component and redirect the rest along the surface.
 function bounce(p,nx,nz){
  const dx=Math.sin(p.a-p.slip),dz=-Math.cos(p.a-p.slip)
  const inward=dx*nx+dz*nz
  if(inward>=0)return
  const tangent=dz*nx-dx*nz
  const outward=Math.max(.04,-inward*.5)
  const side=(Math.abs(tangent)<1e-6?1:Math.sign(tangent))*Math.sqrt(1-outward*outward)
  const heading=Math.atan2(nx*outward-nz*side,-nz*outward-nx*side)
  p.a+=Math.atan2(Math.sin(heading-p.a),Math.cos(heading-p.a))
  p.yaw=p.slip=0
 }
 function sceneryContact(p,map){
  const distance=Math.hypot(p.x,p.z),limit=edge-.5
  if(distance>limit){
   const nx=p.x/distance,nz=p.z/distance
   p.x=nx*limit;p.z=nz*limit
   bounce(p,-nx,-nz)
  }
  for(const boxes of [map.blocks,map.posts])for(const [x,z,w,d] of boxes){
   const dx=p.x-x,dz=p.z-z
   const px=w/2+.5-Math.abs(dx),pz=d/2+.5-Math.abs(dz)
   if(px<=0||pz<=0)continue
   const nx=px<pz?Math.sign(dx)||1:0,nz=px<pz?0:Math.sign(dz)||1
   p.x+=nx*px;p.z+=nz*pz
   bounce(p,nx,nz)
  }
 }
 export function contacts(g){
  const map=maps[g.map]
  for(const p of g.bikes)if(!p.dead&&!p.out)sceneryContact(p,map)
  for(const p of g.bikes)for(const q of g.bikes){
   if(q.id<=p.id||p.dead||q.dead||p.out||q.out||Math.abs(q.air-p.air)>1.25)continue
   const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
   // Use the previous separation for the normal so boosted bikes cannot
   // swap sides in one tick. Combined travel is at most 1.83 metres.
   if(d>=1.25)continue
   const x=p.lastX-q.lastX,z=p.lastZ-q.lastZ,len=Math.hypot(x,z)
   const nx=len?x/len:1,nz=len?z/len:0
   const push=(1.25-dx*nx-dz*nz)/2
   p.x+=push*nx;p.z+=push*nz;q.x-=push*nx;q.z-=push*nz
   bounce(p,nx,nz);bounce(q,-nx,-nz)
   sceneryContact(p,map);sceneryContact(q,map)
  }
 }
 function applyImpacts(g,impacts){
  const scores=g.mode==='teams'&&impacts.length?teamScores(g.bikes):null
  for(const [p,hit] of impacts){
   p.reason||=hit===p?'OWN TRAIL':'TRAIL HIT'

   p.hop=p.zoned=false;p.dead=1.6;p.deaths++;p.out=!!g.lives&&p.deaths>=g.lives;p.trail=[];p.boost=false
   if(p.out&&!p.elimOrder)p.elimOrder=++g.elimCount
   if(hit!==p){
    hit.score++
    if(scores&&++scores[hit.id%2]>=teamTarget){
     g.time=0
     return
    }
   }
  }
  if(g.lives&&g.bikes.length>1&&g.bikes.filter(p=>!p.out).length<=1)g.time=0
 }
 export function tick(g,inputs){
  if(g.time<=0)return
  const impacts=[]
  setRoad(g,maps[g.map].world)
  for(const p of g.bikes)if(!p.out)recharge(p,step)
  g.time=Math.max(0,Math.round(g.time*60)-1)/60
  if(g.slow>0){
   g.slow=Math.max(0,Math.round(g.slow*60)-1)/60
   if(++g.phase%2){
    for(const p of g.bikes)if(!p.dead){
     p.queued|=inputs[p.id]&powerMask
     if(inputs[p.id]!=null&&!(inputs[p.id]&4)){p.boost=false;p.held&=~4}
    }
    return applyImpacts(g,impacts)
   }
  }
  updatePickups(g)
  const lifetime=g.trailLife??trailLife
  for(let p of g.bikes){
   if(p.out)continue
   if(p.dead>0){p.dead-=step;if(p.dead<=0)Object.assign(p,spawn(p.id,p.score,p.deaths,g.map,g.bikes,g.bikes.length),carryCooldowns(p));continue}
   if(inputs[p.id]==null&&(!p.think||--p.think<=0)){p.keys=bot(p,g);p.think=[12,6,3,2][Math.min(3,g.level|0)]}
   p.keys=(inputs[p.id]??p.keys)|p.queued
   p.queued=0
   if((p.keys&64)&&!(p.held&64)&&p.zoned&&!g.slow){g.slow=zonedSeconds;g.phase=0;p.zoned=false}
   move(p,p.keys,step)
   for(const item of g.items)if(!item.cd&&!available(p,item.type)&&(p.x-item.x)**2+(p.z-item.z)**2<28){
    hidePickup(g,item);p.pick=(p.pick||0)+1;p.reward=item.type
    p.zoned=true
   }
  }
  contacts(g)
  for(const p of g.bikes){
   if(p.dead||p.out)continue
   const t=p.trail
   while(t.length&&t[0][2]-g.time>lifetime)t.shift()
   if(p.v>0&&(!t.length||t.at(-1)[2]-g.time>.049))t.push([p.x,p.z,g.time,p.boost?1:0])
  }
  for(let p of g.bikes){
   if(p.dead)continue
   let hit=null
   if(!p.shield&&p.air<1.28)outer:for(let b of g.bikes){
    // Teammates can cross one another's trails. Own trails still count.
    if(g.mode==='teams'&&p!==b&&p.id%2===b.id%2)continue
    // The bike body occupies the leading end of its trail.
    if(b!==p&&Math.hypot(b.x-p.x,b.z-p.z)<1.5)continue
    let t=b.trail
    // The last metre is still under the bike even when the trail ages at a stop.
    let end=t.length
    if(p===b)while(end&&(p.x-t[end-1][0])**2+(p.z-t[end-1][1])**2<1.04**2)end--
    for(let i=1;i<end;i++){
     let [x,z,time]=t[i]
     if(p===b&&time-g.time<.45)break
     let u=p.x-x,v=p.z-z
     if(Math.abs(u)>5||Math.abs(v)>5)continue
     let dx=t[i-1][0]-x,dz=t[i-1][1]-z,h=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
     if((u-h*dx)**2+(v-h*dz)**2<.64){hit=b;break outer}
    }
   }
   if(hit)impacts.push([p,hit])
  }
  applyImpacts(g,impacts)
 }
