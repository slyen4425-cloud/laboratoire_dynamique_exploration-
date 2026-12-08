// Manual acceptance harness only. A single disposable in-memory store is
// passed into the production progression adapter. The published Adventure
// save owner is NOT imported or modified. Native navigation remains native.
import {openWorldDocumentReleaseAccessV1} from '../storage/world-document-release-access-v1.js';
import {createPlayWorldRevisionArchiveV1} from '../storage/play-world-revision-archive-v1.js';
import {createNewExplorationPlay,readExplorationPlay,playWorldFingerprint} from './exploration-play-session.js';
import {createAdventureQuestOwnerAdapterV1} from './adventure-quest-owner-adapter-v1.js';
import {createQuestLabFixtureV1} from './quest-lab-fixture-v1.js';
import {compileWorldQuestProgressionV1} from '../world/world-quest-progression-v1.js';
import {createCaptureActorLibraryProviderV1} from '../capture/capture-actor-preview-loader-v1.js';
import {loadCaptureShowcaseEncounterSourceV1} from '../capture/capture-showcase-encounter-source-v1.js';
import {objectDefinitionCatalogV1} from '../objects/object-definition-catalog.js';
import {createUserNpcStoreV1} from '../storage/user-npc-store-v1.js';
import {resolvePlacedNpcDefinitionsV1} from '../actors/user-npc-definition-v1.js';
import {createSculptTerrain,importSculptTerrain} from '../world/sculpt-height-model.js';
import {sculptNavigationSample} from '../core/sculpt-navigation-collision.js';
import {SCULPT_WORLD_TILE} from '../builder/sculpt-world-area-link.js';

