import {polish} from './polish.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Local axes match the chassis: X forward, Y up, Z right.
export function cockpit(uniforms){
 const group=new T.Group()
 const black=new T.MeshPhongMaterial({color:0x11131e,specular:0x737788,shininess:46})
 const metal=new T.MeshPhongMaterial({color:0x52566a,specular:0xd8e2ff,shininess:60})
 if(uniforms){polish(black,uniforms,.22);polish(metal,uniforms,.72)}
 const accent=new T.MeshBasicMaterial()
 const parts=new Map()
 function add(m,g,x,y,z){
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(g.translate(x,y,z))
 }
 function rod(m,a,b,r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const dir=end.clone().sub(start)
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize())
  add(m,new T.CylinderGeometry(r,r,dir.length(),12).applyQuaternion(q),...start.lerp(end,.5).toArray())
 }
 for(const s of [-1,1]){
  const p=(x,y,z)=>[x,y,s*z]
  rod(metal,p(.52,1.16,.09),p(.56,1.225,.32),.033)
  rod(black,p(.56,1.225,.26),p(.56,1.225,.52),.04)
  rod(accent,p(.56,1.225,.49),p(.56,1.225,.505),.042)
  rod(metal,p(.56,1.225,.22),p(.69,1.25,.31),.017)
  rod(metal,p(.69,1.25,.31),p(.66,1.25,.53),.012)
  rod(black,p(.13,1.02,.48),p(.51,1.21,.38),.084)
  rod(accent,p(.392,1.15,.411),p(.411,1.16,.406),.087)
  add(black,new T.SphereGeometry(1,16,12).scale(.116,.078,.096),...p(.524,1.246,.378))
  for(let j=0;j<4;j++){
   const z=.323+j*.036
   rod(black,p(.535,1.295,z),p(.615,1.266,z),.022)
   add(metal,new T.SphereGeometry(.019,8,6),...p(.536,1.3,z))
  }
  for(let j=0;j<4;j++){
   const z=.326+j*.035
   add(metal,new T.SphereGeometry(1,10,7).scale(.034,.018,.016),...p(.503,1.317,z))
  }
  rod(accent,p(.452,1.296,.331),p(.452,1.296,.417),.006)
  rod(accent,p(.44,1.285,.331),p(.44,1.285,.417),.003)
  rod(metal,p(.35,1.167,.398),p(.39,1.184,.391),.091)
  rod(black,p(.56,1.22,.206),p(.56,1.22,.28),.061)
  rod(accent,p(.56,1.22,.247),p(.56,1.22,.259),.062)
  rod(metal,p(.516,1.175,.175),p(.588,1.26,.175),.039)
  rod(accent,p(.582,1.253,.175),p(.59,1.262,.175),.032)
 }
 const tilt=.57
 add(black,new T.BoxGeometry(.062,.199,.339).rotateZ(-tilt),.518,1.3,0)
 for(const [mat,list] of parts)group.add(new T.Mesh(mergeGeometries(list),mat))
 const c=document.createElement('canvas');c.width=320;c.height=160
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 const display=new T.Mesh(new T.PlaneGeometry(.306,.154),new T.MeshBasicMaterial({map}))
 display.rotation.set(0,-Math.PI/2,-tilt,'ZYX')
 display.position.set(.488,1.32,0);group.add(display)
 let last=''
 group.update=(bike,color,mph)=>{
  const speed=Math.round(bike.v*(mph?2.236936:3.6)),charge=Math.round(bike.energy*16)
  const key=[bike.gear,mph,bike.wet>.45].join('/')+'-'+speed+'-'+charge+color+bike.boost
  if(last===key)return
  last=key;accent.color.set(color)
  ctx.fillStyle='#060b17';ctx.fillRect(0,0,320,160)
  ctx.fillStyle=color;ctx.fillRect(0,0,320,5)
  ctx.font='italic bold 23px sans-serif'
  ctx.fillText((bike.boost?'BOOST':'SLIPLINE')+'   G'+(bike.gear||1)+(bike.wet>.45?'   WET':''),14,35)
  ctx.fillStyle='white';ctx.font='italic bold 96px sans-serif';ctx.fillText(speed,14,119)
  ctx.font='bold 26px sans-serif';ctx.fillText(mph?'MPH':'KM/H',212,116)
  for(let i=0;i<16;i++){ctx.fillStyle=i<charge?color:'#303447';ctx.fillRect(11+i*19,137,14,11)}
  map.needsUpdate=true
 }
 return group
}
