import * as T from 'three'
import {polish} from './polish.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Shared, seamless 2-over-2 twill. Green doubles as the roughness channel.
let twill
function weave(){
 if(twill)return twill
 const pixels=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=4*(x+y*64),warp=((x>>3)+(y>>3))%4<2
  const f=Math.sin(((warp?x:y)+.5)*Math.PI/4)
  pixels[i]=128+(warp?f*12:0)
  pixels[i+1]=128+(warp?0:f*12)
  pixels[i+2]=254;pixels[i+3]=255
 }
 twill=new T.DataTexture(pixels,64,64)
 twill.wrapS=twill.wrapT=T.RepeatWrapping;twill.repeat.set(15,9)
 twill.generateMipmaps=true;twill.minFilter=T.LinearMipmapLinearFilter;twill.magFilter=T.LinearFilter
 twill.needsUpdate=true
 return twill
}
export const rides=[
 ['Phantom','Carbon hyperbike','#37edff'],
 ['Inferno','Heavy interceptor','#ff752f'],
 ['Spectre','Precision racer','#b285ff'],
 ['Raven','Stealth prototype','#ff3557']
]
export function racer(color,detail=true,kind=0,uniforms){
 const group=new T.Group(),parts=new Map(),N=detail?40:12
 const vector=kind===0,sport=kind===1,classic=kind===2,ring=kind===3
 const lit=(c,specular=0x494755,shininess=52)=>detail?new T.MeshStandardMaterial({color:c,metalness:shininess<35?.08:.48,roughness:Math.max(.15,.87-shininess*.007)}):new T.MeshPhongMaterial({color:c,shininess,specular})
 const glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false})
 const shell=lit(0x010103,0x191921),rubber=lit(0x030305,0x111118,20)
 const armor=lit(0x050507,0x25252d),glass=lit(0x020206,0x8e97b9,95)
 const line=glow(color),ice=glow(0xeaffff),red=glow(0xff1235)
 const chrome=lit(0x191a20,0x888ba2,70),paint=lit(0x010102),gold=lit(0x09090c)
 const suit=lit(0x010102,0x16161c,29)
 if(detail){
  chrome.metalness=.86;chrome.roughness=.24;glass.metalness=.76
  paint.roughness=ring?.69:.24
  if(vector){
   shell.normalMap=weave();shell.normalScale.set(.38,.38)
   shell.roughnessMap=twill;shell.roughness=.78
  }
  rubber.roughness=.87
 }
 if(uniforms){
 polish(rubber,uniforms,.05);polish(suit,uniforms,.24);polish(gold,uniforms,.52)
 polish(glass,uniforms,vector?.56:1.8);polish(armor,uniforms,vector?.16:.42)
 polish(paint,uniforms,.54);polish(shell,uniforms,vector?.12:.39);polish(chrome,uniforms,.9)
 }
 function add(geo,m,p=[0,0,0],rot=0){
 if(!parts.has(m))parts.set(m,[])
 geo.rotateZ(rot).translate(...p)
 parts.get(m).push(geo.index?geo.toNonIndexed():geo)
 }
 function finish(parent,offset=[0,0,0]){
 for(let [m,geos] of parts){
 let g=mergeGeometries(geos)
 g.translate(...offset)
 parent.add(new T.Mesh(g,m))
 }
 parts.clear()
 }
 function oval(m,p,x,y,z,a=0){add(new T.SphereGeometry(1,detail?19:8,detail?12:5).scale(x,y,z),m,p,a)}
 function bar(m,a,b,r,t=r){
 let A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A)
 add(new T.CylinderGeometry(t,r,dir.length(),detail?12:6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())),m,A.lerp(B,.5).toArray())
 }
 function stripe(m,r,...points){
 for(let i=1;i<points.length;i++)bar(m,points[i-1],points[i],r)
 }
 function disc(m,p,r,w,n=N){add(new T.CylinderGeometry(r,r,w,n).rotateX(Math.PI/2),m,p)}
 function hoop(m,p,r,d){add(new T.TorusGeometry(r,d,detail?8:4,N),m,p)}
 // Cross sections run from tail to nose. Upper-body sections instead run from waist to collar.
 function loft(m,rows,n=16,vertical=false){
 let pos=[],idx=[],uv=[]
 for(let [i,[x,y,h,w]] of rows.entries())for(let j=0;j<n;j++){
 let a=(j+.5)*2*Math.PI/n,k=i*n+j,l=i*n+(j+1)%n
 pos.push(x-(vertical?h*Math.cos(a):0),y+(vertical?0:h*Math.cos(a)),w*Math.sin(a));uv.push(i/(rows.length-1),j/n)
 if(i)idx.push(k-n,l-n,k,k,l-n,l)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(g,m)
 }
 const wheels=[],fixed=new Map()
 const wheelbase=ring?1.19:classic?.966:vector?.985:1.04
 for(let x of [-wheelbase,wheelbase]){
 let w=(x<0?.218:.149)*(classic?.72:sport?1.09:1)
 let r=classic?.424:.478
 if(classic||sport){
 for(const side of [-1,1])hoop(line,[x,r,side*w*.34],r-.016,.01)
 hoop(rubber,[x,r,0],r-w*.79,w*.79)
 hoop(shell,[x,r,0],r-w*1.37,.042)
 for(let s of [-1,1])hoop(line,[x,r,s*w*.68],r-w*1.46,.021)
 disc(armor,[x,r,0],.091,w*1.7)
 for(let j=0,n=detail?(classic?32:10):8;j<n;j++){
 let a=j/n*Math.PI*2
 bar(classic?chrome:armor,[x,r,0],[x+(r-w*1.31)*Math.sin(a),r+(r-w*1.31)*Math.cos(a),0],classic?.005:.019)
 if(detail&&sport)disc(rubber,[x+.165*Math.sin(a),r+.165*Math.cos(a),.088],.015,.009,8)
 }
 hoop(chrome,[x,r,w*.52],.166,.027)
 }else{
 add(new T.CylinderGeometry(r,r,w*1.5,N,1,true).rotateX(Math.PI/2),rubber,[x,r,0])
 hoop(rubber,[x,r,0],.396,.084)
 if(!ring){
 disc(shell,[x,r,0],.444,w*1.71)
 disc(glass,[x,r,0],.311,w*1.84)
 disc(armor,[x,r,0],.16,w*1.94)
 disc(line,[x,r,0],.112,w*1.95)
 disc(rubber,[x,r,0],.087,w*2)
 }else add(new T.CylinderGeometry(.302,.302,w*1.52,N,1,true).rotateX(Math.PI/2),line,[x,r,0])
 for(let s of [-1,1]){
 let z=s*w
 add(new T.CylinderGeometry(.481,.481,vector?.058:.044,N,1,true).rotateX(Math.PI/2),line,[x,r,z*.46])
 hoop(armor,[x,r,z*.71],.418,.057)
 hoop(line,[x,r,z*.88],.365,ring?.051:.033)
 hoop(vector?line:ice,[x,r,z*(ring?1.21:1.06)],.368,.009)
 if(detail&&!vector&&!ring)for(let j=0;j<18;j++){
 let a=j*Math.PI/9
 bar(armor,[x+.18*Math.cos(a),r+.18*Math.sin(a),z*.93],[x+.284*Math.cos(a+.24),r+.284*Math.sin(a+.24),z*.93],.008)
 }
 }
 }
 if(detail){
 const wheel=new T.Group();wheel.name='wheel'
 finish(wheel,[-x,-r,0])
 wheel.position.set(x,r,0)
 wheels.push(wheel);group.add(wheel)
 }
 for(let s of [-1,1]){
 let p=[x,r,s*(w+.022)],q=x<0?[-.15,.52,s*.2]:[.66,1.07,s*.19]
 if(ring)p=[x*.746,.71,s*.169]
 bar(classic?chrome:shell,p,q,classic?.038:.061,classic?.041:.091)
 if(!ring)disc(classic?chrome:armor,p,.071,.077,12)
 if(x>0&&sport)bar(gold,[.928,.66,s*.166],q,.05)
 if(!sport&&!classic){p[2]+=s*.059;q[2]+=s*.089;bar(line,p,q,vector?.022:.012)}
 }
 // Axles, swingarms and fork legs are fixed to the frame.
 for(const [mat,geos] of parts){
 if(!fixed.has(mat))fixed.set(mat,[])
 fixed.get(mat).push(...geos)
 }
 parts.clear()
 }
 for(const [mat,geos] of fixed)parts.set(mat,geos)
 if(classic){
 oval(rubber,[-.5,.932,0],.521,.087,.22)
 oval(paint,[.173,1.021,0],.362,.193,.253,.11)
 bar(chrome,[.662,1.125,0],[.826,1.125,0],.142)
 bar(ice,[.826,1.125,0],[.838,1.125,0],.122)
 oval(armor,[-.943,.855,0],.369,.065,.133)
 oval(paint,[.965,.869,0],.361,.06,.141)
 disc(armor,[-.042,.495,0],.186,.49)
 for(let i=0;i<9;i++)bar(i%2?armor:chrome,[.074,.57+i*.035,0],[.08,.599+i*.035,0],.208)
 for(let s of [-1,1]){
 const p=(x,y,z)=>[x,y,s*z]
 stripe(shell,.031,p(-.966,.43,.15),p(-.632,.912,.19),p(-.185,.326,.2),p(.302,.331,.2),p(.54,1.053,.14))
 bar(chrome,p(-.904,.433,.182),p(-.682,.911,.191),.042)
 bar(rubber,p(-1.208,.348,.29),p(-1.19,.348,.29),.056)
 bar(chrome,p(-1.2,.348,.29),p(-.235,.291,.287),.077,.059)
 stripe(chrome,.044,p(-.26,.291,.288),p(.414,.29,.234),p(.42,.6,.18),p(.157,.704,.181))
 disc(chrome,p(-.05,.5,.248),.143,.045)
 stripe(line,.01,p(-.12,1.038,.18),p(.169,1.04,.254),p(.448,1.093,.171))
 bar(armor,p(.58,1.009,.1),p(.349,1.27,.367),.026)
 bar(chrome,p(.358,1.27,.365),p(.44,1.48,.441),.009)
 oval(glass,p(.44,1.48,.441),.026,.061,.076)
 }
 }else{
 loft(shell,[[-1.32,1.055,.01,.04],[-1.19,1.058,.066,.22],[-.68,.948,.104,.264],[-.51,.638,.356,.31],[-.29,.574,.394,.34],[.33,.68,.497,.347],[.58,.832,.358,.297],[.86,1.056,.124,.21],[1.16,1.012,.016,.018]])
 const windscreen=glass.clone()
 group.userData.screenMaterial=windscreen
 loft(windscreen,[[.32,1.14,.01,.11],[.53,1.197,sport?.211:.11,.202],[1.05,1.05,.03,.11]])
 oval(rubber,[-.434,.953,0],.432,.074,.23,-.095)
 if(ring)loft(paint,[[-1.57,1.014,.01,.07],[-.74,.937,.081,.286],[-.336,.594,.315,.392],[.28,.663,.457,.385],[.91,1.081,.112,.262],[1.616,.955,.01,.071]],10)
 if(sport)loft(paint,[[-1.204,1.19,.01,.1],[-.83,1.063,.115,.222],[-.565,.957,.032,.242]],8)
 for(let s of [-1,1]){
 const p=(x,y,z)=>[x,y,z*s]
 const fair=ring?.392:.351
 if(vector){
 stripe(line,.021,p(.663,1.063,.246),p(.738,.987,.233),p(.901,.631,.229))
 stripe(line,.017,p(-1.232,1.064,.184),p(-.727,1.048,.258),p(-.186,1.034,.265))
 stripe(line,.012,p(-.42,.345,.334),p(.38,.34,.345),p(.569,.619,.343))
 }
 if(!ring){
 oval(paint,p(.383,.83,.262),.329,.072,.107,.796)
 oval(paint,p(.24,.374,.27),.361,.072,.082,.086)
 oval(paint,p(.82,1.047,.124),.341,.081,.121,-.104)
 oval(paint,p(-.901,1.013,.192),.35,.047,.063,-.157)
 }
 stripe(line,.013,p(-1.215,1.056,.198),p(-.712,1.005,.266),p(-.484,.812,.304),p(-.346,.364,fair),p(.359,.369,fair),p(.696,1.022,.291),p(1.091,1.026,.143))
 stripe(line,.008,p(-.335,.313,.302),p(.329,.318,.306),p(.502,.527,.32))
 stripe(vector?line:ice,.009,p(-.345,.375,.341),p(.355,.377,.339))
 if(detail)for(let i=0;i<4;i++)bar(armor,p(.182+i*.053,.557,.337),p(.274+i*.053,.712,.332),.014)
 if(sport){bar(rubber,p(-1.101,.707,.289),p(-1.07,.696,.289),.055);bar(chrome,p(-1.09,.702,.289),p(-.439,.394,.28),.077,.038);bar(armor,p(.625,1.11,.194),p(.715,1.292,.447),.015);oval(glass,p(.718,1.29,.448),.09,.043,.066)}
 }
 oval(ice,[1.109,1.043,0],.051,.031,.142)
 }
 oval(red,[-1.215,classic?.865:1.057,0],.086,.062,.184)
 if(vector)oval(line,[-1.272,1.056,0],.038,.032,.123)
 // Sculpted faceted side pods, with inset intake blades and mechanical fasteners.
 for(const side of [-1,1]){
  const at=(x,y,z)=>[x,y,z*side]
  const profile=[
   [[-.42,.57],[.34,1.13],[.94,1.14],[.53,.73],[-.17,.4]],
   [[-.55,.53],[-.25,.96],[.47,1.05],[.65,.6],[.38,.38],[-.38,.35]],
   [[-.52,.56],[.17,1.1],[.89,1.04],[.38,.64],[-.27,.51]],
   [[-.68,.49],[-.27,.87],[.94,1.16],[.12,.58],[-.22,.32]]
  ][kind]
  const z=[.31,.37,.275,.34][kind]
  const panel=new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)))
  add(new T.ExtrudeGeometry(panel,{depth:.038,bevelThickness:.015,bevelSize:.016,bevelSegments:2}),paint,at(0,0,z-(side<0?.038:0)))
  for(let i=0;i<(sport?7:4);i++){
   const x=.1+i*.067
   stripe(armor,.022,at(x,.72,z+.06),at(x+.115,.918,z+.06))
   if(sport)stripe(line,.006,at(x,.74,z+.085),at(x+.1,.91,z+.085))
  }
  stripe(line,.01,at(-.27,.59,z+.06),at(.06,.69,z+.06),at(.39,.72,z+.06))
  if(sport){
   bar(chrome,at(-.96,.61,.28),at(-.38,.46,.31),.095,.062)
   bar(line,at(-.98,.617,.28),at(-.95,.61,.28),.077)
   disc(armor,at(-.22,.6,.41),.15,.07)
   disc(gold,at(-.22,.6,.45),.096,.018)
  }
  if(ring){
   const shroud=new T.Shape([[-1.48,.68],[-1.16,1.12],[-.29,.98],[-.6,.75]].map(([x,y])=>new T.Vector2(x,y)))
   add(new T.ExtrudeGeometry(shroud,{depth:.03,bevelEnabled:false}),shell,at(0,0,.28))
   stripe(line,.009,at(-1.42,.7,.32),at(-.75,.78,.32))
  }
  if(detail){
   for(let n=0;n<7;n++)disc(chrome,at(.12+n*.06,.98,.415),.011,.016,8)
   bar(chrome,at(-.86,.5,.23),at(-.48,.9,.24),.026)
   for(let n=0;n<8;n++)bar(armor,at(-.81+n*.031,.55+n*.033,.235),at(-.8+n*.031,.56+n*.033,.235),.046)
  }
 }
 // Boots, shin guards, hip and outer thigh panels
 oval(suit,[-.416,1.066,0],.267,.168,.216)
 oval(rubber,[-.425,1.107,0],.264,.111,.226)
 stripe(armor,.012,[-.667,1.139,-.095],[-.695,1.133,0],[-.667,1.139,.095])
 for(let s of [-1,1]){
 const p=(x,y,z)=>[x,y,z*s]
 let hip=p(-.448,1.116,.129),knee=p(.075,classic?.761:.825,.337),foot=p(classic?-.133:vector?-.248:-.398,vector?.426:.507,.323)
 bar(suit,hip,knee,.145,.113);oval(armor,knee,.134,.143,.12)
 bar(rubber,knee,foot,.113,.067)
 oval(rubber,foot,.092,.096,.091)
 oval(shell,p(foot[0]+.097,foot[1]-.044,.329),.175,.074,.096,-.148)
 disc(paint,[knee[0],knee[1],s*.45],.069,.016,12)
 stripe(line,.014,p(-.532,1.14,.246),p(-.347,1.085,.327),p(.039,knee[1]+.05,.454),p(-.041,knee[1]-.09,.441),p(foot[0],foot[1]+.018,.404))
 }
 finish(group)
 // Upper body tilts about the hip. Vary the riding triangle by chassis type.
 const lean=classic?.66:sport?.994:ring?1.02:1.06
 const cos=Math.cos(lean),sin=Math.sin(lean)
 const pt=(x,y,z)=>[-.441+cos*x+sin*y,(vector?1.083:1.124)+cos*y-sin*x,z]
 function body(m,rows){
 // Build in local coordinates and rotate the torso around the hip.
 const before=parts.get(m)?.length||0
 loft(m,rows,detail?24:10,true)
 parts.get(m)[before].rotateZ(-lean).translate(-.441,vector?1.083:1.124,0)
 }
 body(suit,[[0,-.051,.116,.173],[0,.098,.159,.181],[0,.23,.132,.167],[0,.43,.164,.219],[.016,.555,.167,.259],[.02,.631,.126,.211],[.01,.681,.079,.103]])
 body(rubber,[[0,.05,.164,.195],[0,.103,.162,.193]])
 bar(rubber,pt(0,.58,0),pt(.055,.788,0),.1,.094)
 oval(shell,pt(-.135,.413,0),.06,.251,.151,-lean)
 for(let j=0;j<(detail?6:0);j++){
 let y=.212+j*.063
 oval(armor,pt(-.182,y,0),.024,.042,.068+j*.007,-lean)
 }
 for(let s of [-1,1]){
 let p=(x,y,z)=>pt(x,y,z*s)
 const shoulder=p(.016,.558,.223),elbow=classic?[-.017,1.366,.399*s]:vector?[.303,1.173,.344*s]:[.192,1.19,.414*s],hand=classic?[.349,1.27,.367*s]:[.603,1.099,.326*s]
 bar(suit,shoulder,elbow,.1,.073);oval(shell,shoulder,.121,.128,.105,-.58)
 oval(armor,p(-.025,.573,.286),.113,.115,.061,-.53)
 oval(line,p(-.033,.589,.337),vector?.052:.078,vector?.073:.076,.026,-.53)
 if(vector){
 stripe(line,.006,p(-.158,.088,.13),p(-.117,.209,.146),p(-.094,.404,.204),p(-.096,.526,.246))
 oval(line,p(-.132,.528,.18),.04,.027,.023,-lean)
 }
 if(detail)for(let j=0;j<4;j++){
 let start=new T.Vector3(...shoulder),v=new T.Vector3(...elbow)
 bar(rubber,start.clone().lerp(v,.49+j*.07).toArray(),start.lerp(v,.518+j*.07).toArray(),.096-j*.0025)
 }
 
 oval(rubber,elbow,.09,.089,.089);bar(shell,elbow,hand,.089,.054)
 if(!classic)bar(armor,[.611,1.1,.161*s],[.611,1.1,.417*s],.022)
 oval(rubber,hand,.104,.073,.076)
 if(detail){
 for(let j=0;j<4;j++)oval(armor,[hand[0]+.04,hand[1]+.048,hand[2]+s*(j-1.5)*.029],.04,.023,.014,-.32)
 bar(line,[hand[0]-.07,hand[1]+.062,hand[2]-.038],[hand[0]-.07,hand[1]+.062,hand[2]+.038],.006)
 }
 bar(armor,[elbow[0],elbow[1]+.012,elbow[2]*1.12],[hand[0]-.081,hand[1]+.031,hand[2]*1.14],.047,.034)
 stripe(line,.014,p(-.124,.589,.257),p(-.09,.487,.316),[elbow[0]-.062,elbow[1]+.014,elbow[2]*1.175],[hand[0]-.076,hand[1]+.034,hand[2]*1.22])
 stripe(line,.015,p(-.155,.123,.072),p(-.166,.284,.098),p(-.166,.508,.128),p(-.126,.615,.176),p(-.061,.644,.256))
 stripe(vector?line:ice,.005,p(-.175,.277,.085),p(-.169,.51,.117))
 }
 if(detail){
 for(const side of [-1,1]){
  // Articulated shoulder plates and reflective piping over the back protector.
  stripe(line,.012,pt(-.15,.18,.091*side),pt(-.201,.42,.096*side),pt(-.167,.562,.154*side))
  for(let j=0;j<3;j++){
   const h=.34+.064*j
   stripe(armor,.012,pt(-.209,h,side*.019),pt(-.197,h+.026,side*.102))
  }
 }
 oval(rubber,pt(0,.661,0),.134,.047,.147,-lean)
 }
 // A luminous chevron across the back stays readable in chase view.
 for(const side of [-1,1]){
  stripe(line,.017,pt(-.205,.53,.145*side),pt(-.218,.44,.062*side),pt(-.214,.41,0))
  stripe(line,.011,pt(-.217,.34,.06*side),pt(-.204,.26,0))
 }
 const upper=new T.Group(),helmet=new T.Group()
 if(detail)for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const y=.25+.067*i
   stripe(armor,.019,pt(-.115,y,.148*side),pt(-.184,y+.04,.075*side))
  }
  stripe(line,.006,pt(-.14,.5,.139*side),pt(-.172,.59,.088*side),pt(-.108,.653,.06*side))
 }
 finish(upper,[.441,-1.124,0])
 upper.position.set(-.441,1.124,0);group.add(upper)
 const [hx,hy]=pt(vector?.012:.087,.832,0)
 const head=(x,y,z)=>[hx+x,hy+y,z]
 oval(shell,head(0,0,0),.226,.215,.197,-.21)
 oval(glass,head(.067,.008,0),.183,.149,.203,-.21)
 oval(shell,head(.111,-.112,0),.14,.067,.166,-.16)
 oval(armor,head(-.045,.113,0),.186,.106,.168,-.16)
 oval(shell,head(-.14,.086,0),.119,.035,.154,-.15)
 oval(rubber,head(-.187,-.037,0),.053,.072,.133,.3)
 stripe(line,.011,head(-.222,.065,0),head(-.161,.163,0),head(-.054,.222,0),head(.062,.21,0))
 
 oval(line,head(-.195,.028,0),.035,.026,.113)
 for(let s of [-1,1]){
 disc(rubber,head(-.035,-.02,s*.193),.055,.017,16)
 disc(armor,head(-.035,-.02,s*.205),.039,.009,16)
 disc(line,head(-.035,-.02,s*.213),.024,.008,16)
 disc(rubber,head(-.035,-.02,s*.218),.017,.005,16)
 stripe(paint,.011,head(-.226,-.008,.065*s),head(-.162,-.038,.148*s),head(-.093,-.056,.18*s))
 stripe(paint,.009,head(-.15,.142,.078*s),head(-.04,.196,.091*s),head(.106,.143,.106*s))
 stripe(line,.012,head(-.214,.052,.054*s),head(-.121,.06,.166*s),head(.059,.052,.197*s),head(.191,.035,.151*s),head(.244,.012,.04*s))
 stripe(ice,.007,head(.073,.104,.149*s),head(.215,.074,.08*s))
 }
 if(detail){
  stripe(ice,.003,head(.146,.101,-.149),head(.223,.085,-.08),head(.24,.073,0),head(.223,.085,.08),head(.146,.101,.149))
  for(const side of [-1,1]){
   stripe(line,.005,head(-.203,-.077,.09*side),head(-.13,-.107,.139*side),head(.063,-.143,.15*side))
   for(let i=0;i<3;i++)oval(rubber,head(.118+i*.024,-.088,.151*side),.009,.024,.01,-.5)
  }
 }
 finish(helmet,[-hx,-hy,0])
 helmet.position.set(hx+.441,hy-1.124,0);upper.add(helmet)
 group.userData.upper=upper
 group.userData.pose=(turn,boost,t,distance=0,brake=0,landing=0,steer=0)=>{
  for(const w of wheels){
   const front=w.position.x>0
   w.rotation.order='YXZ'
   w.rotation.z-=distance/(classic?.424:.478)
   w.rotation.y=front?-.1*steer+.045*turn:0
   w.position.y=(classic?.424:.478)+landing*.046+.025*(front?brake:Number(boost))
  }
  red.color.setRGB(1,brake*.45+.015,brake*.25+.028)
  line.color.set(color).multiplyScalar(boost?2.6:1.48)
  const dt=Math.min(.1,Math.max(0,(t-(group.userData.last??t))/1000))
  group.userData.last=t
  const k=1-Math.exp(-dt*10)
  upper.rotation.x+=(.115*turn-upper.rotation.x)*k
  upper.rotation.z+=(.061*brake-.066*boost-.095*landing+.006*Math.sin(t*.003)-upper.rotation.z)*k
  helmet.rotation.y+=(-.18*steer-helmet.rotation.y)*k
  helmet.rotation.x+=(-.34*turn-helmet.rotation.x)*k
  helmet.rotation.z+=(-upper.rotation.z*.76-.035*brake-helmet.rotation.z)*k
 }
 return group
}

// At long range the rider projects to only a few pixels. Keep the wheel
// profile and team lights in two draws without animating individual limbs.
export function distantRacer(color){
 const group=new T.Group(),solid=[],lit=[]
 for(const x of [-1,1]){
  solid.push(new T.CylinderGeometry(.48,.48,.37,10).rotateX(Math.PI/2).translate(x,.48,0))
  lit.push(new T.CylinderGeometry(.49,.49,.14,10,1,true).rotateX(Math.PI/2).translate(x,.48,0))
 }
 solid.push(new T.BoxGeometry(1.49,.68,.54).translate(0,.77,0),
 new T.BoxGeometry(.86,.4,.48).rotateZ(.52).translate(-.11,1.32,0),
 new T.IcosahedronGeometry(.245).translate(.34,1.64,0))
 lit.push(new T.BoxGeometry(1.87,.115,.57).translate(-.21,1,0))
 group.add(new T.Mesh(mergeGeometries(solid.map(g=>g.index?g.toNonIndexed():g)),new T.MeshBasicMaterial({color:0x030307})),
 new T.Mesh(mergeGeometries(lit),new T.MeshBasicMaterial({color})))
 return group
}
