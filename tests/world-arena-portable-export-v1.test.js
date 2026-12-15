import test from 'node:test';
import assert from 'node:assert/strict';
import {createBlankWorldBuilderDraft,setWorldTerrainCombatArenaPool,serializeWorldBuilderDraft} from '../src/builder/world-builder-draft.js';
import {exportWorldWithArenasV1,importWorldWithArenasV1,referencedPersonalArenasV1,WORLD_ARENA_EXPORT_KIND} from '../src/builder/world-arena-portable-export-v1.js';
const id='user-arena:'+'a'.repeat(64),other='user-arena:'+'b'.repeat(64);
test('legacy world remains byte identical and requires no Combat media module',async()=>{
 const world=createBlankWorldBuilderDraft(),getBackup=()=>{throw Error('not needed');};
 const json=await exportWorldWithArenasV1(world,{getBackup});
 assert.equal(json,serializeWorldBuilderDraft(world));
 assert.deepEqual(await importWorldWithArenasV1(json,{getBackup}),world);
});
test('all world, area, building and pool references collected once',()=>{
 assert.deepEqual(referencedPersonalArenasV1({defaultCombatArenaId:id,
 terrainCombatArenaPools:[{arenaIds:['forest',id,other]}],areas:[{encounters:{combatArenaId:other},objects:[{overrides:{combatArenaId:id}}]}]}),[id,other]);
});
test('portable world restores media before returning document, preserving associations',async()=>{
 const world=setWorldTerrainCombatArenaPool(createBlankWorldBuilderDraft(),{kind:'material',targetId:'grass.forest',arenaIds:[id,'forest']});
 let restored=false;
 const getBackup=async()=>({export:async ids=>{assert.deepEqual(ids,[id]);return {assets:[id]};},
 restore:async(media,{requiredIds})=>{assert.deepEqual(media.assets,[id]);assert.deepEqual(requiredIds,[id]);restored=true;}});
 const json=await exportWorldWithArenasV1(world,{getBackup});
 assert.equal(JSON.parse(json).kind,WORLD_ARENA_EXPORT_KIND);
 const imported=await importWorldWithArenasV1(json,{getBackup});
 assert.ok(restored);assert.deepEqual(imported.terrainCombatArenaPools,world.terrainCombatArenaPools);
 await assert.rejects(importWorldWithArenasV1(json,{getBackup:async()=>({restore:async()=>{throw Error('missing media');}})}),/missing media/);
});

import {addActorPlacement} from '../src/builder/world-builder-draft.js';
import {createUserNpcDefinitionV1,resolvePlacedNpcDefinitionsV1} from '../src/actors/user-npc-definition-v1.js';
import {WORLD_DEPENDENCIES_EXPORT_KIND,referencedWorldNpcsV1} from '../src/builder/world-arena-portable-export-v1.js';
const npcId='npc.user.00000000-0000-4000-8000-000000000001';
const image=()=>({blob:new Blob(['sprite'],{type:'image/png'}),mimeType:'image/png',width:96,height:128});
const profile=()=>createUserNpcDefinitionV1({id:npcId,name:'Gardien',role:'trainer-friendly',base:image(),portrait:image(),
 mode:'frames',idle:[image()],walk:[image()],npc:{dialogue:'Défi !',trainerRoster:[{creatureId:'crea_a',level:5}]}});
function npcWorld(){
 let world=createBlankWorldBuilderDraft();
 world=addActorPlacement(world,world.initialAreaId,{actorDefinitionId:npcId});
 world=addActorPlacement(world,world.initialAreaId,{actorDefinitionId:npcId});
 return world;
}
function storeOf(records=[]){
 const map=new Map(records.map(record=>[record.id,record]));let writes=0;
 return {map,get writes(){return writes;},get:async id=>map.get(id)??null,
 addMissing:async records=>{for(const r of records)assert.ok(!map.has(r.id));
  for(const r of records){map.set(r.id,r);writes++;}}};
}
test('world export carries referenced custom NPCs once, with original UUID, real media and native arena association',async()=>{
 const original=profile(),source=storeOf([original]),target=storeOf();
 const world=setWorldTerrainCombatArenaPool(npcWorld(),{kind:'material',targetId:'grass.forest',arenaIds:[id,'forest']});
 let arenaRestored=false;
 const getBackup=async()=>({export:async ids=>({assets:ids}),restore:async(media,{requiredIds})=>{
  assert.deepEqual(media.assets,requiredIds);arenaRestored=true;
 }});
 const json=await exportWorldWithArenasV1(world,{getNpcStore:()=>source,getBackup});
 const raw=JSON.parse(json);
 assert.equal(raw.kind,WORLD_DEPENDENCIES_EXPORT_KIND);
 assert.deepEqual(referencedWorldNpcsV1(world),[npcId]);assert.equal(raw.npcMedia.length,1);
 const restored=await importWorldWithArenasV1(json,{getNpcStore:()=>target,getBackup});
 assert.ok(arenaRestored);
 // Serialization is the canonical normalization boundary, including the
 // actor schemaVersion added by the existing WorldDocument validator.
 assert.deepEqual(restored,raw.world);
 assert.equal(serializeWorldBuilderDraft(restored),serializeWorldBuilderDraft(world));
 const beforeActors=world.areas.find(a=>a.id===world.initialAreaId).actors;
 const afterActors=restored.areas.find(a=>a.id===world.initialAreaId).actors;
 assert.deepEqual(afterActors,beforeActors.map(actor=>({...actor,schemaVersion:1})));
 assert.equal(target.writes,1);
 const npc=target.map.get(npcId);
 assert.equal(npc.id,original.id);assert.equal(npc.createdAt,original.createdAt);
 assert.deepEqual(npc.npc,original.npc);assert.deepEqual(npc.mapVisual,original.mapVisual);
 assert.deepEqual(npc.assets.map(a=>a.id),original.assets.map(a=>a.id));
 for(const asset of npc.assets)assert.equal(await asset.blob.text(),'sprite');
 const placements=resolvePlacedNpcDefinitionsV1(restored.areas.find(a=>a.id===world.initialAreaId).actors,key=>target.map.get(key));
 assert.equal(placements[0].npc.dialogue,'Défi !');
 await importWorldWithArenasV1(json,{getNpcStore:()=>target,getBackup});
 assert.equal(target.writes,1,'reimport is idempotent');
});
test('world export refuses missing NPC and import refuses missing or conflicting profiles without overwriting',async()=>{
 const world=npcWorld(),original=profile();
 await assert.rejects(exportWorldWithArenasV1(world,{getNpcStore:()=>storeOf()}),/Fiche PNJ manquante/);
 const json=await exportWorldWithArenasV1(world,{getNpcStore:()=>storeOf([original])});
 const empty=storeOf(),raw=JSON.parse(json);raw.npcMedia=[];
 await assert.rejects(importWorldWithArenasV1(JSON.stringify(raw),{getNpcStore:()=>empty}),/incomplète/);
 assert.equal(empty.writes,0);
 const edited=createUserNpcDefinitionV1({id:npcId,name:'Autre gardien',base:image()});
 const conflicting=storeOf([edited]);
 await assert.rejects(importWorldWithArenasV1(json,{getNpcStore:()=>conflicting}),/Conflit de fiche PNJ/);
 assert.equal(conflicting.writes,0);assert.equal(conflicting.map.get(npcId),edited);
});
