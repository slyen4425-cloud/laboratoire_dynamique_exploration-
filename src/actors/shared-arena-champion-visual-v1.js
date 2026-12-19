import {loadOfficialHeroCatalogV1} from './official-hero-presets-v1.js';
import {normalizeMapActorVisual} from './map-actor-visual-model.js';
import {createImageAssetLoader} from '../assets/image-asset-loader.js';
import {createMapActorVisualPreparer} from '../assets/map-actor-visual-preparer.js';
import {createMapActorRenderer} from '../render/map-actor-renderer.js';

// The official Exploration catalog is the sole source of image paths.
// Only stationary front sprites are loaded; no new media or HeroDefinition.
export function createSharedArenaChampionVisualsV1({baseUrl=document.baseURI,onReady=()=>{}}={}){
 let disposed=false,catalogPromise=null;
 const models=new Map();
 function catalog(){
  return catalogPromise??=loadOfficialHeroCatalogV1({baseUrl});
 }
 function ensure(id){
  if(disposed||typeof id!=='string'||!/^hero\.official\.\d{2}_[a-z_]+$/.test(id))return;
  if(models.has(id)||models.size>=12)return;
  const slot={};models.set(id,slot);
  void (async()=>{
   try{
    const hero=(await catalog()).heroes.find(entry=>entry.id===id);
    if(disposed||!hero)return;
    const root=new URL(baseUrl),sprite=new URL(hero.directions.S[0],root),portrait=new URL(hero.thumbnail,root);
    const prefix=new URL('assets/exploration/actors/official/',root).pathname;
    if([sprite,portrait].some(url=>url.origin!==root.origin||!url.pathname.startsWith(prefix)))return;
    const assetId=hero.id+'.champion.front';
    slot.loader=createImageAssetLoader({resolveAsset:key=>key===assetId?{id:assetId,path:sprite.href}:null});
    const result=await slot.loader.load([assetId]);
    if(disposed||result.ready!==1)return;
    slot.preparer=createMapActorVisualPreparer({imageLoader:slot.loader});
    if(slot.preparer.prepare([assetId]).ready!==1)return;
    slot.model=Object.freeze({
     mapVisual:normalizeMapActorVisual({role:'hero',assetId,targetHeight:hero.targetHeight,mirrorHorizontal:false}),
     renderer:createMapActorRenderer({preparedVisuals:slot.preparer}),
     portraitUrl:portrait.href
    });
    onReady();
   }catch(error){if(!disposed)console.warn('Champion officiel indisponible',error);}
  })();
 }
 return Object.freeze({ensure,get:id=>models.get(id)?.model??null,dispose(){
  disposed=true;
  for(const slot of models.values()){slot.preparer?.dispose();slot.loader?.dispose();}
  models.clear();
 }});
}
