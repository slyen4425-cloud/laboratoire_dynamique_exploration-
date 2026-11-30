import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,applySculptNavigationBlockStroke,importSculptTerrain,serializeSculptTerrain} from '../src/world/sculpt-height-model.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {isBlocked} from '../src/core/collision.js';
import {sculptWorldAreaScene} from '../src/builder/sculpt-world-area-link.js';

const W=18,H=12,CW=28,CH=21;
const p=(col,row)=>({x:(col+.5)*CW,y:(row+.5)*CH});
const mark=(terrain,action,col,row,radius=.5,shape='square')=>applySculptNavigationBlockStroke(terrain,{action,points:[{x:col+.5,y:row+.5}],radius,shape});
const route=(terrain,from,to)=>sculptNavigationRoute({terrain,cellWidth:CW,cellHeight:CH,projectionRise:18,maxStepUp:0,maxStepDown:0}, {...from,radius:5,locomotion:{modes:['ground']}},to.x,to.y);
const make=()=>createSculptTerrain({width:W,height:H,levels:Array.from({length:W*H},(_,i)=>i%W>=10?5:2),waterLevels:Array.from({length:W*H},(_,i)=>i%W===6?4:-1)});

test('red and green use exactly the same square footprint on dry ground, water and heights; eraser restores original bytes',()=>{
 const source=make(),bytes=serializeSculptTerrain(source);
 const red=mark(source,'block',7,5,2.5);
 const green=mark(red,'allow',7,5,2.5);
 assert.deepEqual(green.navigationAllowedCells,red.navigationBlockedCells);
 assert.equal(green.navigationBlockedCells,undefined);
 assert.equal(green.levels,source.levels);
 assert.equal(green.waterLevels,source.waterLevels);
 assert.equal(green.ramps,source.ramps);
 assert.equal(mark(green,'allow',7,5,2.5),green);
 assert.deepEqual(mark(green,'block',7,5,2.5).navigationBlockedCells,red.navigationBlockedCells);
 assert.equal(serializeSculptTerrain(mark(green,'normal',7,5,2.5)),bytes);
 assert.equal(serializeSculptTerrain(mark(red,'normal',7,5,2.5)),bytes);
 assert.equal(serializeSculptTerrain(source),bytes);
});

test('green permission survives the canonical scene and save import; invalid overlapping masks are rejected',()=>{
 const green=mark(make(),'allow',6,5,1.5);
 const saved=serializeSculptTerrain(green);
 assert.equal(serializeSculptTerrain(importSculptTerrain(saved)),saved);
 const area={width:W*CW,height:H*CH,sculptTerrain:JSON.parse(saved),surface:null,objects:[],actors:[]};
 assert.deepEqual(sculptWorldAreaScene(area).terrain.navigationAllowedCells,green.navigationAllowedCells);
 for(const invalid of [[-1],[W*H],[5,5]])assert.throws(()=>importSculptTerrain({...JSON.parse(saved),navigationAllowedCells:invalid}),/Carte sculptable invalide/);
 assert.throws(()=>importSculptTerrain({...JSON.parse(saved),navigationBlockedCells:[green.navigationAllowedCells[0]]}),/Carte sculptable invalide/);
});

test('painted ground and wet cells authorize traversing water without opening neighboring unpainted water',()=>{
 const source=make(),from=p(5,5),to=p(7,5);
 assert.equal(route(source,from,to).reason?.kind,'water');
 const green=mark(source,'allow',6,5,1.5);
 assert.equal(route(green,from,to).reason,null);
 assert.equal(route(green,p(5,9),p(7,9)).reason?.kind,'water');
 assert.equal(route(mark(green,'normal',6,5,1.5),from,to).reason?.kind,'water');
 assert.equal(route(mark(green,'block',6,5),from,to).reason?.kind,'navigation-block');
});

test('painted approach and destination permit climbing or descending abrupt terrain locally; unpainted side stays solid',()=>{
 const source=make(),from=p(9,5),to=p(10,5);
 assert.ok(route(source,from,to).reason);
 const green=mark(source,'allow',10,5,1.5);
 assert.equal(route(green,from,to).reason,null);
 assert.equal(route(green,to,from).reason,null);
 assert.ok(route(green,p(9,9),p(10,9)).reason);
 assert.ok(route(mark(green,'normal',10,5,1.5),from,to).reason);
});

test('green terrain never bypasses the actual Collision World obstacles or map boundary',()=>{
 const source=make(),green=mark(source,'allow',6,5,2.5),from=p(5,5),to=p(6,5);
 const actor={...from,radius:5,locomotion:{modes:['ground']}};
 const context={sculptNavigation:{terrain:green,cellWidth:CW,cellHeight:CH,projectionRise:18,maxStepUp:0,maxStepDown:0}};
 const world={width:W*CW,height:H*CH,objects:[],obstacles:[]};
 assert.equal(isBlocked(world,actor,to.x,to.y,undefined,context),false);
 assert.equal(isBlocked({...world,obstacles:[{x:to.x-8,y:to.y-8,width:16,height:16}]},actor,to.x,to.y,undefined,context),true);
 assert.equal(isBlocked(world,actor,-2,to.y,undefined,context),true);
});
