import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {normalizeOfficialAnimalCatalogV1,loadOfficialAnimalFramesV1} from '../src/actors/official-animal-presets-v1.js';
import {normalizeMapActorVisual,MAP_ACTOR_COMPASS_DIRECTIONS_V1} from '../src/actors/map-actor-visual-model.js';
import {createUserNpcDefinitionV1,validateUserNpcDefinitionV1,exportUserNpcBundleV1,importUserNpcBundleV1} from '../src/actors/user-npc-definition-v1.js';

test('approved hen loads all actual PNGs in exact direction order, persists and preserves hero six-frame contract',async()=>{
 const raw=JSON.parse(await readFile('assets/exploration/actors/animals/catalog.json','utf8'));
 const model=normalizeOfficialAnimalCatalogV1(raw).animals.find(a=>a.slug==='poule');
 assert.ok(model);assert.equal(model.fps,8);
 const counts={N:6,NE:6,E:6,SE:5,S:6,SW:5,W:6,NW:6};
 assert.deepEqual(Object.fromEntries(Object.entries(model.directions).map(([d,v])=>[d,v.length])),counts);
 const all=[];
 const files=await loadOfficialAnimalFramesV1(model,{resolveUrl:p=>p,fetchImpl:async p=>{
  all.push(p);
  return {ok:true,blob:async()=>new Blob([await readFile(p)],{type:'image/png'})};
 }});
 assert.equal(all.length,46);assert.equal(new Set(all).size,46);
 const dirs={};
 for(const d of MAP_ACTOR_COMPASS_DIRECTIONS_V1){
  dirs[d]=[];
  for(let i=0;i<files[d].length;i++){
   const blob=files[d][i];
   assert.equal(createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex'),model.hashes[model.directions[d][i]]);
   dirs[d].push({blob,width:512,height:512,mimeType:'image/png'});
  }
 }
 const id='npc.user.00000000-0000-4000-8000-000000000003';
 const record=createUserNpcDefinitionV1({id,name:'Poule',base:dirs.S[0],directions:dirs,mode:'directions',framesPerSecond:8,targetHeight:24});
 assert.equal(record.assets.length,47);
 validateUserNpcDefinitionV1(record);
 const restored=importUserNpcBundleV1(await exportUserNpcBundleV1(record),{mintId:()=> 'npc.user.00000000-0000-4000-8000-000000000004'});
 assert.equal(restored.assets.length,47);
 assert.deepEqual(Object.fromEntries(Object.entries(restored.mapVisual.animation.directions).map(([d,v])=>[d,v.length])),counts);
 assert.throws(()=>normalizeMapActorVisual({...record.mapVisual,role:'hero'}),/exactly six/);
 assert.throws(()=>createUserNpcDefinitionV1({id,name:'Incomplete',base:dirs.S[0],directions:{...dirs,SE:dirs.SE.slice(0,4)},mode:'directions'}),/five or six/);
 const broken=structuredClone(raw);broken.animals[0].directions.SE[0]='https://example.com/escape.png';
 assert.throws(()=>normalizeOfficialAnimalCatalogV1(broken),/Séquence/);
});
