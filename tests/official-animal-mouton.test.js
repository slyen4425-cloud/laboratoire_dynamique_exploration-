import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {normalizeOfficialAnimalCatalogV1,loadOfficialAnimalFramesV1} from '../src/actors/official-animal-presets-v1.js';
import {createUserNpcDefinitionV1,validateUserNpcDefinitionV1} from '../src/actors/user-npc-definition-v1.js';
test('Mouton preserves all 40 approved frames and coexists with Poule',async()=>{
 const catalog=normalizeOfficialAnimalCatalogV1(JSON.parse(await readFile('assets/exploration/actors/animals/catalog.json','utf8')));
 assert.ok(catalog.animals.some(a=>a.slug==='poule'));
 const m=catalog.animals.find(a=>a.slug==='mouton');
 assert.ok(m);assert.equal(m.fps,8);
 const files=await loadOfficialAnimalFramesV1(m,{resolveUrl:p=>p,fetchImpl:async p=>({ok:true,blob:async()=>new Blob([await readFile(p)],{type:'image/png'})})});
 const directions={};
 for(const [d,frames] of Object.entries(files)){
  assert.equal(frames.length,5);
  directions[d]=[];
  for(let i=0;i<5;i++){
   const blob=frames[i];assert.equal(createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex'),m.hashes[m.directions[d][i]]);
   directions[d].push({blob,width:512,height:512,mimeType:'image/png'});
  }
 }
 assert.equal(Object.keys(directions).length,8);
 const record=createUserNpcDefinitionV1({id:'npc.user.00000000-0000-4000-8000-000000000005',name:'Mouton',base:directions.S[0],directions,mode:'directions',framesPerSecond:8,targetHeight:36});
 assert.equal(record.assets.length,41);validateUserNpcDefinitionV1(record);
 for(const frames of Object.values(record.mapVisual.animation.directions))assert.equal(frames.length,5);
});
