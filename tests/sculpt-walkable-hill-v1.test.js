import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,appendSculptSphere,sculptSphereDisplacementAt,sculptWalkableHillV1,serializeSculptTerrain,importSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {sculptSphereProjectedPoint} from '../src/render/sculpt-sphere-mesh.js';

const plain=createSculptTerrain({width:36,height:24});
const args={x:504,y:252,radius:140,height:2};
const hill=appendSculptSphere(plain,{...args,walkable:true});
const entity=(x,y)=>({x,y,radius:5,locomotion:{modes:['ground']}});
const route=(terrain,x,y,tx,ty)=>sculptNavigationRoute({terrain,projectionRise:18},entity(x,y),tx,ty).reason;
test('walkable hill is an opt-in continuous canonical surface, saved and restored',()=>{
 assert.equal(hill.spheres.length,1);
 assert.ok(sculptWalkableHillV1(hill.spheres[0]));
 assert.deepEqual(importSculptTerrain(serializeSculptTerrain(hill)).spheres,hill.spheres);
 assert.equal(sculptSphereDisplacementAt(hill,504,252),2);
 assert.equal(sculptSphereDisplacementAt(hill,644,252),0);
 assert.ok(sculptSphereDisplacementAt(hill,643.9,252)<.00001);
 for(let x=364;x<644;x+=1){
  const a=sculptSphereDisplacementAt(hill,x,252),b=sculptSphereDisplacementAt(hill,x+1,252);
  assert.ok(Math.abs(a-b)*18<=.65);
  if(x<504)assert.ok(b>=a);else assert.ok(b<=a);
 }
 const mesh=sculptSphereProjectedPoint(hill,hill.spheres[0],.5,0,{rise:18,width:28,height:21});
 assert.equal(mesh.level,2+sculptSphereDisplacementAt(hill,574,252));
});
test('native swept collision permits climbing and descending from every cardinal direction',()=>{
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  assert.equal(route(hill,504-dx*155,252-dy*155,504+dx*155,252+dy*155),null);
 }
 const legacy=appendSculptSphere(plain,args);
 assert.equal(route(legacy,349,252,504,252)?.kind,'sphere-wall');
 assert.equal(appendSculptSphere(plain,{...args,walkable:true,height:16}),plain);
 assert.equal(appendSculptSphere(plain,{...args,walkable:true,summitRatio:1}),plain);
 assert.equal(appendSculptSphere(plain,{...args,walkable:true,kind:'basin'}),plain);
});
test('explicit red navigation restriction still blocks walking across the slope',()=>{
 const terrain=createSculptTerrain({...hill,navigationBlockedCells:[12*36+18]});
 assert.equal(route(terrain,349,252,504,252)?.kind,'navigation-block');
});

test('decor and projected selection share the same continuous surface height',async()=>{
 const {sculptObjectVisualRect,sculptWalkableSurfaceHitV1}=await import('../src/render/sculpt-object-picking.js');
 for(const [x,y] of [[504,252],[504,180],[540,300],[600,252],[504,370]]){
  const level=2+sculptSphereDisplacementAt(hill,x,y);
  const object={kind:'tree',baseSize:{width:80,height:120},transform:{x,y,scaleX:1,scaleY:1,rotationDeg:0}};
  const rect=sculptObjectVisualRect(object,hill);
  assert.ok(Math.abs(rect.y-(y-level*18))<1e-8);
  const hit=sculptWalkableSurfaceHitV1(hill,{x,y:rect.y});
  assert.ok(hit&&Math.abs(hit.worldY-y)<.0001);
 }
 assert.equal(sculptWalkableSurfaceHitV1(plain,{x:504,y:216}),null);
});
