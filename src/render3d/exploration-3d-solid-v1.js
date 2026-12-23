// Shared look of every 3D model: a picture multiplied by a light baked in the
// vertices, and a dotted hole around a hero hidden behind the model.
const VERTEX=`attribute vec3 tone;varying vec2 vUv;varying vec3 vTone,vPos;
void main(){vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);vPos=mv.xyz;vUv=uv;vTone=tone;gl_Position=projectionMatrix*mv;}`;
const FRAGMENT=`uniform sampler2D map;uniform vec3 uHero;varying vec2 vUv;varying vec3 vTone,vPos;
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;
 vec3 hero=(viewMatrix*vec4(uHero,1.)).xyz;
 if(vPos.z>hero.z+.6&&distance(vPos.xy*(hero.z/vPos.z),hero.xy)<1.7&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.)discard;
 gl_FragColor=vec4(t.rgb*vTone,1.);
 #include <colorspace_fragment>
}`;
export function solidGeometry3DV1(THREE,{position,uv,tone}){
 const geometry=new THREE.BufferGeometry(),count=position.length/3;
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('tone',new THREE.Float32BufferAttribute(tone.length===count?tone.flatMap(t=>[t,t,t]):tone,3));
 return geometry;
}
export function solidMaterial3DV1(THREE,{map,hero,outline=false}){
 return new THREE.ShaderMaterial({uniforms:{map:{value:map},uHero:hero},vertexShader:VERTEX,fragmentShader:FRAGMENT,
  side:outline?THREE.BackSide:THREE.DoubleSide});
}
// One draw call for every copy of a part.
export function groupedMesh3DV1(THREE,geometry,material,matrices){
 const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
 matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;return mesh;
}
