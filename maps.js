// Cherrywood Japan. Coordinates and obstacle dimensions are in metres.
export const edge=337.5
const blocks=[-174,-87,87,174].flatMap(x=>[-120,120].map(z=>[x,z,7,7]))
const gates=[-1,1].flatMap(sign=>[[0,sign*66,16],[0,sign*228,20]])
const posts=gates.flatMap(([x,z,w])=>[-1,1].map(sign=>[x+sign*w*.36,z,w*.062,w*.062]))
export const maps=[{name:'Cherrywood Japan',hint:'Blossom groves • Flat meadow',world:0,blocks,posts,gates}]
export function ground(){return 0}
export function blocked(n,x,z,pad=.5){
 const hit=([a,b,w,h])=>Math.abs(x-a)<w/2+pad&&Math.abs(z-b)<h/2+pad
 return Math.hypot(x,z)>edge-pad||blocks.some(hit)||posts.some(hit)
}
