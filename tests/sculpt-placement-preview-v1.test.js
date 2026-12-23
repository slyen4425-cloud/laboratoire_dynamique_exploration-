import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const main=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
const between=(a,b)=>main.slice(main.indexOf(a),main.indexOf(b));
const preview=between('function placementPreview(){','function applyObjectAtCell(cell){');

test('l’aperçu et la pose lisent les mêmes réglages de palette',()=>{
  assert.equal(main.match(/pendingObjectPlacement\(definitionId,x,y\)/g).length,3);
  assert.equal(main.match(/pendingActorPlacement\(definitionId,x,y\)/g).length,3);
});

test('la taille variée montrée est celle posée, puis une autre est tirée',()=>{
  const size=between('let pendingObjectScale=null;','function syncObjectScaleVariation');
  assert.match(size,/pendingObjectScale\?\.key!==key/);
  assert.equal(main.match(/pendingObjectScale=null/g).length,3);
});

test('l’aperçu ne modifie ni la carte ni l’historique, et ignore le doigt',()=>{
  assert.doesNotMatch(preview,/Commit\(|placedObjects=|placedActors=|History/i);
  assert.match(preview,/pointerType==='touch'\?null/);
});
