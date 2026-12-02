import {createObjectLibraryLayoutStore} from '../storage/object-library-layout-store-v1.js';
import {passageModelsForDefinition,setPassageModel,mergePassageModelLibraries,exportPassageModelLibrary,importPassageModelLibrary,PASSAGE_MODEL_MAX_BYTES,applyPassageModelsToPlacement} from './object-passage-model-library-v1.js';
export function createPassageModelLibraryControls({root,getCatalog,getPlaced,onApply,store=createObjectLibraryLayoutStore()}){
 let current=null,busy=false;
 const q=id=>root?.querySelector('[data-passage-model="'+id+'"]');
 const status=msg=>{if(q('status'))q('status').textContent=msg;};
 function render(){
  if(!root)return;
  q('count').textContent=current?String(current.models.entries.length)+' calibrage(s)':'Non chargé';
  for(const id of ['export','import','apply'])q(id).disabled=busy||!current;
 }
 async function load(){current=await store.loadPassageModels();render();return current;}
 async function ensure(){return current??load();}
 async function action(fn){
  if(busy)throw Error('Une opération de calibrage est en cours.');
  busy=true;render();
  try{return await fn();}catch(e){status(e.message);throw e;}finally{busy=false;render();}
 }
 async function saveModel(definitionId,profile){
  return action(async()=>{
   const before=await ensure(),next=setPassageModel(before.models,definitionId,profile,getCatalog());
   current=await store.savePassageModels(next,before.revision);status('Calibrage du modèle enregistré.');return profile;
  });
 }
 function modelsFor(definitionId){return passageModelsForDefinition(current?.models,definitionId);}
 async function reload(){return action(load);}
 if(root){
  q('reload').addEventListener('click',()=>reload().catch(()=>{}));
  q('export').addEventListener('click',()=>action(async()=>{
   const before=await ensure(),data=exportPassageModelLibrary(before.models),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gensrpg-calibrages-objets.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
   status(data.entries.length+' calibrage(s) exportés, sans images.');
  }).catch(()=>{}));
  q('import').addEventListener('change',()=>action(async()=>{
   const file=q('import').files?.[0];if(!file)return;
   if(file.size>PASSAGE_MODEL_MAX_BYTES)throw Error('Fichier trop volumineux.');
   const imported=importPassageModelLibrary(await file.text(),getCatalog()),before=await ensure();
   const next=mergePassageModelLibraries(before.models,imported,getCatalog(),{replace:q('replace').checked});
   current=await store.savePassageModels(next,before.revision);status(imported.entries.length+' calibrage(s) importés. Les cartes existantes sont inchangées.');
  }).catch(()=>{}).finally(()=>{q('import').value='';}));
  q('apply').addEventListener('click',()=>action(async()=>{
   const before=await ensure(),placed=getPlaced(),replace=q('replace-placed').checked;
   const library=importPassageModelLibrary(exportPassageModelLibrary(before.models),getCatalog());
   const next=placed.map(o=>applyPassageModelsToPlacement(o,library,{replace}));
   const changed=next.filter((o,i)=>o!==placed[i]).length;
   if(changed&&!onApply(next))throw Error('Application refusée : carte inchangée.');
   status(changed+' objet(s) de cette carte mis à jour. Les autres cartes sont inchangées.');
  }).catch(()=>{}));
 }
 render();
 return Object.freeze({load,reload,saveModel,modelsFor});
}
