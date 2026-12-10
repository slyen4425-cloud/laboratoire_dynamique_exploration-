import test from 'node:test';
import assert from 'node:assert/strict';
import {applyNativeArenaPresentationAnchorsV1} from '../src/encounters/combat-arena-presentation-bridge-v1.js';
test('old Combat pins never load the optional projector',async()=>{
 for(const presentation of [null,{}, {background:{url:'old'}}])assert.equal(await applyNativeArenaPresentationAnchorsV1({},presentation,()=>{throw Error('old pin');}),false);
});
test('authored metadata passes unchanged to the one native renderer',async()=>{
 const arena={},groundAnchors=Object.freeze({nearY:70,coopFarPrimaryY:44});
 let calls=0;
 const result=await applyNativeArenaPresentationAnchorsV1(arena,{groundAnchors},async()=>({applyArenaGroundAnchorsV1:(target,data)=>{assert.equal(target,arena);assert.equal(data,groundAnchors);calls++;}}));
 assert.equal(result,true);assert.equal(calls,1);
});
test('incompatible Combat pin does not silently drop authored anchors',async()=>{
 await assert.rejects(applyNativeArenaPresentationAnchorsV1({},{groundAnchors:{nearY:70}},async()=>({})),/incompatible/);
});
