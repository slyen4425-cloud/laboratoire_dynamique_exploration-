import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,appendSculptSphere} from '../src/world/sculpt-height-model.js';
import {stepMovement} from '../src/core/movement.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {reliefWallPlan,organicHeroOcclusionGeometryV1} from '../src/render/sculpt-organic-relief-v1.js';
import {sculptHeroOcclusionPolygonsV1,clipSculptLocalHeroV1} from '../src/render/sculpt-local-hero-occlusion-v1.js';
const tile={width:28,height:21,rise:18};
const width=20,height=20;
const flat=()=>createSculptTerrain({width,height,levels:Array(width*height).fill(0)});
const terrain=createSculptTerrain({width,height,levels:Array.from({length:width*height},(_,i)=>
  Math.floor(i/width)>=8&&Math.floor(i/width)<=11&&i%width>=5&&i%width<=10?4:0)});
const geometry=organicHeroOcclusionGeometryV1(reliefWallPlan(terrain,{amount:.5,pinNorth:true}),{amount:.5,organic:.7,pinNorth:true});
const world={width:width*28,height:height*21,objects:[],obstacles:[]};
const actor=(y)=>({x:210,y,radius:5,locomotion:{modes:['ground']}});

test('hero can walk beneath the visual cap only as far as the physical cliff foot',()=>{
  const hero=actor(80),other=actor(80);
  const config={terrain,projectionRise:18,heroOcclusionActor:hero,heroOcclusionOrganic:true};
  const walk=a=>{for(let i=0;i<60;i++)stepMovement(world,a,{x:0,y:1},.04,{maxSpeed:95},undefined,{sculptNavigation:config});};
  walk(hero);walk(other);
  assert.ok(hero.y>150&&hero.y<=163.000001,'physical radius still blocks raised cell');
  assert.ok(other.y<100,'unmasked actors retain their old projection gate');
  assert.ok(sculptNavigationRoute({...config,heroOcclusionOrganic:false},actor(80),210,150).reason);
  assert.ok(sculptNavigationRoute(config,hero,210,190).reason);
});
test('native cap masks only a lower actor behind it, not actors in front/on top/on bridges',()=>{
  const groups=sculptHeroOcclusionPolygonsV1({terrain,tile,organic:geometry,actor:actor(150),level:0});
  assert.ok(groups.length>0);
  assert.equal(sculptHeroOcclusionPolygonsV1({terrain,tile,organic:geometry,actor:actor(260),level:0}).length,0);
  assert.equal(sculptHeroOcclusionPolygonsV1({terrain,tile,organic:geometry,actor:actor(190),level:4}).length,0);
  assert.equal(sculptHeroOcclusionPolygonsV1({terrain,tile,organic:geometry,actor:{...actor(150),sculptBridgeId:'bridge'},level:0}).length,0);
  const calls=[],matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  const ctx=Object.fromEntries(['transform','setTransform','beginPath','rect','moveTo','lineTo','closePath','clip'].map(k=>[k,(...args)=>calls.push([k,...args])]));
  ctx.getTransform=()=>matrix;
  assert.equal(clipSculptLocalHeroV1(ctx,{terrain,tile,organic:geometry,actor:actor(150),level:0,view:{pitch:.8,shear:.1},visualHeight:70}),true);
  assert.deepEqual(calls.at(-1),['setTransform',matrix]);
  assert.ok(calls.some(c=>c[0]==='clip'&&c[1]==='evenodd'));
});
test('capped hill uses native summit and curtain while physical circular flank remains blocked',()=>{
  const t=appendSculptSphere(flat(),{x:210,y:220,radius:56,height:5,summitRatio:1});
  assert.equal(t.spheres.length,1);
  const hero=actor(90),config={terrain:t,projectionRise:18,heroOcclusionActor:hero,heroOcclusionFrustums:true};
  assert.ok(sculptNavigationRoute({...config,heroOcclusionFrustums:false},hero,210,150).reason);
  assert.equal(sculptNavigationRoute(config,hero,210,150).reason,null);
  assert.ok(sculptNavigationRoute(config,hero,210,180).reason);
  assert.equal(sculptHeroOcclusionPolygonsV1({terrain:t,tile,actor:actor(150),level:0}).length,2);
  assert.equal(sculptHeroOcclusionPolygonsV1({terrain:t,tile,actor:actor(290),level:0}).length,0);
});
