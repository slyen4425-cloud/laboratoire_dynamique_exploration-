import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {bridgeTraversalRect} from '../src/world/world-object-model.js';
import {sculptBridgeDiagonalForegroundPolygon} from '../src/render/sculpt-bridge-deck-layers.js';
import {orientedWorldPoint} from '../src/core/geometry.js';

const makeBridge=(rotationDeg=0,axisOffsetDeg=0,flipX=false)=>({
 id:'bridge',kind:'bridge',transform:{x:224,y:210,rotationDeg,scaleX:1,scaleY:1,flipX},
 visual:{assetId:'object.bridge.stone_arch_2p5d.diagonal_left.01'},
 baseSize:{length:170,width:96},traversal:{enabled:true,lengthRatio:.92,widthRatio:.35,axisOffsetDeg}
});
const terrain=createSculptTerrain({width:24,height:24,levels:Array(24*24).fill(2)});
const actor=(p,extra={})=>({...p,radius:5,locomotion:{modes:['ground']},...extra});
const route=(b,t,a,p)=>sculptNavigationRoute({terrain:t,bridges:[b],stairs:[]},a,p.x,p.y);
for(const [rotation,axis,flip] of [[0,0,false],[0,-45,false],[0,-45,true],[25,90,false]]){
 test('native bridge rail blocks unmounted lateral entry; end boarding remains valid '+[rotation,axis,flip],()=>{
  const b=makeBridge(rotation,axis,flip),c=bridgeTraversalRect(b),p=(x,y)=>orientedWorldPoint(x,y,c);
  assert.equal(route(b,terrain,actor(p(0,55)),p(0,0)).reason?.kind,'bridge-edge');
  assert.equal(route(b,terrain,actor(p(0,-55)),p(0,0)).reason?.kind,'bridge-edge');
  const mounted=route(b,terrain,actor(p(-c.length/2-12,0)),p(0,0));
  assert.equal(mounted.reason,null);assert.equal(mounted.bridgeId,b.id);
  assert.equal(route(b,terrain,actor(p(0,0),{sculptBridgeId:b.id}),p(0,45)).reason?.kind,'bridge-edge');
  const exit=route(b,terrain,actor(p(0,0),{sculptBridgeId:b.id}),p(c.length/2+12,0));
  assert.equal(exit.reason,null);assert.equal(exit.bridgeId,null);
 });
}
test('lower ground stays walkable under a raised bridge and flight bypasses rails',()=>{
 const b=makeBridge(),c=bridgeTraversalRect(b),p=(x,y)=>orientedWorldPoint(x,y,c);
 const floor=createSculptTerrain({width:24,height:24,levels:Array.from({length:24*24},(_,i)=>i%24>=6&&i%24<=9?0:2)});
 const below=route(b,floor,actor(p(0,55)),p(0,0));
 assert.equal(below.reason,null);assert.equal(below.bridgeId,null);
 assert.equal(route(b,terrain,actor(p(0,55),{locomotion:{modes:['fly']}}),p(0,0)).reason,null);
});
test('mirroring a diagonal native bridge mirrors the physical traversal axis',()=>{
 assert.ok(Math.abs(bridgeTraversalRect(makeBridge(0,-45,true)).rotation-Math.PI/4)<1e-8);
});
test('diagonal foreground excludes the entire projected walkable centerline at all game camera pitches',()=>{
 for(const flip of [false,true])for(const axis of [-45,45])for(const pitch of [.574,.819,1]){
  const b=makeBridge(0,axis,flip),c=bridgeTraversalRect(b),rect={width:170,height:96,angle:0};
  const poly=sculptBridgeDiagonalForegroundPolygon(rect,52.8,b,c,{pitch,shear:-.05});
  assert.ok(poly.length>=3);
  const inside=p=>{let pos=false,neg=false;for(let i=0;i<poly.length;i++){const a=poly[i],z=poly[(i+1)%poly.length],k=(z.x-a.x)*(p.y-a.y)-(z.y-a.y)*(p.x-a.x);if(k>1e-7)pos=true;if(k< -1e-7)neg=true;}return !(pos&&neg);};
  for(const x of [-60,-30,0,30,60]){
   const wx=Math.cos(c.rotation)*x,wy=Math.sin(c.rotation)*x;
   assert.equal(inside({x:wx*(flip?-1:1),y:pitch*wy-.05*wx}),false);
  }
 }
});

test('bridgeheads leave lateral land approaches free, even on mirrored diagonals and enlarged bridges',()=>{
 for(const [axis,flip] of [[0,false],[-45,false],[-45,true],[90,false]])for(const scale of [1,1.5]){
  const b=makeBridge(0,axis,flip);b.transform.scaleX=scale;b.transform.scaleY=scale;
  const c=bridgeTraversalRect(b),p=(x,y)=>orientedWorldPoint(x,y,c);
  for(const sign of [-1,1]){
   const end=sign*(c.length/2-5);
   const from=p(end,c.width*1.6),to=p(end,c.width*.55);
   assert.equal(route(b,terrain,actor(from),to).reason,null,'bank-side approach '+[axis,flip,scale,sign]);
   assert.equal(route(b,terrain,actor(to),from).reason,null,'bank-side retreat');
   const outside=sign*(c.length/2+8);
   assert.equal(route(b,terrain,actor(p(outside,-c.width*1.5)),p(outside,c.width*1.5)).reason,null,'cross bank outside deck');
  }
  assert.equal(route(b,terrain,actor(p(0,c.width*1.7)),p(0,0)).reason?.kind,'bridge-edge');
 }
});
