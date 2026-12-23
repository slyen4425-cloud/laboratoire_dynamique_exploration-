// Published hero presets are ONE immutable asset catalog, not new hero state.
// Choosing one creates an ordinary UserHeroDefinition in its existing IndexedDB.
// The same renderer, previews, saves and GenSRPG selection read this one store.
import {MAP_ACTOR_COMPASS_DIRECTIONS_V1,DEFAULT_HERO_VISUAL_SETTINGS_V1,normalizeMapActorVisual} from './map-actor-visual-model.js';
import {createUserHeroDefinitionV1,validateUserHeroDefinitionV1} from './user-hero-definition-v1.js';
import {OFFICIAL_HERO_FINGERPRINT_DIRECTIONS_V1 as fingerprintDirs,OFFICIAL_HERO_SPRITE_HISTORY_V1 as spriteHistory} from './official-hero-sprite-history-v1.js';

export const OFFICIAL_HERO_CATALOG_URL_V1='assets/exploration/actors/official/catalog.json';

// Green hero is the official 35px reference; blue is already the published
// 30px exception. Read the ONE catalog instead of keeping a second size list.
export function officialHeroRecommendedTargetHeightV1(name,catalog){
 const hero=Array.isArray(catalog?.heroes)?catalog.heroes.find(item=>item.name===name):null;
 return hero?.targetHeight??DEFAULT_HERO_VISUAL_SETTINGS_V1.targetHeight;
}
export function officialHeroVisualSizeAuditV1(records,catalog){
 if(!Array.isArray(records))throw new TypeError('Hero records required');
 return Object.freeze(records.map(record=>{
  const current=record.mapVisual.targetHeight;
  const expected=officialHeroRecommendedTargetHeightV1(record.name,catalog);
  return Object.freeze({id:record.id,name:record.name,current,expected,
   tooLarge:current>expected+1});
 }));
}
const ROOT='assets/exploration/actors/official/';
const EXPECTED_HEROES=12;
const assetPath=value=>typeof value==='string'&&value.startsWith(ROOT)&&
  !value.includes('..')&&!value.includes('?')&&!value.includes('#')&&
  /^[A-Za-z0-9_./-]+\.png$/.test(value);
