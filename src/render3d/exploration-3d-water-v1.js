// The authored water of the 2.5D map, in 3D: same animated pictures, same deep
// tint, turquoise shore and foam. One mesh per water material; the shore comes
// from one small picture of the distance to dry land, so it follows the rounded
// banks instead of the cells.
import {explorationHeight3DV1,EXPLORATION_3D_UNIT as U,EXPLORATION_3D_STEP as STEP} from './exploration-3d-ground-v1.js';
import {DEFAULT_SCULPT_WATER_MATERIAL as UNPAINTED} from '../world/sculpt-water-materials-v1.js';

// Scene units between a bank and the water.
export const EXPLORATION_WATER_DROP_3D_V1=.14;
const DROP=EXPLORATION_WATER_DROP_3D_V1;
const Q=7;                 // map pixels between two points of the shore picture
export const EXPLORATION_SHORE_REACH_V1=32; // map pixels it measures

// Water left unpainted in a pond of another water reads as a hole: a small
// remainder takes the water around it.
export function explorationWaterMaterials3DV1(cells,materials){
 const ponds=new Map(),out=new Map();
 for(const c of cells)if(c.wet&&c.pond!==undefined){
  if(!ponds.has(c.pond))ponds.set(c.pond,new Map());
  const count=ponds.get(c.pond),id=materials[c.from];count.set(id,(count.get(id)??0)+1);
 }
 for(const [pond,count] of ponds){
  const total=[...count.values()].reduce((a,b)=>a+b,0),[main]=[...count].sort((a,b)=>b[1]-a[1])[0];
  if(main!==UNPAINTED&&(count.get(UNPAINTED)??0)<total*.3)out.set(pond,main);
 }
 return c=>materials[c.from]===UNPAINTED&&out.get(c.pond)||materials[c.from];
}
// Distance, in map pixels, from the water to the nearest dry land. dry(x,y,cell)
// is positive on land and 0 on the contour.
export function explorationShore3DV1({cells,tileWidth,tileHeight,dry}){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const {col,row} of cells){left=Math.min(left,col);right=Math.max(right,col+1);top=Math.min(top,row);bottom=Math.max(bottom,row+1);}
 const x0=left*tileWidth,y0=top*tileHeight,nx=Math.ceil((right-left)*tileWidth/Q)+1,ny=Math.ceil((bottom-top)*tileHeight/Q)+1;
 const at=new Map(cells.map(c=>[c.col+','+c.row,c])),land=new Float32Array(nx*ny).fill(NaN),far=EXPLORATION_SHORE_REACH_V1,d=new Float32Array(nx*ny).fill(far);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=x0+i*Q,y=y0+j*Q,cell=at.get(Math.floor(x/tileWidth)+','+Math.floor(y/tileHeight));
  if(cell){const v=dry(x,y,cell);land[j*nx+i]=v;if(v>=0)d[j*nx+i]=0;}
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const k=j*nx+i;if(!(land[k]<0))continue;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=i+a,y=j+b,v=x>=0&&y>=0&&x<nx&&y<ny?land[y*nx+x]:NaN;
   if(v>=0)d[k]=Math.min(d[k],Q*land[k]/(land[k]-v));
  }
 }
 for(const step of [1,-1])for(let n=0;n<nx*ny;n++){
  const k=step>0?n:nx*ny-1-n,i=k%nx,j=(k-i)/nx;
  for(const [a,b,w] of [[-1,0,Q],[0,-1,Q],[-1,-1,Q*1.414],[1,-1,Q*1.414]]){
   const x=i+a*step,y=j+b*step;if(x>=0&&y>=0&&x<nx&&y<ny)d[k]=Math.min(d[k],d[y*nx+x]+w);
  }
 }
 return {x:x0-Q/2,y:y0-Q/2,width:nx*Q,height:ny*Q,columns:nx,rows:ny,distance:d};
}
// Pure geometry. cells: [{col,row,level,from,wet,pond}], from being the map cell
// the water comes from and wet false below a bank. The most common water covers
// everything; the others lie on it with a soft edge, `mask`.
export function buildExplorationWater3DV1({terrain,cells,materials,tileWidth,tileHeight,pattern}){
 const {width:W,height:H}=terrain,groups=new Map(),of=explorationWaterMaterials3DV1(cells,materials),count=new Map();
 if(!cells.length)return groups;
 const key=(x,y)=>x+','+y,ids=new Map(cells.map(c=>[key(c.col,c.row),of(c)]));
 for(const id of ids.values())count.set(id,(count.get(id)??0)+1);
 const [base]=[...count].sort((a,b)=>b[1]-a[1])[0];
 const left=Math.min(...cells.map(c=>c.col))-1,top=Math.min(...cells.map(c=>c.row))-1;
 const columns=Math.max(...cells.map(c=>c.col))-left+2,rows=Math.max(...cells.map(c=>c.row))-top+2;
 for(const id of [base,...[...count.keys()].filter(id=>id!==base)]){
  const out={position:[],uv:[],over:id!==base,mask:{x:left*tileWidth,y:top*tileHeight,width:columns*tileWidth,height:rows*tileHeight,columns,rows,data:new Uint8Array(columns*rows*4)}};
  for(const c of cells){
   const own=ids.get(key(c.col,c.row))===id,at=((c.row-top)*columns+c.col-left)*4;
   out.mask.data[at]=own?255:0;
   out.mask.data[at+1]=255*Math.min(.26,.035*Math.max(0,terrain.waterLevels[c.from]-terrain.levels[c.from]));
   if(out.over&&!own&&![[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].some(([a,b])=>ids.get(key(c.col+a,c.row+b))===id))continue;
   const h=explorationHeight3DV1(c.level)-DROP;
   for(const [a,b] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]){
    const x=c.col+a,y=c.row+b;
    out.position.push((x-W/2)*tileWidth/U,h,(y-H/2)*tileHeight/U);
    out.uv.push(x*tileWidth/pattern.width,-y*tileHeight/pattern.height);
   }
  }
  groups.set(id,out);
 }
 return groups;
}
// Dry land for the shore: the rounded banks on the map, the ground outside it.
export const explorationDryLand3DV1=({width,height,bankAt,groundAt})=>(x,y,{level})=>
 x>=0&&y>=0&&x<=width&&y<=height?bankAt(x,y,level):groundAt(x,y)-level+DROP/STEP;

