import test from 'node:test';
import assert from 'node:assert/strict';
import {filterNpcVisualEntriesV1,npcVisualHeroStyleV1,projectNpcOfficialHeroVisualsV1}
 from '../src/actors/npc-visual-library-v1.js';
import {createCaptureActorLibraryProviderV1}
 from '../src/capture/capture-actor-preview-loader-v1.js';

test('search and categories filter only official projected entries',()=>{
 const creatures=[
  {name:'Loup volcanique',tags:['Feu','Ombre']},
  {name:'Tortue glacée',tags:['Glace']},
  {name:'Loup des bois',tags:['Nature']}
 ];
 assert.deepEqual(filterNpcVisualEntriesV1(creatures,{search:'loup',category:'Nature'})
  .map(x=>x.name),['Loup des bois']);
 assert.equal(filterNpcVisualEntriesV1(creatures,{category:'Feu'})[0].name,'Loup volcanique');
 assert.equal(filterNpcVisualEntriesV1(creatures,{search:'inexistant'}).length,0);
 assert.deepEqual(filterNpcVisualEntriesV1(creatures),creatures);
});
test('hero style filters use published name, without inventing player gender',()=>{
 assert.equal(npcVisualHeroStyleV1('Heros bleu'),'Homme');
 assert.equal(npcVisualHeroStyleV1('Heroine rose casquette'),'Femme');
 assert.equal(npcVisualHeroStyleV1('Voyageur personnalisé'),'Créations personnelles');
});
test('full creature gallery uses original Combat transfer IDs and the canonical global media catalog',async()=>{
 const bundle={schema:'capture-author-encounter-bundle-v1',version:1,
  creatureTransfers:[{schema:'capture-creature-transfer-v1',version:1,
   draft:{id:'crea-loup',displayName:'Loup volcanique',
    presentation:{visual:{front:{assetId:'pack:capture:loup-front'}}}}}],
  skillTransfers:[{draft:{id:'skill-test'}}]};
 const globalCatalog={assets:[{id:'pack:capture:loup-front',
  resource:{file:'capture/creatures/loup/runtime/front.webp'}}]};
 const urls=[];
 const provider=await createCaptureActorLibraryProviderV1({
  fetchImpl:async url=>{
   urls.push(String(url));
   return {ok:true,json:async()=>String(url).includes('encounter-bundle')?bundle:globalCatalog};
  }
 });
 const wolf=provider.resolveDefinition('capture:creature:crea-loup');
 assert.equal(wolf.displayName,'Loup volcanique');
 assert.match(provider.resolveAsset(wolf.mapVisual.assetId).path,
  /capture-assets\/assets\/library\/capture\/creatures\/loup\/runtime\/front\.webp$/);
 assert.equal(urls.length,2);
 assert.equal(provider.listDefinitions().length,1);
});

 test('official NPC hero gallery projects current S/0 for both preview and import, never old portraits or local snapshots',()=>{
 const catalog={heroes:[{id:'hero.official.01_heros_bleu',name:'Heros bleu',thumbnail:'old.png',directions:{S:['new.png']}},{id:'hero.official.02_heros_vert',name:'Heros vert',thumbnail:'old2.png',directions:{S:['new2.png']}}]};
 const result=projectNpcOfficialHeroVisualsV1(catalog,p=>'https://game.example/'+p);
 assert.equal(result.length,2);
 assert.equal(result[0].thumbUrl,'https://game.example/new.png');
 assert.equal(result[0].sourceUrl,result[0].thumbUrl);
 assert.equal(result[1].sourceUrl,'https://game.example/new2.png');
 catalog.heroes.push({id:'hero.official.03_new',name:'Heros nouveau',directions:{S:['next.png']}});
 assert.equal(projectNpcOfficialHeroVisualsV1(catalog,p=>p).length,3);
});
