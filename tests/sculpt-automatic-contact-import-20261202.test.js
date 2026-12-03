import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {CONTACT_GRID_SIZE,accumulateContactAlphaV1,contactProfileFromAlphaGridV1,normalizeContactProfileV1} from '../src/assets/contact-alpha-profile-v1.js';
import {deriveSculptContactRecordV1} from '../src/assets/sculpt-contact-import-v1.js';
import {createGraphicLibraryImporter} from '../src/assets/graphic-library-import-v1.js';
import {createSculptGraphicCatalog,loadSculptGraphicCatalog} from '../src/assets/sculpt-graphic-catalog-v1.js';
import {resolveWorldObjectPlacement} from '../src/world/world-object-placement-model.js';
import {worldObjectObstacleRect} from '../src/world/world-object-model.js';
import {circleIntersectsWorldObjectObstacleV1} from '../src/core/world-object-contact-mask-v1.js';

const size=CONTACT_GRID_SIZE;
function pixels({opaque=false,shift=0}={}){
 const data=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const solid=opaque||(y>=6&&y<40&&x>=10&&x<54)||(y>=40&&y<59&&x>=28+shift&&x<36+shift);
  if(solid)data[(y*size+x)*4+3]=255;
 }
 return data;
}
const grid=rgba=>accumulateContactAlphaV1(new Uint8Array(size*size),rgba,size,size);
test('auto masks keep the trunk not its crown, ignore transparent borders, and preserve opaque-image fallback',()=>{
 const p=contactProfileFromAlphaGridV1(grid(pixels()),'tree');
 assert.ok(p.widthRatio<=.125);
 assert.ok(p.heightRatio<=.20);
 assert.ok(p.offsetY<0);
 assert.deepEqual(normalizeContactProfileV1(p),p);
 assert.equal(contactProfileFromAlphaGridV1(grid(pixels({opaque:true})),'rock'),null);
 assert.equal(contactProfileFromAlphaGridV1(new Uint8Array(size*size),'rock'),null);
});
test('animation mask is union of physical base, independent of the frame displayed',()=>{
 const alpha=grid(pixels({shift:-3}));
 accumulateContactAlphaV1(alpha,pixels({shift:3}),size,size);
 const p=contactProfileFromAlphaGridV1(alpha,'tree');
 assert.ok(p.widthRatio>.125);
 assert.ok(p.widthRatio<.30);
});
const store=()=>{const records=new Map();let writes=0;return {records,list:async()=>[...records.values()],get:async id=>records.get(id),add:async r=>records.set(r.id,r),
 attachSculptContact:async(id,sculptContact)=>{writes++;records.set(id,{...records.get(id),sculptContact});},writes:()=>writes};};
const prepared=()=>{const blob=new Blob(['fixture'],{type:'image/png'});return {blob,mimeType:blob.type,bytes:blob.size,width:size,height:size,sourceName:'tree.png'};};
const derived=async record=>deriveSculptContactRecordV1(record,{decode:async()=>({width:size,height:size,close(){}}),canvasFactory:()=>({getContext:()=>({clearRect(){},drawImage(){},getImageData:()=>({data:pixels()})})})});
const options={type:'object',folderId:'vegetation/trees',label:'Sapin importé',collisionRole:'obstacle'};
test('new import persists contact; same ID is reused; old records migrate once and passable stays passable',async()=>{
 const objects=store(),materials=store(),i=createGraphicLibraryImporter({objectStore:objects,materialStore:materials,subtle:webcrypto.subtle,deriveContact:derived});
 const a=await i.save(prepared(),options);
 assert.ok(a.record.sculptContact?.profile);
 const again=await i.save(prepared(),options);
 assert.equal(again.record.id,a.record.id);assert.equal(again.reused,true);
 const id=a.record.id,{sculptContact,...legacy}=a.record;
 objects.records.set(id,legacy);
 const catalog=await loadSculptGraphicCatalog({objectStore:objects,materialStore:materials,deriveContact:derived});
 try{
  assert.equal(objects.writes(),1);
  assert.deepEqual(objects.records.get(id).sculptContact,sculptContact);
  const object=resolveWorldObjectPlacement({id:'fixture',objectDefinitionId:a.record.definitionId,
   transform:{x:200,y:200,scaleX:1,scaleY:1,rotationDeg:0},overrides:{}},catalog.collisionCatalog);
  const rect=worldObjectObstacleRect(object);assert.ok(rect.contactMask);
  assert.equal(circleIntersectsWorldObjectObstacleV1(rect.x,rect.y,1,rect),true);
 }finally{catalog.dispose();}
 const second=await loadSculptGraphicCatalog({objectStore:objects,materialStore:materials,deriveContact:derived});
 second.dispose();assert.equal(objects.writes(),1);
 const b=await i.save(prepared(),{...options,collisionRole:'passable'});
 assert.equal(b.record.sculptContact,undefined);
 const passable=createSculptGraphicCatalog({objectRecords:[b.record]});
 try{assert.equal(passable.collisionCatalog.get(b.record.definitionId).collision.role,'passable');}finally{passable.dispose();}
});

test('personal import Auto follows the folder; explicit choice wins, masks need no manual authoring',async()=>{
 const objects=store(),materials=store();
 const i=createGraphicLibraryImporter({objectStore:objects,materialStore:materials,subtle:webcrypto.subtle,deriveContact:derived});
 const save=(folderId,collisionRole)=>i.save(prepared(),{type:'object',folderId,label:'Modèle personnel',collisionRole});
 const lamp=await save('decor/city/street','');
 assert.equal(lamp.record.collisionRole,'obstacle');assert.ok(lamp.record.sculptContact?.profile);
 const passable=await save('decor/city/street','passable');
 assert.equal(passable.record.collisionRole,'passable');assert.equal(passable.record.sculptContact,undefined);
 const flower=await save('vegetation/flowers-grass','');
 assert.equal(flower.record.collisionRole,'passable');assert.equal(flower.record.sculptContact,undefined);
 const flowerSolid=await save('vegetation/flowers-grass','obstacle');
 assert.equal(flowerSolid.record.collisionRole,'obstacle');assert.ok(flowerSolid.record.sculptContact?.profile);
 const house=await save('buildings/houses/temperate','');
 const graphics=createSculptGraphicCatalog({objectRecords:[house.record]});
 try{
  const obj=resolveWorldObjectPlacement({id:'fixture',objectDefinitionId:house.record.definitionId,
   transform:{x:200,y:200,scaleX:1,scaleY:1,rotationDeg:0},overrides:{}},graphics.collisionCatalog);
  assert.equal(obj.transform.z,-30);assert.ok(worldObjectObstacleRect(obj).contactMask);
 }finally{graphics.dispose();}
});
