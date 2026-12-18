import * as T from 'three'

// The lights on the foreground bike bloom independently from the sky, UI and floor.
// Rendering only its emissive mask means the blue sky and white beam never wash out.
export function bikeBloom(renderer){
 const skip=new T.MeshBasicMaterial({visible:false})
 const dark=new T.MeshBasicMaterial({color:0,fog:false})
 const mask=new T.WebGLRenderTarget(1,1,{samples:2})
 const blur=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const pass=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,2)
 cam.position.z=1
 function filter(input,vertical){
 const mat=new T.ShaderMaterial({
 uniforms:{source:{value:input.texture},delta:{value:new T.Vector2()},power:{value:1}},
 transparent:vertical,blending:vertical?T.AdditiveBlending:T.NoBlending,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 p;uniform sampler2D source;uniform vec2 delta;uniform float power;
 void main(){
 vec3 c=texture2D(source,p).rgb*.22;
 c+=.225*(texture2D(source,p+delta*1.34).rgb+texture2D(source,p-delta*1.34).rgb);
 c+=.104*(texture2D(source,p+delta*3.3).rgb+texture2D(source,p-delta*3.3).rgb);
 c+=.061*(texture2D(source,p+delta*5.6).rgb+texture2D(source,p-delta*5.6).rgb);
 gl_FragColor=vec4(c*power*mix(vec3(1.),vec3(1.,.68,.48),smoothstep(.04,.15,c.r-c.b)),1.);
 }`
 })
 return mat
 }
 const h=filter(mask,false),v=filter(blur,true)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),h)
 pass.add(quad)
 const previous=new Map()
 return (m,camera,showroom)=>{
 if(!m.visible)return
 const canvas=renderer.domElement
 const height=Math.min(340,Math.round(canvas.height*.44)),width=Math.round(height*canvas.width/canvas.height)
 mask.setSize(width,height);blur.setSize(width,height)
 h.uniforms.delta.value.set(1.24/width,0);v.uniforms.delta.value.set(0,1.24/height)
 v.uniforms.power.value=showroom?1.41:1.32
 m.traverse(o=>{
 if(o.isSprite||o.material?.transparent){previous.set(o,o.material);o.material=skip}
 else if(o.isMesh&&(o.material.isMeshPhongMaterial||o.material.isMeshStandardMaterial)){previous.set(o,o.material);o.material=dark}
 })
 renderer.setRenderTarget(mask)
 renderer.render(m,camera)
 for(let [o,mat] of previous)o.material=mat
 previous.clear()
 quad.material=h;renderer.setRenderTarget(blur);renderer.render(pass,cam)
 renderer.setRenderTarget(null);quad.material=v
 renderer.autoClear=false;renderer.render(pass,cam);renderer.autoClear=true
 }
}
