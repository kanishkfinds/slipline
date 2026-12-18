import {WebGLRenderer} from 'three'
export const presets=[
 [.63,520000,35,.3,512],
 [.88,960000,56,.65,768],
 [1.2,1650000,80,1,1024],
 [1.65,3200000,120,1.6,2048]
]
export function raceRenderer(canvas){
 if(!canvas.getContext('webgl2',{alpha:true,antialias:true})){
  document.body.textContent='WebGL 2 is required. Enable hardware acceleration and reload.'
  throw Error('No WebGL 2')
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.title='Graphics interrupted'})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 return new WebGLRenderer({canvas,alpha:true,antialias:true})
}
let inspect,failed=false
export async function openStudio(canvas){
 if(!navigator.gpu||failed||location.protocol==='file:')return null
 try{
  if(!inspect)inspect=await (await import('./studio.mjs')).studio(canvas)
  return inspect
 }catch(e){failed=true;console.warn('Using WebGL garage',e);return null}
}
