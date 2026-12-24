// Which authored objects have a 3D model, and how to place it: houses and props
// always, small plants when the vegetation is 3D. Copies of a model are grouped.
import {buildExplorationHouse3DV1,explorationHouse3DV1} from './exploration-3d-houses-v1.js';
import {buildExplorationProp3DV1,explorationProp3DV1,filled} from './exploration-3d-props-v1.js';
import {buildExplorationBridge3DV1,explorationBridge3DV1,explorationBridgePictures3DV1,EXPLORATION_BRIDGE_SIZE_3D_V1 as BRIDGE} from './exploration-3d-bridges-v1.js';
import {buildExplorationStairs3DV1,explorationStairs3DV1,explorationStairsPictures3DV1,EXPLORATION_STAIRS_SIZE_3D_V1 as STAIRS} from './exploration-3d-stairs-v1.js';
import {buildExplorationDoor3DV1,explorationDoor3DV1,explorationDoorPictures3DV1} from './exploration-3d-doors-v1.js';
import {buildExplorationRock3DV1,explorationRock3DV1,EXPLORATION_ROCK_WIDTH_3D_V1 as ROCK_WIDTH} from './exploration-3d-rocks-v1.js';
import {buildExplorationRoundHouse3DV1,explorationRoundHouse3DV1,explorationRoundHousePictures3DV1,EXPLORATION_ROUND_HOUSE_WIDTH_3D_V1 as ROUND_WIDTH} from './exploration-3d-round-houses-v1.js';
import {buildExplorationSnowHouse3DV1,explorationSnowHouse3DV1,explorationSnowHousePictures3DV1} from './exploration-3d-snow-houses-v1.js';
import {buildExplorationWindmill3DV1,explorationWindmill3DV1,explorationWindmillPictures3DV1,EXPLORATION_WINDMILL_WIDTH_3D_V1 as MILL_WIDTH} from './exploration-3d-windmill-v1.js';
import {modelFootprint3DV1,placedFootprint3DV1} from './exploration-3d-footprint-v1.js';
import {solidGeometry3DV1,solidMaterial3DV1,groupedMesh3DV1} from './exploration-3d-solid-v1.js';

