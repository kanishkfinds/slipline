// Glossy trim and visors use the active skyline as an environment map.
export function polish(material,uniforms,strength){
 material.onBeforeCompile=shader=>{
 if(material.isMeshStandardMaterial){
  // Object-space brushed finish, fading out before it aliases.
  shader.vertexShader='varying vec3 panelCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panelCoord=position;')
  shader.fragmentShader='varying vec3 panelCoord;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float brush=dot(panelCoord,vec3(23.,348.,42.));
   roughnessFactor=clamp(roughnessFactor+.048*sin(brush)*(1.-smoothstep(.4,2.,fwidth(brush))),.08,1.);
  `)
 }
 shader.uniforms.skyTexture=uniforms.atlas
 shader.uniforms.skyRow=uniforms.row
 shader.uniforms.spill=uniforms.spill
 shader.uniforms.spillPosition=uniforms.spillPosition
 shader.uniforms.gloss={value:strength}
 shader.fragmentShader='uniform sampler2D skyTexture;uniform float skyRow,gloss;uniform vec3 spill,spillPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ray=reflect(-normalize(vViewPosition),normal);
 vec3 r=inverseTransformDirection(ray,viewMatrix);
 float x=1.-abs(mod(atan(r.x,-r.z)*.31831+.46,2.)-1.);
 float y=1.-.25*(skyRow+clamp(.57-r.y*.68,.02,.98));
 if(skyRow<0.)y=clamp(.43+r.y*.68,.02,.98);
 vec3 env=texture2D(skyTexture,vec2(x,y)).rgb;
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=gloss*(.12+edge)*env*env+.06*edge;
 vec3 toSource=(viewMatrix*vec4(spillPosition,1.)).xyz+vViewPosition;
 float grazing=max(0.,dot(normal,normalize(toSource)));
 outgoingLight+=spill*(.07+.25*edge)*grazing;
 #include <opaque_fragment>
 `)
 }
}
