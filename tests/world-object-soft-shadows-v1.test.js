import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldLightingV1} from '../src/world/world-lighting-v1.js';
import {softenWorldObjectShadowAlphaV1,worldObjectShadowMaskV1} from '../src/render/world-object-shadow-silhouette-v1.js';

test('shadow softness is opt-in and saved through the native lighting model',()=>{
 const old=normalizeWorldLightingV1({enabled:true});
 assert.equal(Object.hasOwn(old,'shadowSoftnessPct'),false);
 assert.deepEqual(normalizeWorldLightingV1({...old,shadowSoftnessPct:0}),old);
 const soft=normalizeWorldLightingV1({...old,shadowSoftnessPct:80});
 assert.equal(soft.shadowSoftnessPct,80);
 assert.deepEqual(normalizeWorldLightingV1(JSON.parse(JSON.stringify(soft))),soft);
 assert.equal(normalizeWorldLightingV1({...old,shadowSoftnessPct:150}).shadowSoftnessPct,100);
 assert.equal(normalizeWorldLightingV1({...old,shadowSoftnessPct:-5}).shadowSoftnessPct,undefined);
 assert.equal(normalizeWorldLightingV1({enabled:false,shadowSoftnessPct:100}),null);
});
function square(w,h){
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)rgba[(y*w+x)*4+3]=255;
 return rgba;
}
test('inward feather preserves transparent surroundings and a solid core',()=>{
 const w=21,h=21,raw=square(w,h);
 const hard=raw.slice(),soft=raw.slice();
 softenWorldObjectShadowAlphaV1(hard,w,h,0);
 assert.deepEqual(hard,raw);
 softenWorldObjectShadowAlphaV1(soft,w,h,100);
 assert.equal(soft[3],0);
 assert.ok(soft[(2*w+2)*4+3]>0&&soft[(2*w+2)*4+3]<255);
 assert.equal(soft[(10*w+10)*4+3],255);
 for(let i=3;i<raw.length;i+=4)assert.ok(soft[i]<=raw[i]);
});
test('native silhouette cache preserves original anchor and keeps only four variants',()=>{
 let builds=0,feathers=0;
 const image={width:21,height:21,ownerDocument:{createElement(){
  builds++;
  const canvas={width:0,height:0,getContext(){
   return {drawImage(){},getImageData(){return {data:square(canvas.width,canvas.height)};},
    putImageData(){feathers++;},fillRect(){}};
  }};
  return canvas;
 }}};
 const asset={id:'fixture'};
 const hard=worldObjectShadowMaskV1(image,asset,'#111111',0);
 const soft=worldObjectShadowMaskV1(image,asset,'#111111',80);
 assert.ok(hard&&soft);
 assert.equal(worldObjectShadowMaskV1(image,asset,'#111111',80),soft);
 assert.deepEqual([soft.left,soft.right,soft.top,soft.bottom],[hard.left,hard.right,hard.top,hard.bottom]);
 assert.equal(feathers,1);
 for(const softness of [10,20,30,40])worldObjectShadowMaskV1(image,asset,'#111111',softness);
 assert.equal(builds,6);
 assert.notEqual(worldObjectShadowMaskV1(image,asset,'#111111',0),hard);
 assert.equal(builds,7);
});