const PLANT=/(?:^|\.)decor\.genesis\.(?:bush_|daisy_bush|flower_(?!vase)|grass_|meadow_|purple_spikes)/;
export function explorationObjectModel3DV1(assetId,vegetation='images'){
 const house=explorationHouse3DV1(assetId);if(house)return {type:'house',key:'house:'+house.name,...house};
 const round=explorationRoundHouse3DV1(assetId);if(round)return {type:'round',key:'round:'+round.name,...round};
 const snow=explorationSnowHouse3DV1(assetId);if(snow)return {type:'snow',key:'snow:'+snow.name,...snow};
 const mill=explorationWindmill3DV1(assetId);if(mill)return {type:'mill',key:'mill:'+mill.name,...mill};
 const prop=explorationProp3DV1(assetId);if(prop)return {type:'prop',key:'prop:'+prop,name:prop,turn:0};
 const bridge=explorationBridge3DV1(assetId);if(bridge)return {type:'bridge',key:'bridge:'+bridge,name:bridge,turn:0};
 const stairs=explorationStairs3DV1(assetId);if(stairs)return {type:'stairs',key:'stairs:'+stairs,name:stairs,turn:0};
 const door=explorationDoor3DV1(assetId);if(door)return {type:'door',key:'door:'+door,name:door,turn:0};
 const rock=explorationRock3DV1(assetId);if(rock)return {type:'rock',key:'rock:'+rock,name:rock,turn:0};
 return vegetation==='3d'&&PLANT.test(String(assetId??''))?{type:'plant',key:'plant:'+assetId,turn:0}:null;
}
const picturesOf={bridge:explorationBridgePictures3DV1,stairs:explorationStairsPictures3DV1,door:explorationDoorPictures3DV1,round:explorationRoundHousePictures3DV1,snow:explorationSnowHousePictures3DV1,mill:explorationWindmillPictures3DV1};
const builderOf={bridge:buildExplorationBridge3DV1,stairs:buildExplorationStairs3DV1,door:buildExplorationDoor3DV1,round:buildExplorationRoundHouse3DV1,snow:buildExplorationSnowHouse3DV1,mill:buildExplorationWindmill3DV1};
// The drawing itself on three crossed planes, one unit wide and tall.
function crossedPicture(){
 const out={position:[],uv:[],tone:[]};
 for(const [turn,size,light] of [[0,1,1],[1.05,.78,.93],[-1.05,.78,.93]])
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const x=(u-.5)*size;out.position.push(x*Math.cos(turn),v*size,-x*Math.sin(turn));out.uv.push(u,v);out.tone.push(light);
  }
 return out;
}
export function createExplorationObjects3DV1(THREE,{texture,wind=null,onReady=()=>{},
 url=name=>new URL(`../../assets/exploration/objects/${name}.webp`,import.meta.url).href}){
 const shapes=new Map(),drawings=new Map();let white=null;
 // Some models need other drawings than the one the map shows.
 function ready(model){
  if(!picturesOf[model.type])return true;
  const names=picturesOf[model.type](model.name);
  for(const name of names)if(!drawings.has(name)){
   const image=new Image();drawings.set(name,null);
   image.onload=()=>{drawings.set(name,image);onReady();};image.src=url(name);
  }
  return names.every(name=>drawings.get(name));
 }
 function shapeOf(model,image){
  let shape=shapes.get(model.key);if(shape)return shape;
  let parts;
  if(model.type==='house')parts=buildExplorationHouse3DV1(THREE,model.name);
  else if(model.type==='prop'){const prop=buildExplorationProp3DV1(model.name,image);parts=[{...prop,map:texture(prop.picture)}];}
  else if(model.type==='rock')parts=buildExplorationRock3DV1(THREE,model.name,image).map(part=>({...part,map:part.picture&&texture(part.picture)}));
  else if(picturesOf[model.type])parts=builderOf[model.type](model.name,picturesOf[model.type](model.name).map(name=>drawings.get(name)),filled,THREE)
   .map(part=>({...part,map:part.picture&&texture(part.picture)}));
  else parts=[{...crossedPicture(),map:texture(image)}];
  const box=new THREE.Box3();
  const built=parts.map(part=>{
   if(!part.map&&!white){white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;}
   const geometry=solidGeometry3DV1(THREE,part);geometry.computeBoundingBox();if(!part.spin&&!part.soft)box.union(geometry.boundingBox);
   return {geometry,walked:!part.spin&&!part.soft,material:solidMaterial3DV1(THREE,{map:part.map??white,outline:part.outline,spin:part.spin,wind:part.spin?wind:null})};
  });
  const size=box.getSize(new THREE.Vector3());
  // What a walker bumps into: the walls of a house, not its roof.
  const solid=['house','round','snow','mill','prop','door','rock'].includes(model.type);
  shape={foot:solid?modelFootprint3DV1(built.filter(p=>p.walked).map(p=>p.geometry.attributes.position.array),['prop','rock'].includes(model.type)?.6:.22):null,
   parts:built,width:size.x,depth:size.z,front:box.max.z,drawn:{rock:ROCK_WIDTH,round:ROUND_WIDTH,snow:model.drawn,mill:MILL_WIDTH}[model.type]??(image?.width??0)/100};shapes.set(model.key,shape);return shape;
 }
 const matrix=new THREE.Matrix4(),spin=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 return Object.freeze({
  ready,
  // placed: [{id,model,image,x,y,z,width,height,angle,flipX}] in scene units.
  build(placed,at){
   const footprints=new Map(),group=new THREE.Group(),lots=new Map(),mirrored=new Map(),meshes=[];
   for(const o of placed){
    const shape=shapeOf(o.model,o.image),turn=(o.flipX?-o.model.turn:o.model.turn)-o.angle+(o.turn??0);
    const across=Math.abs(Math.cos(turn)),along=Math.abs(Math.sin(turn));
    let sx,sy,sz;
    if(o.model.type==='stairs'){
     matrix.compose(new THREE.Vector3(o.x,o.y,o.z),spin.setFromAxisAngle(up,o.facing),
      new THREE.Vector3(o.across/STAIRS.width,o.rise/STAIRS.rise,o.length/STAIRS.length));
     lots.set(shape,[...(lots.get(shape)??[]),matrix.clone()]);continue;
    }
    if(o.model.type==='bridge'){
     // The deck of the model meets the deck the hero walks on.
     sz=o.length/BRIDGE.length;sx=o.across/BRIDGE.width;sy=(sx+sz)/2;
     matrix.compose(new THREE.Vector3(o.x,o.y-BRIDGE.deck*sy,o.z),spin.setFromAxisAngle(up,Math.PI/2-o.angle),new THREE.Vector3(sx,sy,sz));
     lots.set(shape,[...(lots.get(shape)??[]),matrix.clone()]);continue;
    }
    // A house keeps one size whichever side is drawn; props are measured in pixels.
    if(o.model.type==='house')sx=sy=sz=o.width*.82/shape.width;
    else if(['prop','door','rock','round','snow','mill'].includes(o.model.type))sx=sy=sz=o.width/shape.drawn;
    else{sx=sz=o.width;sy=o.height;}
    // The anchor is the foot of the drawing: the model stands just behind it,
    // doorsteps included.
    const back=o.model.type==='plant'?0:o.model.type==='door'?shape.front*sx:(shape.width*along+shape.depth*across)*sx*.35;
    if(o.flipX&&!['house','round','snow','mill'].includes(o.model.type))sx=-sx;
    matrix.compose(new THREE.Vector3(o.x,o.y-.03,o.z-back),spin.setFromAxisAngle(up,turn),new THREE.Vector3(sx,sy,sz));
    if(o.id&&shape.foot)footprints.set(o.id,placedFootprint3DV1(shape.foot,{x:o.x,z:o.z-back,turn,scaleX:sx,scaleZ:sz},at));
    const list=sx<0?mirrored:lots,lot=list.get(shape)??[];lot.push(matrix.clone());list.set(shape,lot);
   }
   for(const list of [lots,mirrored])for(const [shape,matrices] of list)for(const p of shape.parts){
    const mesh=groupedMesh3DV1(THREE,p.geometry,p.material,matrices);
    // A mirrored copy shows its faces the other way round, dark outline included.
    // The shader only reads the copies' matrices: this scale just says so to WebGL.
    if(list===mirrored)mesh.scale.x=-1;
    group.add(mesh);meshes.push(mesh);
   }
   return Object.freeze({group,footprints,dispose(){for(const m of meshes)m.dispose();}});
  },
  dispose(){
   for(const shape of shapes.values())for(const p of shape.parts){
    p.geometry.dispose();p.material.uniforms.map.value.dispose();p.material.dispose();
   }
   shapes.clear();
  }
 });
}
