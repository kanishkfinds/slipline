// Optional second context, loaded only when opening the inspection bay.
import * as T from 'three/webgpu'

import {racer,rides} from './model.js'
export async function studio(canvas){
 const renderer=new T.WebGPURenderer({canvas,antialias:false})
 await renderer.init()
 if(!renderer.backend.isWebGPUBackend){renderer.dispose();throw Error('No WebGPU')}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,100)
 renderer.toneMapping=T.ACESFilmicToneMapping
 let lost=false
 renderer.onDeviceLost=()=>{lost=true}
 scene.add(new T.HemisphereLight(0xdeeaff,0x5e628e,2))
 const key=new T.DirectionalLight(0xfff6f0,3.6)
 key.position.set(-4,5,3);scene.add(key)
 const strip=new T.PointLight(0xbfb1ff,22,9)
 scene.add(strip)
 const pool=new T.PointLight(0xffffff,3,3)
 pool.position.set(0,.38,.13);scene.add(pool)
 scene.background=new T.Color(0x0a0f1b)
 const base=new T.Mesh(new T.CylinderGeometry(3.4,3.6,.18,96),new T.MeshStandardMaterial({color:0x303944,roughness:.35,metalness:.7}))
 base.position.y=-.095;scene.add(base)
 const rim=new T.DirectionalLight(0xb0eaff,4);rim.position.set(0,2,-3);scene.add(rim)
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
   model=racer(rides[i][2],true,i);scene.add(model);index=i;ring.material.color.set(rides[i][2])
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
