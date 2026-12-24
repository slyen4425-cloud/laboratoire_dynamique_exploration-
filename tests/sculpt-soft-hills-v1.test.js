import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,serializeSculptTerrain,importSculptTerrain,applySculptStroke,applySculptWaterStroke,appendSculptSphere} from '../src/world/sculpt-height-model.js';
import {appendSculptSoftHill,removeSculptSoftHillAt,sculptSoftLiftAt,sculptSoftPictureLiftAt,sculptSoftUnlift,sculptSoftHillMinRadius} from '../src/world/sculpt-soft-hills-v1.js';
import {sculptObjectVisualRect} from '../src/render/sculpt-object-picking.js';
import {sculptNavigationBlockDetail} from '../src/core/sculpt-navigation-collision.js';

const flat=()=>createSculptTerrain({width:36,height:24});
const hill=(t=flat(),o={})=>appendSculptSoftHill(t,{x:400,y:250,radius:200,height:4,...o});

test('a gentle hill is smooth, saved, and leaves old maps unchanged',()=>{
  assert.equal('softHills' in flat(),false);
  assert.equal(serializeSculptTerrain(flat()).includes('softHills'),false);
  const t=hill();
  assert.equal(t.softHills.length,1);
  assert.equal(sculptSoftLiftAt(t,400,250),4);
  assert.equal(sculptSoftLiftAt(t,600,250),0);
  assert.ok(sculptSoftLiftAt(t,500,250)>1&&sculptSoftLiftAt(t,500,250)<3);
  assert.deepEqual(importSculptTerrain(serializeSculptTerrain(t)).softHills,t.softHills);
  assert.equal('softHills' in removeSculptSoftHillAt(t,400,250),false);
  const bad=JSON.parse(serializeSculptTerrain(t));bad.softHills[0].radius=10;
  assert.throws(()=>importSculptTerrain(bad));
});
test('hollows go down, overlapping hills merge instead of stacking',()=>{
  assert.equal(sculptSoftLiftAt(hill(flat(),{height:-3}),400,250),-3);
  const two=hill(hill(),{x:460});
  assert.equal(two.softHills.length,2);
  assert.ok(sculptSoftLiftAt(two,430,250)<4*1.2);
});
test('a hill needs flat dry ground, and the grid brushes keep it that way',()=>{
  const wet=applySculptWaterStroke(flat(),{points:[{x:14,y:12}],radius:2,mode:'water-fill',target:4});
  assert.equal(hill(wet),wet);
  const raised=applySculptStroke(flat(),{points:[{x:14,y:12}],radius:2,mode:'raise'});
  assert.equal(hill(raised),raised);
  const t=hill();
  assert.equal(applySculptStroke(t,{points:[{x:14,y:12}],radius:2,mode:'raise'}),t);
  assert.equal(applySculptWaterStroke(t,{points:[{x:14,y:12}],radius:2,mode:'water-fill',target:4}),t);
  assert.equal(appendSculptSphere(t,{x:400,y:250,radius:56}),t);
});
test('the radius widens with the height so the 2.5D slope never folds',()=>{
  const t=hill(flat(),{radius:30,height:6});
  assert.equal(t.softHills[0].radius,sculptSoftHillMinRadius(6));
  let previous=-Infinity;
  for(let y=0;y<500;y+=1){
    const screen=y-sculptSoftPictureLiftAt(t,400,y,18)*18;
    assert.ok(screen>previous);previous=screen;
  }
});
test('pointing at the raised picture finds the ground below it',()=>{
  const t=hill();
  for(const y of [120,200,250,330]){
    const flatY=y-2*18;
    const screen=flatY-sculptSoftPictureLiftAt(t,420,flatY,18)*18;
    assert.ok(Math.abs(sculptSoftUnlift(t,420,screen,18)-flatY)<.01);
  }
});
test('the hero walks over it freely and objects stand on the slope',()=>{
  const t=hill();
  const entity={x:150,y:250,radius:10};
  for(const x of [200,300,400,500,600])
    assert.equal(sculptNavigationBlockDetail({kind:'sculpt-navigation',terrain:t},{...entity,x:x-20},x,250),null);
  const wall=applySculptStroke(flat(),{points:[{x:14,y:12}],radius:2,mode:'raise',strength:3});
  assert.notEqual(sculptNavigationBlockDetail({kind:'sculpt-navigation',terrain:wall},entity,400,250),null);
  const object={kind:'decor',transform:{x:400,y:250,scaleX:1,scaleY:1,rotationDeg:0}};
  assert.equal(sculptObjectVisualRect(object,t).y,sculptObjectVisualRect(object,flat()).y-4*18);
});
