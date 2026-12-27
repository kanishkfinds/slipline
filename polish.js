// Broad two-step planes of indigo shadow and pale sky across the riding leathers.
export function polish(material,uniforms,strength){
 if(material.isMeshStandardMaterial){
  material.roughness=Math.max(.64,material.roughness)
  material.metalness=Math.min(.21,material.metalness)
 }else material.shininess=13
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{wash:uniforms.albedo,spill:uniforms.spill,spillPosition:uniforms.spillPosition,finish:{value:strength}})
  shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panel=position;')
  shader.fragmentShader='varying vec3 panel;uniform sampler2D wash;uniform float finish;uniform vec3 spill,spillPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   float edge=abs(dot(normal,normalize(vViewPosition)));
   vec4 brush=texture2D(wash,panel.xy*.72+panel.z*vec2(.37,.64));
   float key=dot(N,normalize(vec3(.52,1.,-.74)))+.21*(brush.a-.5);
   float tone=.27+.44*smoothstep(-.18,-.10,key)+.55*smoothstep(.53,.61,key);
   vec3 blue=vec3(.026,.043,.072)*tone;
   vec3 rim=vec3(.22,.29,.36)*smoothstep(.62,.75,N.y)*(.23+finish*.4);
   vec3 light=vec3(.63,.47,.27)*smoothstep(.85,.93,key)*finish*.38;
   vec3 toSource=(viewMatrix*vec4(spillPosition,1.)).xyz+vViewPosition;
   outgoingLight=mix(vec3(.004,.007,.012),blue+rim+light+diffuseColor.rgb*tone+min(outgoingLight,vec3(.22))*.19,smoothstep(.08,.23,edge));
   outgoingLight*=.8+.38*brush.a;
   outgoingLight+=spill*.14*max(0.,dot(normal,normalize(toSource)));
   #include <opaque_fragment>
  `)
 }
}
