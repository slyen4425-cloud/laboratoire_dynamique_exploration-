import test from 'node:test';
import assert from 'node:assert/strict';
import {blankObjectPassageProfileV1,normalizeObjectPassageProfileV1,normalizeObjectPassageProfilesV1} from '../src/world/world-object-passage-profile-v1.js';
import {sculptPassageMaskBlocksV1} from '../src/core/sculpt-object-passage-mask-v1.js';
const p=(x,y)=>({x,y}),section=(t,x,low,high)=>({t,left:p(x,low),right:p(x,high)});
const blank=blankObjectPassageProfileV1('fixture');
const rows=fn=>Array.from({length:32},(_,y)=>Array.from({length:32},(_,x)=>String(fn(x,y))).join(''));
const sections=[section(0,.1,.35,.65),section(.5,.5,.1,.4),section(1,.9,.35,.65)];
const profile=(fn=()=>0)=>normalizeObjectPassageProfileV1({...blank,version:2,sections,rows:rows(fn)});
test('multipoint profile is portable and V1 is unchanged; folded sections rejected',()=>{
 const v2=profile();assert.ok(v2);assert.equal(v2.version,2);assert.equal(v2.sections.length,3);
 assert.deepEqual(normalizeObjectPassageProfilesV1(JSON.parse(JSON.stringify([v2]))),[v2]);
 assert.equal(normalizeObjectPassageProfileV1({...v2,sections:[sections[0],{...sections[1],left:sections[1].right,right:sections[1].left},sections[2]]}),null);
 assert.equal(normalizeObjectPassageProfileV1({...v2,sections:[sections[0],{...sections[1],t:0},sections[2]]}),null);
 assert.equal(normalizeObjectPassageProfileV1(blank),blank);
});
test('bent image strip maps painted cell into native corridor and checks swept radius',()=>{
 const c={x:100,y:100,rotation:0,length:100,width:40};
 const obj={kind:'bridge',transform:{rotationDeg:0},passageProfile:profile((x,y)=>x===16&&y>=6&&y<=10?2:0)};
 assert.equal(sculptPassageMaskBlocksV1(obj,c,125,100,2,75,100),true);
 assert.equal(sculptPassageMaskBlocksV1(obj,c,75,100,2,65,100),false);
 const onlyOcclusion={...obj,passageProfile:profile(()=>4)};
 assert.equal(sculptPassageMaskBlocksV1(onlyOcclusion,c,125,100,2,75,100),false);
 const green={...obj,passageProfile:profile((x,y)=>y>=6&&y<=26?1:0)};
 assert.equal(sculptPassageMaskBlocksV1(green,c,100,100,2),false);
 assert.equal(sculptPassageMaskBlocksV1(green,c,100,84,3),true);
});

test('optional physical section bounds survive normalization; native entrances are fixed',()=>{
 const raw={...blank,version:2,sections:sections.map((s,i)=>({...s,support:{left:i===1?-1.2:-.5,right:.5}}))};
 const v=normalizeObjectPassageProfileV1(raw);assert.ok(v);
 assert.equal(v.sections[1].support.left,-1.2);
 assert.deepEqual(normalizeObjectPassageProfilesV1(JSON.parse(JSON.stringify([v]))),[v]);
 assert.equal(normalizeObjectPassageProfileV1({...raw,sections:raw.sections.map((s,i)=>i===0?{...s,support:{left:-1,right:.5}}:s)}),null);
 assert.equal(normalizeObjectPassageProfileV1({...raw,sections:raw.sections.map((s,i)=>i===1?{...s,support:{left:.1,right:.5}}:s)}),null);
});
