// Which authored objects have a 3D model, and how to place it: houses and
// props. Copies of a model are grouped.
import {buildExplorationHouse3DV1,explorationHouse3DV1} from './exploration-3d-houses-v1.js';
import {buildExplorationProp3DV1,explorationProp3DV1,filled} from './exploration-3d-props-v1.js';
import {buildExplorationBridge3DV1,explorationBridge3DV1,explorationBridgePictures3DV1,EXPLORATION_BRIDGE_SIZE_3D_V1 as BRIDGE} from './exploration-3d-bridges-v1.js';
import {buildExplorationStairs3DV1,explorationStairs3DV1,explorationStairsPictures3DV1,EXPLORATION_STAIRS_SIZE_3D_V1 as STAIRS} from './exploration-3d-stairs-v1.js';
import {buildExplorationDoor3DV1,explorationDoor3DV1,explorationDoorPictures3DV1} from './exploration-3d-doors-v1.js';
import {buildExplorationRock3DV1,explorationRock3DV1,EXPLORATION_ROCK_WIDTH_3D_V1 as ROCK_WIDTH} from './exploration-3d-rocks-v1.js';
import {buildExplorationRoundHouse3DV1,explorationRoundHouse3DV1,explorationRoundHousePictures3DV1,EXPLORATION_ROUND_HOUSE_WIDTH_3D_V1 as ROUND_WIDTH} from './exploration-3d-round-houses-v1.js';
import {buildExplorationSnowHouse3DV1,explorationSnowHouse3DV1,explorationSnowHousePictures3DV1} from './exploration-3d-snow-houses-v1.js';
import {buildExplorationJapanHouse3DV1,explorationJapanHouse3DV1,explorationJapanHousePictures3DV1} from './exploration-3d-japan-houses-v1.js';
import {buildExplorationJapanWork3DV1,explorationJapanWork3DV1,explorationJapanWorkPictures3DV1} from './exploration-3d-japan-works-v1.js';
import {buildExplorationJapanTown3DV1,explorationJapanTown3DV1,explorationJapanTownPictures3DV1} from './exploration-3d-japan-town-v1.js';
import {buildExplorationFlowerRock3DV1,explorationFlowerRock3DV1,explorationFlowerRockPictures3DV1,EXPLORATION_FLOWER_ROCK_WIDTH_3D_V1 as FLOWER_ROCK_WIDTH} from './exploration-3d-flower-rock-v1.js';
import {buildExplorationDriftwood3DV1,explorationDriftwood3DV1,explorationDriftwoodPictures3DV1} from './exploration-3d-driftwood-v1.js';
import {buildExplorationWaterRock3DV1,explorationWaterRock3DV1,explorationWaterRockPictures3DV1} from './exploration-3d-water-rocks-v1.js';
import {buildExplorationWaterPlant3DV1,explorationWaterPlant3DV1,explorationWaterPlantPictures3DV1} from './exploration-3d-water-plants-v1.js';
import {buildExplorationWaterWork3DV1,explorationWaterWork3DV1,explorationWaterWorkPictures3DV1,explorationWaterWorkReady3DV1} from './exploration-3d-water-works-v1.js';
import {buildExplorationWindmill3DV1,explorationWindmill3DV1,explorationWindmillPictures3DV1,EXPLORATION_WINDMILL_WIDTH_3D_V1 as MILL_WIDTH} from './exploration-3d-windmill-v1.js';
import {buildExplorationKerb3DV1,explorationKerb3DV1,explorationKerbPictures3DV1} from './exploration-3d-road-borders-v1.js';
import {buildExplorationArena3DV1,explorationArena3DV1,explorationArenaPictures3DV1,explorationArenaRecipe3DV1,EXPLORATION_ARENA_WIDTH_3D_V1 as ARENA_WIDTH} from './exploration-3d-arenas-v1.js';
import {modelFootprint3DV1,placedFootprint3DV1} from './exploration-3d-footprint-v1.js';
import {explorationAfloat3DV1,explorationBob3DV1,explorationWaterline3DV1} from './exploration-3d-floating-v1.js';
import {solidGeometry3DV1,solidMaterial3DV1,groupedMesh3DV1} from './exploration-3d-solid-v1.js';

