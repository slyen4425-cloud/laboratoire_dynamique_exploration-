import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {importSculptTerrain} from '../src/world/sculpt-height-model.js';
import {resolveWorldObjectPlacements} from '../src/world/world-object-placement-model.js';
import {sculptPreviewCollisionCatalog} from '../src/core/sculpt-preview-object-collisions.js';
import {bridgeTraversalRect} from '../src/world/world-object-model.js';
import {sculptNavigationRoute,sculptBridgeBankHeights} from '../src/core/sculpt-navigation-collision.js';
import {stepMovement} from '../src/core/movement.js';

// The author's official, unmodified Monde Alpha export, not a reconstruction.
const document=JSON.parse(readFileSync(new URL('../assets/worlds/Monde_alpha.world.json',import.meta.url),'utf8'));
const area=document.areas.find(a=>a.id==='area-principale');
const terrain=importSculptTerrain(area.sculptTerrain);
const bridge=resolveWorldObjectPlacements(area.objects,sculptPreviewCollisionCatalog).find(o=>o.kind==='bridge');
const rect=bridgeTraversalRect(bridge),cos=Math.cos(rect.rotation),sin=Math.sin(rect.rotation);
const point=s=>({x:rect.x+s*cos,y:rect.y+s*sin});
const along=a=>(a.x-rect.x)*cos+(a.y-rect.y)*sin;
const world={width:area.width,height:area.height,objects:area.objects,obstacles:[],boundary:area.boundary,walls:area.walls};
const config={terrain,bridges:[bridge],stairs:[],projectionRise:18,shoreEntryFraction:.14};
const actor=s=>({...point(s),radius:5,locomotion:{modes:['ground']}});

test('Monde Alpha castle bridge has unequal banks and the return exit is traversable',()=>{
  assert.equal(bridge.id,'sculpt-object-15');
  assert.equal(bridge.objectDefinitionId,'objectdef.bridge.castle_2p5d.01');
  assert.deepEqual(sculptBridgeBankHeights(terrain,rect),[3,6]);
  const a={...actor(-110),sculptBridgeId:bridge.id},to=point(-116);
  const result=sculptNavigationRoute(config,a,to.x,to.y);
  assert.equal(result.reason,null);
  assert.equal(result.bridgeId,null);
});
test('native movement crosses the official bridge out and back with its real rotation and radius',()=>{
  const a=actor(-140),context={objectCatalog:sculptPreviewCollisionCatalog,sculptNavigation:config};
  const move=(direction,frames)=>{for(let i=0;i<frames;i++)stepMovement(world,a,{x:cos*direction,y:sin*direction},.04,{maxSpeed:95},undefined,context);};
  move(1,72);
  assert.ok(along(a)>117.3,'outbound bank: '+JSON.stringify(a));
  assert.equal(a.sculptBridgeId,null);
  move(-1,74);
  assert.ok(along(a)<-117.3,'return bank: '+JSON.stringify(a));
  assert.equal(a.sculptBridgeId,null);
});
