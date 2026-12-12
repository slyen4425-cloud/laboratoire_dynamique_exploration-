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
 assert.deepEqual(translations[0],[32,120]);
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

import {applySculptStroke,reliefPersonalMaterials} from '../src/world/sculpt-height-model.js';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
test('independent surface and flank IDs on adjoining native shapes, grid and world reload',()=>{
 const topMaterial='user.material.surface.'+crypto.randomUUID(),wallMaterial='stone';
 let terrain=createSculptTerrain({width:24,height:20});
 for(const x of [100,212])terrain=appendSculptSphere(terrain,{x,y:120,radius:56,height:5,summitRatio:1,wallMaterial,topMaterial});
 assert.equal(terrain.spheres.length,2);
 assert.equal(sculptSphereDisplacementAt(terrain,155,120),5);
 assert.equal(sculptSphereDisplacementAt(terrain,157,120),5);
 terrain=applySculptStroke(terrain,{points:[{x:15.5,y:12.5}],radius:2,mode:'plateau',target:6,wallMaterial:topMaterial,topMaterial:'brick'});
 const area=normalizeWorldArea({kind:'interior',width:672,height:420,wallLevels:9,
   sculptTerrain:JSON.parse(serializeSculptTerrain(terrain)),wallDecorations:[{
    assetId:'object.decor.genesis.shop_window.01',edge:0,position:.45,elevation:.52,size:48}]});
 const saved=normalizeWorldArea(JSON.parse(JSON.stringify(area)));
 assert.equal(saved.wallLevels,9);
 assert.deepEqual(saved.wallDecorations,area.wallDecorations);
 assert.deepEqual(saved.sculptTerrain.reliefMaterials[12*24+15],{wallMaterial:topMaterial,topMaterial:'brick'});
 assert.deepEqual(reliefPersonalMaterials(saved.sculptTerrain),[topMaterial]);
 assert.equal(saved.sculptTerrain.spheres[1].topMaterial,topMaterial);
 assert.equal(saved.sculptTerrain.spheres[1].wallMaterial,'stone');
 assert.throws(()=>importSculptTerrain({...terrain,reliefMaterials:{'25':{wallMaterial:'url(example)'}}}));
});

import {interiorWallSlices,sculptHeroOcclusionPolygonsV1} from '../src/render/sculpt-local-hero-occlusion-v1.js';
test('partition occlusion follows native tile supports and only masks a sprite behind it',()=>{
 const terrain=createSculptTerrain({width:24,height:20}),tile={width:28,height:21,rise:18};
 const wall={a:{x:14,y:112},b:{x:70,y:112},height:72,thickness:8};
 const parts=interiorWallSlices(terrain,wall,tile);
 assert.deepEqual(parts.map(p=>p.b.x),[28,56,70]);
 const projected=y=>sculptHeroOcclusionPolygonsV1({terrain,tile,actor:{x:30,y},
   level:2,pitch:1,room:{walls:[wall]}});
 assert.equal(projected(120).length,0);
 assert.equal(projected(80).length,3);
 assert.equal(projected(80)[0][0][0][1],112-2*18-72);
});
