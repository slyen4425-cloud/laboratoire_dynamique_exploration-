import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {drawSculptLivingWaterLayer} from '../src/render/sculpt-height-renderer.js';
import {loadAnimatedSurfaceAtlas,animatedSurfaceSprite} from '../src/render/animated-surface-sprites-v1.js';
test('native water plan preserves visible membership, compound paths, shore/depth paint order and changed terrain',async()=>{
 const oldDocument=globalThis.document;
 globalThis.document={createElement(){return {getContext(){return {clearRect(){},drawImage(){}};}}}};
 try{
  await loadAnimatedSurfaceAtlas('water.clear_blue',()=>({naturalWidth:1008,naturalHeight:756,set src(v){this.onload();}}));
  // Explicitly prepare the same authored sprite without needing browser Image.
  animatedSurfaceSprite('water.clear_blue',0);
  const width=8,height=8,levels=Array(64).fill(1);
  const waterLevels=Array.from({length:64},(_,i)=>[18,19,20,26,27,34].includes(i)?4:-1);
  const terrain=createSculptTerrain({width,height,levels,waterLevels});
  const before=JSON.stringify(terrain);
  const capture=(viewport,timeSeconds=0,tile)=>{const events=[];let fill;
   const ctx={createPattern(){return 'pattern'},save(){},restore(){},beginPath(){events.push(['begin'])},
    rect(...args){events.push(['rect',...args])},fill(){events.push(['fill',fill])},
    fillRect(...args){events.push(['fillRect',fill,...args])},set fillStyle(v){fill=v},
    set globalAlpha(v){events.push(['alpha',v])},
    createLinearGradient(...args){events.push(['gradient',...args]);return {addColorStop(){},toJSON(){return 'gradient'}}}};
   const count=drawSculptLivingWaterLayer(ctx,{terrain,timeSeconds,viewport,foamPct:0,...(tile?{tile}:{})});
   return {events:JSON.parse(JSON.stringify(events)),count};};
  const a=capture({minX:0,minY:-100,maxX:220,maxY:220});
  assert.equal(a.count,6);assert.deepEqual(capture({minX:.1,minY:-99.9,maxX:219.9,maxY:219.9},.25),a);
  const b=capture({minX:0,minY:-100,maxX:55,maxY:220});assert.equal(b.count,0);
  assert.deepEqual(capture({minX:0,minY:-100,maxX:220,maxY:220},.5),a);
  const scaled=capture({minX:0,minY:-100,maxX:55,maxY:220},0,{width:14,height:21,rise:18});
  assert.ok(scaled.count>0);
  assert.equal(JSON.stringify(terrain),before);
 }finally{globalThis.document=oldDocument;}
});
