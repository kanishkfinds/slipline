// The race scene stays frozen while the photo camera moves independently.
export function photoMode(canvas,renderShot,finish){
 const $=s=>document.querySelector(s),bar=$('#photobar')
 const presets=[[.91,.21,5.7],[-2.39,.12,5.2],[1.57,.05,4.9],[0,1.13,13],[0,.16,8]]
 let focus=null,drag=null,shot=0,dirty=true
 let yaw,pitch,distance
 function angle(n){
  shot=n%presets.length
  ;[yaw,pitch,distance]=presets[shot]
  $('#photoAngle').textContent=['Quarter','Front','Side','Aerial','Chase'][shot]
  dirty=true
 }
 function close(){
  if(!focus)return
  focus=drag=null;bar.hidden=true;document.body.classList.remove('takingPhoto')
  finish()
 }
 function draw(){
  if(!focus||!dirty)return
  dirty=false
  renderShot(focus,yaw,pitch,distance,+$('#lens').value,+$('#tilt').value)
 }
 function save(){
  dirty=true;draw()
  canvas.toBlob(blob=>{
   if(!blob)return
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob)
   link.download='Slipline-'+Date.now()+'.png'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  },'image/png')
 }
 $('#saveShot').onclick=save
 $('#resumeShot').onclick=close
 $('#photoAngle').onclick=()=>angle(shot+1)
 $('#lens').oninput=$('#tilt').oninput=()=>{dirty=true}
 window.addEventListener('resize',()=>{dirty=true})
 canvas.addEventListener('wheel',e=>{
  if(!focus)return
  e.stopImmediatePropagation();e.preventDefault()
  distance=Math.max(2.6,Math.min(35,distance*Math.exp(Math.sign(e.deltaY)*.11)));dirty=true
 },{capture:true,passive:false})
 canvas.addEventListener('pointerdown',e=>{
  if(!focus)return
  e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!focus)return
  e.stopImmediatePropagation()
  if(drag?.id!==e.pointerId)return
  yaw+=(drag.x-e.clientX)*.009
  pitch=Math.max(-.24,Math.min(1.45,pitch+(drag.y-e.clientY)*.006))
  drag.x=e.clientX;drag.y=e.clientY;dirty=true
 },true)
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 return {draw,close,get active(){return !!focus},
  open(b,t){
   focus={x:b.x,z:b.z,a:b.a,id:b.id,air:b.air,t,b}
   angle(0);bar.hidden=false;document.body.classList.add('takingPhoto')
  },
  key(e){
   if(e.code==='Escape'||e.code==='KeyO')close()
   else if(e.code==='KeyC')angle(shot+1)
   else if(e.code==='Enter'){e.preventDefault();save()}
  }
 }
}
