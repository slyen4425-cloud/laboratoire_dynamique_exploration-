// Walking avatar used when no HeroDefinition was chosen for this game (editor
// Tester, or a new game without a personal hero). Display only: nothing is
// stored, and the hero owner and official catalog stay the only sources.
// Order: the appearance the universe author set on a playable hero sheet, then
// the first appearance drawn in this universe, then the reference model.
import {loadOfficialHeroCatalogV1,loadOfficialHeroDefinitionV1} from './official-hero-presets-v1.js';
import {createUserHeroStoreV1} from '../storage/user-hero-store-v1.js';
import {createExplorationUniverseHeroProjectsV1} from '../storage/exploration-universe-hero-projects-v1.js';

export const DEFAULT_ADVENTURE_HERO_MODEL_ID_V1='hero.official.02_heros_vert';

// Combat owns the universe database; it is only packaged beside Exploration in
// the published game.
async function readCombatUniverseHeroesV1(universeId,storage){
  const {readCaptureUniverseEncounterSourceV1}=await import(
    '../../combat-preview/src/adapters/input/capture/capture-universe-encounter-source-v1.js');
  return readCaptureUniverseEncounterSourceV1({universeId,storage});
}

export function createDefaultAdventureHeroLoaderV1({
  universeId=null,prepare,storage,heroStore,
  readUniverseHeroes=readCombatUniverseHeroesV1,
  loadCatalog=loadOfficialHeroCatalogV1,
  loadOfficialDefinition=loadOfficialHeroDefinitionV1,
  warn=(message,error)=>console.warn(message,error)
}={}){
  if(typeof prepare!=='function')throw new TypeError('prepare(definition) required');
  const cache=new Map();
  let catalog=null,disposed=false;
  const release=prepared=>{
    prepared.preparer?.dispose();prepared.loader?.dispose();prepared.resolver?.dispose();
  };
  const heroes=()=>heroStore??createUserHeroStoreV1();
  async function official(modelId){
    catalog??=await loadCatalog();
    const hero=catalog.heroes.find(entry=>entry.id===modelId);
    return hero?{key:modelId,definition:()=>loadOfficialDefinition({hero})}:null;
  }
  const own=record=>record?{
    key:record.id+':'+record.assets.map(asset=>asset.blob?.size??0).join(',')+':'+
      JSON.stringify(record.mapVisual),
    definition:()=>record
  }:null;
  async function* candidates(){
    if(universeId!==null){
      const target=storage??globalThis.localStorage;
      try{
        const {heroCreatureIds=[],heroAppearances={}}=await readUniverseHeroes(universeId,target);
        for(const sheetId of heroCreatureIds){
          const modelId=heroAppearances[sheetId];
          if(!modelId)continue;
          yield modelId.startsWith('hero.user.')?own(await heroes().get(modelId)):await official(modelId);
        }
      }catch(error){warn('Apparence de héros de l’univers illisible',error);}
      try{
        const [first]=await createExplorationUniverseHeroProjectsV1({
          storage:target,heroStore:heroes()}).list(universeId);
        yield own(first);
      }catch(error){warn('Héros de l’univers indisponibles',error);}
    }
    yield await official(DEFAULT_ADVENTURE_HERO_MODEL_ID_V1);
  }
  async function load(){
    let failure=new Error('Aucun modèle de héros disponible');
    for await(const candidate of candidates()){
      if(!candidate)continue;
      try{
        if(cache.has(candidate.key))return cache.get(candidate.key);
        const prepared=await prepare(await candidate.definition());
        if(disposed){release(prepared);throw new Error('Scène fermée');}
        cache.set(candidate.key,prepared);
        return prepared;
      }catch(error){failure=error;warn('Modèle de héros ignoré',error);}
    }
    throw failure;
  }
  function dispose(){
    disposed=true;
    for(const prepared of cache.values())release(prepared);
    cache.clear();
  }
  return Object.freeze({load,dispose});
}
