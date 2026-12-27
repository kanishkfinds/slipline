// Optional second context, loaded only when opening the inspection bay.
import * as T from 'three/webgpu'

import {daylight} from './pigment.js'
import {racer,rides} from './model.js'
export async function studio(canvas){
 const renderer=new T.WebGPURenderer({canvas,antialias:false})
 await renderer.init()
 if(!renderer.backend.isWebGPUBackend){renderer.dispose();throw Error('No WebGPU')}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,100)
 renderer.toneMapping=T.ACESFilmicToneMapping
 let lost=false
 renderer.onDeviceLost=()=>{lost=true}
 scene.add(new T.HemisphereLight(0xc7e5ff,0x9f835d,1.6))
 const key=new T.DirectionalLight(0xffe5b0,2.6)
 key.position.set(-4,5,3);scene.add(key)
 const strip=new T.PointLight(0xffe1ac,6,9)
 scene.add(strip)
 const pool=new T.PointLight(0xffffff,1.2,3)
 pool.position.set(0,.38,.13);scene.add(pool)
 // Match the painted horizon while retaining the inspection camera and turntable.
 const sky=daylight()
 sky.flipY=true
 const globe=new T.Mesh(new T.SphereGeometry(64,48,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,depthWrite:false,toneMapped:false}))
 scene.add(globe)
 const base=new T.Mesh(new T.CylinderGeometry(3.4,3.6,.18,96),new T.MeshStandardMaterial({color:0x97805f,roughness:.91,metalness:.04}))
 base.position.y=-.095;scene.add(base)
 const rim=new T.DirectionalLight(0xc6ebff,2);rim.position.set(0,2,-3);scene.add(rim)
 const ring=new T.Mesh(new T.TorusGeometry(2.85,.009,6,120),new T.MeshBasicMaterial())
 ring.rotation.x=-Math.PI/2;scene.add(ring)
 let model,index,yaw=.35,drag=null,stamp=0
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.009;drag=e.clientX}}
 return (i,t,reduce,exposure)=>{
  renderer.toneMappingExposure=exposure
  if(lost)throw Error('Studio device lost')
  strip.position.set(Math.sin(t*.00075)*3,2.5,2)
  if(index!==i){
   pool.color.set(rides[i][2])
   if(model){scene.remove(model);model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
   model=racer(rides[i][2],true,i)
   const inks=new Map()
   model.traverse(o=>{
    const m=o.material
    if(!m?.isMeshStandardMaterial)return
    if(!inks.has(m)){
     const color=new T.Color(0x27374a).add(m.color)
     inks.set(m,new T.MeshToonNodeMaterial({color,normalMap:m.normalMap,normalScale:m.normalScale}))
    }
    o.material=inks.get(m)
   })
   for(const m of inks.keys())m.dispose()
   scene.add(model);index=i;ring.material.color.set(rides[i][2])
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.position.set(0,1.42,Math.max(5.1,6.9/camera.aspect));camera.lookAt(0,.92,0);camera.updateProjectionMatrix()
  if(drag===null&&!reduce)yaw+=Math.min(50,t-stamp)*.00019
  stamp=t;model.rotation.y=yaw;model.userData.pose(0,false,t)
  renderer.render(scene,camera)
 }
}