export function explorationObjectModel3DV1(assetId){
 const house=explorationHouse3DV1(assetId);if(house)return {type:'house',key:'house:'+house.name,...house};
 const round=explorationRoundHouse3DV1(assetId);if(round)return {type:'round',key:'round:'+round.name,...round};
 const snow=explorationSnowHouse3DV1(assetId);if(snow)return {type:'snow',key:'snow:'+snow.name,...snow};
 const japan=explorationJapanHouse3DV1(assetId);if(japan)return {type:'japan',key:'japan:'+japan.name,...japan};
 const work=explorationJapanWork3DV1(assetId);if(work)return {type:'work',key:'work:'+work.name,...work};
 const town=explorationJapanTown3DV1(assetId);if(town)return {type:'town',key:'town:'+town.name,...town};
 if(explorationFlowerRock3DV1(assetId))return {type:'flower_rock',key:'flower_rock',name:'flower_rock',turn:0};
 const wood=explorationDriftwood3DV1(assetId);if(wood)return {type:'driftwood',key:'driftwood:'+wood.name,...wood};
 const wet=explorationWaterRock3DV1(assetId);if(wet)return {type:'water_rock',key:'water_rock:'+wet.name,...wet};
 const plant=explorationWaterPlant3DV1(assetId);if(plant)return {type:'water_plant',key:'water_plant:'+plant.name,...plant};
 const pier=explorationWaterWork3DV1(assetId);if(pier)return {type:'water_work',key:'water_work:'+pier.name,...pier};
 const mill=explorationWindmill3DV1(assetId);if(mill)return {type:'mill',key:'mill:'+mill.name,...mill};
 const arena=explorationArena3DV1(assetId);if(arena)return {type:'arena',key:'arena:'+arena.name,...arena};
 const kerb=explorationKerb3DV1(assetId);if(kerb)return {type:'kerb',key:'kerb:'+kerb.name,...kerb};
 const prop=explorationProp3DV1(assetId);if(prop)return {type:'prop',key:'prop:'+prop,name:prop,turn:0};
 const bridge=explorationBridge3DV1(assetId);if(bridge)return {type:'bridge',key:'bridge:'+bridge,name:bridge,turn:0};
 const stairs=explorationStairs3DV1(assetId);if(stairs)return {type:'stairs',key:'stairs:'+stairs,name:stairs,turn:0};
 const door=explorationDoor3DV1(assetId);if(door)return {type:'door',key:'door:'+door,name:door,turn:0};
 const rock=explorationRock3DV1(assetId);if(rock)return {type:'rock',key:'rock:'+rock,name:rock,turn:0};
 return null;
}
const picturesOf={arena:explorationArenaPictures3DV1,kerb:explorationKerbPictures3DV1,bridge:explorationBridgePictures3DV1,stairs:explorationStairsPictures3DV1,door:explorationDoorPictures3DV1,round:explorationRoundHousePictures3DV1,snow:explorationSnowHousePictures3DV1,japan:explorationJapanHousePictures3DV1,work:explorationJapanWorkPictures3DV1,town:explorationJapanTownPictures3DV1,flower_rock:explorationFlowerRockPictures3DV1,driftwood:explorationDriftwoodPictures3DV1,water_rock:explorationWaterRockPictures3DV1,water_plant:explorationWaterPlantPictures3DV1,water_work:explorationWaterWorkPictures3DV1,mill:explorationWindmillPictures3DV1};
const builderOf={kerb:buildExplorationKerb3DV1,bridge:buildExplorationBridge3DV1,stairs:buildExplorationStairs3DV1,door:buildExplorationDoor3DV1,round:buildExplorationRoundHouse3DV1,snow:buildExplorationSnowHouse3DV1,japan:buildExplorationJapanHouse3DV1,work:buildExplorationJapanWork3DV1,town:buildExplorationJapanTown3DV1,flower_rock:buildExplorationFlowerRock3DV1,driftwood:buildExplorationDriftwood3DV1,water_rock:buildExplorationWaterRock3DV1,water_plant:buildExplorationWaterPlant3DV1,water_work:buildExplorationWaterWork3DV1,mill:buildExplorationWindmill3DV1};
function across(parts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let from=Infinity,to=-Infinity;
 for(const {geometry} of parts){
  const p=geometry.attributes.position.array;
  for(let i=0;i<p.length;i+=3){const x=p[i]*c+p[i+2]*s;from=Math.min(from,x);to=Math.max(to,x);}
 }
 return to-from;
}
export function createExplorationObjects3DV1(THREE,{texture,wind=null,onReady=()=>{},
 url=name=>new URL(`../../assets/exploration/objects/${name}.webp`,import.meta.url).href}){
 const shapes=new Map(),drawings=new Map();let white=null;
 // Some models need other drawings than the one the map shows.
 function ready(model){
  if(!picturesOf[model.type])return true;
  if(model.type==='arena'&&!explorationArenaRecipe3DV1(model.name,onReady))return false;
  const names=picturesOf[model.type](model.name);
  for(const name of names)if(!drawings.has(name)){
   const image=new Image();drawings.set(name,null);
   image.onload=()=>{drawings.set(name,image);onReady();};image.src=url(name);
  }
  const builder=model.type!=='water_work'||explorationWaterWorkReady3DV1(model.name,onReady);
  return names.every(name=>drawings.get(name))&&builder;
 }
 function shapeOf(model,image){
  let shape=shapes.get(model.key);if(shape)return shape;
  let parts;
  if(model.type==='house')parts=buildExplorationHouse3DV1(THREE,model.name);
  else if(model.type==='prop'){const prop=buildExplorationProp3DV1(model.name,image);parts=[{...prop,map:texture(prop.picture)}];}
  else if(model.type==='rock')parts=buildExplorationRock3DV1(THREE,model.name,image).map(part=>({...part,map:part.picture&&texture(part.picture)}));
  else parts=builderOf[model.type](model.name,picturesOf[model.type](model.name).map(name=>drawings.get(name)),filled,THREE,image)
   .map(part=>({...part,map:part.picture&&texture(part.picture,part),stone:part.stone?.map(image=>texture(image,{repeat:true})),behind:part.behind&&texture(part.behind)}));
  const box=new THREE.Box3();
  const built=parts.map(part=>{
   if(!part.map&&!white){white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;}
   const geometry=solidGeometry3DV1(THREE,part);geometry.computeBoundingBox();if(!part.spin&&!part.soft)box.union(geometry.boundingBox);
   const look={map:part.map??white,outline:part.outline,stone:part.stone,behind:part.behind,spin:part.spin,wind:part.spin||part.bends?wind:null},wet=new Map();
   // The same part under water, one material per colour of water.
   const sunk=part.outline?null:color=>{if(!wet.has(color))wet.set(color,solidMaterial3DV1(THREE,{...look,sunk:color,hull:part.hull}));return wet.get(color);};
   return {geometry,walked:!part.spin&&!part.soft,material:solidMaterial3DV1(THREE,look),sunk,wet};
  });
  const size=box.getSize(new THREE.Vector3());
  // What a walker bumps into: the walls of a house, not its roof.
  const solid=['house','round','snow','japan','work','town','mill','prop','door','rock','flower_rock','driftwood','water_rock','water_work'].includes(model.type);
  shape={foot:solid?modelFootprint3DV1(built.filter(p=>p.walked).map(p=>p.geometry.attributes.position.array),['prop','rock','flower_rock','driftwood','water_rock'].includes(model.type)?.6:.22):null,
   // A drawing at an angle: its width is the one of the model, once turned.
   turned:['work','town'].includes(model.type)?across(built,model.turn):0,
   parts:built,height:box.max.y,width:size.x,depth:size.z,front:box.max.z,drawn:{rock:ROCK_WIDTH,round:ROUND_WIDTH,snow:model.drawn,japan:model.drawn,driftwood:model.drawn,water_plant:model.drawn,water_rock:model.drawn,water_work:model.drawn,kerb:model.drawn,flower_rock:FLOWER_ROCK_WIDTH,mill:MILL_WIDTH}[model.type]??(image?.width??0)/100};shapes.set(model.key,shape);return shape;
 }
 // An arena moves by itself: each copy on the map is built, then kept.
 const arenas=new Map();let living=[],moving=[];
 function arenaOf(name,copy){
  const key=name+copy;
  if(!arenas.has(key)){
   const arena=buildExplorationArena3DV1(THREE,name,explorationArenaPictures3DV1(name).map(n=>texture(drawings.get(n),{repeat:true})));
   const box=new THREE.Box3();for(const m of arena.still)box.expandByObject(m);
   arenas.set(key,{...arena,depth:box.max.z-box.min.z,foot:modelFootprint3DV1(arena.still.map(m=>m.geometry.attributes.position.array),.22)});
  }
  return arenas.get(key);
 }
 const matrix=new THREE.Matrix4(),spin=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),tilt=new THREE.Matrix4(),lean=new THREE.Euler();
 return Object.freeze({
  ready,
  // placed: [{id,model,image,x,y,z,width,height,angle,flipX}] in scene units.
  build(placed,at){
   const footprints=new Map(),group=new THREE.Group(),lots=new Map(),mirrored=new Map(),meshes=[],copies=new Map(),ripples=[];living=[];moving=[];
   for(const o of placed){
    if(o.model.type==='arena'){
     const copy=copies.get(o.model.name)??0,arena=arenaOf(o.model.name,copy),s=o.width/ARENA_WIDTH,z=o.z-arena.depth*s*.35;copies.set(o.model.name,copy+1);
     arena.group.position.set(o.x,o.y+.01,z);arena.group.rotation.y=-o.angle;arena.group.scale.set(o.flipX?-s:s,s,s);
     group.add(arena.group);living.push(arena);
     if(o.id&&arena.foot)footprints.set(o.id,placedFootprint3DV1(arena.foot,{x:o.x,z,turn:-o.angle,scaleX:arena.group.scale.x,scaleZ:s},at));
     continue;
    }
    const shape=shapeOf(o.model,o.image),turn=(o.flipX?-o.model.turn:o.model.turn)-o.angle+(o.turn??0);
    const across=Math.abs(Math.cos(turn)),along=Math.abs(Math.sin(turn));
    let sx,sy,sz;
    if(o.model.type==='stairs'){
     matrix.compose(new THREE.Vector3(o.x,o.y,o.z),spin.setFromAxisAngle(up,o.facing),
      new THREE.Vector3(o.across/STAIRS.width,o.rise/STAIRS.rise,o.length/STAIRS.length));
     lots.set(shape,[...(lots.get(shape)??[]),matrix.clone()]);continue;
    }
    if(o.model.bridge){
     // Same meeting of the decks; the model keeps its proportions.
     sx=sy=sz=o.length/o.model.bridge.length;
     matrix.compose(new THREE.Vector3(o.x,o.y-o.model.bridge.deck*sy,o.z),spin.setFromAxisAngle(up,Math.PI/2-o.angle),new THREE.Vector3(sx,sy,sz));
     lots.set(shape,[...(lots.get(shape)??[]),matrix.clone()]);continue;
    }
    if(o.model.type==='bridge'){
     // The deck of the model meets the deck the hero walks on.
     sz=o.length/BRIDGE.length;sx=o.across/BRIDGE.width;sy=(sx+sz)/2;
     matrix.compose(new THREE.Vector3(o.x,o.y-BRIDGE.deck*sy,o.z),spin.setFromAxisAngle(up,Math.PI/2-o.angle),new THREE.Vector3(sx,sy,sz));
     lots.set(shape,[...(lots.get(shape)??[]),matrix.clone()]);continue;
    }
    if(o.model.type==='kerb'){
     // Drawn from above: it lies on the ground, turned around the foot of its picture.
     sx=sy=sz=o.width/shape.drawn;const half=o.model.tall*sx/2;
     matrix.compose(new THREE.Vector3(o.x+Math.sin(o.angle)*half,o.y,o.z-Math.cos(o.angle)*half),spin.setFromAxisAngle(up,-o.angle),new THREE.Vector3(o.flipX?-sx:sx,sy,sz));
     const list=o.flipX?mirrored:lots;list.set(shape,[...(list.get(shape)??[]),matrix.clone()]);continue;
    }
    // A house keeps one size whichever side is drawn; props are measured in pixels.
    if(o.model.type==='house')sx=sy=sz=o.width*.82/shape.width;
    else sx=sy=sz=o.width/(shape.turned||shape.drawn);
    // The anchor is the foot of the drawing: the model stands just behind it,
    // doorsteps included.
    const back=o.model.type==='door'?shape.front*sx:(shape.width*along+shape.depth*across)*sx*.35;
    if(o.flipX&&!['house','round','snow','japan','mill'].includes(o.model.type))sx=-sx;
    // On water, o.y is its surface.
    const afloat=o.water&&explorationAfloat3DV1(o.water.settings,Math.min(o.height,shape.height*sy));
    matrix.compose(new THREE.Vector3(o.x,o.y-(afloat?afloat.sink:.03),o.z-back),spin.setFromAxisAngle(up,turn),new THREE.Vector3(sx,sy,sz));
    if(o.id&&shape.foot)footprints.set(o.id,placedFootprint3DV1(shape.foot,{x:o.x,z:o.z-back,turn,scaleX:sx,scaleZ:sz},at));
    const list=sx<0?mirrored:lots,lot=list.get(shape)??[],placed=matrix.clone();lot.push(placed);list.set(shape,lot);
    if(afloat){
     placed.water={...o.water,...afloat,surface:o.y};
     const line=shape.line??=explorationWaterline3DV1(shape.parts.filter(p=>p.walked).map(p=>p.geometry.attributes.position.array),shape.height),m=new THREE.Vector3(line.x,0,line.z).applyMatrix4(matrix);
     ripples.push({x:m.x,y:o.y,z:m.z,turn:turn-(sx<0?-line.angle:line.angle),a:line.a*sz,b:line.b*sz,...o.water});
    }
   }
   for(const list of [lots,mirrored])for(const [shape,matrices] of list)for(const p of shape.parts){
    const mesh=groupedMesh3DV1(THREE,p.geometry,p.material,matrices);
    // A mirrored copy shows its faces the other way round, dark outline included.
    // The shader only reads the copies' matrices: this scale just says so to WebGL.
    if(list===mirrored)mesh.scale.x=-1;
    group.add(mesh);meshes.push(mesh);
    const follow=(mesh,own)=>own.forEach((m,index)=>{if(m.water?.bob)moving.push({mesh,index,matrix:m});});follow(mesh,matrices);
    const seen=p.sunk?matrices.filter(m=>m.water?.sink&&m.water.settings.visibilityPct):[];
    for(const color of new Set(seen.map(m=>m.water.color))){
     const own=seen.filter(m=>m.water.color===color),sunk=groupedMesh3DV1(THREE,p.geometry,p.sunk(color),own);
     sunk.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(own.flatMap(({water:{surface,settings}})=>[surface,settings.visibilityPct/100,settings.tintPct/100])),3);
     sunk.scale.x=mesh.scale.x;group.add(sunk);meshes.push(sunk);follow(sunk,own);
    }
   }
   return Object.freeze({group,footprints,ripples,dispose(){for(const m of meshes)m.dispose();}});
  },
  update(time){
   for(const arena of living)arena.update(time);
   for(const {mesh,index,matrix:m} of moving){
    const e=m.elements,at=explorationBob3DV1(m.water,e[12],e[14],time);
    // Tilted around its own foot, then lifted.
    tilt.makeRotationFromEuler(lean.set(at.along,0,at.across));tilt.multiply(matrix.copy(m).setPosition(0,0,0));
    tilt.setPosition(e[12],e[13]+at.y,e[14]);mesh.setMatrixAt(index,tilt);mesh.instanceMatrix.needsUpdate=true;
   }
  },
  dispose(){
   for(const {group} of arenas.values())group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});arenas.clear();living=[];
   for(const shape of shapes.values())for(const p of shape.parts){
    const u=p.material.uniforms;p.geometry.dispose();for(const t of [u.map,u.uStone,u.uMoss,u.uBehind])t?.value.dispose();p.material.dispose();for(const m of p.wet.values())m.dispose();
   }
   shapes.clear();
  }
 });
}
