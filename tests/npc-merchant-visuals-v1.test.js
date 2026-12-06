import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadOfficialMerchantVisualsV1,projectNpcMerchantVisualsV1,filterNpcVisualEntriesV1} from '../src/actors/npc-visual-library-v1.js';
const root=new URL('../assets/exploration/actors/merchants/',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('catalog.json',root),'utf8'));
test('six original official static merchants use the canonical PNGs, not hero or creature copies',async()=>{
 const rows=await loadOfficialMerchantVisualsV1({baseUrl:'https://example.test/lab/npc-editor.html',
 resolveUrl:p=>new URL(p,'https://example.test/lab/').href,
 fetchImpl:async url=>{assert.equal(url,'https://example.test/lab/assets/exploration/actors/merchants/catalog.json');return {ok:true,json:async()=>catalog};}});
 assert.equal(rows.length,6);assert.equal(new Set(rows.map(r=>r.id)).size,6);
 assert.equal(filterNpcVisualEntriesV1(rows,{search:'forgeron',category:'Marchands'}).length,1);
 for(const [i,row] of rows.entries()){
  assert.equal(row.kind,'merchant');assert.equal(row.thumbUrl,row.sourceUrl);
  assert.equal(row.directions,undefined);
  const bytes=readFileSync(new URL(catalog.merchants[i].file,root));
  assert.equal(bytes.readUInt32BE(0),0x89504e47);
  assert.equal(bytes.readUInt32BE(16),512);assert.equal(bytes.readUInt32BE(20),512);
  assert.equal(bytes[25],6);
 }
 assert.match(readFileSync(new URL('../npc-editor.html',import.meta.url),'utf8'),/data-npc-visual-tab="merchant"/);
});
test('merchant projection rejects traversals and duplicate files',()=>{
 const bad={...catalog,merchants:[{name:'bad',file:'../bad_face.png'}]};
 assert.throws(()=>projectNpcMerchantVisualsV1(bad,p=>p));
 assert.throws(()=>projectNpcMerchantVisualsV1({...catalog,merchants:[catalog.merchants[0],catalog.merchants[0]]},p=>p));
});