export function normalizeOfficialHeroCatalogV1(catalog){
  if(!catalog||catalog.schema!=='exploration-official-hero-catalog-v1'||
     catalog.version!==1||!Array.isArray(catalog.heroes)||
     catalog.heroes.length!==EXPECTED_HEROES)
    throw new TypeError('Le catalogue officiel doit contenir 12 héros');
  const seen=new Set();
  const heroes=catalog.heroes.map((entry,index)=>{
    if(!entry||typeof entry.id!=='string'||
       !/^hero\.official\.\d\d_[a-z_]+$/.test(entry.id)||
       seen.has(entry.id)||!entry.id.includes(String(index+1).padStart(2,'0')+'_')||
       typeof entry.name!=='string'||!entry.name.trim()||
       !assetPath(entry.thumbnail)||!assetPath(entry.back)||
       entry.fps!==DEFAULT_HERO_VISUAL_SETTINGS_V1.framesPerSecond||
       (entry.targetHeight!==undefined&&
        (!Number.isFinite(entry.targetHeight)||entry.targetHeight<24||entry.targetHeight>240))||
       JSON.stringify(entry.frameSize)!=='[128,160]'||
       !entry.directions||Object.keys(entry.directions).length!==8)
      throw new TypeError('Héros officiel invalide ou en double : '+index);
    seen.add(entry.id);
    const directions=Object.fromEntries(MAP_ACTOR_COMPASS_DIRECTIONS_V1.map(dir=>{
      const images=entry.directions[dir];
      if(!Array.isArray(images)||images.length!==6||images.some(a=>!assetPath(a)))
        throw new TypeError('Séquence manquante : '+entry.id+' '+dir);
      return [dir,Object.freeze([...images])];
    }));
    return Object.freeze({...entry,directions:Object.freeze(directions)});
  });
  return Object.freeze({...catalog,heroes:Object.freeze(heroes)});
}
export async function loadOfficialHeroCatalogV1({fetchAsset=fetch,baseUrl=document.baseURI}={}){
  const url=new URL(OFFICIAL_HERO_CATALOG_URL_V1,baseUrl);
  const result=await fetchAsset(url.href,{cache:'no-store'});
  if(!result?.ok)throw new Error('Catalogue officiel de héros indisponible');
  return normalizeOfficialHeroCatalogV1(await result.json());
}
export async function installOfficialHeroPresetV1({
  hero,store,fetchAsset=fetch,baseUrl=document.baseURI,
  mintId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),replaceRecord=null
}={}){
  if(typeof store?.put!=='function')throw new Error('Bibliothèque de héros indisponible');
  // Validate entry against the same strict published format; never accept URLs
  // outside the one authority or arbitrary user-provided network addresses.
  if(!hero||!/^hero\.official\.\d\d_[a-z_]+$/.test(hero.id??''))
    throw new TypeError('Modèle officiel invalide');
  const {directions}=hero;
  if(!directions||MAP_ACTOR_COMPASS_DIRECTIONS_V1.some(dir=>
     !Array.isArray(directions[dir])||directions[dir].length!==6||
     directions[dir].some(path=>!assetPath(path))))
    throw new TypeError('Les huit directions du héros sont incomplètes');
  // A second tap on "Utiliser ce modèle" must not silently create another
  // IndexedDB hero with a fresh UUID. The owner itself checks the saved
  // definitions; Capture and the editor share this one install contract.
  // Only compare the immutable published S/0 PNG and the unedited 49-image
  // model signature. A renamed or re-sprited hero stays distinct; an installed
  // original whose size/FPS was tuned remains intact and is NOT installed twice.
  if(replaceRecord===null&&typeof store.list==='function'){
    const saved=await store.list();
    const candidates=saved.filter(record=>record.name===hero.name&&
      record.mapVisual.animation.mode==='directions'&&
      (record.assets.length===49||record.assets.length===50)&&
      record.mapVisual.assetId&&record.mapVisual.animation.directions.S?.length===6);
    if(candidates.length){
      const url=new URL(directions.S[0],baseUrl);
      if(url.origin!==new URL(baseUrl).origin)
        throw new Error('Héros officiel hors domaine');
      const response=await fetchAsset(url.href);
      if(!response?.ok)throw new Error('Image du héros absente : '+directions.S[0]);
      const bytes=new Uint8Array(await (await response.blob()).arrayBuffer());
      for(const record of candidates){
        const first=record.assets.find(asset=>asset.id===record.mapVisual.assetId)?.blob;
        if(!first||first.size!==bytes.length)continue;
        const current=new Uint8Array(await first.arrayBuffer());
        if(current.every((byte,index)=>byte===bytes[index])){
          // Repair only untouched old official sizing. A user-edited visual or
          // sprite never changes and the existing HeroDefinition ID survives.
          if(hero.targetHeight!==undefined&&
             record.mapVisual.targetHeight===DEFAULT_HERO_VISUAL_SETTINGS_V1.targetHeight&&
             hero.targetHeight!==record.mapVisual.targetHeight){
            const corrected=Object.freeze({...record,mapVisual:normalizeMapActorVisual({
              ...record.mapVisual,targetHeight:hero.targetHeight
            })});
            await store.put(corrected);
            return corrected;
          }
          return record;
        }
      }
    }
  }
  const files=await downloadOfficialHeroMediaV1(hero,{fetchAsset,baseUrl});
  if(replaceRecord!==null){
    validateUserHeroDefinitionV1(replaceRecord);
    if(replaceRecord.name!==hero.name||replaceRecord.mapVisual.animation.mode!=='directions')
      throw new Error('Le héros sélectionné ne correspond pas au modèle officiel');
    const record=replaceOfficialHeroMediaV1(replaceRecord,files);
    if(typeof store.replaceVisuals==='function'){
      if(!await store.replaceVisuals(replaceRecord,record))
        throw new Error('Le héros a changé depuis sa sélection. Recharge-le avant de réessayer.');
    }else await store.put(record);
    return record;
  }
  const id='hero.user.'+mintId();
  const record=createUserHeroDefinitionV1({
    id,name:hero.name,base:files.S[0],mode:'directions',
    directions:files,framesPerSecond:hero.fps,
    targetHeight:hero.targetHeight??DEFAULT_HERO_VISUAL_SETTINGS_V1.targetHeight,now:now()
  });
  await store.put(record);
  return record;
}

async function downloadOfficialHeroMediaV1(hero,{fetchAsset,baseUrl}){
  const {directions}=hero;
  const files={};
  const queue=MAP_ACTOR_COMPASS_DIRECTIONS_V1.flatMap(dir=>
    directions[dir].map((path,i)=>({dir,i,path})));
  // Limit concurrent image downloads on landscape Android. All data belongs
  // to the final single IndexedDB record; no transient cache authority.
  let offset=0;
  async function worker(){
    for(;;){
      const item=queue[offset++];
      if(!item)return;
      const url=new URL(item.path,baseUrl);
      if(url.origin!==new URL(baseUrl).origin)
        throw new Error('Héros officiel hors domaine');
      const response=await fetchAsset(url.href);
      if(!response?.ok)throw new Error('Image du héros absente : '+item.path);
      const blob=await response.blob();
      if(blob.size<1||blob.size>8*1024*1024)
        throw new RangeError('Image du héros incorrecte : '+item.path);
      (files[item.dir]??=[])[item.i]={
        blob:new Blob([blob],{type:'image/png'}),
        mimeType:'image/png',width:128,height:160
      };
    }
  }
  await Promise.all(Array.from({length:6},()=>worker()));
  return files;
}

