import test from 'node:test';
import assert from 'node:assert/strict';
import {drawOrganicPilot,organicReliefPreviewBlockReason} from '../src/render/sculpt-organic-relief-v1.js';
const terrain={width:3,height:3,levels:[0,0,0,0,4,0,0,0,0]};
test('authored solid ground supports native organic geometry without an image',()=>{
 const rock={width:128},surfaceColor='#7f6546';
 assert.equal(organicReliefPreviewBlockReason(terrain,{texture:null,surfaceColor,rock}),'');
 assert.match(organicReliefPreviewBlockReason(terrain,{texture:null,rock}),/Textures/);
 assert.match(organicReliefPreviewBlockReason(terrain,{texture:{width:0},surfaceColor,rock}),/Textures/);
 assert.match(organicReliefPreviewBlockReason(terrain,{texture:null,surfaceColor,rock:null}),/Textures/);
 const patterns=[],fills=[];
 const ctx=new Proxy({createPattern(image){patterns.push(image);return {};},createLinearGradient(){return {addColorStop(){}};},fillRect(){fills.push(this.fillStyle);},fill(){fills.push(this.fillStyle);}},{
  get(t,k){return k in t?t[k]:(()=>{});}
 });
 const before=JSON.stringify(terrain);
 drawOrganicPilot(ctx,terrain,{surface:null,surfaceColor,rock});
 assert.deepEqual(patterns,[rock]);
 assert.ok(fills.includes(surfaceColor));
 assert.equal(JSON.stringify(terrain),before);
});
