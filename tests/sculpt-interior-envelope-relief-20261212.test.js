import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawSculptInteriorWalls} from '../src/render/sculpt-interior-walls.js';
import {createSculptTerrain,appendSculptSphere,sculptSphereDisplacementAt,serializeSculptTerrain,importSculptTerrain} from '../src/world/sculpt-height-model.js';
import {INTERIOR_WALL_MATERIALS} from '../src/world/interior-material-catalog.js';

test('room envelope joins both north corners at six levels and detail pass uses exact door point',()=>{
 const terrain=createSculptTerrain({width:20,height:20});
 const paths=[],translations=[];let current=[];
 const ctx=new Proxy({},{
  get(_t,key){
   if(key==='beginPath')return ()=>{current=[];};
   if(key==='moveTo'||key==='lineTo')return (x,y)=>current.push([x,y]);
   if(key==='fill')return ()=>paths.push(current.slice());
   if(key==='translate')return (x,y)=>translations.push([x,y]);
   return ()=>{};
  }
 });
 drawSculptInteriorWalls(ctx,terrain,{pass:'envelope',cameraPitch:1,doorway:{kind:'point',x:32,y:120}});
 assert.deepEqual(paths[0],[[0,0],[560,0],[560,-108],[0,-108]]);
 assert.ok(paths[1].some(([x,y])=>x===0&&y===-108));
 assert.ok(paths[2].some(([x,y])=>x===560&&y===-108));
 assert.equal(translations.length,0);
 paths.length=0;
 drawSculptInteriorWalls(ctx,terrain,{pass:'details',cameraPitch:1,doorway:{kind:'point',x:32,y:120}});
 assert.deepEqual(translations[0],[32,129]);
 assert.ok(!paths.some(p=>p.some(([x,y])=>x===560&&y===-108)));
});
test('native circular columns and cavities retain authentic circular height profiles and room materials after reload',()=>{
 for(const {id} of INTERIOR_WALL_MATERIALS){
  const t=createSculptTerrain({width:20,height:20});
  const column=appendSculptSphere(t,{kind:'hill',x:140,y:140,radius:56,height:4,summitRatio:1,wallMaterial:id});
  const cave=appendSculptSphere(column,{kind:'basin',x:350,y:260,radius:56,height:2,summitRatio:1,wallMaterial:id});
  const saved=importSculptTerrain(serializeSculptTerrain(cave));
  assert.equal(saved.spheres.length,2);
  assert.deepEqual(saved.spheres.map(x=>x.wallMaterial),[id,id]);
  assert.equal(sculptSphereDisplacementAt(saved,140,140),4);
  assert.equal(sculptSphereDisplacementAt(saved,180,180),0);
  assert.equal(sculptSphereDisplacementAt(saved,140,185),4);
  assert.equal(sculptSphereDisplacementAt(saved,350,260),-2);
  assert.deepEqual(saved.levels,t.levels);
 }
});
test('rectangular envelope is painted before terrain and portal details after it',()=>{
 const source=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 const start=source.indexOf('const rearEnvelopeFirst=');
 const back=source.indexOf("pass:'envelope'",start);
 const ground=source.indexOf('const snapshot=navigationBackground()',back);
 const detail=source.indexOf("pass:rearEnvelopeFirst?'details':'all'",ground);
 assert.ok(start>=0&&back>start&&ground>back&&detail>ground);
 const html=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');
 assert.match(html,/id="sculpt-round-column"/);
 assert.match(html,/id="sculpt-round-cave"/);
 for(const {id} of INTERIOR_WALL_MATERIALS)assert.ok(html.includes('value="'+id+'"'));
});
