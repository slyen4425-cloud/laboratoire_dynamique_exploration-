import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createCaptureUniverseDatabaseStoreV1} from '../combat-preview/src/contracts/capture-universe-database-store-v1.js';
import {createExplorationUniverseWorldProjectsV1} from '../src/builder/exploration-universe-world-projects-v1.js';
import {saveCombatHandoff} from '../src/encounters/combat-handoff-store.js';
import {adventurePlayingPartyStorageKeyV1,ADVENTURE_PLAYING_PARTY_SCHEMA_V1} from '../src/encounters/adventure-playing-party-v1.js';
import {adventurePublishedEncounterStorageKeyV1,ADVENTURE_PUBLISHED_ENCOUNTER_SCHEMA_V1} from '../src/encounters/adventure-published-encounters-v1.js';

export async function createUniverseEncounterBrowserFixture(snapshot){
 const data=new URL('../combat-preview/data/capture/',import.meta.url);
 const read=async path=>JSON.parse(await readFile(new URL(path,data),'utf8'));
 const [release,statRegistry,progressionRules]=await Promise.all([
  read('showcase/encounter-bundle.v1.json'),read('monster-capture-stat-registry.v1.json'),
  read('monster-capture-progression-rules.v1.json')]);
 const speciesId='crea_selachombre';
 const {draft,statValues,loadout}=release.creatureTransfers.find(item=>item.draft.id===speciesId);
 const name='Sélachombre des marais';
 draft.displayName=name;
 statValues.values.health+=25;
 const expectedHp=statValues.values.health*statRegistry.stats.find(s=>s.id==='health').maxHpPerPoint;
 const universeId='unv_'+randomUUID(),sessionId=randomUUID();
 const items=new Map(),session=new Map();
 const local={getItem:key=>items.get(key)??null,setItem:(key,value)=>items.set(key,value),
  get length(){return items.size;},key:i=>[...items.keys()][i]??null};
 createCaptureUniverseDatabaseStoreV1({storage:local}).create(universeId,{
  schema:'capture-database-v1',version:1,metadata:{combatHudLayoutV1:{schema:'capture-hud-layout-v1',profiles:{
   'desktop-1v1':{'local-status':{dx:1,dy:-1,scale:100}},
   'touch-1v1':{'local-status':{dx:1,dy:-1,scale:100}}
  }}},statRegistry,progressionRules,
  creatures:[{draft,statValues,loadout}],
  skills:release.skillTransfers.map(item=>item.draft).filter(skill=>draft.skillIds.includes(skill.id))});
 const testerSeed='for(const [k,v] of '+JSON.stringify([...items])+')localStorage.setItem(k,v);';
 // Seed a genuinely owned historical project, then the browser's native
 // release access migrates its archive, index and active draft atomically.
 // A lone workspace draft is not a valid universe and must stay rejected.
 const projects=createExplorationUniverseWorldProjectsV1({storage:local,makeId:randomUUID});
 const world=projects.createBlank(universeId,{width:1008,height:504});
 if(projects.load(universeId,world.id).id!==world.id)throw Error('Fixture world ownership missing');
 // A different authored world is deliberately active when Combat starts.
 // The real game must keep the original immutable session, not this draft.
 const other=projects.addBlank(universeId,{width:1008,height:504});
 if(other.id===world.id)throw Error('Fixture needs two distinct worlds');
 const scope={sessionId,worldId:world.id,combatSha:release.engineSha,version:1};
 const partyRef='adventure-party:'+sessionId,areaId=world.initialAreaId;
 session.set(adventurePublishedEncounterStorageKeyV1(sessionId),JSON.stringify({
  ...scope,schema:ADVENTURE_PUBLISHED_ENCOUNTER_SCHEMA_V1,allowedCreatureIds:[speciesId]}));
 session.set(adventurePlayingPartyStorageKeyV1(sessionId),JSON.stringify({
  ...scope,schema:ADVENTURE_PLAYING_PARTY_SCHEMA_V1,partyRef,
  active:{instanceId:randomUUID(),speciesId,level:1,hp:expectedHp}}));
 function browserSeed(origin){
  const url=new URL('sculpt-lab.html',origin);
  url.searchParams.set('universe',universeId);url.searchParams.set('adventureSession',sessionId);
  saveCombatHandoff(local,{snapshot:{...snapshot,player:{partyRef},
   opponents:[{creatureId:speciesId,level:1}],context:{...snapshot.context,areaId}},
   returnState:{areaId,x:62,y:18,returnUrl:url.href}}, {sessionId});
  return 'for(const [k,v] of '+JSON.stringify([...items])+')localStorage.setItem(k,v);'+
         'for(const [k,v] of '+JSON.stringify([...session])+')sessionStorage.setItem(k,v);';
 }
 function browserBind(){
  // Executed in the browser, after legacy fixture data is seeded, BEFORE
  // importing the real bridge. Use the actual durable owner and resolver.
  return `
    const {openWorldDocumentReleaseAccessV1}=await import('/src/storage/world-document-release-access-v1.js');
    const {createExplorationUniverseWorkspaceStorageV1}=await import('/src/storage/exploration-universe-workspace-storage-v1.js');
    const {resolveScopedPlayWorldV1}=await import('/src/play/exploration-play-world-resolution-v1.js');
    const {createNewExplorationPlay}=await import('/src/play/exploration-play-session.js');
    const universeId=${JSON.stringify(universeId)},sessionId=${JSON.stringify(sessionId)},worldId=${JSON.stringify(world.id)},otherId=${JSON.stringify(other.id)};
    const access=await openWorldDocumentReleaseAccessV1({storage:localStorage,sessionStorage,universeId});
    if(!access.durable)throw Error('Fixture requires durable author owner');
    const active=await access.readDraft();
    if(active?.id!==otherId)throw Error('Fixture foreign active world missing');
    const storage=createExplorationUniverseWorkspaceStorageV1(localStorage,universeId);
    const bound=await resolveScopedPlayWorldV1({storage,legacyStorage:localStorage,universeId,sessionId,worldId,mode:'new',loadCandidates:async()=>[await access.load(worldId)]});
    createNewExplorationPlay(storage,bound,{sessionId});
    if((await access.readDraft())?.id!==otherId)throw Error('Binding must not switch the author draft');
    document.documentElement.dataset.boundCombatWorldProof='OK';
  `;
 }
 return {universeId,sessionId,speciesId,name,expectedHp,browserSeed,browserBind,testerSeed};
}
