// Seeded paint layers. These never consume the simulation's random stream.
import * as T from 'three'
function brush(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d',{willReadFrequently:true})
}
function oval(c,x,y,w,h,a,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
}

// Equirectangular environment. Linear half-float sun radiance survives downsampling.
export function daylight(){
 const w=2048,h=1024,r=brush(414),c=surface(w,h)
 let grad=c.createLinearGradient(0,235,0,540)
 for(const [at,col] of [[0,'#418bd1'],[.55,'#70bfef'],[.84,'#66baf2'],[.96,'#f8f1cd'],[1,'#719577']])grad.addColorStop(at,col)
 c.fillStyle=grad;c.fillRect(0,0,w,h)
 const sunX=1150,sunY=474
 const glow=c.createRadialGradient(sunX,sunY,5,sunX,sunY,73)
 glow.addColorStop(0,'#fffbe0');glow.addColorStop(.4,'#fff2b984');glow.addColorStop(1,'#ffefac00')
 c.fillStyle=glow;c.fillRect(0,320,w,220)
 function cloud(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  const lobes=[]
  for(let i=-5;i<=5;i++){
   const b=1-Math.abs(i)*.15
   lobes.push([i*11,-b*(6+r()*14),8+b*r()*18])
  }
  oval(c,0,0,73,5,-.018,'#e1ebf2')
  for(const [u,v,d] of lobes)oval(c,u,v*.52,d,Math.max(d,-v*.52+3),0,'#c1d6e7')
  for(const [u,v,d] of lobes){
   oval(c,u-1,v,d*.96,d*.92,0,'#fffef3')
   oval(c,u-2,v+d*.39,d*.97,d*.64,0,'#eef4f5')
   for(let i=0;i<7;i++)oval(c,u-d*.83+r()*d,v-d*.5+r()*d,d*.37,d*.36,0,'#fffef3')
  }
  for(let i=0;i<32;i++)oval(c,r()*152-76,1-r()*6,r()*24+.1,.1+r()*1.8,-.03,i%3?'#dae8ec':'#fffef0')
  c.restore()
 }
 for(let i=0;i<24;i++)cloud(i*86+22,345+r()*65,.6+r()*.85)
 for(let i=0;i<19;i++){
  let x=i*112+25
  if(Math.abs(x-sunX)>78)cloud(x,471+r()*24,.6+r()*.65)
 }
 cloud(924,483,.92);cloud(1260,491,.72)
 // Broad ridges, then progressively darker, finer brush marks on the foothills.
 for(let j=0;j<3;j++){
  const col=['#86abc1','#638e97','#487a70'][j]
  let drift=0
  for(let x=0;x<w;x++){
   drift=drift*.91+r()*1.4-.7
   const t=x*Math.PI*2/w
   const y=492+j*8+Math.sin(t*(10+j)+2*j)*7+Math.sin(t*26+j)*4+Math.sin(t*61)*1.2+drift
   c.fillStyle=col;c.fillRect(x,y,1,80)
   if(j)oval(c,x,y,1+r()*2,.3+r()*4,0,col)
   if(j===0&&r()<.48)oval(c,x,y+4+r()*5,5,.3+r(),.76,'#f0f3df66')
  }
 }
 for(let i=0;i<7800;i++)oval(c,r()*w,300+r()*220,1+r()*9,r()*.9,-.12,r()<.5?'#ffffff13':'#3162800c')
 const bytes=c.getImageData(0,0,w,h).data,data=new Uint16Array(bytes.length)
 const half=T.DataUtils.toHalfFloat,linear=Array.from({length:256},(_,i)=>half((i/255)**2.2))
 for(let i=0;i<bytes.length;i+=4){
  const x=i/4%w-sunX,y=Math.floor(i/4/w)-sunY
  const sun=x*x+y*y<63?6:0
  for(let j=0;j<3;j++)data[i+j]=sun?half(sun*(1-.25*j)):linear[bytes[i+j]]
  data[i+3]=15360
 }
 const sky=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 sky.wrapS=T.RepeatWrapping;sky.magFilter=T.LinearFilter;sky.minFilter=T.LinearMipmapLinearFilter
 sky.generateMipmaps=true;sky.needsUpdate=true
 return sky
}

// A repeating gouache swatch. R/G encode the normal, B roughness, A dry-brush pigment.
let brushMap
export function swatch(){
 if(brushMap)return brushMap
 const n=512,c=surface(n,n),r=brush(51)
 c.fillStyle='#888';c.fillRect(0,0,n,n)
 for(let i=0;i<13500;i++){
  const x=r()*n,y=r()*n,l=(i<1200?28:i<4000?12:5)*(.25+r()),a=r()*.8-.75
  const color=r()<.49?'#1919193a':'#ffffff44'
  for(const u of [x,x+(x<n/2?n:-n)])for(const v of [y,y+(y<n/2?n:-n)]){
   if(u< -50||u>n+50||v< -50||v>n+50)continue
   oval(c,u,v,l,.15+l*.22,a,color)
   oval(c,u,v+l*.19,l*.91,.45,a,color)
  }
 }
 const b=c.getImageData(0,0,n,n).data,d=new Uint8Array(b.length)
 const value=(x,y)=>b[4*((x&511)+n*(y&511))]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n),v=value(x,y)
  d[i]=128+.54*(value(x-1,y)-value(x+1,y))
  d[i+1]=128+.54*(value(x,y-1)-value(x,y+1))
  d[i+2]=Math.min(255,108+.82*v);d[i+3]=v
 }
 const tex=new T.DataTexture(d,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 brushMap=tex
 return tex
}
