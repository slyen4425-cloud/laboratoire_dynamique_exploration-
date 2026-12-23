// Which authored objects have a 3D model, and how to place it: houses and props
// always, small plants when the vegetation is 3D. Copies of a model are grouped.
import {buildExplorationHouse3DV1,explorationHouse3DV1} from './exploration-3d-houses-v1.js';
import {buildExplorationProp3DV1,explorationProp3DV1} from './exploration-3d-props-v1.js';
import {solidGeometry3DV1,solidMaterial3DV1,groupedMesh3DV1} from './exploration-3d-solid-v1.js';

const PLANT=/(?:^|\.)decor\.genesis\.(?:bush_|daisy_bush|flower_(?!vase)|grass_|meadow_|purple_spikes)/;
export function explorationObjectModel3DV1(assetId,vegetation='images'){
 const house=explorationHouse3DV1(assetId);if(house)return {type:'house',key:'house:'+house.name,...house};
 const prop=explorationProp3DV1(assetId);if(prop)return {type:'prop',key:'prop:'+prop,name:prop,turn:0};
 return vegetation==='3d'&&PLANT.test(String(assetId??''))?{type:'plant',key:'plant:'+assetId,turn:0}:null;
}
// The drawing itself on three crossed planes, one unit wide and tall.
function crossedPicture(){
 const out={position:[],uv:[],tone:[]};
 for(const [turn,size,light] of [[0,1,1],[1.05,.78,.93],[-1.05,.78,.93]])
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const x=(u-.5)*size;out.position.push(x*Math.cos(turn),v*size,-x*Math.sin(turn));out.uv.push(u,v);out.tone.push(light);
  }
 return out;
}
export function createExplorationObjects3DV1(THREE,{hero,texture}){
 const shapes=new Map();let white=null;
 function shapeOf(model,image){
  let shape=shapes.get(model.key);if(shape)return shape;
  let parts;
  if(model.type==='house')parts=buildExplorationHouse3DV1(THREE,model.name);
  else if(model.type==='prop'){const prop=buildExplorationProp3DV1(model.name,image);parts=[{...prop,map:texture(prop.picture)}];}
  else parts=[{...crossedPicture(),map:texture(image)}];
  const box=new THREE.Box3();
  const built=parts.map(part=>{
   if(!part.map&&!white){white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;}
   const geometry=solidGeometry3DV1(THREE,part);geometry.computeBoundingBox();box.union(geometry.boundingBox);
   return {geometry,material:solidMaterial3DV1(THREE,{map:part.map??white,hero,outline:part.outline})};
  });
  const size=box.getSize(new THREE.Vector3());
  shape={parts:built,width:size.x,depth:size.z,drawn:image.width/100};shapes.set(model.key,shape);return shape;
 }
 const matrix=new THREE.Matrix4(),spin=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 return Object.freeze({
  // placed: [{model,image,x,y,z,width,height,angle,flipX}] in scene units.
  build(placed){
   const group=new THREE.Group(),lots=new Map(),meshes=[];
   for(const o of placed){
    const shape=shapeOf(o.model,o.image),turn=(o.flipX?-o.model.turn:o.model.turn)-o.angle;
    const across=Math.abs(Math.cos(turn)),along=Math.abs(Math.sin(turn));
    let sx,sy,sz;
    // A house keeps one size whichever side is drawn; props are measured in pixels.
    if(o.model.type==='house')sx=sy=sz=o.width*.82/shape.width;
    else if(o.model.type==='prop')sx=sy=sz=o.width/shape.drawn;
    else{sx=sz=o.width;sy=o.height;}
    // The anchor is the foot of the drawing: the model stands just behind it.
    const back=o.model.type==='plant'?0:(shape.width*along+shape.depth*across)*sx*.35;
    if(o.flipX&&o.model.type!=='house')sx=-sx;
    matrix.compose(new THREE.Vector3(o.x,o.y-.03,o.z-back),spin.setFromAxisAngle(up,turn),new THREE.Vector3(sx,sy,sz));
    const lot=lots.get(shape)??[];lot.push(matrix.clone());lots.set(shape,lot);
   }
   for(const [shape,matrices] of lots)for(const p of shape.parts){
    const mesh=groupedMesh3DV1(THREE,p.geometry,p.material,matrices);group.add(mesh);meshes.push(mesh);
   }
   return Object.freeze({group,dispose(){for(const m of meshes)m.dispose();}});
  },
  dispose(){
   for(const shape of shapes.values())for(const p of shape.parts){
    p.geometry.dispose();p.material.uniforms.map.value.dispose();p.material.dispose();
   }
   shapes.clear();
  }
 });
}
