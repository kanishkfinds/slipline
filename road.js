// Shared across solo replays, the room host and every bike, including bots.
export const conditions=['Arena default','Changing','Dry','After rain','Rain']
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function roadState(mode,world,seconds){
 if(!mode)mode=world===1?4:world===6?1:world===3?3:2
 if(mode===1){
  // Offset the wet surface from the passing storm so the deck dries slowly.
  const phase=(seconds+14)%84
  return {rain:smooth((phase-8)/16)*smooth((49-phase)/13),
   wet:smooth((phase-10)/18)*smooth((81-phase)/32)}
 }
 return {rain:mode===4?1:0,wet:mode===4?1:mode===3?.69:0}
}
export function setRoad(g,world){
 const {rain,wet}=roadState(g.weather,world,g.cycle?-g.trailClock:g.duration-g.time)
 for(const b of g.bikes){b.rain=rain;b.wet=wet}
}

// Automatic sequential box. Hysteresis prevents repeated shifts at cruise speed.
const redline=[0,14,22,31,42,56,76]
export function drivetrain(p,keys,dt){
 const v=p.v
 if(!p.gear){
  p.gear=1
  while(p.gear<6&&v>redline[p.gear]*.95)p.gear++
 }
 p.shift=Math.max(0,(p.shift||0)-dt)
 p.manual=Math.max(0,(p.manual||0)-dt)
 const paddle=keys&~p.previousPaddle&1536
 p.previousPaddle=keys&1536
 if(!p.shift&&!p.air){
  if(paddle)p.manual=5
  const up=p.gear<6&&(p.manual?!!(paddle&1024)||v>redline[p.gear]*1.01:v>redline[p.gear]*.96)
  const down=p.gear>1&&!up&&(p.manual?!!(paddle&512)&&v<redline[p.gear-1]||v<redline[p.gear-1]*.38:v<redline[p.gear-1]*.79)
  if(up||down){
   p.gear+=up?1:-1
   p.down=down
   p.shift=.115
  }
 }
 p.cut=Math.sin(p.shift*Math.PI/.115)
 const ratio=clamp(v/redline[p.gear])
 const target=Math.max(.16,ratio+(p.down?p.cut*.075:0)+(p.air?.07:0))
 p.rev=(p.rev??target)+(target-(p.rev??target))*(1-Math.exp(-22*dt))
 const demand=p.brake?0:p.boost?1:keys&32?.9:.22
 p.load=(p.load||0)+(demand-(p.load||0))*(1-Math.exp(-dt*14))
 // Lateral and longitudinal tire forces share a finite contact patch.
 const wet=p.wet||0
 const lateral=clamp(Math.abs(p.yaw)*v/56)
 const longitudinal=p.pressure*.74+p.load*(p.boost?.53:.32)
 p.tc=p.drift?0:clamp((Math.hypot(lateral,longitudinal)-1+wet*.21)*3)
 const reserve=Math.sqrt(Math.max(.32,1-longitudinal**2))
 return (1-wet*.17)*(1-lateral*(1-reserve)*.6)
}
