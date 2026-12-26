// Characters of the official world drawn from art already shipped with the
// game: their text lives in assets/worlds/monde-alpha.npcs-extra.v1.json and
// each publisher builds their ordinary NPC sheets next to the Release ones.
// No image is added to Git, and the sheets stay editable like any other.
import {createUserNpcDefinitionV1,exportUserNpcBundleV1} from '../actors/user-npc-definition-v1.js';

const ART=/^assets\/exploration\/actors\/[a-z0-9_\/-]+\.png$/i;
export const OFFICIAL_WORLD_EXTRA_NPCS_FILE_V1='monde-alpha.npcs-extra.v1.json';

// readBytes receives a path relative to the Exploration root and returns bytes.
export async function composeOfficialWorldExtraNpcsV1(spec,readBytes){
 if(spec?.schema!=='gensrpg.exploration.official-world-npcs-extra.v1'||!Array.isArray(spec.npcs))
  throw Error('Liste des PNJ officiels invalide');
 const images=new Map();
 const image=path=>{
  if(!ART.test(path)||path.includes('..'))throw Error('Image PNJ hors du jeu : '+path);
  if(!images.has(path)){
   const bytes=new Uint8Array(readBytes(path));
   // PNG width and height sit at fixed offsets of the header.
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
   images.set(path,{blob:new Blob([bytes],{type:'image/png'}),mimeType:'image/png',
    width:view.getUint32(16),height:view.getUint32(20)});
  }
  return images.get(path);
 };
 const catalog=JSON.parse(new TextDecoder().decode(readBytes('assets/exploration/actors/animals/catalog.json')));
 const bundles=[];
 for(const entry of spec.npcs){
  const animal=entry.animal?catalog.animals.find(a=>a.slug===entry.animal):null;
  if(entry.animal&&!animal)throw Error('Animal officiel inconnu : '+entry.animal);
  const directions=animal&&Object.fromEntries(Object.entries(animal.directions)
   .map(([d,paths])=>[d,paths.map(image)]));
  const record=createUserNpcDefinitionV1({id:entry.id,name:entry.name,role:entry.role,npc:entry.npc,
   createdAt:spec.createdAt,updatedAt:spec.createdAt,
   ...(animal?{mode:'directions',base:directions.S[0],directions,framesPerSecond:animal.fps,
     targetHeight:animal.targetHeight}:{base:image(entry.image)})});
  bundles.push(JSON.parse(await exportUserNpcBundleV1(record)));
 }
 return bundles;
}
