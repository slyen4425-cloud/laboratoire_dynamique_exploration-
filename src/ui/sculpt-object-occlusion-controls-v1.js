// Visual-only replacement for the retired passage workshop. The parent
// owns the world placement; the existing metadata DB owns model defaults.
import {OBJECT_OCCLUSION_GRID as N,objectOcclusionMaskGridV1,objectOcclusionMaskFromGridV1,paintObjectOcclusionStrokeV1} from '../world/world-object-occlusion-mask-v1.js';
import {createObjectLibraryLayoutStore} from '../storage/object-library-layout-store-v1.js';
import {normalizeOcclusionModelLibrary,occlusionModelsForDefinition,setOcclusionModel,mergeOcclusionModelLibraries,exportOcclusionModelLibrary,importOcclusionModelLibrary,OCCLUSION_MODEL_MAX_BYTES} from '../objects/object-occlusion-model-library-v1.js';

export function mountSculptObjectOcclusionControlsV1({root,getSelected,resolve,imageFor,assetFor,getCatalog,onCommit,onApplyModel,store=createObjectLibraryLayoutStore()}){
 if(!root)return null;
 const q=id=>root.querySelector('[data-occlusion="'+id+'"]');
 const dialog=q('dialog'),canvas=q('canvas'),ctx=canvas.getContext('2d');
 const overlay=document.createElement('canvas');overlay.width=overlay.height=N;
 const maskCtx=overlay.getContext('2d'),imageData=maskCtx.createImageData(N,N);
 let models=null,loadPromise=null,busy=false,selection=null,art=null,grid=null,rect=null,stroke=null,history=[],redo=[],token=0;
 const compatible=o=>!!o&&o.kind!=='ramp'&&!!o.visual?.assetId&&!assetFor(o.visual.assetId)?.animation;
 const current=()=>{const p=getSelected();return p&&resolve(p);};
 const key=o=>o&&o.id+'|'+o.visual?.assetId;
 const note=message=>{q('status').textContent=message;};
 function modelFor(o){return o&&occlusionModelsForDefinition(models?.models,o.objectDefinitionId).find(m=>m.assetId===o.visual.assetId);}
 async function load(){
  if(!loadPromise)loadPromise=store.loadOcclusionModels().then(v=>{models=v;return v;}).finally(()=>{loadPromise=null;});
  return loadPromise;
 }
 function modelsFor(id){return occlusionModelsForDefinition(models?.models,id);}
 function sync(){
  const o=current();root.hidden=!compatible(o);
  if(dialog.open&&key(o)!==selection)close();
  q('summary').textContent=o?.occlusionMask?'Personnalisée':'Automatique';
 }
 function controls(){
  q('undo').disabled=!history.length||busy;q('redo').disabled=!redo.length||busy;
  for(const name of ['save','save-model','apply-model','auto','export','import','clear','load-model'])q(name).disabled=busy||!grid;
  q('load-model').disabled=busy||!grid||!modelFor(current());
  q('apply-model').disabled=busy||!grid||!onApplyModel;
 }
 function redraw(){
  if(!grid||!art)return;
  const aw=art.naturalWidth??art.width,ah=art.naturalHeight??art.height;
  if(!(aw>0&&ah>0))return;
  const scale=Math.min(canvas.width/aw,canvas.height/ah);
  rect={x:(canvas.width-aw*scale)/2,y:(canvas.height-ah*scale)/2,w:aw*scale,h:ah*scale};
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(art,rect.x,rect.y,rect.w,rect.h);
  for(let i=0;i<grid.length;i++){
   const k=i*4;imageData.data[k]=75;imageData.data[k+1]=149;imageData.data[k+2]=255;imageData.data[k+3]=grid[i]?155:0;
  }
  maskCtx.putImageData(imageData,0,0);ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(overlay,rect.x,rect.y,rect.w,rect.h);ctx.restore();controls();
 }
 function close(){
  token++;if(dialog.open)dialog.close();dialog.hidden=true;
  selection=null;art=null;grid=null;rect=null;stroke=null;history=[];redo=[];
 }
 async function waitImage(image){
  if(!image)throw Error('Image indisponible.');
  if(image.naturalWidth||image.width&&!(image instanceof HTMLImageElement))return image;
  if(typeof image.decode==='function')await image.decode();
  if(!(image.naturalWidth??image.width))throw Error('Image indisponible.');
  return image;
 }
 async function open(){
  const o=current();if(!compatible(o))return;
  const request=++token;selection=key(o);dialog.hidden=false;dialog.showModal();
  q('title').textContent='Occlusion — '+(getCatalog().get(o.objectDefinitionId)?.label??o.visual.assetId);
  note('Chargement du sprite…');busy=true;controls();
  try{
   const [image]=await Promise.all([waitImage(imageFor(o.visual.assetId)),load().catch(error=>{note('Modèles indisponibles : '+error.message);return null;})]);
   if(request!==token||key(current())!==selection)return;
   art=image;grid=objectOcclusionMaskGridV1(o.occlusionMask);history=[];redo=[];
   note(o.occlusionMask?'Masque de cet objet chargé.':'Automatique actuellement. Peins les parties qui doivent passer devant le héros.');
  }catch(error){if(request===token)note(error.message);}
  finally{if(request===token){busy=false;redraw();controls();}}
 }
 function remember(){
  history.push(grid.slice());if(history.length>30)history.shift();redo=[];
 }
 function pointer(e){
  const bounds=canvas.getBoundingClientRect();
  const x=(e.clientX-bounds.left)*canvas.width/bounds.width,y=(e.clientY-bounds.top)*canvas.height/bounds.height;
  return {x:(x-rect.x)*N/rect.w,y:(y-rect.y)*N/rect.h};
 }
 function stamp(a,b){
  paintObjectOcclusionStrokeV1(grid,a,b,Number(q('size').value),q('tool').value==='erase');redraw();
 }
 canvas.addEventListener('pointerdown',e=>{
  if(busy||!grid||!rect||stroke)return;
  const p=pointer(e);if(p.x<0||p.y<0||p.x>N||p.y>N)return;
  e.preventDefault();remember();stroke={id:e.pointerId,p};canvas.setPointerCapture(e.pointerId);stamp(p,p);
 });
 canvas.addEventListener('pointermove',e=>{
  if(stroke?.id!==e.pointerId||busy||!grid)return;
  const p=pointer(e);p.x=Math.max(-N,Math.min(N*2,p.x));p.y=Math.max(-N,Math.min(N*2,p.y));
  stamp(stroke.p,p);stroke.p=p;
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(stroke?.id===e.pointerId)stroke=null;});
 q('undo').addEventListener('click',()=>{if(!history.length||busy)return;redo.push(grid.slice());grid=history.pop();redraw();});
 q('redo').addEventListener('click',()=>{if(!redo.length||busy)return;history.push(grid.slice());grid=redo.pop();redraw();});
 q('clear').addEventListener('click',()=>{if(!grid||busy)return;remember();grid.fill(0);redraw();note('Masque vide : aucune partie peinte ne recouvre le héros.');});
 q('size').addEventListener('input',()=>{q('size-value').textContent=q('size').value;});
 q('load-model').addEventListener('click',()=>{const mask=modelFor(current());if(!mask||busy)return;remember();grid=objectOcclusionMaskGridV1(mask);redraw();note('Modèle chargé dans le brouillon. Enregistre pour l’appliquer.');});
 function commit(mask){
  const o=current();if(key(o)!==selection)throw Error('Objet ou variante modifié.');
  onCommit(o.visual.assetId,mask);sync();
 }
 q('save').addEventListener('click',()=>{try{commit(objectOcclusionMaskFromGridV1(current().visual.assetId,grid));close();}catch(e){note(e.message);}});
 q('auto').addEventListener('click',()=>{try{commit(null);close();}catch(e){note(e.message);}});
 async function action(fn){
  if(busy)return;busy=true;controls();
  try{await fn();}catch(e){note(e.message);}finally{busy=false;controls();}
 }
 async function saveModel(applyAll){
  const o=current(),expected=selection,mask=objectOcclusionMaskFromGridV1(o.visual.assetId,grid);
  const before=await load(),next=setOcclusionModel(before.models,o.objectDefinitionId,mask,getCatalog());
  models=await store.saveOcclusionModels(next,before.revision);
  if(selection!==expected||key(current())!==expected)return;
  if(applyAll){const count=onApplyModel(o.objectDefinitionId,mask);sync();note('Modèle enregistré et appliqué à '+count+' objet(s) de cette carte.');}
  else {commit(mask);note('Modèle et objet enregistrés. Les futures poses héritent du masque.');}
 }
 q('save-model').addEventListener('click',()=>action(()=>saveModel(false)));
 q('apply-model').addEventListener('click',()=>action(()=>saveModel(true)));
 q('export').addEventListener('click',()=>action(async()=>{
  const before=await load(),data=exportOcclusionModelLibrary(before.models),blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gensrpg-occlusion-modeles.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  note(data.entries.length+' modèle(s) exportés, sans images.');
 }));
 q('import').addEventListener('change',()=>action(async()=>{
  const file=q('import').files?.[0];if(!file)return;
  try{
   if(file.size>OCCLUSION_MODEL_MAX_BYTES)throw Error('Fichier trop volumineux.');
   const incoming=importOcclusionModelLibrary(await file.text(),getCatalog()),before=await load();
   const next=mergeOcclusionModelLibraries(before.models,incoming,getCatalog(),{replace:q('replace').checked});
   models=await store.saveOcclusionModels(next,before.revision);
   note(incoming.entries.length+' modèle(s) importés. Les cartes existantes restent inchangées.');
  }finally{q('import').value='';}
 }));
 q('open').addEventListener('click',()=>{void open();});
 q('close').addEventListener('click',()=>{if(!busy)close();});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close();});
 sync();
 void load().catch(error=>note('Modèles indisponibles : '+error.message));
 return Object.freeze({sync,modelsFor});
}
