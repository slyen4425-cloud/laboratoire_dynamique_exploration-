// Shared look of every 3D model: a picture multiplied by a light baked in the
// vertices.
const VERTEX=`attribute vec3 tone;varying vec2 vUv;varying vec3 vTone;uniform vec4 uFacing;varying float vFace;
void main(){vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);vUv=uv;vTone=tone;
 vFace=uFacing.w>0.?abs(dot(normalize((viewMatrix*instanceMatrix*vec4(uFacing.xyz,0.)).xyz),normalize((viewMatrix*instanceMatrix*vec4(0.,position.y,0.,1.)).xyz)))-uFacing.w:1.;gl_Position=projectionMatrix*mv;}`;
// Cut-out edges are softened over one pixel (alpha to coverage): a hard cut
// makes leaves and flowers sparkle while the camera moves.
export const CUTOUT_3D_V1='float cut=(t.a-.5)/max(fwidth(t.a),.001)+.5;if(cut<=0.)discard;';
export const CUTOUT_MATERIAL_3D_V1={alphaToCoverage:true,extensions:{derivatives:true}};
const FRAGMENT=`uniform sampler2D map;varying vec2 vUv;varying vec3 vTone;varying float vFace;
void main(){if(vFace<0.)discard;vec4 t=texture2D(map,vUv);${CUTOUT_3D_V1}
 gl_FragColor=vec4(t.rgb*vTone,min(cut,1.));
 #include <colorspace_fragment>
}`;
export function solidGeometry3DV1(THREE,{position,uv,tone}){
 const geometry=new THREE.BufferGeometry(),count=position.length/3;
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('tone',new THREE.Float32BufferAttribute(tone.length===count?tone.flatMap(t=>[t,t,t]):tone,3));
 return geometry;
}
// facing: [x, y, z, limit] of a flat drawing, which goes away seen from its edge.
export function solidMaterial3DV1(THREE,{map,outline=false,facing=[0,0,0,0]}){
 return new THREE.ShaderMaterial({uniforms:{map:{value:map},uFacing:{value:new THREE.Vector4(...facing)}},vertexShader:VERTEX,fragmentShader:FRAGMENT,...CUTOUT_MATERIAL_3D_V1,
  side:outline?THREE.BackSide:THREE.DoubleSide});
}
// One draw call for every copy of a part.
export function groupedMesh3DV1(THREE,geometry,material,matrices){
 const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
 matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;return mesh;
}