const $=id=>document.getElementById(id),frame=$('native-play');
const status=text=>{$('test-error').textContent=text;};
let draft=null,active=null,starting=false;
const archive=createPlayWorldRevisionArchiveV1();
const options=new Map();let npcDefs=new Map();
function addChoice(id,label){
 if(!id||options.has(id))return;
 options.set(id,label);$('npc-choice').append(new Option(label,id));
}
function updateInventory(){
 if(!active)return;
 const inventory=active.store.load().inventory;
 const items=Object.entries(inventory.items).map(([id,count])=>{
  const definitionId=id.startsWith('asset:')?id.slice(6):id;
  const label=id.startsWith('fragment:')?'Fragment de '+(active.species.find(c=>c.id===id.slice(9))?.name??'créature indisponible'):
   active.owner.definition.assetLabels?.find(a=>a.definitionId===definitionId)?.label??objectDefinitionCatalogV1.get(definitionId)?.label??id;
  return label+' × '+count;
 });
 for(const stone of inventory.xpStones??[])items.push('Pierre d’XP ('+stone.xp+' XP)');
 $('test-inventory').textContent='Sac : '+inventory.currency+' pièces'+(items.length?' · '+items.join(' · '):'');
}
function openFrame(){
 const url=new URL('./sculpt-lab.html',document.baseURI);
 url.searchParams.set('play','1');url.searchParams.set('adventureSession',active.sessionId);
 frame.src=url.href;
}
async function start(world){
 if(starting||active)return;
 starting=true;$('sample').disabled=true;$('current').disabled=true;status('');
 try{
  const sessionId='quest-lab-'+crypto.randomUUID();
  const record=await archive.bind({sessionId},world);
  world=record.document;
  const fingerprint=playWorldFingerprint(world);
  let species=[];
  if(world.questProgression?.quests.some(q=>q.reward.items.some(i=>i.itemId.startsWith('fragment:')))){
   species=(await loadCaptureShowcaseEncounterSourceV1()).creatures;
  }
  const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:fingerprint,fragmentSpeciesIds:species.map(c=>c.id)});
  if(!owner.enabled)throw Error('Ce monde ne contient aucune quête ni collecte.');
  // For a test scenario only, authored reward references form the fixture
  // item catalog. No production merchant or inventory database is touched.
  const items=[...new Set(owner.definition.quests.flatMap(q=>q.reward.items.map(i=>i.itemId)))].map(id=>({id}));
  let state={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId,status:'playing',
   world:{mapRef:world.id},inventory:{currency:0,items:{}},rules:{loot:{items},fragmentRecruitment:{enabled:true}},processedEncounterKeys:[]};
  const store={load:()=>structuredClone(state),save:value=>{state=structuredClone(value);}};
  const nav=createNewExplorationPlay(localStorage,world,{sessionId});
  active={world,fingerprint,owner,store,sessionId,species,lastAreaId:nav.currentAreaId,terrainCache:new Map()};
  $('setup').hidden=true;$('game').hidden=false;updateInventory();openFrame();
 }catch(error){status(error.message);}
 finally{starting=false;$('sample').disabled=!options.size;$('current').disabled=!draft||!hasScenario(draft);}
}
function hasScenario(world){
 try{const d=compileWorldQuestProgressionV1(world);return !!(d.quests.length+d.gates.length+d.pickups.length);}
 catch{return false;}
}
function navFor(a){return readExplorationPlay(localStorage,a.world,{sessionId:a.sessionId});}
function syncArrival(a,nav,now){
 const receipt=nav.questArrival;
 if(!receipt){
  if(nav.currentAreaId!==a.lastAreaId)throw Error('Arrivée non confirmée.');
  return null;
 }
 if(![receipt.fromAreaId,receipt.toAreaId].includes(a.lastAreaId))throw Error('Source non confirmée.');
 const result=a.owner.transact({store:a.store,kind:'confirmedArrival',eventId:receipt.requestId,now,navigation:nav,
  arrival:{...receipt,confirmed:true,sessionId:a.sessionId,worldFingerprint:a.fingerprint}});
 if(!result.ok&&!result.progression?.state?.eventIds.includes(receipt.requestId))throw Error('Arrivée non confirmée.');
 a.lastAreaId=receipt.toAreaId;return result.progression;
}
function sampleLevel(a,area,x,y){
 let terrain=a.terrainCache.get(area.id);
 if(!terrain){terrain=area.sculptTerrain?importSculptTerrain(area.sculptTerrain):createSculptTerrain({width:area.width/SCULPT_WORLD_TILE.width,height:area.height/SCULPT_WORLD_TILE.height});a.terrainCache.set(area.id,terrain);}
 return sculptNavigationSample(terrain,x,y,{cellWidth:SCULPT_WORLD_TILE.width,cellHeight:SCULPT_WORLD_TILE.height})?.level;
}
window.addEventListener('message',event=>{
 const a=active,d=event.data;
 if(!a||event.origin!==location.origin||event.source!==frame.contentWindow||d?.sessionId!==a.sessionId)return;
 if(d.schema==='gensrpg.exploration.play.open-menu.v1'){if(confirm('Terminer cette recette ?'))leave();return;}
 const stateRequest='gensrpg.exploration.object-interaction.state.request.v1',pickupRequest='gensrpg.exploration.object-interaction.request.v1',commandRequest='gensrpg.exploration.quest-progression.command.v1';
 if(![stateRequest,pickupRequest,commandRequest].includes(d.schema)||typeof d.requestId!=='string')return;
 const schema=d.schema===commandRequest?'gensrpg.capture.v2.quest-progression.response.v1':'gensrpg.capture.v2.object-interaction.response.v1';
 const send=payload=>event.source.postMessage({schema,sessionId:a.sessionId,requestId:d.requestId,consumed:[],...payload},location.origin);
 try{
  if(d.worldId!==a.world.id||d.worldFingerprint!==a.fingerprint)throw Error('Monde de recette incompatible.');
  const nav=navFor(a),now=Date.now();
  const arrival=syncArrival(a,nav,now);
  if(d.schema===stateRequest){send({ok:true,progression:arrival??a.owner.readConfirmed({store:a.store,now,eventId:'state:'+d.requestId})});updateInventory();return;}
  if(nav.currentAreaId!==d.areaId||a.lastAreaId!==d.areaId)throw Error('Zone de recette incompatible.');
  const area=a.world.areas.find(x=>x.id===d.areaId);
  const common={store:a.store,now,eventId:d.requestId,navigation:nav,areaId:d.areaId,
   sampleLevel:(x,y)=>sampleLevel(a,area,x,y),actorViews:resolvePlacedNpcDefinitionsV1(area.actors,id=>npcDefs.get(id)??null).filter(p=>p.npc&&(p.npc.movement?.mode??'static')==='static')};
  if(d.schema===pickupRequest&&d.action!=='pickup')throw Error('Cette recette ne traite que les collectes de quête.');
  const result=a.owner.transact(d.schema===commandRequest?{...common,kind:'command',command:d.command}:{...common,kind:'pickup',objectId:d.objectId});
  send({ok:result.ok,progression:result.progression,applied:result.ok,committed:result.ok,
   ...(d.schema===pickupRequest&&result.ok?{receipt:{areaId:d.areaId,objectId:d.objectId},message:'Objet récupéré.',
    reward:{currency:0,items:result.effects.filter(e=>e.kind==='grantPickup').flatMap(e=>e.items)}}:{}),
   ...(result.ok?{}:{error:result.reason,message:result.reason==='blocked'?'Les conditions ne sont pas remplies.':'Action indisponible.'})});
  updateInventory();
 }catch(error){send({ok:false,error:error.message,message:error.message});}
});
function leave(){
 if(!active)return;
 frame.src='about:blank';active=null;$('game').hidden=true;$('setup').hidden=false;status('Recette terminée. Tes données auteur sont inchangées.');
}
$('sample').addEventListener('click',()=>{try{void start(createQuestLabFixtureV1({actorDefinitionId:$('npc-choice').value}));}catch(error){status(error.message);}});
$('current').addEventListener('click',()=>{if(draft)void start(draft);});
$('reload').addEventListener('click',()=>{if(active)openFrame();});
$('leave').addEventListener('click',leave);
try{
 const access=await openWorldDocumentReleaseAccessV1();draft=await access.readDraft();
 for(const area of draft?.areas??[])for(const actor of area.actors??[])
  if(actor.npc?.kind!=='wild')addChoice(actor.actorDefinitionId,actor.npc?.name??actor.actorDefinitionId);
 $('current').disabled=!draft||!hasScenario(draft);
}catch(error){status('Monde auteur indisponible : '+error.message);}
try{
 const rows=await createUserNpcStoreV1().list();npcDefs=new Map(rows.map(n=>[n.id,n]));
 for(const row of rows)if(row.archived!==true)addChoice(row.id,row.name);
}catch(error){console.warn('Bibliothèque PNJ indisponible',error);}
$('sample').disabled=!options.size;
try{
 const provider=await createCaptureActorLibraryProviderV1();
 for(const def of provider.listDefinitions())addChoice(def.id,def.displayName+' (visuel officiel)');
}catch(error){if(!options.size)status('Choisis ou crée un PNJ dans ton monde avant la recette : '+error.message);}
$('sample').disabled=!options.size;
