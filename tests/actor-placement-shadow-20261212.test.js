import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldActorPlacement} from '../src/actors/world-actor-placement-model.js';
import {normalizeMapActorVisual} from '../src/actors/map-actor-visual-model.js';
import {createPlacedMapActorView} from '../src/actors/placed-map-actor-view.js';
import {updateSculptPreviewActor} from '../src/world/sculpt-scene-preview.js';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
import {createMapActorRenderer} from '../src/render/map-actor-renderer.js';

const raw={id:'npc-test',actorDefinitionId:'exploration:npc:generic-v1',x:100,y:120};
const shadow={enabled:true,widthRatio:.7,heightRatio:.12,offsetXPct:10,offsetYPct:-20,opacity:.35};
const visual=normalizeMapActorVisual({role:'npc',assetId:'npc-test',targetHeight:100,shadow:{widthRatio:.5}});
const resolve=()=>({mapVisual:visual});
test('actor shadow belongs to its placement and survives map save, not the shared model',()=>{
 const old=normalizeWorldActorPlacement(raw);
 assert.equal(Object.hasOwn(old,'visualShadow'),false);
 const edited=updateSculptPreviewActor([old],old.id,{visualShadow:shadow});
 const area=normalizeWorldArea({kind:'interior',width:560,height:420,actors:edited});
 const saved=normalizeWorldArea(JSON.parse(JSON.stringify(area))).actors[0];
 assert.deepEqual(saved.visualShadow,shadow);
 assert.deepEqual(createPlacedMapActorView(saved,resolve).mapVisual.shadow,shadow);
 assert.equal(createPlacedMapActorView(old,resolve).mapVisual.shadow.widthRatio,.5);
 assert.equal(visual.shadow.widthRatio,.5);
 assert.deepEqual([saved.x,saved.y],[100,120]);
 const reset=updateSculptPreviewActor([saved],saved.id,{visualShadow:null})[0];
 assert.equal(Object.hasOwn(reset,'visualShadow'),false);
 assert.equal(createPlacedMapActorView(reset,resolve).mapVisual.shadow.widthRatio,.5);
});
test('canonical actor renderer uses configured contact ellipse, offsets and visibility',()=>{
 const prepared={source:{},aspectRatio:1,anchor:{x:.5,y:1},foot:{x:.5,y:1}};
 const renderer=createMapActorRenderer({preparedVisuals:new Map([['npc-test',prepared]])});
 const ellipses=[];
 const ctx=new Proxy({}, {get(target,key){return key==='ellipse'?(...args)=>ellipses.push(args):()=>{};}});
 const draw=visualShadow=>renderer.draw(ctx,{camera:{x:0,y:0},actors:[createPlacedMapActorView(normalizeWorldActorPlacement({...raw,visualShadow}),resolve)]});
 draw(shadow);
 assert.deepEqual(ellipses[0].slice(0,4),[110,101,35,6]);
 draw({...shadow,enabled:false});
 assert.equal(ellipses.length,1);
});
