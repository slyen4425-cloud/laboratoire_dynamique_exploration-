// Rain, snow or cherry petals around the hero in the 3D view: one draw call, moved by the
// graphics card. The drops belong to the map and wrap around as he walks.
const COUNT=1800;
const VERTEX=`uniform vec3 uFocus;uniform vec4 uFall;uniform float uTime,uScale;varying float vTilt;varying vec2 vTurn;
void main(){vec3 box=vec3(36.,12.,32.),p=position*box;
 p.x+=uFall.y*uTime+uFall.w*sin(uTime*(.7+position.z)+position.y*40.);p.z+=uFall.w*cos(uTime*.6+position.x*40.);
 p.y-=uFall.x*uTime*(.8+.4*position.x);
 vec3 low=uFocus-vec3(18.,3.,18.);p=low+mod(p-low,box);
 vec4 mv=viewMatrix*vec4(p,1.);vTilt=(viewMatrix*vec4(uFall.y,0.,0.,0.)).x/uFall.x;
 vTurn=vec2(position.y*40.+uTime*(.6+position.x),position.z);
 // A drop close to the camera must not cover the map.
 gl_PointSize=uFall.z*uScale/max(-mv.z,16.);gl_Position=projectionMatrix*mv;}`;
const FRAGMENT=`uniform bool uRain,uPetals;varying float vTilt;varying vec2 vTurn;
void main(){vec2 q=gl_PointCoord-.5;
 // A petal turns as it falls, and shows its edge now and then.
 if(uPetals){float c=cos(vTurn.x),s=sin(vTurn.x);q=vec2(c*q.x+s*q.y,(c*q.y-s*q.x)/(.35+.35*abs(sin(vTurn.x*1.3))));
  float a=.95*(1.-smoothstep(.4,.5,length(q)));if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.93,.55,.69),vec3(1.,.83,.89),vTurn.y*.6+.4*(q.x+.5)),a);return;}
 float a=uRain?.55*(1.-smoothstep(.015,.045,abs(q.x+q.y*clamp(vTilt,-.9,.9))))*smoothstep(.5,.3,abs(q.y)):.9*(1.-smoothstep(.2,.5,length(q)));
 if(a<.02)discard;gl_FragColor=vec4(uRain?vec3(.72,.82,.95):vec3(1.),a);}`;
export function createExploration3DWeatherV1(THREE){
 let n=11;const random=()=>(n=(n*16807)%2147483647)/2147483647;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(Float32Array.from({length:COUNT*3},random),3));
 // uFall: falling speed, wind, size, wavering.
 const uniforms={uFocus:{value:new THREE.Vector3()},uFall:{value:new THREE.Vector4()},uTime:{value:0},uScale:{value:1},uRain:{value:false},uPetals:{value:false}};
 const points=new THREE.Points(geometry,new THREE.ShaderMaterial({uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT,transparent:true,depthWrite:false}));
 points.frustumCulled=false;points.renderOrder=6;points.visible=false;
 return Object.freeze({points,
  update(weather,{focus,time,camera,pixels}){
   const rain=weather?.precipitation==='rain',petals=weather?.precipitation==='petals';
   if(!(points.visible=rain||petals||weather?.precipitation==='snow'))return;
   const wind=weather.windPct/50;
   geometry.setDrawRange(0,Math.min(COUNT,Math.round((rain?1100:petals?750:900)*weather.intensityPct/50)));
   uniforms.uRain.value=rain;uniforms.uPetals.value=petals;uniforms.uFocus.value.copy(focus);uniforms.uTime.value=time;
   uniforms.uFall.value.set(rain?15:petals?.6:.95,(rain?3.4:.8)*wind,rain?.75:petals?.24:.14,rain?0:petals?.5:.25);
   uniforms.uScale.value=pixels/2*camera.projectionMatrix.elements[5];
  },
  dispose(){geometry.dispose();points.material.dispose();}
 });
}
