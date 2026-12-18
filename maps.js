// Each obstacle is centered at x,z with a width and depth in metres.
const signs=[-1,1],four=fn=>signs.flatMap(i=>signs.map(j=>fn(i,j)))
const ring=(r,w,gap)=>four((i,j)=>[r*i,(r+gap)*j/2,w,r-gap]).flatMap(([x,z,w,h])=>[[x,z,w,h],[z,x,h,w]])
const comb=Array.from({length:6},(_,i)=>[-300+i*120,i%2?150:-150,12,360])
export const maps=[
 ['Cherrywood Japan','Blossom groves • Rolling hills',0,[-290,-116,116,290].flatMap(x=>[-235,-72,72,235].map(z=>[x,z,18,18]))],
 ['Cyberpunk Beijing','Midnight rain • Four gates',1,ring(102,9,34)],
 ['Solar Expanse','Desert heat • Staggered lanes',2,comb],
 ['Arctic Norway','Aurora • Double perimeter',3,[...ring(225,12,55),...four((i,j)=>[72*i,72*j,66,66])]],
 ['Sunset Rio','Coastal heights • Hilltop battle',4,four((i,j)=>[i*175,j*175,92,92])],
 ['Golden Dubai','Moonrise • Blind turns',5,comb.map(([x,z])=>[z,x,360,10])],
 ['Lake Como','Alpine sun • Rolling ridges',6,[-240,-120,0,120,240].flatMap((x,i)=>[-270,-135,0,135,270].map(z=>[x,z+(i%2?42:0),22,22]))],
 ['Volcanic Iceland','Lava fields • Double ring',7,[...ring(310,8,44),...ring(126,9,26)]],
 ['Sakura Pass','Japan • Forest chicanes',0,[-300,-210,-120,-30,60,150,240,330].flatMap((z,i)=>[-1,1].map(k=>[Math.sin(i)*70+92*k,z,32,54]))],
 ['Neon Metropolis','Rain district • Elevated rail',1,[-290,-174,-58,58,174,290].flatMap(x=>[-290,-174,-58,58,174,290].filter(z=>Math.abs(x)!==Math.abs(z)).map(z=>[x,z,53,53]))],
 ['Pacific Dusk','Los Angeles • Dockyard ramps',8,[-1,1].flatMap(i=>[-1,1].flatMap(j=>[[i*220,j*98,46,8],[i*225,j*162,8,34]]))],
 ['Blacksite','Test chamber • Banked circuit',9,[]]
].map(([name,hint,world,blocks])=>{
 const gates=world===0?[-1,1].flatMap(sign=>[[0,sign*76,40],[0,sign*329,58]]):[]
 const posts=gates.flatMap(([x,z,w])=>[-1,1].map(sign=>[x+sign*w*.36,z,w*.062,w*.062]))
 return {name,hint,world,blocks,posts,gates}
})
export function ground(n,x,z){
 const r=Math.hypot(x,z)
 switch(n){
 case 0:{
 let u=Math.min(Math.abs(x),Math.abs(Math.abs(x)-140),Math.abs(Math.abs(x)-300))
 let v=Math.min(Math.abs(z),Math.abs(Math.abs(z)-140),Math.abs(Math.abs(z)-300))
 return u<36&&v<36&&r>60?6*Math.cos(u*Math.PI/72)**2*Math.cos(v*Math.PI/72)**2:0
 }
 case 1:return 10*(1-Math.cos(Math.min(r,150)*Math.PI/150))
 case 2:return 5+5*Math.cos(x*Math.PI/60)
 case 3:return 4*(2-Math.cos(x*.027)-Math.cos(z*.027))
 case 4:return 24*Math.cos(Math.min(1,r/175)*Math.PI/2)**2
 case 5:return 9+8*Math.sin(x*.022)*Math.cos(z*.031)
 case 6:return 7+6*Math.cos(.038*r)
 case 11:{
 const side=Math.max(Math.abs(x),Math.abs(z))
 const outer=32*Math.max(0,(side-358)/92)**2
 const u=Math.abs(Math.abs(x)-92),v=Math.abs(Math.abs(z)-112)
 return outer+(u<40&&v<60?11*Math.cos(u*Math.PI/80)**2*Math.cos(v*Math.PI/120)**2:0)
 }
 case 10:{
 // Short quarter banks and flat lanes on the apron.
 let dx=Math.min(Math.abs(Math.abs(x)-104),Math.abs(Math.abs(x)-300))
 let dz=Math.min(Math.abs(Math.abs(z)-54),Math.abs(Math.abs(z)-280))
 if(dx>32||dz>52)return 0
 return 8.5*Math.cos(dx*Math.PI/64)**2*Math.cos(Math.max(0,dz-14)*Math.PI/76)**2
 }
 case 8:return 5*(1+Math.sin(z*.039))
 default:return 0
 }
}
export function blocked(n,x,z,pad=.5){
 const hit=([a,b,w,h])=>Math.abs(x-a)<w/2+pad&&Math.abs(z-b)<h/2+pad
 return maps[n].blocks.some(hit)||maps[n].posts.some(hit)
}
export function pickups(n){
 const list=[]
 for(let i=0;i<3;i++)for(let j=0;j<10;j++){
 const a=j*Math.PI/5+.13+i*.13
 let r=[95,211,365][i]
 while(blocked(n,-Math.sin(a)*r,Math.cos(a)*r,7)&&r>40)r-=9
 if(r>40)list.push({x:-Math.sin(a)*r,z:Math.cos(a)*r,type:(j+i+2)%3,cd:0})
 }
 return list
}
