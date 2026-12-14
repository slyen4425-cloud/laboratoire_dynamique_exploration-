import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createUserHeroDefinitionV1} from '../src/actors/user-hero-definition-v1.js';
import {installOfficialHeroPresetV1,prepareLegacyOfficialHeroRefreshV1} from '../src/actors/official-hero-presets-v1.js';
import {OFFICIAL_HERO_FINGERPRINT_DIRECTIONS_V1 as dirs,OFFICIAL_HERO_SPRITE_HISTORY_V1 as realHistory} from '../src/actors/official-hero-sprite-history-v1.js';

const catalog=JSON.parse(readFileSync(new URL('../assets/exploration/actors/official/catalog.json',import.meta.url)));
const hero=catalog.heroes[0],root='https://game.example/vendor/exploration-lab/';
const gitHash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const fingerprint=bytes=>[bytes.length,gitHash(bytes)];
const oldBytes=dirs.flatMap(dir=>Array.from({length:6},(_,i)=>Buffer.from('old:'+dir+i)));
const newBytes=dirs.flatMap(dir=>Array.from({length:6},(_,i)=>Buffer.from('new:'+dir+i)));
const history={[hero.id]:{legacy:[oldBytes.map(fingerprint)],current:newBytes.map(fingerprint)}};
const media=bytes=>({blob:new Blob([bytes],{type:'image/png'}),mimeType:'image/png',width:128,height:160});
const record=(bytes=oldBytes,base=bytes[24])=>createUserHeroDefinitionV1({
 id:'hero.user.5a0914d2-0ce6-4cd2-b180-c95b22475fc8',name:'Mon héros renommé',
 now:'2026-11-13T14:00:00Z',mode:'directions',base:media(base),portrait:media(Buffer.from('portrait personnel')),
 directions:Object.fromEntries(dirs.map((dir,i)=>[dir,bytes.slice(i*6,i*6+6).map(media)])),
 sourceFacingX:-1,targetHeight:42,framesPerSecond:8,motion:{idleAmplitude:2,idleFrequency:1,walkAmplitude:2,walkFrequency:3}
});
function options(){
 let requests=[];
 const paths=dirs.flatMap(dir=>hero.directions[dir]);
 return {requests,history,baseUrl:root,digest:b=>webcrypto.subtle.digest('SHA-1',b),
  fetchAsset:async url=>{
   requests.push(url);
   if(url.endsWith('/catalog.json'))return {ok:true,json:async()=>catalog};
   const i=paths.indexOf(url.slice(root.length));
   assert.ok(i>=0,url);
   return {ok:true,blob:async()=>media(newBytes[i]).blob};
  }};
}
test('all eight changed official models have exact 48-frame fingerprints for the canonical current PNG files',()=>{
 assert.equal(Object.keys(realHistory).length,8);
 for(const [id,entry] of Object.entries(realHistory)){
  const model=catalog.heroes.find(h=>h.id===id);
  assert.ok(model);
  assert.deepEqual(entry.current,dirs.flatMap(dir=>model.directions[dir]).map(path=>
   fingerprint(readFileSync(new URL('../'+path,import.meta.url)))));
  assert.ok(entry.legacy.every(version=>version.length===48));
  assert.ok(entry.legacy.every(version=>JSON.stringify(version)!==JSON.stringify(entry.current)));
 }
});
test('byte-exact legacy hero keeps UUID, portrait, name, createdAt, all visual settings and references',async()=>{
 const previous=record(),opts=options(),next=await prepareLegacyOfficialHeroRefreshV1(previous,opts);
 assert.ok(next);
 assert.equal(next.id,previous.id);
 assert.equal(next.name,previous.name);
 assert.equal(next.createdAt,previous.createdAt);
 assert.equal(next.mapVisual,previous.mapVisual);
 assert.equal(next.assets.find(a=>a.id.endsWith('.portrait')),previous.assets.find(a=>a.id.endsWith('.portrait')));
 assert.deepEqual(next.assets.map(a=>a.id),previous.assets.map(a=>a.id));
 assert.equal(await next.assets.find(a=>a.id.endsWith('.base')).blob.text(),newBytes[24].toString());
 for(const [d,dir] of dirs.entries())for(let i=0;i<6;i++)
  assert.equal(await next.assets.find(a=>a.id===next.mapVisual.animation.directions[dir][i]).blob.text(),newBytes[d*6+i].toString());
 assert.equal(opts.requests.length,49);
 assert.equal(await prepareLegacyOfficialHeroRefreshV1(next,opts),null);
 assert.equal(opts.requests.length,49,'no network for already-current hero');
});
test('a same-size personalized frame, personalized base or current sprites are never migrated',async()=>{
 const modified=oldBytes.slice();modified[8]=Buffer.from(modified[8].toString().replace('old','own'));
 for(const item of [record(modified),record(oldBytes,Buffer.from('own:S0')),record(newBytes)]){
  const opts=options();
  assert.equal(await prepareLegacyOfficialHeroRefreshV1(item,opts),null);
  assert.equal(opts.requests.length,0);
 }
});
test('incomplete or stale network downloads cannot produce a replacement record',async()=>{
 const previous=record();
 await assert.rejects(()=>prepareLegacyOfficialHeroRefreshV1(previous,{...options(),fetchAsset:async()=>({ok:false})}));
 const opts=options(),fetchAsset=opts.fetchAsset;
 opts.fetchAsset=async url=>url.endsWith('.png')?{ok:true,blob:async()=>media(oldBytes[0]).blob}:fetchAsset(url);
 await assert.rejects(()=>prepareLegacyOfficialHeroRefreshV1(previous,opts),/empreintes/);
 assert.equal(await previous.assets.find(a=>a.id.endsWith('.base')).blob.text(),oldBytes[24].toString());
});
test('explicit replacement delegates to the existing store compare-and-swap and never mints a second ID',async()=>{
 const previous={...record(),name:hero.name},opts=options();
 let proposed;
 const store={put(){throw Error('unconditional write forbidden');},
  async replaceVisuals(expected,next){assert.equal(expected,previous);proposed=next;return true;}};
 const next=await installOfficialHeroPresetV1({...opts,hero,store,replaceRecord:previous,mintId(){throw Error('unexpected ID');}});
 assert.equal(next,proposed);
 assert.equal(next.mapVisual,previous.mapVisual);
 await assert.rejects(()=>installOfficialHeroPresetV1({...opts,hero,replaceRecord:previous,
  store:{...store,replaceVisuals:async()=>false}}),/changé/);
});
