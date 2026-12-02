// Real browser pixel decode and IndexedDB round-trip; no mocks for the
// actual image, importer, object store, or collision catalog.
export async function checkSculptContactImport({run}){
 const result=await run(`(async()=>{
  const {createGraphicLibraryImporter}=await import('./src/assets/graphic-library-import-v1.js');
  const {createUserWorldObjectStore}=await import('./src/storage/user-world-object-store.js');
  const {loadSculptGraphicCatalog}=await import('./src/assets/sculpt-graphic-catalog-v1.js');
  const {resolveWorldObjectPlacement}=await import('./src/world/world-object-placement-model.js');
  const {worldObjectObstacleRect}=await import('./src/world/world-object-model.js');
  const {circleIntersectsWorldObjectObstacleV1}=await import('./src/core/world-object-contact-mask-v1.js');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');g.fillStyle='#135c32';g.fillRect(8,6,48,32);
  g.fillStyle='#65401c';g.fillRect(29,38,6,22);
  const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
  const prepared={blob,mimeType:blob.type,bytes:blob.size,width:64,height:64,sourceName:'contact-test.png'};
  const objectStore=createUserWorldObjectStore(),materialStore={list:async()=>[]};
  const importer=createGraphicLibraryImporter({objectStore,materialStore});
  const imported=await importer.save(prepared,{type:'object',folderId:'vegetation/trees',collisionRole:'obstacle',label:'CI contact fixture'});
  const id=imported.record.id;
  let catalog;
  try{
   const stored=await objectStore.get(id),profile=stored.sculptContact?.profile;
   catalog=await loadSculptGraphicCatalog({objectStore,materialStore});
   const placement={id:'fixture',objectDefinitionId:stored.definitionId,transform:{x:200,y:200,rotationDeg:0,scaleX:1,scaleY:1},overrides:{}};
   const resolved=resolveWorldObjectPlacement(placement,catalog.collisionCatalog);
   const rect=worldObjectObstacleRect(resolved);
   return {persisted:!!profile,baseOnly:profile?.widthRatio<=.125,solid:circleIntersectsWorldObjectObstacleV1(rect.x,rect.y,1,rect),
    clear:!circleIntersectsWorldObjectObstacleV1(rect.x+40,rect.y,1,rect),sameId:stored.id===id};
  }finally{catalog?.dispose();if(!imported.reused)await objectStore.delete(id);}
 })()`);
 if(!result.persisted||!result.baseOnly||!result.solid||!result.clear||!result.sameId)throw Error('Automatic import contact pixel/IndexedDB gate: '+JSON.stringify(result));
 console.log('GREEN real imported sprite alpha, IndexedDB and contact collision '+JSON.stringify(result));
}
