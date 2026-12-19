// Keep the eleven-bit network format. A partial stick deflection alternates
// steering and coasting on simulation ticks, independent of display rate.
export function padInput(pad, sensitivity){
 if(!pad)return {mask:0,steer:0}
 const held=i=>pad.buttons[i]?.pressed
 const x=pad.axes[0]||0
 const steer=held(14)?-1:held(15)?1:Math.sign(x)*Math.min(1,Math.max(0,Math.abs(x)-.12)*sensitivity/.88)
 const look=n=>Math.abs(pad.axes[n]||0)>.16?pad.axes[n]:0
 return {steer,lookX:look(2),lookY:look(3),mask:(held(0)?4:0)|(held(1)?8:0)|(held(2)?256:0)|(held(3)?16:0)|
 (held(4)?64:0)|(held(6)?8:0)|(held(7)?32:0)}
}
export function steering(){
 let fraction=0,last=0
 return x=>{
  if(Math.sign(x)!==last){last=Math.sign(x);fraction=0}
  if(!x)return 0
  fraction+=Math.abs(x)
  if(fraction<1)return 0
  fraction--
  return x<0?1:2
 }
}
