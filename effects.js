import * as T from 'three'
import {burstSound} from './audio.js'
import {scenery} from './scenery.js'
import {powers} from './powers.js'
export const itemColors=powers.map(power=>power.color)
function beacon({color,path}){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 c.translate(96,96)
 const aura=c.createRadialGradient(0,0,48,0,0,96)
 aura.addColorStop(0,color+'88');aura.addColorStop(1,color+'00')
 c.fillStyle=aura;c.fillRect(-96,-96,192,192)
 c.strokeStyle=c.shadowColor=color;c.shadowBlur=13;c.lineWidth=5;c.lineJoin='round'
 c.beginPath()
 for(let i=0;i<6;i++)c.lineTo(61*Math.sin(i*Math.PI/3),61*Math.cos(i*Math.PI/3))
 c.closePath();c.fillStyle='#050917';c.fill();c.stroke()
 c.scale(3.4,3.4);c.translate(-12,-12)
 c.fillStyle=color;c.fill(new Path2D(path),'evenodd')
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
}
export function terrainProps(root,g,height){
 const temp=new T.Group();root.add(temp)
 const landmarks=scenery(root,g.map,height)
 const obj=new T.Object3D()
 const groups=powers.map((power,type)=>{
  const items=g.items.filter(v=>v.type===type)
  if(!items.length)return null
  const icons=new T.InstancedMesh(new T.PlaneGeometry(8.4,8.4),beacon(power),items.length)
  const ring=new T.InstancedMesh(new T.TorusGeometry(3.9,.13,6,36),new T.MeshBasicMaterial({color:power.color,toneMapped:false}),items.length)
  for(const mesh of [icons,ring]){
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   temp.add(mesh)
  }
  return {items,icons,ring}
 }).filter(Boolean)
 return {
 update(t,camera){
  landmarks.update(t)
  for(const {items,icons,ring} of groups){
   let n=0,m=0
   for(const {x,z,cd} of items){
    const age=(g.mode==='rush'?4:12)-cd
    if(cd&&age>.36)continue
    const y=height(x,z)
    if(!cd){
     obj.position.set(x,y+3.25+.32*Math.sin(t*.003+x),z)
     obj.quaternion.copy(camera.quaternion)
     const proximity=Math.min(1,obj.position.distanceTo(camera.position)/25)
     obj.scale.setScalar(proximity*(1+.044*Math.sin(t*.005+z)))
     obj.updateMatrix();icons.setMatrixAt(n++,obj.matrix)
    }
    obj.rotation.set(-Math.PI/2,0,0)
    obj.position.set(x,y+.18+(cd?age*7:0),z)
    obj.scale.setScalar(cd?Math.max(0,1-age/.36):1)
    obj.updateMatrix();ring.setMatrixAt(m++,obj.matrix)
   }
   icons.count=n;ring.count=m
   icons.instanceMatrix.needsUpdate=ring.instanceMatrix.needsUpdate=true
  }
 },
 dispose(){
  landmarks.dispose();root.remove(temp)
  for(const m of temp.children){m.dispose();m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}
 }
}
}
export function explosions(root,flare){
 const effects=[]
 const shards=new T.TetrahedronGeometry(1),halo=new T.RingGeometry(.91,1,56),o=new T.Object3D()
 const tire=new T.TorusGeometry(.36,.105,7,22)
 const dust=document.createElement('canvas');dust.width=dust.height=128
 const c=dust.getContext('2d')
 for(let i=0;i<140;i++){
 const a=i*2.4,r=Math.random()**.65*42,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r
 const grad=c.createRadialGradient(x,y,0,x,y,19)
 grad.addColorStop(0,'#ffffff80');grad.addColorStop(1,'#ffffff00')
 c.fillStyle=grad;c.fillRect(x-19,y-19,38,38)
 }
 const cloud=new T.CanvasTexture(dust)
 function explode(x,y,z,color,distance,heading){
 burstSound(distance)
 let group=new T.Group()
 group.position.set(x,y+1,z);root.add(group)
 let particles=new T.InstancedMesh(shards,new T.MeshBasicMaterial(),96)
 particles.frustumCulled=false
 const wheels=[-1,1].map(s=>{
 const w=new T.Mesh(tire,new T.MeshBasicMaterial({color:0x15111a}))
 group.add(w);return w
 })
 const smoke=Array.from({length:11},(_,i)=>{
 const f=new T.Sprite(new T.SpriteMaterial({map:cloud,depthWrite:false,transparent:true}))
 group.add(f);return f
 })
 const sparks=[]
 for(let i=0;i<96;i++){
 particles.setColorAt(i,new T.Color(i%5?0xffe2ad:0x21191b))
 let a=Math.random()*Math.PI*2,v=4+Math.random()*10
 sparks.push([Math.cos(a)*v,Math.random()*13-2,Math.sin(a)*v])
 }
 const ring=new T.Mesh(halo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
 ring.rotation.x=-Math.PI/2;ring.position.y=-.53
 group.add(ring,particles)
 const flash=flare(group,0xffb44e,0,0,0,12,12),core=flare(group,0xffeccc,0,0,0,6,6)
 effects.push({group,particles,sparks,ring,flash,core,heading,smoke,wheels,t:0})
 }
 function update(dt){
 for(let i=effects.length-1;i>=0;i--){
 let e=effects[i],t=e.t+=dt*.77
 if(t>=.94){
 root.remove(e.group);e.particles.dispose();e.group.children.forEach(m=>m.material.dispose());effects.splice(i,1);continue
 }
 e.flash.material.opacity=2.7*Math.exp(-8*t);e.core.material.opacity=4*Math.exp(-13*t)
 e.wheels.forEach((w,j)=>{
 const a=e.heading+j*3.14+.45,d=1+t*(3+j)
 w.position.set(Math.sin(a)*d,Math.max(-.52,(5+j*2)*t-10*t*t),-Math.cos(a)*d)
 w.rotation.set(t*7,j+t*4,t*9)
 })
 e.smoke.forEach((f,j)=>{
 const age=Math.max(0,t-.012*j)
 const d=(.44+age*2.6)*(j%4)*.39
 f.position.set(Math.sin(j*4)*d,age*(1.6+j*.32)-.36,Math.cos(j*4)*d)
 f.scale.setScalar(1.4+age*3.1)
 f.material.rotation=j+t*.47
 const hot=Math.exp(-age*(4+j%4))
 f.material.color.setRGB(.046+hot*2,.039+hot*1.23,.046+hot*.38)
 f.material.opacity=Math.min(.86,age*30)*Math.max(0,1-t/.94)
 })
 
 e.ring.scale.setScalar(1+11*t);e.ring.material.opacity=Math.max(0,.35-t*1.5)
 e.sparks.forEach(([x,y,z],j)=>{
 o.position.set(x*t,y*t-11*t*t,z*t);o.rotation.set(t*7+j,t*19,t*11)
 o.scale.set(.13,.42,.13).multiplyScalar(1-t);o.updateMatrix();e.particles.setMatrixAt(j,o.matrix)
 })
 e.particles.instanceMatrix.needsUpdate=true
 }
 }
 return {explode,update}
}

// Pooled draw calls for rear tire sparks, fire embers and fiery drift steam.
function fireCloudTexture(){
 const size=64,data=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x-size/2)/(size/2),v=(y-size/2)/(size/2),r=Math.hypot(u,v)
  const wisp=.72+.28*Math.sin(x*.31+Math.cos(y*.27)*2.2)*Math.cos(y*.29-Math.sin(x*.22)*1.8)
  const a=Math.max(0,1-r*r)*Math.max(0,1-r)*wisp
  const k=(y*size+x)*4
  data[k]=data[k+1]=data[k+2]=255;data[k+3]=Math.round(Math.min(1,a*1.15)*255)
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
 tex.needsUpdate=true
 return tex
}
export function tireSparks(root){
 const count=288,life=new Float32Array(count),kind=new Uint8Array(count),v=new Float32Array(count*3)
 const pos=new Float32Array(count*6),color=new Float32Array(count*6)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(color,3).setUsage(T.DynamicDrawUsage))
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 lines.frustumCulled=false;root.add(lines)
 const cloudTex=fireCloudTexture(),plumeGroup=new T.Group(),plumeCount=64
 root.add(plumeGroup)
 const plumes=Array.from({length:plumeCount},(_,i)=>{
  const fire=i%2===0
  const s=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending}))
  s.visible=false;plumeGroup.add(s)
  return {s,fire,life:0,max:1,vx:0,vy:0,vz:0,spin:0,size:.6,hot:0}
 })
 let cursor=0,plumeCursor=0
 function emit(p,b,dx,dz,height,dt,quality,world=-1){
  if(b.dead||p.air>.025||b.v<5)return
  const driftMag=b.drift?1:Math.min(1,Math.max(0,(Math.abs(b.slip)-.11)*4))
  const stress=Math.min(1.4,p.pressure*.92+Math.abs(b.slip)*6+Math.abs(p.roll)*1.5+p.compression+(b.boost?.24:0)+driftMag*.65)
  const spray=(b.wet>.25||world===2)&&b.v>16
  if(stress<.12&&!spray)return
  const fiery=!!(b.drift||Math.abs(b.slip)>.13)
  const charged=b.driftCharge>.75
  const driftSign=b.drift||Math.sign(b.slip)||1
  let n=Math.min(fiery?20:12,Math.floor(quality*dt*(fiery?290:198)*stress+Math.random()))
  const x=p.x-dx,z=p.z-dz,y=height(x,z)+.052
  while(n--){
   const i=cursor++%count,k=i*6,j=i*3
   const side=fiery?-driftSign*(2.5+Math.random()*7.5)+(Math.random()-.5)*2.4:(Math.random()>.5?1:-1)*(2+Math.random()*6)
   const drag=(fiery?2.2:1)+Math.random()*4.5-b.v*(fiery?.24:.36)
   const spread=fiery?-driftSign*(.18+Math.random()*.22):Math.sign(side)*(.19+Math.random()*.14)
   life[i]=(fiery?.22:.12)+Math.random()*(fiery?.28:.21)+dt
   kind[i]=charged?2:fiery?1:0
   pos[k]=x-dz*spread-dx*.16;pos[k+1]=y;pos[k+2]=z+dx*spread-dz*.16
   pos[k+3]=pos[k];pos[k+4]=pos[k+1];pos[k+5]=pos[k+2]
   v[j]=-dx*drag-dz*side;v[j+1]=(fiery?1.5:.8)+Math.random()*(fiery?5.2:3.4);v[j+2]=-dz*drag+dx*side
  }
  if(fiery||spray){
   let m=Math.min(4,Math.floor(quality*dt*(fiery?72:22)*(.5+driftMag)+Math.random()))
   while(m--){
    const pl=plumes[plumeCursor++%plumeCount]
    const side=-driftSign*(1.2+Math.random()*3.4)+(Math.random()-.5)*1.4
    const back=b.v*.16+Math.random()*2.5
    pl.surface=fiery?0:b.wet>.25?1:world
    pl.life=pl.max=(pl.fire?.34:.54)+Math.random()*.2
    pl.s.position.set(x-dz*driftSign*-.22-dx*.3,y+.22,z+dx*driftSign*-.22-dz*.3)
    pl.vx=-dx*back-dz*side;pl.vy=(pl.fire?2.4:1.9)+Math.random()*2.6;pl.vz=-dz*back+dx*side
    pl.spin=(Math.random()-.5)*4;pl.size=(pl.fire?.65:.85)+Math.random()*.45
    pl.hot=charged?1:0;pl.s.material.rotation=Math.random()*Math.PI*2;pl.s.visible=true
   }
  }
 }
 function update(dt){
  let active=0
  for(let i=0;i<count;i++){
   if(life[i]<=0)continue
   const k=i*6,j=i*3
   if((life[i]-=dt)<=0){color.fill(0,k,k+6);continue}
   active++
   const age=pos[k]===pos[k+3]&&pos[k+2]===pos[k+5]?Math.random()*.055:dt
   const fk=kind[i]
   v[j+1]-=(fk?8.5:19)*age
   for(let a=0;a<3;a++){
    pos[k+a]+=v[j+a]*age
    pos[k+3+a]=pos[k+a]-v[j+a]*(fk?.042:.026)
   }
   const glow=Math.min(1,life[i]*(fk?4.5:8))
   if(fk===2){
    color[k]=glow;color[k+1]=glow*.78;color[k+2]=glow*(glow>.6?.95:.22)
    color[k+3]=glow*.85;color[k+4]=glow*.34;color[k+5]=glow*.05
   }else if(fk===1){
    color[k]=glow;color[k+1]=glow*(.18+.65*glow);color[k+2]=glow*(glow>.75?.35:.03)
    color[k+3]=glow*.85;color[k+4]=glow*.14;color[k+5]=0
   }else{
    color[k]=glow;color[k+1]=glow*.65;color[k+2]=glow*.14
    color[k+3]=glow*.6;color[k+4]=glow*.11;color[k+5]=0
   }
  }
  lines.visible=!!active
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
  let pActive=0
  for(const pl of plumes){
   if(pl.life<=0)continue
   if((pl.life-=dt)<=0){pl.s.visible=false;continue}
   pActive++
   const t=1-pl.life/pl.max
   pl.s.position.x+=pl.vx*dt;pl.s.position.y+=pl.vy*dt;pl.s.position.z+=pl.vz*dt
   pl.vx*=Math.exp(-dt*2.8);pl.vz*=Math.exp(-dt*2.8);pl.vy+=dt*1.4
   pl.s.material.rotation+=pl.spin*dt
   pl.s.scale.setScalar(pl.size*(1+t*(pl.fire?2.1:3.0)))
   if(pl.surface){
    pl.s.material.color.setHex(pl.surface===1?0x83cfff:0xffb765)
    pl.s.material.opacity=Math.sin(t*Math.PI)*.17
   }else if(pl.fire){
    const cool=Math.max(0,1-t)
    if(pl.hot)pl.s.material.color.setRGB(1,.45+.5*cool,.18+.72*cool*cool)
    else pl.s.material.color.setRGB(1,.18+.72*cool,.04+.45*cool*cool)
    pl.s.material.opacity=Math.min(1,t*8)*cool*.72
   }else{
    const ember=Math.exp(-t*3.2)
    pl.s.material.color.setRGB(.14+.85*ember,.11+.34*ember,.13+.05*ember)
    pl.s.material.opacity=Math.min(1,t*6)*Math.max(0,1-t)*.56
   }
  }
  plumeGroup.visible=!!pActive
 }
 return {emit,update}
}
