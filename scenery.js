import * as T from 'three'
import {swatch} from './pigment.js'
import {maps,edge} from './maps.js'

// A small kit of meshes, batched by shape and material for the entire arena.
export function scenery(root,index,height){
 const {blocks,world,gates}=maps[index]
 const group=new T.Group(),matrix=new T.Object3D()
 root.add(group)
 const batches=new Map()
 let seed=71+index
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function part(shape,color,x,y,z,w,h,d,tilt=0,yaw=0,lit=false){
 const key=shape+lit
 if(!batches.has(key))batches.set(key,{shape,lit,items:[]})
 matrix.position.set(x,y,z);matrix.rotation.set(0,yaw,tilt,'YXZ');matrix.scale.set(w,h,d);matrix.updateMatrix()
 batches.get(key).items.push([matrix.matrix.clone(),new T.Color(color)])
 }
 const box=(...args)=>part('box',...args)
 const lamp=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,0,0,true)
 const branch=(...args)=>part('rod',...args)
 function tree(x,y,z,s){
 const green=rand()<.37,lean=rand()*.32-.16
 branch(0x55372d,x,y+3*s,z,.49*s,6.4*s,.43*s,lean)
 for(let i=0;i<7;i++){
 let a=i*2.4+lean,b=i%3,r=i===6?0:(3.1+rand()*1.8)*s
 branch(0x482c36,x+r*.48*Math.cos(a),y+(5+b*.4)*s,z-r*.48*Math.sin(a),.23*s,5*s,.21*s,-.85,a)
 let c=(green?[0x468151,0x80ae53,0xadc75e]:[0xec7591,0xffa1b2,0xffc0c9])[b]
 for(let j=0;j<6;j++){
 let dist=r+(rand()-.5)*s*3.5
 part('leaf',c,x+dist*Math.cos(a)+s*rand(),y+(6+b+rand()*2+(i===6?2:0))*s,z-dist*Math.sin(a),s*(1.5+rand()*2),s*(1.4+rand()),s*2.4,rand()*.5,a)
 if(j%2===0)part('leaf',green?0xa8c957:0xffd8cd,x+dist*Math.cos(a)*1.32,y+(6+b+rand()*3)*s,z-dist*Math.sin(a)*1.36,s*1.6,s*1.2,s*1.63,a,a)
 }
 }
 }
 function gate(x,y,z,w){
 for(let i of [-1,1]){
 branch(0xad252a,x+i*w*.36,y+w*.29,z,.022*w,.58*w,.022*w,i*.055)
 branch(0x231627,x+i*w*.37,y+w*.075,z,.029*w,.15*w,.029*w)
 const post=x+i*w*.36
 for(const band of [.147,.423,.497,.545])branch(0x35252a,post-i*w*band*.055,y+w*band,z,.024*w,.012*w,.024*w)
 const lantern=x+i*w*.235
 branch(0x372629,lantern,y+w*.39,z,.032*w,.086*w,.032*w)
 lamp(0xffcb74,lantern,y+w*.39,z,.061*w,.067*w,.061*w)
 branch(0xbb4323,lantern,y+w*.33,z,.005*w,.05*w,.005*w)
 box(0xf2be65,post,y+w*.158,z,.054*w,.006*w,.052*w)
 }
 box(0xb02a28,x,y+w*.45,z,.93*w,.037*w,.041*w)
 box(0x392529,x,y+w*.515,z,.069*w,.112*w,.056*w)
 box(0xdc9b47,x,y+w*.515,z,.056*w,.089*w,.057*w)
 box(0x7c2922,x,y+w*.515,z,.042*w,.077*w,.058*w)
 box(0xc54124,x,y+w*.543,z,w*.99,.031*w,.072*w)
 box(0x27192c,x,y+w*.58,z,w,.052*w,.081*w)
 for(let i of [-1,1])box(0x27192c,x+i*w*.49,y+w*.594,z,w*.16,.046*w,.078*w,i*.19)
 }
 function palm(x,y,z,s){
 branch(0x503335,x,y+s*6,z,.45*s,12*s,.42*s,-.14)
 for(let j=0;j<11;j++)part('leaf',j%2?0x386147:0x30443a,x+s*(.8+Math.cos(j*2.4)*2.7),y+(12+rand())*s,z-s*Math.sin(j*2.4)*2.7,s*4.3,.44*s,s*.88,rand()-.55,j*2.4)
 }
 function landmark(x,y,z,s){
 if(world===0)tree(x,y,z,s)
 if(world===1||world===5){
 let h=(18+rand()*43)*s,w=(5+rand()*6)*s
 let c=world===5?0xffcc72:[0x1cf3ff,0xe754ff,0xff3878][Math.floor(rand()*3)]
 part('tower',0x222c4a,x,y+h/2,z,w,h,w)
 box(0x30344a,x,y+h,z,.63*w,s*4,.63*w)
 lamp(c,x,y+h-.3,z,w+.12,.55,w+.12)
 for(let i=0;i<2;i++)lamp(c,x+w*(i-.5),y+h*.57,z+w*.5,.29,h*.74,.26)
 for(let i=2;i<h/s-2;i+=7)if(rand()>.28)lamp(world===5?0xffdf99:0x768ad4,x,y+i*s,z,w+.2,.27,w+.2)
 }
 if(world===2){
 const c=0x364733
 branch(c,x,y+4*s,z,.62*s,8*s,.62*s)
 for(let i of [-1,1]){
 let a=i>0?3:4
 branch(c,x+i*s,y+a*s,z,.43*s,2*s,.43*s,Math.PI/2)
 branch(c,x+i*1.9*s,y+(a+1.1)*s,z,.48*s,3.1*s,.48*s)
 }
 }
 if(world===3||world===6){
 branch(0x35252c,x,y+2*s,z,.55*s,4*s,.55*s)
 for(let i=0;i<4;i++){
 part('cone',world===3?0x153444:0x244730,x,y+(4+i*2)*s,z,s*(3.7-.5*i),s*7,s*(3.7-.5*i))
 if(world===3)part('cone',0xd2eaff,x,y+(5+i*2)*s,z,s*(3.2-.5*i),s*6.4,s*(3.2-.5*i))
 }
 }
 if(world===8){
 if(rand()<.45)palm(x,y,z,s*.77)
 else if(rand()<.6){
 branch(0x353555,x,y+10,z,.22,22,.22)
 lamp(0xfff1cb,x,y+21,z,4,.96,2)
 }else{
 box(0x252747,x,y+4,z,44,11,30)
 for(let i=0;i<6;i++)lamp(0x708ab9,x-17+i*6,y+8,z,4,1.4,30.2)
 }
 }
 if(world===4)palm(x,y,z,s)
 if(world===7)for(let i=0;i<6;i++){
 let xx=x+(rand()-.5)*8*s,zz=z+(rand()-.5)*8*s,h=(4+rand()*14)*s
 part('rock',0x291f29,xx,y+h/2,zz,2*s,h,2*s)
 if(i%2)lamp(0xff4226,xx,y+h*.51,zz,.45,h*.85,s*3.75)
 }
 }
 for(let [x,z,w,d] of blocks){
 let y=height(x,z)+6
 for(let dx=-w/2;dx<=w/2;dx+=5)for(let dz=-d/2;dz<=d/2;dz+=5)y=Math.max(y,height(x+dx,z+dz)+4)
 // Timber-framed garden walls retain their original obstacle footprints.
 const c=0x744535
 box(0xe5bd80,x,y/2-1,z,w,y+2,d)
 for(const [base,size,tint] of [[.25,.66,0x404746],[.82,.5,0x7b8071],[1.21,.23,c],[y-.77,.38,c],[y-.25,.59,0x2f4243],[y+.18,.25,0x547274]]){
  const rim=base>y-.6?.65:.16
  box(tint,x,base,z,w+rim,size,d+rim)
 }
 for(let side of [-1,1])for(let i=-2;i<=2;i++){
  const thick=i%2?.13:.26
  box(c,x+i*(w-.3)/4,y*.51,z+side*d/2,thick,y-.5,.24)
  box(c,x+side*w/2,y*.51,z+i*(d-.3)/4,.24,y-.5,thick)
 }
 for(let i=0;i<3;i++)box(0xab633b,x,y-1.25-i*.38,z,w+.05,.13,d+.05)
 const n=Math.ceil(Math.max(w,d)/19)
 for(let j=0;j<n;j++){
 const u=(j+.5)/n-.5,xx=x+(w>d?w*u:0),zz=z+(w>d?0:d*u)

 if(world!==8&&(j%2===0||world===0))landmark(xx,y,zz,.68+rand()*.67)
 }
 }
 // Structural details stay above the course or behind collidable geometry.
 if(index===9){
  for(let i=0;i<4;i++){
   const x=i%2?-94:94,z=i<2?-174:174
   box(0x131526,x,19,z,133,4,11)
   for(let k=-1;k<=1;k++)lamp(0x65e9ff,x,17,z+k*4,132,.24,.38)
  }
  for(let [x,z,w] of blocks){
   for(let j=0;j<4;j++)lamp(j===1?0xff613b:0x21dfff,x,2+j*.53,z,w+.4,.13,w+.4)
   part('tower',0x141831,x,55,z,w*.72,110,w*.72)
   lamp(rand()>.5?0xb884ff:0x2fdfff,x,108,z,w*.76,.66,w*.76)
  }
 }
 if(index===11){
  box(0x080e1d,0,88,0,940,3,940)
  for(let j=-6;j<=6;j++){
   const x=j*72
   box(0x172133,x,81,0,6,8,904)
   box(0x253142,0,75,x,900,5,7)
   for(const k of [-1,1]){
    box(0x283347,x,40,k*454,12,89,8)
    box(0x283347,k*454,40,x,8,89,12)
    lamp(0xff5a25,x,49,k*449,11,1.2,.4)
    lamp(0xff5a25,k*449,49,x,.4,1.2,11)
    for(let n=0;n<7;n++)box(0x444f63,x+35,41+n*2,k*450,38,.75,2)
    for(let n=-2;n<=2;n++)lamp(0x95dbff,x+k*3,76,n*165,.83,.75,65)
   }
  }
 }
 if(index===2){
  for(let i=0;i<62;i++){
   const a=i*2.4,r=690+rand()*130,h=38+rand()*108
   part('cone',i%2?0xb66344:0x783c30,Math.sin(a)*r,h*.18,Math.cos(a)*r,125,h,105,.21,a)
  }
  for(let [x,z] of blocks)for(const side of [-1,1]){
   box(0x532d28,x,18,z+side*149,9,36,13)
   part('box',0xe7c9ac,x,36,z+side*149,52,1,17,.22)
   lamp(0xff801e,x,13,z+side*149,9.2,1,13.2)
  }
 }
 if(world===8)for(const s of [-1,1]){
 for(let i=-2;i<=2;i++){
 const x=i*117+26,z=470*s
 for(const d of [-1,1]){
 box(0x183b50,x+d*12,26,z,3,56,4)
 box(0x112f47,x+d*12,70,z,1.1,49,1.3,d*.57)
 }
 box(0x164153,x,51,z,90,3,4)
 box(0x182c3d,x+24,38,z,.55,27,1)
 lamp(0x6beaff,x,48,z,12,1.6,4.2)
 lamp(0xff3b22,x,91,z,1.5,1.5,1.5)
 }
 box(0x810e20,0,.6,s*448,900,1.2,3)
 }
 if(world===9)for(let s of [-1,1]){
 box(0x09122b,0,45,s*453,910,95,8)
 box(0x09122b,s*453,45,0,8,95,910)
 }
 for(let i=0;i<88;i++){
 const angle=i*Math.PI*2/88,radius=edge+10+rand()*20
 const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius
 landmark(x,-2,z,1.3+rand()*2)
 }
 for(let [x,z,w] of gates)gate(x,height(x,z),z,w)
 // All of the LED bands share one atlas, one offset and one draw.
 let banner
 if(index===9||index===11){
  const factory=index===11
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=128
  const c=sheet.getContext('2d')
  c.fillStyle='#090c19';c.fillRect(0,0,1024,128)
  c.font='italic 900 88px sans-serif';c.textBaseline='middle'
  c.fillStyle=factory?'#ff9b30':'#85faff'
  c.fillText(factory?'B–04   /   CAUTION':'VOLT   //   RACING',26,68,810)
  c.transform(1,0,-.4,1,0,0)
  for(let x=897;x<1050;x+=47)c.fillRect(x,8,28,112)
  banner=new T.CanvasTexture(sheet)
  banner.colorSpace=T.SRGBColorSpace;banner.wrapS=T.RepeatWrapping
  const panels=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:banner}),factory?48:blocks.length*4)
  let slot=0
  for(let i=0;i<4;i++){
   const a=i*Math.PI*.5,u=Math.sin(a),v=Math.cos(a)
   const row=factory?Array.from({length:12},(_,j)=>[(j-5.5)*72*v-448*u,(5.5-j)*72*u-448*v,0]):blocks
   for(const [x,z,w] of row){
    matrix.position.set(x+u*(w*.5+.22),factory?16:height(x,z)+4.63,z+v*(w*.5+.22))
    matrix.rotation.set(0,a,0);matrix.scale.set(factory?52:24,factory?6.5:3,1)
    matrix.updateMatrix();panels.setMatrixAt(slot++,matrix.matrix)
   }
  }
  group.add(panels)
 }
 for(let {shape,lit,items} of batches.values()){
 const geometry=(shape==='box'||shape==='tower')?new T.BoxGeometry():shape==='leaf'?new T.IcosahedronGeometry(1,0):shape==='cone'?new T.ConeGeometry(1,1,8):new T.CylinderGeometry(shape==='rock'?1:.86,1,1,7)
 const mesh=new T.InstancedMesh(geometry,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial({flatShading:true}),items.length)
 if(!lit&&world===0){
  const pigment=swatch()
  const foliage=shape==='leaf'
  mesh.material.customProgramCacheKey=()=>foliage?'blossom':'timber'
  mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.pigment={value:pigment}
   shader.vertexShader='varying vec3 wood;varying vec3 bud;\n'+shader.vertexShader.replace('#include <project_vertex>', 'wood=(instanceMatrix*vec4(position,1.)).xyz;bud=position;\n#include <project_vertex>')
   shader.fragmentShader='varying vec3 wood;varying vec3 bud;uniform sampler2D pigment;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 st=vec2(wood.x+wood.z*.85,wood.y+wood.x*.24-wood.z*.1);
    float mark=texture2D(pigment,st*.108).a-.5;
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    float key=dot(N,normalize(vec3(.52,1.,-.74)))+mark*.58;
    float sun=.43+.31*smoothstep(-.24,-.16,key)+.39*smoothstep(.38,.47,key);
    if(${foliage?'true':'false'}){
     float light=dot(normalize(bud),vec3(.18,.97,.08))+mark*1.4;
     sun=.52+.28*smoothstep(-.31,-.19,light)+.35*smoothstep(.23,.33,light);
     sun+=.17*step(.128,mark);
    }
    outgoingLight=diffuseColor.rgb*mix(vec3(.79,.86,1.),vec3(1.08,1.,.81),sun*.86)*(sun+mark*.52);
    outgoingLight+=vec3(.017,.022,.034);
    #include <opaque_fragment>`)
  }
 }
 if(shape==='tower'){
 mesh.material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <project_vertex>', 'pos=(instanceMatrix*vec4(position,1.)).xyz;\n#include <project_vertex>')
 shader.fragmentShader='varying vec3 pos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 win=vec2(pos.x+pos.z,pos.y)*vec2(.83,.65);
 vec2 cell=fract(win);
 float mask=step(.18,cell.x)*step(.2,cell.y)*step(cell.y,.73);
 float randWin=fract(sin(dot(floor(win),vec2(78.48,39.82)))*12517.6);
 outgoingLight+=vec3(${world===5?'1.,.68,.24':'.22,.52,.92'})*mask*step(.67,randWin)*randWin;
 #include <opaque_fragment>`)
 }
 }
 items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 group.add(mesh)
 }
 return {
 update(t){if(banner)banner.offset.x=t*(index===11?.000028:.00012)%1},
 dispose(){banner?.dispose();root.remove(group);for(let m of group.children){m.dispose();m.geometry.dispose();m.material.dispose()}}
}
}
