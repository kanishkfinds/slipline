import * as T from 'three'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.1,50), renderer=new T.WebGLRenderer({antialias:true,alpha:true}), canvas=renderer.domElement
document.body.prepend(canvas)
const bike=new T.Group()
scene.add(bike)
scene.add(new T.HemisphereLight(0xffffff,0xc7c1c1,1.72))
function light(x,y,z,p){const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l)}
light(4,7,3,2);light(-4,3,-4,2.5)
const mat=color=>new T.MeshStandardMaterial({color,flatShading:true,roughness:.65})
const black=mat(0x12141b), tire=mat(0x202128), steel=mat(0x626977), suit=mat(0x292d39),white=mat(0xd9dce0),paint=mat(0xff5214), neon=new T.MeshBasicMaterial({color:0xff5214})
function mesh(g,m,p){let o=new T.Mesh(g,m);bike.add(o);o.position.set(...p);return o}
function pod(m,p,x,y,z,a=0){let o=mesh(new T.SphereGeometry(1,10,7),m,p);o.scale.set(x,y,z);o.rotation.z=a;return o}
function bar(m,a,b,r,t=r){let A=new T.Vector3(...a),B=new T.Vector3(...b),o=mesh(new T.CylinderGeometry(t,r,A.distanceTo(B),8),m,A.clone().lerp(B,.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o}
function panel(m,coords,w,z=0){let s=new T.Shape(coords.map(p=>new T.Vector2(...p)));return mesh(new T.ExtrudeGeometry(s,{depth:w*2,bevelThickness:.012,bevelSize:.012,bevelSegments:1}),m,[0,0,z-w])}
for(let x of [-1.03,1.03]){
 const y=.462
 for(let [r,d,m] of [[.46,.26,tire],[.41,.30,tire],[.36,.315,black],[.285,.33,suit],[.205,.35,steel],[.154,.368,black],[.076,.39,paint]])barWheel(r,d,m)
 function barWheel(r,d,m){let o=mesh(new T.CylinderGeometry(r,r,d,32),m,[x,y,0]);o.rotation.x=Math.PI/2}
 for(let s of [-1,1]){
 mesh(new T.TorusGeometry(.327,.028,6,40),neon,[x,y,s*.162])
 mesh(new T.TorusGeometry(.452,.012,6,40),neon,[x,y,s*.09])
 bar(black,[x,y,s*.204],[x<0?-.14:.68,x<0?.54:1.1,s*.204],.079,.063)
 bar(steel,[x,y,s*.219],[x<0?-.38:.84,x<0?.516:.82,s*.219],.043)
 pod(black,[x,y,s*.239],.085,.085,.052)
 }
}
panel(black,[[-1.18,1.06],[-.29,.82],[.53,1],[.72,.89],[.46,.31],[-.37,.28],[-.55,.68]],.204)
panel(paint,[[-1.23,1.11],[-.48,.96],[-.32,.847],[-.89,.92]],.22)
panel(suit,[[-.66,.976],[-.13,.956],[.23,1.08],[.18,.817],[-.44,.832]],.226)
pod(paint,[.276,1,0],.462,.228,.29,.17)
panel(white,[[.25,1.039],[.85,1.133],[1.105,.977],[.556,.843]],.222)
panel(black,[[.47,1.1],[.53,1.307],[.972,1.09]],.18)
panel(new T.MeshBasicMaterial({color:0xffffff}),[[.93,1.054],[1.123,.983],[.99,.966]],.235)
pod(black,[-.364,1.093,0],.273,.195,.217)
bar(suit,[-.392,1.091,0],[.094,1.55,0],.184,.269)
pod(black,[.073,1.49,0],.31,.225,.295,.71)
bar(black,[.115,1.5,0],[.328,1.703,0],.134)
pod(paint,[.378,1.786,0],.257,.249,.228,-.23)
pod(black,[.462,1.78,0],.222,.151,.23,-.21)
pod(suit,[.555,1.8,0],.135,.096,.193,-.21)
pod(paint,[.539,1.638,0],.127,.064,.153,-.09)
for(let s of [-1,1]){
 const p=(x,y,z)=>[x,y,z*s]
 panel(paint,[[-.47,.726],[.657,1.009],[.385,.456],[-.313,.349]],.036,s*.242)
 panel(black,[[-.413,.524],[.54,.831],[.346,.555],[-.301,.382]],.015,s*.28)
 bar(neon,p(-.31,.334,.255),p(.41,.389,.255),.018)
 for(let i=0;i<3;i++)bar(steel,p(.185+i*.063,.592,.302),p(.238+i*.063,.683,.302),.014)
 bar(suit,p(-.404,1.116,.13),p(.108,.887,.322),.161,.125)
 pod(black,p(.083,.849,.326),.142,.15,.121)
 bar(black,p(.076,.849,.334),p(-.395,.541,.327),.12,.085)
 bar(white,p(.04,.829,.395),p(-.247,.638,.385),.061,.04)
 pod(black,p(-.328,.515,.34),.205,.089,.108,-.18)
 bar(paint,p(-.459,1.175,.285),p(.013,.964,.445),.023)
 const shoulder=p(.084,1.501,.245), elbow=p(.226,1.196,.401),hand=p(.669,1.14,.317)
 bar(suit,shoulder,elbow,.125,.083)
 pod(white,shoulder,.147,.133,.12)
 pod(black,elbow,.105,.105,.105);bar(black,elbow,hand,.108,.063)
 bar(paint,elbow,p(.445,1.17,.36),.11,.088)
 bar(steel,p(.669,1.14,.1),p(.669,1.14,.403),.032)
 pod(black,hand,.105,.076,.089)
 pod(steel,p(.333,1.761,.225),.055,.055,.016)
 bar(paint,p(-.43,1.255,.104),p(-.1,1.643,.146),.027)
}
const c=document.createElement('canvas');c.width=c.height=128
const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
g.addColorStop(0,'#090714');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
for(let [x,w,h,opacity] of [[0,4.3,1.82,.42],[-1.03,.98,.52,.94],[1.03,.98,.52,.94]]){
let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity,depthWrite:false}),[x,0,0]);o.rotation.x=-Math.PI/2}
function resize(){camera.aspect=innerWidth/innerHeight;let d=Math.max(6.25,6.96/camera.aspect);camera.position.set(0,1+d*.196,d);camera.lookAt(0,1,0);camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
let playing=true,drag=null,last=0
const btn=document.querySelector('#spin')
function toggle(){playing=!playing;btn.textContent=playing?'Ⅱ　Pause spin':'▶　Spin bike'}
btn.onclick=toggle
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag!==null){bike.rotation.y+=(e.clientX-drag)*.012;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
for(const [name,color] of Object.entries({Orange:'#ff5214',Blue:'#246aff',Mint:'#00cca0'})){
let b=document.createElement('button');document.querySelector('nav').append(b);b.style.setProperty('--c',color);b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',name==='Orange')
b.onclick=()=>{paint.color.set(color);neon.color.set(color);document.body.style.setProperty('--paint',color);for(let other of b.parentNode.children)other.setAttribute('aria-pressed',other===b)}}
bike.rotation.y=-.94
renderer.setAnimationLoop(t=>{if(playing&&drag===null)bike.rotation.y+=Math.min(60,t-last)*.00056;last=t;renderer.render(scene,camera)})
