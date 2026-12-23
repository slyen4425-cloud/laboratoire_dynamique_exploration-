import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDefaultAdventureHeroLoaderV1,DEFAULT_ADVENTURE_HERO_MODEL_ID_V1} from '../src/actors/default-adventure-hero-v1.js';
import {loadOfficialHeroDefinitionV1,normalizeOfficialHeroCatalogV1} from '../src/actors/official-hero-presets-v1.js';
import {createUserHeroAssetResolverV1} from '../src/actors/user-hero-definition-v1.js';

const root=new URL('../',import.meta.url);
const catalog=normalizeOfficialHeroCatalogV1(JSON.parse(
  readFileSync(new URL('assets/exploration/actors/official/catalog.json',root),'utf8')));
const storageOf=()=>{const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};};
function loader(options={}){
  return createDefaultAdventureHeroLoaderV1({
    storage:storageOf(),heroStore:{get:async()=>null,list:async()=>[],put:async()=>{}},
    loadCatalog:async()=>catalog,
    loadOfficialDefinition:async({hero})=>({id:hero.id}),
    prepare:async definition=>({definition}),warn:()=>{},...options});
}

test('a published model loads in memory with every direction, ready to draw',async()=>{
  const hero=catalog.heroes.find(entry=>entry.id===DEFAULT_ADVENTURE_HERO_MODEL_ID_V1);
  const definition=await loadOfficialHeroDefinitionV1({hero,baseUrl:'https://game.test/',
    fetchAsset:async url=>({ok:true,blob:async()=>new Blob([
      readFileSync(new URL('.'+new URL(url).pathname,root))])})});
  assert.equal(definition.mapVisual.animation.mode,'directions');
  const resolver=createUserHeroAssetResolverV1(definition);
  assert.equal(resolver.list().length,49);
  resolver.dispose();
});

test('without a universe the reference model replaces the demo figure',async()=>{
  const {definition}=await loader().load();
  assert.equal(definition.id,DEFAULT_ADVENTURE_HERO_MODEL_ID_V1);
});

test('the appearance set on a playable hero sheet comes first, and is loaded once',async()=>{
  let prepared=0;
  const owner=loader({universeId:'unv_test-universe',
    readUniverseHeroes:async()=>({heroCreatureIds:['a','b'],
      heroAppearances:{b:'hero.official.04_heroine_violette'}}),
    prepare:async definition=>({definition,n:++prepared})});
  const first=await owner.load();
  assert.equal(first.definition.id,'hero.official.04_heroine_violette');
  assert.equal(await owner.load(),first);
  assert.equal(prepared,1);
});

test('an unreadable universe or a broken model still gives the reference model',async()=>{
  const unreadable=loader({universeId:'unv_test-universe',
    readUniverseHeroes:async()=>{throw new Error('absent');}});
  assert.equal((await unreadable.load()).definition.id,DEFAULT_ADVENTURE_HERO_MODEL_ID_V1);
  const broken=loader({universeId:'unv_test-universe',
    readUniverseHeroes:async()=>({heroCreatureIds:['a'],
      heroAppearances:{a:'hero.official.01_heros_bleu'}}),
    prepare:async definition=>{
      if(definition.id.endsWith('bleu'))throw new Error('images');
      return {definition};
    }});
  assert.equal((await broken.load()).definition.id,DEFAULT_ADVENTURE_HERO_MODEL_ID_V1);
});

test('the map asks for a real model in Tester and in a game without a chosen hero',()=>{
  const source=readFileSync(new URL('src/sculpt-lab-main.js',root),'utf8');
  assert.match(source,/ensureDefaultHeroMapActor\(\);\s*navigationTesting=true;/);
  assert.match(source,/await ensureDefaultHeroMapActor\(\);\s*playPositionWriter=/);
  assert.match(source,/!defaultHeroPending&&navigationActorPreparer\.get/);
});
