// The ten elemental arenas: which object is which arena, and how a recipe of
// `arenas/` becomes one living group. Recipes and pictures are only fetched
// when a map shows an arena.
const NAMES=['tenebres','feu','eau','glace','nature','terre','air','foudre','lumiere','arcane'];
export const EXPLORATION_ARENA_WIDTH_3D_V1=5.12; // units across a whole drawing
export function explorationArena3DV1(assetId){
 const name=assetId?.match(/^object\.building\.arena\.element\.(\w+)\.01$/)?.[1];
 return NAMES.includes(name)?{name,turn:0}:null;
}
const recipes=new Map();
const recipeFile=name=>name==='tenebres'?'darkness':'elements';
// The recipe once it is here; null meanwhile, then `onReady` is called.
export function explorationArenaRecipe3DV1(name,onReady=()=>{}){
 const file=recipeFile(name);
 if(!recipes.has(file)){
  recipes.set(file,null);
  import(`./arenas/${file}-v1.js`).then(module=>{recipes.set(file,module);onReady();},()=>recipes.delete(file));
 }
 return recipes.get(file);
}
export const explorationArenaPictures3DV1=name=>explorationArenaRecipe3DV1(name)?.LOT['arene_'+name].tex.map(part=>`arenas-3d/arene_${name}_${part}`)??[];

// One mesh per picture instead of one per stone. What moves by itself (sails,
// wings, rings, lightning, flames) stays apart, merged inside its own group.
export function mergeStill3DV1(THREE,root){
 root.updateMatrixWorld(true);
 const lots=new Map(),gone=[],at=new THREE.Vector3(),home=root.matrixWorld.clone().invert(),into=new THREE.Matrix4();
 const visit=node=>{
  for(const o of node.children){
   if(o.isSprite||o.isGroup||o.userData.moves)continue;
   if((o.isMesh||o.isLineSegments)&&o.frustumCulled){
    const m=o.material,key=[o.isMesh,m.map?.uuid,m.alphaTest,m.transparent,m.opacity,m.vertexColors,o.isMesh?'':m.color.getHex()].join('|');
    if(!lots.has(key))lots.set(key,{material:m,mesh:o.isMesh,position:[],uv:[],color:[]});
    const lot=lots.get(key),g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position;into.multiplyMatrices(home,o.matrixWorld);
    for(let i=0;i<p.count;i++){at.fromBufferAttribute(p,i).applyMatrix4(into);lot.position.push(at.x,at.y,at.z);}
    for(const name of ['uv','color'])if(g.attributes[name])for(const v of g.attributes[name].array)lot[name].push(v);
    gone.push(o);
   }
   visit(o);
  }
 };
 visit(root);
 for(const o of root.children)if(o.isGroup)mergeStill3DV1(THREE,o);
 for(const o of gone){o.removeFromParent();o.geometry.dispose();}
 const still=[];
 for(const lot of lots.values()){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lot.position,3));
  if(lot.uv.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(lot.uv,2));
  if(lot.color.length)g.setAttribute('color',new THREE.Float32BufferAttribute(lot.color,3));
  if(lot.material.alphaTest&&lot.mesh)lot.material.alphaToCoverage=true;
  const m=new THREE[lot.mesh?'Mesh':'LineSegments'](g,lot.material);root.add(m);if(lot.mesh)still.push(m);
 }
 return still;
}
// pictures: the drawings in the order of explorationArenaPictures3DV1.
export function buildExplorationArena3DV1(THREE,name,textures){
 const recipe=explorationArenaRecipe3DV1(name),key='arene_'+name,parts=recipe.LOT[key].tex;
 const group=recipe.buildLot(THREE,key,id=>textures[parts.indexOf(id.slice(key.length+1))]);
 const still=mergeStill3DV1(THREE,group.children[0]);
 return {group,still,update:time=>group.userData.vent(time)};
}
