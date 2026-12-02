import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptNavigationRoute,sculptBridgeBankHeights} from '../src/core/sculpt-navigation-collision.js';
import {bridgeTraversalRect} from '../src/world/world-object-model.js';
import {stepMovement} from '../src/core/movement.js';

const width=18,height=16,y=8.5*21;
const bridge={id:'fixture-bridge',kind:'bridge',transform:{x:210,y,rotationDeg:0,scaleX:1,scaleY:1},baseSize:{length:196,width:54},traversal:{enabled:true,lengthRatio:1,widthRatio:1}};
const terrain=createSculptTerrain({width,height,levels:Array.from({length:width*height},(_,i)=>i%width<5?2:i%width>=10?4:0),
  waterLevels:Array.from({length:width*height},(_,i)=>i%width>=5&&i%width<10?3:-1)});
const config={terrain,bridges:[bridge],stairs:[]};
const actor=(x)=>({x,y,radius:5,locomotion:{modes:['ground']}});
const world={width:width*28,height:height*21,objects:[],obstacles:[]};

test('a bridge already boardable from a low bank must also allow return to that same dry bank',()=>{
  assert.deepEqual(sculptBridgeBankHeights(terrain,bridgeTraversalRect(bridge)),[2,4]);
  const a=actor(98);
  const walk=(dx,frames)=>{for(let i=0;i<frames;i++)stepMovement(world,a,{x:dx,y:0},.04,{maxSpeed:95},undefined,{sculptNavigation:config});};
  walk(1,75);
  assert.ok(a.x>310, 'must exit the high bank');
  assert.equal(a.sculptBridgeId,null);
  walk(-1,85);
  assert.ok(a.x<112, 'must exit the low bank on return');
  assert.equal(a.sculptBridgeId,null);
});
test('endpoint fix does not open the bridge rails or allow a water dismount',()=>{
  const a={...actor(210),sculptBridgeId:bridge.id};
  assert.equal(sculptNavigationRoute(config,a,a.x,a.y+35).reason?.kind,'bridge-edge');
  const short={...bridge,baseSize:{length:126,width:54}};
  const b={...actor(210),sculptBridgeId:short.id};
  const route=sculptNavigationRoute({...config,bridges:[short]},b,139,y);
  assert.ok(route.reason);
});
