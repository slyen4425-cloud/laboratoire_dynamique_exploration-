// Read-only gallery of already-authoritative official and local visuals.
// Selecting a visual provides one image to the existing NPC definition editor.
// No clone of Combat creature gameplay, Hero DB, or global asset catalog.
import {createCaptureActorLibraryProviderV1} from '../capture/capture-actor-preview-loader-v1.js';
import {loadCaptureShowcaseEncounterSourceV1} from '../capture/capture-showcase-encounter-source-v1.js';
import {loadOfficialHeroCatalogV1} from './official-hero-presets-v1.js';
import {loadOfficialAnimalCatalogV1,loadOfficialAnimalFramesV1} from './official-animal-presets-v1.js';
import {createUserHeroStoreV1} from '../storage/user-hero-store-v1.js';

const KINDS=Object.freeze(['creature','hero','personalHero','animal','merchant','champion','npc']);
const CHAMPION_ROOT='assets/exploration/actors/champions/';
export function projectNpcChampionArtsV1(raw,resolveUrl){
 if(raw?.schema!=='exploration-official-champion-arts-v1'||raw.version!==1||!Array.isArray(raw.champions))throw new TypeError('Catalogue Champions invalide');
 const seen=new Set();
 return raw.champions.map(entry=>{
  if(typeof entry?.element!=='string'||!/^[a-z]+$/.test(entry.element)||seen.has(entry.element)||typeof entry.label!=='string'||!entry.label.trim()||entry.file!=='champion_arene_'+entry.element+'.png')throw new TypeError('Portrait Champion invalide');
  seen.add(entry.element);
  const url=resolveUrl(CHAMPION_ROOT+entry.file);
  return {id:'champion.official.'+entry.element,name:'Champion · '+entry.label,kind:'champion',tags:[entry.label],thumbUrl:url,sourceUrl:url};
 });
}
export async function loadOfficialChampionArtsV1({fetchImpl=fetch,baseUrl=document.baseURI,resolveUrl=officialUrl}={}){
 const response=await fetchImpl(new URL(CHAMPION_ROOT+'catalog.json',baseUrl).href,{cache:'no-store'});
 if(!response?.ok)throw new Error('Catalogue Champions indisponible');
 return projectNpcChampionArtsV1(await response.json(),resolveUrl);
}
const MERCHANT_ROOT='assets/exploration/actors/merchants/';
export function projectNpcMerchantVisualsV1(raw,resolveUrl){
 if(raw?.schema!=='exploration-official-merchant-catalog-v1'||raw.version!==1||!Array.isArray(raw.merchants))throw new TypeError('Catalogue Marchands invalide');
 const seen=new Set();
 return raw.merchants.map(entry=>{
  if(typeof entry?.name!=='string'||!entry.name.trim()||typeof entry.file!=='string'||!/^[a-z0-9][a-z0-9_]*_face\.png$/.test(entry.file)||seen.has(entry.file))throw new TypeError('Visuel Marchand invalide');
  seen.add(entry.file);
  const url=resolveUrl(MERCHANT_ROOT+entry.file);
  return {id:'merchant.official.'+entry.file.slice(0,-9),name:entry.name,kind:'merchant',tags:['Marchands'],thumbUrl:url,sourceUrl:url};
 });
}
export async function loadOfficialMerchantVisualsV1({fetchImpl=fetch,baseUrl=document.baseURI,resolveUrl=officialUrl}={}){
 const response=await fetchImpl(new URL(MERCHANT_ROOT+'catalog.json',baseUrl).href,{cache:'no-store'});
 if(!response?.ok)throw new Error('Catalogue Marchands indisponible');
 return projectNpcMerchantVisualsV1(await response.json(),resolveUrl);
}
const $=(root,selector)=>root.querySelector(selector);
const unique=items=>[...new Set(items)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr'));
export function filterNpcVisualEntriesV1(entries,{search='',category=''}={}){
 if(!Array.isArray(entries))throw new TypeError('Liste de visuels attendue');
 const query=String(search).trim().toLocaleLowerCase('fr');
 return entries.filter(item=>
  (!query||item.name.toLocaleLowerCase('fr').includes(query))&&
  (!category||item.tags.includes(category)));
}

function officialUrl(path){
 const value=new URL(path,document.baseURI);
 if(value.origin!==window.location.origin||!/\/[^/?]+\.(png|webp)$/i.test(value.pathname))
  throw new Error('Visuel officiel hors du catalogue autorisé');
 return value.href;
}
export function npcVisualHeroStyleV1(name){
 if(/^h[eé]ro[iï]ne\b/i.test(name))return 'Femme';
 if(/^h[eé]ros\b/i.test(name))return 'Homme';
 return 'Créations personnelles';
}
function localImage(record){
 const asset=record.assets?.find(x=>x.id===record.mapVisual?.assetId);
 if(!(asset?.blob instanceof Blob))throw new Error('Image locale manquante : '+record.name);
 return asset.blob;
}
// The official view is a projection of the current catalog, never of installed
// IndexedDB snapshots. Personal records remain accessible separately, including
// renamed or customized copies; no heuristic deletion by display name.
export function projectNpcOfficialHeroVisualsV1(catalog,resolveUrl){
 return catalog.heroes.map(hero=>{
  const url=resolveUrl(hero.directions.S[0]);
  return {id:hero.id,name:hero.name,tags:[npcVisualHeroStyleV1(hero.name)],
   kind:'hero',thumbUrl:url,sourceUrl:url};
 });
}
export function mountNpcVisualLibraryV1({
 root,npcStore,onChoose,fetchImpl=fetch,
 loadHeroCatalog=loadOfficialHeroCatalogV1,
 loadAnimalCatalog=loadOfficialAnimalCatalogV1,
 loadCreatureCatalog=loadCaptureShowcaseEncounterSourceV1,
 loadCreatureProvider=createCaptureActorLibraryProviderV1,
 userHeroStore=createUserHeroStoreV1()
}={}){
 if(!root||!npcStore?.list||typeof onChoose!=='function')
  throw new TypeError('La galerie PNJ requiert les bibliothèques officielles');
 const panel=$ (root,'#npc-visual-cards');
 const status=$(root,'#npc-visual-library-status');
 const filter=$(root,'#npc-visual-subcategory');
 const search=$(root,'#npc-visual-search');
 let tab='creature',seq=0,rows=[],objectUrls=[],disposed=false;
 function disposeThumbs(){
  for(const url of objectUrls)URL.revokeObjectURL(url);
  objectUrls=[];
 }
 function labelFor(kind){return {creature:'Créatures',hero:'Héros officiels',personalHero:'Héros personnels',animal:'Animaux',merchant:'Marchands',champion:'Champions',npc:'PNJ'}[kind];}
 async function sourceRows(kind){
  if(kind==='creature'){
   const [provider,catalog]=await Promise.all([
    loadCreatureProvider({fetchImpl}),loadCreatureCatalog({fetchImpl})
   ]);
   const species=new Map(catalog.creatures.map(c=>[c.id,c]));
   return provider.listDefinitions().map(def=>{
    const published=species.get(def.sourceId);
    const url=officialUrl(def.asset.path);
    return {id:def.id,name:def.displayName,
      tags:Array.isArray(published?.elements)?published.elements:[],
      thumbUrl:url,kind,sourceUrl:url};
   });
  }
  if(kind==='hero'){
   return projectNpcOfficialHeroVisualsV1(await loadHeroCatalog(),officialUrl);
  }
  if(kind==='animal'){
   const catalog=await loadAnimalCatalog({fetchImpl});
   return catalog.animals.map(animal=>({...animal,id:'animal.official.'+animal.slug,kind,tags:[animal.category],thumbUrl:officialUrl(animal.directions.S[0])}));
  }
  if(kind==='merchant')return loadOfficialMerchantVisualsV1({fetchImpl});
  if(kind==='champion')return loadOfficialChampionArtsV1({fetchImpl});
  if(kind==='personalHero'){
   return (await userHeroStore.list()).map(hero=>({id:hero.id,name:hero.name,
    kind:'hero',tags:['Créations personnelles'],sourceBlob:localImage(hero)}));
  }
  return (await npcStore.list({includeArchived:false})).map(npc=>({id:npc.id,name:npc.name,kind,
   tags:[npc.role??'PNJ'],sourceBlob:localImage(npc)}));
 }
 function clear(){disposeThumbs();panel.replaceChildren();}
 function updateFilter(){
  const prior=filter.value;
  const groups=unique(rows.flatMap(item=>item.tags));
  filter.replaceChildren(new Option('Toutes les catégories',''),
   ...groups.map(item=>new Option(item,item)));
  filter.value=groups.includes(prior)?prior:'';
 }
 function render(){
  if(disposed)return;
  clear();
  const q=search.value.trim().toLocaleLowerCase('fr'),category=filter.value;
  const visible=filterNpcVisualEntriesV1(rows,{search:q,category});
  status.textContent=visible.length+' visuel(s) · '+labelFor(tab)+
   ' · choisir une image ne modifie jamais le modèle original';
  for(const item of visible){
   const card=document.createElement('div');card.className='npc-visual-card';
   const img=document.createElement('img');img.loading='lazy';img.alt=item.name;
   img.src=item.thumbUrl??URL.createObjectURL(item.sourceBlob);
   if(!item.thumbUrl)objectUrls.push(img.src);
   const name=document.createElement('strong');name.textContent=item.name;
   const tag=document.createElement('small');tag.textContent=item.tags.join(' · ')||labelFor(tab);
   const button=document.createElement('button');button.type='button';
   button.textContent=item.kind==='animal'?'Utiliser les 8 animations':item.kind==='champion'?'Utiliser comme modèle et portrait':'Utiliser ce visuel';
   button.addEventListener('click',async()=>{
    button.disabled=true;
    status.textContent='Chargement du modèle officiel…';
    try{
     if(item.kind==='animal'){
      const directions=await loadOfficialAnimalFramesV1(item,{fetchImpl,resolveUrl:officialUrl});
      await onChoose(directions.S[0],{name:item.name,kind:item.kind,sourceId:item.id,directions,fps:item.fps,targetHeight:item.targetHeight});
      status.textContent='Visuel chargé : '+item.name+' · 8 directions · Enregistrer pour créer le PNJ';
      return;
     }
     let blob=item.sourceBlob;
     if(!blob){
      const response=await fetchImpl(item.sourceUrl,{cache:'no-cache'});
      if(!response?.ok)throw new Error('Image officielle indisponible');
      blob=await response.blob();
     }
     const path=item.sourceUrl??item.thumbUrl??'';
     const mime=/\.png(?:$|\?)/i.test(path)?'image/png':
       /\.webp(?:$|\?)/i.test(path)?'image/webp':blob.type;
     if(!['image/png','image/webp'].includes(mime)||!blob.size||blob.size>8*1024*1024)
      throw new Error('Modèle PNG/WebP invalide (maximum 8 Mo)');
     const image=new File([blob],item.id.replace(/[^a-z0-9_-]/gi,'-')+
      (mime==='image/png'?'.png':'.webp'),{type:mime});
     await onChoose(image,{name:item.name,kind:item.kind,sourceId:item.id});
     status.textContent=item.kind==='champion'?'Visuel chargé : '+item.name+' · modèle de carte et portrait · Enregistrer':'Visuel chargé : '+item.name+' · renomme ou règle ton PNJ puis Enregistrer';
    }catch(error){status.textContent='Import impossible : '+error.message;}
    finally{button.disabled=false;}
   });
   card.append(img,name,tag,button);panel.append(card);
  }
 }
 async function activate(kind){
  if(disposed||!KINDS.includes(kind))return;
  tab=kind;const epoch=++seq;
  for(const button of root.querySelectorAll('[data-npc-visual-tab]')){
   const active=button.dataset.npcVisualTab===tab;
   button.setAttribute('aria-selected',String(active));
  }
  rows=[];clear();status.textContent='Chargement du catalogue '+labelFor(tab)+'…';
  try{
   // Refresh local libraries on each tab opening; official entries may stay cached
   // only for the current picker session, never a second persistent authority.
   const data=await sourceRows(kind);
   if(epoch!==seq||disposed)return;
   rows=data;
   updateFilter();render();
  }catch(error){
   if(epoch!==seq||disposed)return;
   rows=[];filter.replaceChildren(new Option('Toutes les catégories',''));
   status.textContent=labelFor(kind)+' indisponibles : '+error.message;
  }
 }
 for(const button of root.querySelectorAll('[data-npc-visual-tab]'))
  button.addEventListener('click',()=>activate(button.dataset.npcVisualTab));
 search.addEventListener('input',render);
 filter.addEventListener('change',render);
 root.addEventListener('toggle',()=>{if(root.open)activate(tab);});
 window.addEventListener('pagehide',()=>{disposed=true;clear();},{once:true});
 return Object.freeze({refresh:()=>activate(tab),dispose(){disposed=true;++seq;clear();}});
}
