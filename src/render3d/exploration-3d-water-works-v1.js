// Water works, validated by the author on 2026-12-25 (lot 20 of the 3D workshop):
// stilt houses, boats, piers and ruins, dressed with pieces of his drawings.
// Each family of builders is only
// fetched when a map shows one of its models.
const FAMILIES={
 batiment:()=>import('./water-works/stilt-houses-v1.js'),
 navigation:()=>import('./water-works/boats-v1.js'),
 ponton:()=>import('./water-works/piers-v1.js'),
 ruine:()=>import('./water-works/ruins-v1.js'),
 statue:()=>import('./water-works/statue-v1.js')
};
// Pictures of a whole family, then of each model: [width of its drawing in model
// units, pictures ("@x" is its own), painted front]. The front is the drawing of
// the map laid over the stone.
const SHARED={
 batiment:'batiment_01_auvent',
 ponton:'caisse collier corde pieu planches poutre tete',
 navigation:'corde grain planches poutre',
 ruine:'rbuisson rfleur1 rherbe1 rherbe2 rlierre1 rlierre2',
 statue:''
};
const WORKS={
 batiment_01:[3.29,'@caisse @caisse2 @casier @chaume @chemin @corde @cote @filet @lanterne @pieu @pignon @poisson @porte @poutre @tonneau flotteur poissons'],
 batiment_02:[3.185,'batiment_01_chemin @banne @bas @lanterne @lierre @lierre2 @long @lucarne @pieu @pignon @plante @poutre @toit @tonneau'],
 batiment_03:[3.235,'batiment_01_chemin @auvent @cote @lanterne @lierre @lierre2 @lucarne @pieu @pignon @poutre @sac @toit @tonneau pierres'],
 batiment_04:[3.44,'@caisse @casier @colis @jarre @lanterne @long @pieu @pignon @poutre @rouleau @toit @tonneau'],
 navigation_01:[2.62,'fond lanterne @clin0 @clin1 @clin2 @clin3 rouleau sac tonneau'],
 navigation_02:[3.2,'caisse flotteur fond nasse @clin0 @clin1 @clin2 @clin3 @fenetre @porte @toit pierres tonneau'],
 navigation_03:[2.97,'fond lanterne @clin0 @clin1 @clin2 @clin3 @fanion @voile @volute pierres rouleau tonneau'],
 navigation_04:[3.47,'@clin0 @clin1 @clin2 @clin3 @lierre @lierre2 @lierre3 @lierre4 @voile'],
 ponton_01:[2.95,'filet fond grain lanterne sac tonneau'],
 ponton_02:[2.7,'filet flotteur fond poissons rouleau sac tonneau'],
 ponton_03:[3.53,'filet fond lanterne nasse rouleau tonneau'],
 ponton_04:[2.465,'fond lanterne pierres rouleau sac tonneau'],
 ponton_05:[3.2,'couronne filet fond rouleau sac tonneau'],
 ponton_06:[1.675,'pierres'],
 ponton_07:[1.93,'fond lanterne tonneau'],
 ruine_01:[2.26,'br1 br2 br5 bt1 bt2 cannelure moulure rlierre3'],
 ruine_02:[1.57,'acanthe br1 br2 br4 br5 bt1 bt2 bt3 cannelure moulure rlierre3'],
 ruine_03:[2.175,'@avant @arriere'],
 ruine_04:[2.5,'rdessus rlierre3 rpierre',1],
 ruine_05:[2.155,'rdessus rlierre3 rpierre',1],
 ruine_06:[2.71,'rdessus rlierre3 rpierre',1],
 ruine_07:[2.69,'bpalme br1 br2 br3 br4 br5 bt1 bt2 bt3']
};
// Pieces drawn once and used by several houses.
const SAME={batiment_01_flotteur:'flotteur',batiment_01_poissons:'poissons',batiment_03_pierre2:'pierres',
 batiment_02_chemin:'batiment_01_chemin',batiment_03_chemin:'batiment_01_chemin',
 batiment_02_plancher:'batiment_01_auvent',batiment_03_plancher:'batiment_01_auvent',batiment_04_plancher:'batiment_01_auvent'};
const FOLDER='water-works/',built=new Map();
const familyOf=name=>name==='ruine_03'?'statue':name.split('_')[0];
const picture=(name,piece)=>{const full=piece[0]==='@'?piece.slice(1):name+'_'+piece;return SAME[full]??full;};

export function explorationWaterWork3DV1(assetId){
 const name=/^object\.(?:building|decor)\.aquatic\.0[4-7]_\w+\.(\w+)$/.exec(assetId??'')?.[1];
 return Object.hasOwn(WORKS,name??'')?{name,turn:0,drawn:WORKS[name][0]}:null;
}
export function explorationWaterWorkPictures3DV1(name){
 const own=WORKS[name][1].split(' ').filter(Boolean).map(piece=>piece[0]==='@'?name+'_'+piece.slice(1):piece);
 return [...SHARED[familyOf(name)].split(' ').filter(Boolean),...own].map(piece=>FOLDER+piece);
}
// False until the builders of this family are there; then onReady is called once.
export function explorationWaterWorkReady3DV1(name,onReady=()=>{}){
 const family=familyOf(name);if(built.get(family))return true;
 if(!built.has(family)){
  built.set(family,null);
  // A failed download is asked again at the next change of map.
  FAMILIES[family]().then(module=>{built.set(family,module.buildLot??module.buildStatue);onReady();},()=>built.delete(family));
 }
 return false;
}
// The drawing of the map over the same stone, so no hole shows at its edges.
function paintedFront(stone,image){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');canvas.width=image.width;canvas.height=image.height;
 for(let y=0;y<canvas.height;y+=128)for(let x=0;x<canvas.width;x+=128)g.drawImage(stone,x,y,128,128);
 g.drawImage(image,0,0);return canvas;
}
export function buildExplorationWaterWork3DV1(name,pictures,filled,THREE,image){
 if(familyOf(name)==='statue')return built.get('statue')(...pictures);
 const drawings=new Map(explorationWaterWorkPictures3DV1(name).map((file,i)=>[file.slice(FOLDER.length),pictures[i]]));
 const maps=new Map(),map=full=>{
  const file=picture(name,full.slice(name.length+1));
  if(!maps.has(file))maps.set(file,{image:file===name+'_face'?paintedFront(drawings.get('rpierre'),image):drawings.get(file)});
  return maps.get(file);
 };
 const group=built.get(familyOf(name))(THREE,name,map),parts=new Map(),at=new THREE.Vector3(),color=new THREE.Color();
 group.updateMatrixWorld(true);
 group.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {material}=mesh,flat=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry,{position,uv,color:shade}=flat.attributes;
  let part=parts.get(material.map);if(!part)parts.set(material.map,part={position:[],uv:[],tone:[],picture:material.map.image,repeat:true,hull:group.userData.hull});
  for(let i=0;i<position.count;i++){
   at.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);part.position.push(at.x,at.y,at.z);part.uv.push(uv.getX(i),uv.getY(i));
   color.copy(material.color);if(shade)color.setRGB(color.r*shade.getX(i),color.g*shade.getY(i),color.b*shade.getZ(i));part.tone.push(color.r,color.g,color.b);
  }
  mesh.geometry.dispose();flat.dispose();material.dispose();
 });
 return [...parts.values()];
}
