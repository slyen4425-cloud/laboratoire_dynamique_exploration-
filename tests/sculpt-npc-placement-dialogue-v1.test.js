import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeWorldActorPlacement} from '../src/actors/world-actor-placement-model.js';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
import {normalizeMapActorNpcSettingsV1,normalizeNpcTrainerRosterV1,nearestDialogNpcV1,
 nearestAggressiveTrainerV1} from '../src/actors/map-actor-npc-settings-v1.js';
import {appendSculptPreviewActor,updateSculptPreviewActor,
 serializeSculptPreviewScene,importSculptPreviewScene,
 createBlankSculptPreviewScene} from '../src/world/sculpt-scene-preview.js';
function settings(overrides={}){
 return {kind:'dialogue',name:'Lina',movement:{mode:'static',radius:90},
  dialogue:'Bonjour !\nBienvenue au village.',questId:'',trainerTeamId:'',merchantId:'',
  ...overrides};
}
test('legacy placements remain byte-shape compatible and NPC metadata is optional',()=>{
 const original={id:'old',actorDefinitionId:'capture:creature:crea-loup',
  x:21,y:42,facingX:1};
 assert.equal('npc' in normalizeWorldActorPlacement(original),false);
 const npc=normalizeWorldActorPlacement({...original,npc:settings()});
 assert.equal(npc.npc.kind,'dialogue');
 assert.equal(npc.npc.movement.mode,'static');
 assert.equal(npc.actorDefinitionId,original.actorDefinitionId);
 assert.equal('assetId' in npc,false);
 assert.equal('team' in npc,false);
});
test('NPC roles, future external references and movement policy validate strictly',()=>{
 for(const kind of ['dialogue','quest','trainer','wild','merchant']){
  const npc=normalizeMapActorNpcSettingsV1(settings({kind,
   movement:{mode:'wander',radius:120},
   questId:'quest.1',trainerTeamId:'team.2',merchantId:'shop.3'}));
  assert.equal(npc.kind,kind);
  assert.equal(npc.movement.radius,120);
  assert.equal(npc.trainerTeamId,'team.2');
 }
 assert.throws(()=>normalizeMapActorNpcSettingsV1(settings({kind:'invalid'})));
 assert.throws(()=>normalizeMapActorNpcSettingsV1(settings({
  movement:{mode:'teleport',radius:120}})));
 assert.throws(()=>normalizeMapActorNpcSettingsV1(settings({
  movement:{mode:'wander',radius:99999}})));
 assert.throws(()=>normalizeMapActorNpcSettingsV1(settings({dialogue:'x'.repeat(2001)})));
});
test('Sculpt placement, edit, save/load and canonical WorldArea retain exactly one NPC instance',()=>{
 const scene=createBlankSculptPreviewScene({width:10,height:10});
 const a=appendSculptPreviewActor(scene.actors,{definitionId:'exploration:npc:generic-v1',
  x:96,y:84,npc:settings()});
 const b=updateSculptPreviewActor(a,a[0].id,{npc:settings({
  kind:'quest',questId:'quest.village.01',dialogue:'Trouve la clé.'})});
 const loaded=importSculptPreviewScene(serializeSculptPreviewScene(
  scene.terrain,scene.objects,scene.surface,b));
 assert.equal(loaded.actors.length,1);
 assert.equal(loaded.actors[0].npc.questId,'quest.village.01');
 const area=normalizeWorldArea({id:'map-1',width:280,height:210,
  actors:loaded.actors});
 assert.equal(area.actors[0].npc.dialogue,'Trouve la clé.');
 assert.equal(area.actors[0].actorDefinitionId,'exploration:npc:generic-v1');
});
test('Dialogue trigger chooses only nearest valid authored NPC and respects range',()=>{
 const actors=[
  normalizeWorldActorPlacement({id:'one',actorDefinitionId:'actor.1',x:20,y:20,npc:settings()}),
  normalizeWorldActorPlacement({id:'two',actorDefinitionId:'actor.2',x:40,y:20,npc:settings({dialogue:'Plus près'})}),
  normalizeWorldActorPlacement({id:'blank',actorDefinitionId:'actor.3',x:40,y:20})
 ];
 assert.equal(nearestDialogNpcV1(actors,{x:37,y:20})?.id,'two');
 assert.equal(nearestDialogNpcV1(actors,{x:900,y:900}),null);
 assert.equal(nearestDialogNpcV1(actors,{x:77,y:20}),null);
 assert.equal(nearestDialogNpcV1(actors,{x:76,y:20})?.id,'two');
 assert.equal(nearestDialogNpcV1([actors[0]],{x:56,y:20})?.id,'one');
 assert.equal(nearestDialogNpcV1([actors[0]],{x:57,y:20}),null);
 assert.equal(nearestDialogNpcV1([actors[0]],{x:80,y:20},65)?.id,'one');
});
test('a trainer with no dialogue remains reachable to explain why Adventure cannot challenge them',()=>{
 const trainer=normalizeWorldActorPlacement({id:'trainer',actorDefinitionId:'actor.1',x:20,y:20,
  npc:settings({kind:'trainer',dialogue:'',trainerRoster:[{creatureId:'crea_nat_1',level:2}]})});
 assert.equal(nearestDialogNpcV1([null,trainer],{x:23,y:20}),trainer,
  'blocked challenge must show the existing reason rather than a silent click');
 assert.equal(nearestDialogNpcV1([trainer],{x:23,y:20},undefined,()=>true)?.id,'trainer');
 assert.equal(nearestDialogNpcV1([trainer],{x:250,y:20},undefined,()=>true),null);
});
test('trainer engagement is optional on legacy maps and survives scene export, import and WorldArea normalization',()=>{
 assert.equal('trainerEngagement' in normalizeMapActorNpcSettingsV1(settings({kind:'trainer'})),false);
 assert.throws(()=>normalizeMapActorNpcSettingsV1(settings({kind:'trainer',trainerEngagement:'unknown'})));
 const scene=createBlankSculptPreviewScene({width:10,height:10});
 const actors=appendSculptPreviewActor(scene.actors,{definitionId:'exploration:npc:generic-v1',
  x:96,y:84,npc:settings({kind:'trainer',trainerEngagement:'aggressive'})});
 const loaded=importSculptPreviewScene(serializeSculptPreviewScene(scene.terrain,scene.objects,scene.surface,actors));
 const area=normalizeWorldArea({id:'area',width:280,height:210,actors:loaded.actors});
 assert.equal(area.actors[0].npc.trainerEngagement,'aggressive');
});
test('only eligible aggressive trainers attack on entering interaction range',()=>{
 const trainer=(id,x,trainerEngagement)=>normalizeWorldActorPlacement({
  id,x,y:20,actorDefinitionId:'actor.1',npc:settings({kind:'trainer',trainerEngagement})});
 const hostile=trainer('hostile',85,'aggressive');
 const friendly=trainer('friendly',85,'offer');
 const actors=[hostile,friendly];
 const outside={x:19,y:20},inside={x:20,y:20},nearby={x:22,y:20};
 assert.equal(nearestAggressiveTrainerV1(actors,outside,inside,()=>true),hostile);
 assert.equal(nearestAggressiveTrainerV1(actors,null,inside,()=>true),hostile);
 assert.equal(nearestAggressiveTrainerV1(actors,null,outside,()=>true),null);
 assert.equal(nearestAggressiveTrainerV1(actors,undefined,inside,()=>true),null);
 assert.equal(nearestAggressiveTrainerV1(actors,inside,nearby,()=>true),null);
 assert.equal(nearestAggressiveTrainerV1(actors,inside,outside,()=>true),null);
 assert.equal(nearestAggressiveTrainerV1(actors,outside,inside,()=>false),null);
 assert.equal(nearestDialogNpcV1(actors,inside,undefined,()=>true),null);
 assert.equal(nearestDialogNpcV1(actors,{x:55,y:20},undefined,()=>true),friendly);
 assert.equal(nearestDialogNpcV1([hostile],{x:55,y:20},undefined,()=>false),hostile);
});
test('Native Sculpt editor wires NPC inputs and gameplay dialogue, not a second world model',async()=>{
 const html=await readFile(new URL('../sculpt-lab.html',import.meta.url),'utf8');
 const main=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 for(const id of ['actor-npc-kind','actor-npc-name','actor-npc-movement',
  'actor-npc-dialogue','npc-team-creature','npc-team-level','npc-team-add',
  'npc-team-list','npc-team-copy-source','npc-wild-creature','npc-wild-level',
  'npc-catalog-status','npc-talk','npc-dialogue-overlay','npc-dialogue-next']){
  assert.match(html,new RegExp('id="'+id+'"'));
 }
 for(const legacyManualId of ['actor-npc-quest','actor-npc-team','actor-npc-merchant'])
  assert.doesNotMatch(html,new RegExp('id="'+legacyManualId+'"'));
 assert.match(main,/loadCaptureShowcaseEncounterSourceV1/);
 assert.match(main,/npcApplyAuthoringPatch/);
 assert.match(main,/npcSettingsFromControls/);
 assert.match(main,/nearestDialogNpcV1/);
 assert.match(main,/updateSculptPreviewActor/);
 assert.match(main,/actorCommit/);
 assert.doesNotMatch(main,/new WorldDocument\(/);
});

test('NPC trainer roster remains a single instance-scoped, validated Combat reference list',()=>{
 const roster=[{creatureId:'crea_nat_1',level:10},{creatureId:'crea_ailevent',level:18}];
 const trainer=normalizeMapActorNpcSettingsV1(settings({kind:'trainer',trainerRoster:roster}));
 assert.deepEqual(trainer.trainerRoster,roster);
 assert.ok(Object.isFrozen(trainer.trainerRoster));
 assert.equal('hp' in trainer.trainerRoster[0],false);
 assert.throws(()=>normalizeNpcTrainerRosterV1(Array.from({length:7},
  ()=>({creatureId:'crea_nat_1',level:10}))));
 assert.throws(()=>normalizeNpcTrainerRosterV1([{creatureId:'crea_nat_1',level:0}]));
 assert.throws(()=>normalizeNpcTrainerRosterV1([{creatureId:'<script>',level:10}]));
 assert.throws(()=>normalizeNpcTrainerRosterV1([{creatureId:'crea_nat_1',level:10.2}]));
});
test('Visual wild selection and trainer order survive native Sculpt scene and WorldArea round-trip',()=>{
 const roster=[{creatureId:'crea_ailevent',level:12},{creatureId:'crea_nat_1',level:8}];
 const source=createBlankSculptPreviewScene({width:10,height:10});
 const first=appendSculptPreviewActor(source.actors,{
  definitionId:'exploration:npc:generic-v1',x:28,y:21,
  npc:settings({kind:'trainer',trainerRoster:roster})});
 const second=appendSculptPreviewActor(first,{
  definitionId:'capture:creature:crea-loup',x:84,y:42,
  npc:settings({kind:'wild',wildCreature:{creatureId:'crea_loup',level:17}})});
 const loaded=importSculptPreviewScene(serializeSculptPreviewScene(
  source.terrain,source.objects,source.surface,second));
 const area=normalizeWorldArea({id:'area',width:280,height:210,actors:loaded.actors});
 assert.deepEqual(area.actors[0].npc.trainerRoster,roster);
 assert.equal(area.actors[1].npc.wildCreature.level,17);
 assert.equal(area.actors[1].npc.wildCreature.creatureId,'crea_loup');
 assert.equal('trainerRoster' in normalizeMapActorNpcSettingsV1(settings()),false);
});

test('A newly placed trainer is selected and editable before a second tap on the map',async()=>{
 const main=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 const placement=main.match(/function applyActorAtCell\(cell\)\{([\s\S]*?)\n\}\n\$\('actor-definition'\)/)?.[1];
 assert.ok(placement,'assert actual native Sculpt placement path, not a second authoring UI');
 assert.match(placement,/const nextActors=appendSculptPreviewActor\(placedActors,/);
 assert.match(placement,/if\(actorCommit\(nextActors\)\)\{/);
 assert.match(placement,/actorSelectedId=nextActors\.at\(-1\)\?\.id\?\?null/);
 assert.match(placement,/\$\('actor-action'\)\.value='select'/);
 assert.match(placement,/syncActorSelectedControls\(\)/);
 assert.match(placement,/\$\('actor-npc-settings'\)\?\.setAttribute\('open',''\)/);
 // The authoring function must still guard its single official Combat catalog,
 // not create IDs, creatures or a fallback database in the Builder.
 assert.match(main,/\$\('npc-team-add'\)\.disabled=!selected\|\|kind!=='trainer'\|\|npcCatalogLoading\|\|/);
 assert.match(main,/!npcOfficialCreatures\.length\|\|roster\.length>=NPC_TRAINER_ROSTER_LIMIT_V1/);
 assert.match(main,/const source=await loadCaptureShowcaseEncounterSourceV1\(\)/);
});


test('Trainer roster editor explains a missing official catalog and provides manual retry',async()=>{
 const html=await readFile(new URL('../sculpt-lab.html',import.meta.url),'utf8');
 const main=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 assert.match(html,/id="npc-catalog-retry"/);
 assert.match(html,/id="npc-catalog-status" role="status" aria-live="polite"/);
 assert.match(main,/npcCatalogLoading=true/);
 assert.match(main,/npcCatalogLoading=false/);
 assert.match(main,/!npcOfficialCreatures\.length\|\|roster\.length>=NPC_TRAINER_ROSTER_LIMIT_V1/);
 assert.match(main,/npcOfficialCreatures=Object\.freeze\(\[\]\)/);
 assert.match(main,/npcRoleEditorRefresh\(\);\s*\}\s*\}\s*function syncActorSelectedControls/s);
 assert.match(main,/\$\('npc-catalog-retry'\)\?\.addEventListener\('click',\(\)=>\{void loadNpcOfficialCreatureChoices\(\);\}\)/);
 assert.match(main,/const source=await loadCaptureShowcaseEncounterSourceV1\(\)/);
 assert.doesNotMatch(main,/npcBackupCatalog|legacyNpcSpeciesFallback/);
});


test('an aggressive trainer can be detected after Adventure readiness without crossing its radius again',()=>{
 const hostile=normalizeWorldActorPlacement({
  id:'hostile',x:85,y:20,actorDefinitionId:'actor.1',
  npc:settings({kind:'trainer',trainerEngagement:'aggressive'})});
 const outside={x:19,y:20},inside={x:20,y:20};
 let allowed=false;
 const gate=()=>allowed;
 assert.equal(nearestAggressiveTrainerV1([hostile],outside,inside,gate),null);
 allowed=true;
 assert.equal(nearestAggressiveTrainerV1([hostile],inside,inside,gate),null);
 assert.equal(nearestAggressiveTrainerV1([hostile],null,inside,gate),hostile);
 allowed=false;
 assert.equal(nearestAggressiveTrainerV1([hostile],null,inside,gate),null);
});
test('Sculpt consumes a readiness recheck once in the existing navigation loop',async()=>{
 const js=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 const start=js.indexOf('function startNearbyAggressiveTrainer(');
 const end=js.indexOf('\n}',start);
 const handler=js.slice(start,end);
 assert.match(handler,/navTrainerArrivalPending\|\|navTrainerReadinessPending\?null:previous/);
 assert.match(handler,/navTrainerReadinessPending=false;/);
 assert.match(js,/if\(!navActor\.moving&&navTrainerReadinessPending&&!sculptPendingEncounter&&[\s\S]*?startNearbyAggressiveTrainer\(null\);/);
 assert.match(js,/if\(scopedEncounter\)scopedEncounter\.armed=true;\s*if\(scopedEncounter\?\.armed&&!navTrainerArrivalPending\)navTrainerReadinessPending=true;/);
 assert.match(js,/if\(definitionsArrived&&!navTrainerArrivalPending\)navTrainerReadinessPending=true;/);
});
