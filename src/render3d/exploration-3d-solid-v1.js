// Shared look of every 3D model: a picture multiplied by a light baked in the
// vertices.
const VERTEX=`attribute vec3 tone;
#ifdef STONE
attribute vec3 grain;varying vec3 vGrain,vSide;
#endif
#ifdef WRAPS
attribute vec4 wrap;attribute float facing;varying vec4 vWrap;varying float vFront;
#endif
varying vec2 vUv;varying vec3 vTone;uniform vec4 uFacing;uniform vec2 uWind,uHub;varying float vFace;
void main(){vec3 at=position;
#ifdef STONE
 vGrain=grain;vSide=normal;
#endif
#ifdef WRAPS
 vWrap=wrap;vFront=facing;
#endif
#ifdef SPINS
 // Sails turn around their hub; no wind, no turn. 1 is the default wind.
 float turn=-uWind.x*.55*min(2.,uWind.y*2.5)+instanceMatrix[3].x,c=cos(turn),s=sin(turn);
 at.xy=uHub+mat2(c,s,-s,c)*(at.xy-uHub);
#endif
 vec4 world=instanceMatrix*vec4(at,1.);vUv=uv;
#ifdef BENDS
 // A tree bends: nothing at the foot, more and more towards the top, and its
 // branches quiver.
 float h=max(0.,position.y),big=length(instanceMatrix[1].xyz),t=uWind.x,ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;
 float k=uWind.y*big*h*h*.0065,q=uWind.y*big*.028*smoothstep(.6,2.2,h);
 world.x+=sin(t*1.5+ph+h*.5)*k+sin(t*3.3+ph+position.x*2.6+position.y*2.1)*q;
 world.z+=cos(t*1.15+ph)*k*.6+cos(t*2.7+ph+position.z*2.4+position.y*1.7)*q;
#endif
 vec4 mv=viewMatrix*world;vTone=tone;
 vFace=uFacing.w>0.?abs(dot(normalize((viewMatrix*instanceMatrix*vec4(uFacing.xyz,0.)).xyz),normalize((viewMatrix*instanceMatrix*vec4(0.,position.y,0.,1.)).xyz)))-uFacing.w:1.;gl_Position=projectionMatrix*mv;}`;
// Cut-out edges are softened over one pixel (alpha to coverage): a hard cut
// makes leaves and flowers sparkle while the camera moves.
export const CUTOUT_3D_V1='float cut=(t.a-.5)/max(fwidth(t.a),.001)+.5;if(cut<=0.)discard;';
export const CUTOUT_MATERIAL_3D_V1={alphaToCoverage:true,extensions:{derivatives:true}};
const FRAGMENT=`uniform sampler2D map;varying vec2 vUv;varying vec3 vTone;varying float vFace;
#ifdef STONE
// The painting in front; on the top and the sides, a tile of the same stone laid
// flat along the three axes, with moss. Two shifted readings hide the repeat.
uniform sampler2D uStone,uMoss;varying vec3 vGrain,vSide;
float dice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+vec2(1,1)),f.x),f.y);}
vec3 laid(sampler2D t,vec2 p){float m=smoothstep(.35,.65,cloud(p*1.9+3.7));return mix(texture2D(t,p).rgb,texture2D(t,p*.83+vec2(.37,.61)).rgb,m);}
#endif
#ifdef WRAPS
// One painting in front, another behind, which also covers the steep sides and tops.
uniform sampler2D uBehind;varying vec4 vWrap;varying float vFront;
#endif
void main(){if(vFace<0.)discard;vec4 t=texture2D(map,vUv);
#ifdef STONE
 vec3 n=normalize(vSide),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
 vec3 side=laid(uStone,vGrain.zy)*w.x+laid(uStone,vGrain.xz)*w.y+laid(uStone,vGrain.xy)*w.z;
 side=mix(side,laid(uMoss,vGrain.xz*1.8),smoothstep(.55,.9,n.y)*smoothstep(.62,.82,cloud(vGrain.xz*2.3+11.))*.45);
 t=vec4(mix(side,t.rgb,smoothstep(.45,.72,abs(n.z))),1.);
#endif
#ifdef WRAPS
 vec2 w=smoothstep(vec2(.6,.45),vec2(.92,.8),vWrap.zw);float rest=max(0.,1.-w.x-w.y);
 t=vec4((mix(texture2D(uBehind,vUv).rgb,t.rgb,vFront)*rest+texture2D(uBehind,vec2(vWrap.x,vUv.y)).rgb*w.x+texture2D(uBehind,vec2(vUv.x,vWrap.y)).rgb*w.y)/(rest+w.x+w.y),1.);
#endif
 ${CUTOUT_3D_V1}
 gl_FragColor=vec4(t.rgb*vTone,min(cut,1.));
 #include <colorspace_fragment>
}`;
export function solidGeometry3DV1(THREE,{position,uv,tone,normal,grain,wrap,facing}){
 const geometry=new THREE.BufferGeometry(),count=position.length/3;
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('tone',new THREE.Float32BufferAttribute(tone.length===count?tone.flatMap(t=>[t,t,t]):tone,3));
 if(grain){geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geometry.setAttribute('grain',new THREE.Float32BufferAttribute(grain,3));}
 if(wrap){geometry.setAttribute('wrap',new THREE.Float32BufferAttribute(wrap,4));geometry.setAttribute('facing',new THREE.Float32BufferAttribute(facing,1));}
 return geometry;
}
// facing: [x, y, z, limit] of a flat drawing, which goes away seen from its edge.
// wind: the shared uniform (time, strength) of a tree which bends, or of sails
// which turn around `spin`, [x, y] of their hub.
// behind: the second painting of a statue, for its back and its sides.
// stone: [stone, moss] to repeat on the top and the sides of a rock.
export function solidMaterial3DV1(THREE,{map,outline=false,facing=[0,0,0,0],wind=null,spin=null,stone=null,behind=null}){
 return new THREE.ShaderMaterial({uniforms:{map:{value:map},uFacing:{value:new THREE.Vector4(...facing)},...(wind?{uWind:wind}:{}),...(spin?{uHub:{value:new THREE.Vector2(...spin)}}:{}),...(stone?{uStone:{value:stone[0]},uMoss:{value:stone[1]}}:{}),...(behind?{uBehind:{value:behind}}:{})},...(wind?{defines:spin?{SPINS:1}:{BENDS:1}}:stone?{defines:{STONE:1}}:behind?{defines:{WRAPS:1}}:{}),vertexShader:VERTEX,fragmentShader:FRAGMENT,...CUTOUT_MATERIAL_3D_V1,
  side:outline?THREE.BackSide:THREE.DoubleSide});
}
// One draw call for every copy of a part.
export function groupedMesh3DV1(THREE,geometry,material,matrices){
 const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
 matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;return mesh;
}
