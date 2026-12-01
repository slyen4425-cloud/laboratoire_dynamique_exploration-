import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {materialPackV1} from '../src/materials/material-pack-v1.js';
import {resolveMaterialAsset} from '../src/assets/material-asset-adapter.js';
import {SCULPT_SURFACE_MATERIALS,appendSculptSurfaceStroke,createSculptSurface} from '../src/world/sculpt-surface-paint.js';
import {ROAD_BORDER_ASSETS} from '../src/render/road-border-renderer-v1.js';
const manifest=JSON.parse(readFileSync(new URL('../scripts/city-assets-20261130.json',import.meta.url)));
test('approved city runtime inventory, no missing files or duplicate destinations',()=>{
 assert.equal(manifest.files.length,116);
 assert.equal(new Set(manifest.files.map(x=>x.dest)).size,116);
 assert.equal(manifest.files.filter(x=>x.archive==='city').length,95);
 for(const f of manifest.files)assert.ok(existsSync(new URL('../'+f.dest,import.meta.url)),f.dest);
});
test('urban paths are actual road materials; city surfaces remain zones',()=>{
 const city=SCULPT_SURFACE_MATERIALS.filter(x=>x.id.includes('.city.'));
 assert.equal(city.filter(x=>x.kind==='route').length,6);
 assert.equal(city.filter(x=>x.kind==='zone').length,7);
 for(const m of city){
  const mat=materialPackV1.materials.find(x=>x.id===m.id);
  assert.equal(mat.kind,m.assetKind);
  const a=resolveMaterialAsset(mat.assets.center??mat.assets.base);
  assert.ok(a);
  const s=appendSculptSurfaceStroke(createSculptSurface(),{materialId:m.id,points:[{x:15,y:15},{x:90,y:90}],width:40});
  assert.equal(s[m.kind==='route'?'routes':'zones'][0].materialId,m.id);
 }
 assert.ok(ROAD_BORDER_ASSETS.some(x=>x.id==='road-border.bordure_trottoir_pierre_beige'));
});

test('personal path uses the same paint contract and default road family',()=>{
 const id='user.material.path.custom-test';
 const registry={resolve:key=>key===id?{id,kind:'path',label:'Route personnelle',terrainFamilyId:null}:null};
 const s=appendSculptSurfaceStroke(createSculptSurface(),{materialId:id,points:[{x:15,y:15},{x:90,y:90}],width:40},registry);
 assert.equal(s.routes[0].materialId,id);
 assert.equal(s.routes[0].terrainFamilyId,'road');
});

test('city additions do not replace historical terrain defaults',async()=>{
 const {preferredSurfaceMaterial}=await import('../src/materials/terrain-family-materials.js');
 const surfaces=materialPackV1.materials.filter(m=>m.kind==='surface');
 assert.equal(preferredSurfaceMaterial(surfaces,'plain'),'ground.dirt');
 assert.equal(preferredSurfaceMaterial(surfaces,'mountain'),'ground.mountain_rock');
});
test('each city material and object visual resolves to its exact manifest path',async()=>{
 const {resolveWorldObjectAsset}=await import('../src/assets/world-object-asset-adapter.js');
 const assets=manifest.files.filter(f=>f.assetId);
 assert.equal(new Set(assets.map(f=>f.assetId)).size,assets.length);
 for(const f of assets){
  const a=f.kind==='texture'?resolveMaterialAsset(f.assetId):resolveWorldObjectAsset(f.assetId);
  assert.equal(a?.path,'./'+f.dest,f.assetId);
  const b=readFileSync(new URL('../'+f.dest,import.meta.url));
  if(f.dest.endsWith('.webp')){assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.readUInt32LE(4)+8,b.length);}
  if(f.dest.endsWith('.png')){assert.equal(b.readUInt32BE(16),f.w);assert.equal(b.readUInt32BE(20),f.h);assert.equal(b[25],6);}
 }
});

test('prepared opaque tiles are real periodic images with unchanged material identities', async()=>{
 const {inflateSync}=await import('node:zlib');
 const entries=manifest.files.filter(e=>e.preparation);
 assert.equal(entries.length,6);
 for(const e of entries){
   assert.equal(e.preparation.profile,'opaque-periodic-v1');
   const b=readFileSync(new URL('../'+e.dest,import.meta.url));
   const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
   assert.equal(w,128);assert.equal(h,128);assert.equal(b[25],6);
   let pos=8;const chunks=[];
   while(pos<b.length){const n=b.readUInt32BE(pos);if(b.toString('ascii',pos+4,pos+8)==='IDAT')chunks.push(b.subarray(pos+8,pos+8+n));pos+=n+12;}
   const raw=inflateSync(Buffer.concat(chunks)),stride=w*4+1;
   assert.equal(raw.length,stride*h);
   for(let y=0;y<h;y++){
     assert.equal(raw[y*stride],0);
     assert.deepEqual(raw.subarray(y*stride+1,y*stride+5),raw.subarray(y*stride+1+(w-1)*4,y*stride+1+w*4),e.dest+' x seam');
     for(let x=0;x<w;x++)assert.equal(raw[y*stride+4+x*4],255);
   }
   assert.deepEqual(raw.subarray(1,stride),raw.subarray((h-1)*stride+1,h*stride),e.dest+' y seam');
   assert.ok(new Set(raw).size>32,'no flat replacement');
   assert.equal(resolveMaterialAsset(e.assetId).path,'./'+e.dest);
 }
});

test('city road module resolves the same materialized bytes as the existing decoration, without duplicating the asset',async()=>{
 const {resolveWorldObjectAsset}=await import('../src/assets/world-object-asset-adapter.js');
 const asset=ROAD_BORDER_ASSETS.find(x=>x.id==='road-border.bordure_ville_module_droit');
 const source=manifest.files.find(x=>x.assetId==='object.decor.city.bordure_droite_horizontale.01');
 assert.equal(asset.kind,'band');
 assert.equal(asset.path,'./'+source.dest);
 assert.equal(asset.path,resolveWorldObjectAsset(source.assetId).path);
 assert.ok(existsSync(new URL('../'+source.dest,import.meta.url)));
 assert.equal(manifest.files.filter(x=>'./'+x.dest===asset.path).length,1);
});
