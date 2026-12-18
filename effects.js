import * as T from 'three'
import {burstSound} from './audio.js'
import {scenery} from './scenery.js'
export const itemColors=['#ffbc28','#45ffdb','#d389ff']
export function terrainProps(root,g,height){
 const temp=new T.Group();root.add(temp)
 const disposeScene=scenery(root,g.map,height)
 const obj=new T.Object3D()
 const gem=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),g.items.length)
 const ring=new T.InstancedMesh(new T.TorusGeometry(3.7,.11,6,28),new T.MeshBasicMaterial(),g.items.length)
 temp.add(gem,ring)
 g.items.forEach(({x,z,type},i)=>{
 let color=new T.Color(itemColors[type])
 gem.setColorAt(i,color);ring.setColorAt(i,color)
 })
 return {
 update(t){
 g.items.forEach(({x,z,cd},i)=>{
 let y=height(x,z),s=cd?0:1
 obj.position.set(x,y+2.6+.5*Math.sin(t*.003+i),z);obj.rotation.set(.2,t*.002,0);obj.scale.set(s,1.96*s,s);obj.updateMatrix();gem.setMatrixAt(i,obj.matrix)
 obj.rotation.set(-Math.PI/2,0,0);obj.position.y=y+.25;obj.scale.setScalar(s);obj.updateMatrix();ring.setMatrixAt(i,obj.matrix)
 })
 gem.instanceMatrix.needsUpdate=ring.instanceMatrix.needsUpdate=true
 },
 dispose(){disposeScene();root.remove(temp);for(let m of temp.children){m.dispose();m.geometry.dispose();m.material.dispose()}}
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

// A single pooled draw call for all rear tire sparks, including nearby rivals.
export function tireSparks(root){
 const count=192,life=new Float32Array(count),v=new Float32Array(count*3)
 const pos=new Float32Array(count*6),color=new Float32Array(count*6)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(color,3).setUsage(T.DynamicDrawUsage))
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 lines.frustumCulled=false;root.add(lines)
 let cursor=0
 function emit(p,b,dx,dz,height,dt,quality){
  if(b.dead||p.air>.025||b.v<5)return
  const stress=Math.min(1,p.pressure*.92+Math.abs(b.slip)*6+Math.abs(p.roll)*1.5+p.compression+(b.boost?.24:0))
  if(stress<.12)return
  let n=Math.min(12,Math.floor(quality*dt*198*stress+Math.random()))
  const x=p.x-dx,z=p.z-dz,y=height(x,z)+.052
  while(n--){
   const i=cursor++%count,k=i*6,j=i*3
   const side=(Math.random()>.5?1:-1)*(2+Math.random()*6)
   const drag=1+Math.random()*4-b.v*.36
   const spread=Math.sign(side)*(.19+Math.random()*.14)
   life[i]=.12+Math.random()*.21+dt
   pos[k]=x-dz*spread-dx*.16;pos[k+1]=y;pos[k+2]=z+dx*spread-dz*.16
   pos[k+3]=pos[k];pos[k+4]=pos[k+1];pos[k+5]=pos[k+2]
   v[j]=-dx*drag-dz*side;v[j+1]=.8+Math.random()*3.4;v[j+2]=-dz*drag+dx*side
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
   v[j+1]-=19*age
   for(let a=0;a<3;a++){
    pos[k+a]+=v[j+a]*age
    pos[k+3+a]=pos[k+a]-v[j+a]*.026
   }
   const glow=Math.min(1,life[i]*8)
   color[k]=glow;color[k+1]=glow*.65;color[k+2]=glow*.14
   color[k+3]=glow*.6;color[k+4]=glow*.11
  }
  lines.visible=!!active
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
 return {emit,update}
}
