// « Immersion aquatique » of an object, in 3D: the same settings as in 2.5D
// sink it, make it bob, and draw ripples, foam and its shadow on the water.
import {EXPLORATION_3D_UNIT as U} from './exploration-3d-ground-v1.js';

const MARGIN=.75; // scene units of water drawn around an object
// Scene units an object of this height goes down, and how much it bobs.
export function explorationAfloat3DV1({depthPct,floatPct},height){
 return {sink:height*depthPct/100,bob:floatPct?(.02+Math.min(5/U,height*.04))*floatPct/100:0,roll:.045*floatPct/100};
}
// Height and tilt of a floating object at this time; neighbours are not in step.
export function explorationBob3DV1({bob,roll},x,z,time){
 const phase=x*1.7+z*2.3;
 return {y:-Math.sin(time*2.2+phase)*bob,along:Math.sin(time*1.3+phase)*roll,across:Math.cos(time*1.7+phase*.6)*roll*.6};
}
// The oval an object draws on the water, in its own units: middle, half length,
// half width and angle, from the lower part of its volume.
export function explorationWaterline3DV1(positions,height){
 const xs=[],zs=[];let mx=0,mz=0,xx=0,zz=0,xz=0;
 for(const p of positions)for(let i=0;i<p.length;i+=3)if(p[i+1]<=height*.5){xs.push(p[i]);zs.push(p[i+2]);mx+=p[i];mz+=p[i+2];}
 const n=xs.length||1;mx/=n;mz/=n;
 for(let i=0;i<xs.length;i++){const x=xs[i]-mx,z=zs[i]-mz;xx+=x*x;zz+=z*z;xz+=x*z;}
 const angle=.5*Math.atan2(2*xz,xx-zz),c=Math.cos(angle),s=Math.sin(angle);
 // A few points stand out, an oar or a twig: they do not count.
 const span=values=>{values.sort((a,b)=>a-b);const at=k=>values[Math.floor(k*(values.length-1))]??0;return [at(.03),at(.97)];};
 const [l0,l1]=span(xs.map((x,i)=>x*c+zs[i]*s)),[w0,w1]=span(xs.map((x,i)=>zs[i]*c-x*s)),l=(l0+l1)/2,w=(w0+w1)/2;
 return {x:l*c-w*s,z:l*s+w*c,a:Math.max(.05,(l1-l0)/2),b:Math.max(.05,(w1-w0)/2),angle};
}
// Ripples, foam and shadow, one flat patch per object, drawn together.
const VERTEX=`varying vec2 vAt,vHalf;varying vec3 vLook;varying float vPhase;
void main(){vec2 big=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
 vHalf=big-${MARGIN.toFixed(2)};vAt=position.xz*2.*big;vLook=instanceColor;vPhase=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;
 gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`;
const FRAGMENT=`uniform float uTime;uniform vec3 uLight;varying vec2 vAt,vHalf;varying vec3 vLook;varying float vPhase;
void main(){
 float r=min(vHalf.x,vHalf.y);vec2 q=abs(vAt)-vHalf+r;
 float away=length(max(q,0.))+min(max(q.x,q.y),0.)-r,round=atan(vAt.y,vAt.x),light=0.;
 for(int i=0;i<2;i++){
  float p=fract(uTime*.45+vPhase+float(i)*.5),gap=smoothstep(-.35,.25,sin(round*3.+float(i)*2.+vPhase+uTime*.5));
  light=max(light,vLook.x*(1.-p)*smoothstep(0.,.12,p)*.8*gap*(1.-smoothstep(.012,.035,abs(away-.04-p*.55))));
 }
 float edge=.05+.025*sin(round*7.+uTime*1.3+vPhase)+.015*sin(round*13.-uTime*2.1);
 light=max(light,vLook.y*.9*smoothstep(-.14,-.02,away)*(1.-smoothstep(edge-.02,edge+.03,away)));
 float dark=vLook.z*.65*(1.-smoothstep(-.12,.22,away));
 float all=light+dark*(1.-light);if(all<.004)discard;
 gl_FragColor=vec4(mix(vec3(.007,.041,.051),uLight,light/all),all);
 #include <colorspace_fragment>
}`;
// list: [{x,y,z,turn,a,b,settings,light}] in scene units, a and b being half
// the length and half the width of the object.
export function buildExplorationRipples3DV1(THREE,list){
 const group=new THREE.Group(),clock={value:0},meshes=[],plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),dummy=new THREE.Object3D();
 for(const light of new Set(list.map(o=>o.light))){
  const own=list.filter(o=>o.light===light),material=new THREE.ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,transparent:true,depthWrite:false,
   uniforms:{uTime:clock,uLight:{value:new THREE.Color(light)}}});
  const mesh=new THREE.InstancedMesh(plane,material,own.length);mesh.frustumCulled=false;mesh.renderOrder=1;
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(own.flatMap(({settings:s})=>[s.ripplePct/100,s.foamPct/100,s.shadowPct/100])),3);
  own.forEach((o,i)=>{dummy.position.set(o.x,o.y+.012,o.z);dummy.rotation.set(0,o.turn,0);dummy.scale.set(o.a+MARGIN,1,o.b+MARGIN);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  group.add(mesh);meshes.push(mesh);
 }
 return Object.freeze({group,update(time){clock.value=time;},dispose(){plane.dispose();for(const m of meshes){m.material.dispose();m.dispose();}}});
}