// Read-only, in-memory HeroDefinition of one published model: the walking
// avatar shown when the player owns no chosen hero. Never stored, so it adds
// nothing to the creator's hero library.
export async function loadOfficialHeroDefinitionV1({
  hero,fetchAsset=fetch,baseUrl=document.baseURI,now=()=>new Date().toISOString()
}={}){
  const files=await downloadOfficialHeroMediaV1(hero,{fetchAsset,baseUrl});
  return createUserHeroDefinitionV1({
    // Reserved in-memory identity: never minted for a saved hero.
    id:'hero.user.00000000-0000-4000-8000-0000000000'+hero.id.match(/\d\d/)[0],name:hero.name,base:files.S[0],mode:'directions',
    directions:files,framesPerSecond:hero.fps,
    targetHeight:hero.targetHeight??DEFAULT_HERO_VISUAL_SETTINGS_V1.targetHeight,now:now()
  });
}

// Keep the complete record and existing visual contract; only replace the
// bytes associated with its base and directional references.
function replaceOfficialHeroMediaV1(record,files){
  const animation=record.mapVisual.animation;
  if(animation.mode!=='directions')throw new Error('Héros directionnel requis');
  const media=new Map([[record.mapVisual.assetId,files.S[0]]]);
  for(const dir of fingerprintDirs)
    for(let i=0;i<6;i++)media.set(animation.directions[dir][i],files[dir][i]);
  if(media.size!==49)throw new Error('Références directionnelles ambiguës');
  const assets=record.assets.map(asset=>media.has(asset.id)
    ?Object.freeze({...asset,...media.get(asset.id)}):asset);
  return validateUserHeroDefinitionV1(Object.freeze({...record,assets:Object.freeze(assets)}));
}

function fingerprintAssets(record){
  if(record.mapVisual.animation.mode!=='directions')return null;
  const byId=new Map(record.assets.map(asset=>[asset.id,asset]));
  const frames=fingerprintDirs.flatMap(dir=>record.mapVisual.animation.directions[dir].map(id=>byId.get(id)));
  const base=byId.get(record.mapVisual.assetId);
  if(new Set(frames.map(a=>a?.id)).size!==48||!base||frames.some(a=>!a||a.id===base.id||a.width!==128||a.height!==160||a.mimeType!=='image/png')||
    base.width!==128||base.height!==160||base.mimeType!=='image/png')return null;
  return {frames,base};
}

// Git blob fingerprints identify byte-exact historical official PNGs.
// This is local provenance matching, not an authentication mechanism.
async function gitBlobFingerprint(blob,digest){
  const prefix=new TextEncoder().encode('blob '+blob.size+'\0');
  const bytes=new Uint8Array(prefix.length+blob.size);
  bytes.set(prefix);bytes.set(new Uint8Array(await blob.arrayBuffer()),prefix.length);
  const hash=await digest(bytes);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
const fingerprintSizesMatch=(frames,version)=>version.length===48&&frames.every((asset,i)=>asset.blob.size===version[i][0]);
const fingerprintsMatch=(hashes,version)=>hashes.every((hash,i)=>hash===version[i][1]);

// Prepare an update only when ALL 48 old sprites AND the base are an exact
// historical official model. No name heuristic, no write, no new ID.
// Offline, unknown or edited visuals are left entirely untouched by the store.
export async function prepareLegacyOfficialHeroRefreshV1(record,{
  fetchAsset=fetch,baseUrl=new URL('../../',import.meta.url).href,
  history=spriteHistory,digest=bytes=>crypto.subtle.digest('SHA-1',bytes),signal
}={}){
  if(signal?.aborted)return null;
  const images=fingerprintAssets(record);
  if(!images)return null;
  const {frames,base}=images;
  const candidates=Object.entries(history).filter(([,entry])=>entry.legacy.some(version=>
    base.blob.size===version[24][0]&&fingerprintSizesMatch(frames,version)));
  if(!candidates.length)return null;
  const hashes=await Promise.all(frames.map(a=>gitBlobFingerprint(a.blob,digest)));
  const baseHash=await gitBlobFingerprint(base.blob,digest);
  if(baseHash!==hashes[24])return null;
  const matches=candidates.filter(([,entry])=>!fingerprintsMatch(hashes,entry.current)&&
    entry.legacy.some(version=>fingerprintsMatch(hashes,version)));
  if(matches.length!==1)return null;
  const [id,entry]=matches[0];
  const freshFetch=(url,options={})=>fetchAsset(url,{...options,cache:'no-store',signal});
  const catalog=await loadOfficialHeroCatalogV1({fetchAsset:freshFetch,baseUrl});
  const hero=catalog.heroes.find(item=>item.id===id);
  if(!hero)throw new Error('Modèle officiel historique absent du catalogue');
  const files=await downloadOfficialHeroMediaV1(hero,{fetchAsset:freshFetch,baseUrl});
  const next=fingerprintDirs.flatMap(dir=>files[dir]);
  if(!fingerprintSizesMatch(next,entry.current)||
    !fingerprintsMatch(await Promise.all(next.map(a=>gitBlobFingerprint(a.blob,digest))),entry.current))
    throw new Error('Les sprites officiels téléchargés ne correspondent pas aux empreintes certifiées');
  return replaceOfficialHeroMediaV1(record,files);
}