// shore and mask: the pictures above. picture(time) of `update`: the current
// frame of the native animation, or null.
export function explorationWaterMaterial3DV1(THREE,{lava=false,foamPct=60,shore,mask,over=false,width,height}){
 const clock={value:0},material=new THREE.MeshBasicMaterial({color:lava?'#a5380f':'#2f8fb5',side:THREE.DoubleSide,
  ...(over?{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}:{})});
 const table=(data,columns,rows)=>{
  const out=new THREE.DataTexture(data,columns,rows);out.magFilter=out.minFilter=THREE.LinearFilter;out.needsUpdate=true;return out;
 };
 const reach=EXPLORATION_SHORE_REACH_V1,bytes=new Uint8Array(shore.columns*shore.rows*4);
 shore.distance.forEach((d,i)=>{bytes[i*4]=Math.round(d/reach*255);});
 const tables=[table(bytes,shore.columns,shore.rows),table(mask.data,mask.columns,mask.rows)];
 // From scene units back to map pixels, then to a place in a table.
 const frame=t=>new THREE.Vector4((width/2-t.x)/t.width,(height/2-t.y)/t.height,U/t.width,U/t.height);
 let map=null;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uClock:clock,uFoam:{value:lava?0:Math.min(1,foamPct/60)},
   uDeep:{value:new THREE.Color(lava?'#40110a':'#102a51')},uEdge:{value:new THREE.Color(lava?'#ff8b24':'#4fd1c5')},
   tShore:{value:tables[0]},tMask:{value:tables[1]},uShore:{value:frame(shore)},uMask:{value:frame(mask)}});
  shader.vertexShader='varying vec2 vSpot;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position.xz;');
  shader.fragmentShader='uniform float uClock,uFoam;uniform vec3 uDeep,uEdge;uniform sampler2D tShore,tMask;uniform vec4 uShore,uMask;varying vec2 vSpot;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 vec4 cell=texture2D(tMask,uMask.xy+vSpot*uMask.zw);
 float wave=sin(vSpot.x*3.1+sin(vSpot.y*2.3)*1.4),swell=sin(vSpot.y*4.3-uClock*.8+vSpot.x*2.7);
 ${over?'diffuseColor.a*=smoothstep(.2,.8,cell.r+.1*wave);':''}
 diffuseColor.rgb=mix(diffuseColor.rgb,uDeep,cell.g);
 // The first pixels are hidden under the foot of the bank.
 float away=texture2D(tShore,uShore.xy+vSpot*uShore.zw).r*${reach.toFixed(1)};
 diffuseColor.rgb=mix(diffuseColor.rgb,uEdge,.6*(1.-smoothstep(3.,15.,away)));
 float line=5.4+.7*wave+.6*swell,second=11.+1.6*wave+1.2*sin(uClock*.7+vSpot.x);
 float foam=.92*(1.-smoothstep(line-1.,line+1.,away));
 foam=max(foam,.6*(1.-smoothstep(.5,1.5,abs(away-second)))*smoothstep(.0,.5,sin(vSpot.x*3.7-vSpot.y*2.9+uClock*.5)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.945,1.,.976),clamp(uFoam*foam,0.,1.));`);
 };
 // Two materials with other settings must not share one compiled program.
 material.customProgramCacheKey=()=>'exploration-water'+(over?'-over':'');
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
  dispose(){map?.dispose();for(const t of tables)t.dispose();}};
}
