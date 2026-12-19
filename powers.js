// Shared silhouettes for the floating beacons, HUD and touchscreen.
export const powers=[
 {name:'Boost',color:'#ffbe24',key:'Shift',bit:4,path:'M15 1 3 14H10L8 23 21 9H14Z'},
 {name:'Hop',color:'#41ffbf',key:'Space',bit:16,path:'M2 12 12 2 22 12 18 15 14 11V18H10V11L6 15ZM3 20H21V23H3Z'},
 {name:'Zoned',color:'#c78bff',key:'E',bit:64,path:'M4 2H20V5H18V8L14 12 18 16V19H20V22H4V19H6V16L10 12 6 8V5H4ZM9 5V7L12 10 15 7V5ZM9 19H15L12 16Z'}
]
export function available(p,type){
 return type===0?p.energy>0:type===1?p.hop:p.zoned
}

// Keep short taps until a simulation tick consumes them, including on a slow host.
export const powerMask=4|16|64
export class PowerLatch {
 pending=0
 update(next,previous){
  this.pending|=next&~previous&powerMask
 }
 read(keys){
  const sampled=keys|this.pending
  this.pending=0
  return sampled
 }
}
