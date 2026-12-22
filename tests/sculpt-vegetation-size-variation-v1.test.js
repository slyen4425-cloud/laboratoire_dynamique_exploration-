import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isVegetationDefinition,variedObjectScale} from '../src/objects/object-size-variation-v1.js';
import {objectDefinitionCatalogV1} from '../src/objects/object-definition-catalog.js';

test('sans variation, la taille choisie reste exacte et le hasard n’est pas tiré',()=>{
  const never=()=>assert.fail('random');
  for(const value of [0,'0',undefined,null,'x'])assert.equal(variedObjectScale(.4,value,never),.4);
});

test('la variation reste autour de la taille choisie et dans les bornes du curseur',()=>{
  assert.equal(variedObjectScale(.6,50,()=>0),.3);
  assert.equal(variedObjectScale(.6,50,()=>.5),.6);
  assert.equal(variedObjectScale(.6,50,()=>1),.9);
  assert.equal(variedObjectScale(.3,50,()=>0),.25);
  assert.equal(variedObjectScale(1.2,50,()=>1),1.2);
});

test('seule la végétation est concernée, imports personnels compris',()=>{
  const all=objectDefinitionCatalogV1.list();
  for(const d of all.filter(d=>d.kind==='tree'))assert.equal(isVegetationDefinition(d),true,d.id);
  for(const d of all.filter(d=>['building','rock','door','bridge','stairs','ramp'].includes(d.kind)))
    assert.equal(isVegetationDefinition(d),false,d.id);
  const personal={id:'user.objectdef.x',kind:'decor',
    library:{categoryId:'vegetation',folderId:'vegetation/flowers-grass',provenance:'user-local'}};
  assert.equal(isVegetationDefinition(personal),true);
  assert.equal(isVegetationDefinition(undefined),false);
});

test('l’éditeur applique la variation à la pose seulement',()=>{
  const html=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');
  const main=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
  assert.match(html,/id="object-scale-variation"[^>]*value="0"/);
  assert.equal(main.match(/scale:nextObjectScale\(definitionId\)/g).length,2);
  assert.doesNotMatch(main,/editSelectedObject\([^)]*nextObjectScale/);
});
