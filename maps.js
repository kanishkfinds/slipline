// Cherrywood Japan. Coordinates and obstacle dimensions are in metres.
export const edge=225
const blocks=[-145,-58,58,145].flatMap(x=>[-117.5,-36,36,117.5].map(z=>[x,z,9,9]))
const gates=[-1,1].flatMap(sign=>[[0,sign*38,20],[0,sign*164.5,29]])
const posts=gates.flatMap(([x,z,w])=>[-1,1].map(sign=>[x+sign*w*.36,z,w*.062,w*.062]))
export const maps=[{name:'Cherrywood Japan',hint:'Blossom groves • Rolling hills',world:0,blocks,posts,gates}]
function ridge(d){
 d=Math.abs(d)
 return Math.min(d,Math.abs(d-70),Math.abs(d-150))
}
export function ground(n,x,z){
 const u=ridge(x),v=ridge(z)
 return u<18&&v<18&&x*x+z*z>900?3*Math.cos(u*Math.PI/36)**2*Math.cos(v*Math.PI/36)**2:0
}
export function blocked(n,x,z,pad=.5){
 const hit=([a,b,w,h])=>Math.abs(x-a)<w/2+pad&&Math.abs(z-b)<h/2+pad
 return blocks.some(hit)||posts.some(hit)
}
