// The authored water of the 2.5D map, in 3D: same animated pictures, same deep
// tint, turquoise shore and foam. One mesh per water material.
import {explorationHeight3DV1,EXPLORATION_3D_UNIT as U} from './exploration-3d-ground-v1.js';

// Pure geometry. cells: [{col,row,level,from,wet}], from being the map cell the
// water comes from and wet false below a bank.
export function buildExplorationWater3DV1({terrain,cells,materials,tileWidth,tileHeight,pattern}){
 const {width:W,height:H}=terrain,groups=new Map(),key=(x,y)=>x+','+y,wet=new Set(cells.filter(c=>c.wet).map(c=>key(c.col,c.row)));
 const shore=(x,y)=>[[-1,-1],[0,-1],[-1,0],[0,0]].some(([a,b])=>!wet.has(key(x+a,y+b)))?1:0;
 const depth=c=>Math.min(.26,.035*Math.max(0,terrain.waterLevels[c.from]-terrain.levels[c.from]));
 for(const c of cells){
  const id=materials[c.from];
  if(!groups.has(id))groups.set(id,{position:[],uv:[],look:[]});
  const out=groups.get(id),h=explorationHeight3DV1(c.level)-.14,deep=depth(c);
  for(const [a,b] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]){
   const x=c.col+a,y=c.row+b;
   out.position.push((x-W/2)*tileWidth/U,h,(y-H/2)*tileHeight/U);
   out.uv.push(x*tileWidth/pattern.width,-y*tileHeight/pattern.height);out.look.push(shore(x,y),deep);
  }
 }
 return groups;
}
// picture(time): the current frame of the native animation, or null.
export function explorationWaterMaterial3DV1(THREE,{lava=false,foamPct=60}){
 const clock={value:0},material=new THREE.MeshBasicMaterial({color:lava?'#a5380f':'#2f8fb5',side:THREE.DoubleSide});
 let map=null;
 material.onBeforeCompile=shader=>{
  shader.uniforms.uClock=clock;
  shader.uniforms.uFoam={value:lava?0:foamPct/100};
  shader.uniforms.uDeep={value:new THREE.Color(lava?'#40110a':'#102a51')};
  shader.uniforms.uShore={value:new THREE.Color(lava?'#ff8b24':'#4fd1c5')};
  shader.vertexShader='attribute vec2 look;varying vec2 vLook;varying vec2 vSpot;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=look;vSpot=position.xz;');
  shader.fragmentShader='uniform float uClock,uFoam;uniform vec3 uDeep,uShore;varying vec2 vLook;varying vec2 vSpot;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=mix(diffuseColor.rgb,uDeep,vLook.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,uShore,.5*smoothstep(.45,1.,vLook.x));
 float ripple=sin(vSpot.x*5.+uClock*.9)*.05+sin(vSpot.y*6.3-uClock*.7+vSpot.x*2.1)*.05;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.945,1.,.976),uFoam*smoothstep(.86,.97,vLook.x+ripple-.04));`);
 };
 return {material,
  update(time,picture){
   clock.value=time;
   if(!picture)return;
   if(!map){
    map=new THREE.CanvasTexture(picture);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
    material.map=map;material.color.set('#ffffff');material.needsUpdate=true;
   }
   map.needsUpdate=true;
  },
  dispose(){map?.dispose();}};
}
