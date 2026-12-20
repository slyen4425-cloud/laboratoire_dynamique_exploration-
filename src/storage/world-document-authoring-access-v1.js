// World authoring access seam: same native commands, async acknowledgement.
// The caller selects ONE owner for its lifetime. No fallback or dual writes.
// Until all consumers migrate, the default entry point uses legacy storage.
import {createExplorationWorldDocumentLibraryV1,EXPLORATION_WORLD_LIBRARY_SLOT_V1} from '../builder/exploration-world-document-library-v1.js';
import {createExplorationUniverseWorldProjectsV1} from '../builder/exploration-universe-world-projects-v1.js';
import {readWorldAssemblerDraft,saveWorldAssemblerDraft,readWorldAssemblerHandoff,saveWorldAssemblerHandoff,WORLD_ASSEMBLER_DRAFT_KEY,WORLD_ASSEMBLER_HANDOFF_KEY} from '../builder/world-assembler-handoff.js';
import {createExplorationUniverseWorkspaceStorageV1} from './exploration-universe-workspace-storage-v1.js';
import {serializeWorldBuilderDraft} from '../builder/world-builder-draft.js';

export function createWorldAuthoringAccessV1({storage,sessionStorage,universeId=null,owner=null,store=null,makeId=()=>globalThis.crypto.randomUUID()}={}){
 if(!storage||!sessionStorage||typeof makeId!=='function'||Boolean(owner)!==Boolean(store))
  throw TypeError('Propriétaire WorldDocument et transport requis');
 const workspace=s=>universeId===null?s:createExplorationUniverseWorkspaceStorageV1(s,universeId);
 const sessions=workspace(sessionStorage);
 const draftKey=universeId===null?WORLD_ASSEMBLER_DRAFT_KEY:
  'gensrpg.exploration.universe.workspace.v1:'+universeId+':'+WORLD_ASSEMBLER_DRAFT_KEY;
 function run(command){
  if(owner)return owner.run(command);
  const library=createExplorationWorldDocumentLibraryV1({storage});
  const projects=createExplorationUniverseWorldProjectsV1({storage,makeId});
  const scoped=workspace(storage);
  function readDraft(){
   const value=readWorldAssemblerDraft(scoped);
   if(!value&&scoped.getItem(WORLD_ASSEMBLER_DRAFT_KEY)!==null)throw Error('Monde actif illisible : aucune récupération destructive');
   if(value&&universeId!==null)projects.load(universeId,value.id);
   return value;
  }
  function saveDraft(document,{expectedDocument}={}){
   if(expectedDocument===undefined)throw Error('Version attendue du monde obligatoire');
   const current=readDraft();
   if((current?serializeWorldBuilderDraft(current):null)!==(expectedDocument?serializeWorldBuilderDraft(expectedDocument):null))
    throw Error('Conflit de document actif : recharger avant enregistrement');
   if(universeId!==null)projects.load(universeId,document.id);
   return saveWorldAssemblerDraft(scoped,document);
  }
  return command({library,projects,readDraft,saveDraft});
 }
 // The unscoped library is Monster InvoC's own: worlds owned by a universe
 // project (created, copied or imported in a pack) stay in that universe.
 const list=()=>run(({library,projects})=>{
  if(universeId!==null)return projects.list(universeId);
  const owned=projects.ownedWorldIds();
  return Object.freeze(library.list().filter(world=>!owned.has(world.id)));
 });
 // Capture's universe composition requires commands across explicit project
 // identities; route each through the same native transactional owner.
 const projects=Object.freeze({
  async list(id){return run(({projects})=>projects.list(id));},
  async load(id,worldId){return run(({projects})=>projects.load(id,worldId));},
  async createBlank(id,options){return run(({projects})=>projects.createBlank(id,options));},
  async addBlank(id,options){return run(({projects})=>projects.addBlank(id,options));},
  async copy(options){return run(({projects})=>projects.copy(options));},
  async save(id,document){return run(({projects})=>projects.save(id,document));},
  async activate(id,worldId){return run(({projects})=>projects.activate(id,worldId));},
  async importShared(id,document,options){return run(({projects})=>projects.importShared(id,document,options));},
  async createFromPortable(id,documents,options){return run(({projects})=>projects.createFromPortable(id,documents,options));}
 });
 return Object.freeze({
  durable:Boolean(owner),
  // Cross-universe operations only on the explicit unscoped composition.
  ...(universeId===null?{projects}:{}),
  async list(){return list();},
  async installOfficialShowcase(document,options){
   if(universeId!==null)throw Error('Vitrine officielle réservée à la bibliothèque non cloisonnée');
   return run(({library})=>library.installOfficialShowcase(document,options));
  },
  async load(id){return run(({library,projects})=>universeId===null?library.load(id):projects.load(universeId,id));},
  async readDraft(){return run(({readDraft})=>readDraft(universeId));},
  // Historical recovery is read-only and scoped to a world the caller owns.
  // The play resolver still verifies the exact checkpoint fingerprint.
  async readPlayCandidates(id){
   const current=await run(({library,projects})=>universeId===null?library.load(id):projects.load(universeId,id));
   const candidates=[current];
   if(owner){
    await owner.verifyCutover?.();
    const archive=await store.read(EXPLORATION_WORLD_LIBRARY_SLOT_V1+encodeURIComponent(id));
    const draft=await store.read(draftKey);
    await owner.verifyCutover?.();
    for(const value of [archive?.document,archive?.previous,draft?.document,draft?.previous])
     if(value?.id===id)candidates.push(value);
   }else{
    const draft=await run(({readDraft})=>readDraft(universeId));
    if(draft?.id===id)candidates.push(draft);
   }
   return Object.freeze(candidates);
  },
  async saveDraft(document,expectedDocument){return run(({saveDraft})=>saveDraft(document,{universeId,expectedDocument}));},
  // Unload has no async durability guarantee. Only the existing synchronous
  // legacy owner may be invoked here, never a fallback writer for IndexedDB.
  saveDraftOnUnload(document,expectedDocument){
   if(owner)throw Error('IndexedDB exige une sauvegarde confirmée avant fermeture');
   return run(({saveDraft})=>saveDraft(document,{universeId,expectedDocument}));
  },
  async archive(document,{replace=false}={}){return run(({library,projects})=>universeId===null?library.save(document,{replace}):projects.save(universeId,document));},
  async activate(id){return run(({library,projects})=>universeId===null?library.activate(id):projects.activate(universeId,id));},
  async importShared(document,{confirmed=false}={}){
   if(confirmed!==true)throw Error('Import du monde du salon : confirmation requise');
   return run(({library,projects})=>universeId===null?library.save(document,{replace:false}):projects.importShared(universeId,document,{confirmed:true}));
  },
  async importPortable(document,{confirmed=false}={}){
   if(universeId===null||confirmed!==true)throw Error('Import de fichier dans un univers : confirmation requise');
   return run(({projects})=>projects.importPortable(universeId,document,{confirmed:true}));
  },
  async addBlank(options){if(universeId===null)throw Error('Projet univers requis');return run(({projects})=>projects.addBlank(universeId,options));},
  async remove(id,options){if(universeId!==null)throw Error('Suppression de monde de projet non autorisée');return run(({library})=>library.remove(id,options));},
  async writeHandoff(document,areaId){
   if(!owner)return saveWorldAssemblerHandoff(sessions,document,areaId);
   const previous=sessions.getItem(WORLD_ASSEMBLER_HANDOFF_KEY);
   await owner.verifyCutover?.();
   const row=await store.read(draftKey);
   await owner.verifyCutover?.();
   if(!row||serializeWorldBuilderDraft(row.document)!==serializeWorldBuilderDraft(document)||
      !row.document.areas.some(a=>a.id===areaId))
    throw Error('Transfert bloqué : révision WorldDocument non confirmée');
   // A newer transition may have completed while IndexedDB was reading.
   // Do not replace its reference with an older asynchronous result.
   if(sessions.getItem(WORLD_ASSEMBLER_HANDOFF_KEY)!==previous)
    throw Error('Transfert modifié pendant la lecture : aucun transfert écrasé');
   // Only the reference crosses sessionStorage, not a second large map.
   sessions.setItem(WORLD_ASSEMBLER_HANDOFF_KEY,JSON.stringify({schemaVersion:2,worldId:document.id,areaId,revision:row.revision}));
  },
  async readHandoff(){
   if(!owner)return readWorldAssemblerHandoff(sessions);
   const raw=sessions.getItem(WORLD_ASSEMBLER_HANDOFF_KEY);
   if(raw===null)return null;
   let ref;
   try{ref=JSON.parse(raw);}catch{throw Error('Transfert de carte illisible : conservation');}
   if(ref?.schemaVersion!==2||typeof ref.worldId!=='string'||typeof ref.areaId!=='string'||!Number.isSafeInteger(ref.revision))
    throw Error('Transfert historique incompatible : revenir au monde enregistré sans supprimer le transfert');
   await owner.verifyCutover?.();
   const row=await store.read(draftKey);
   await owner.verifyCutover?.();
   if(!row||row.revision!==ref.revision||row.document.id!==ref.worldId||!row.document.areas.some(a=>a.id===ref.areaId))
    throw Error('Transfert de carte périmé : recharger le monde, aucune carte écrasée');
   if(sessions.getItem(WORLD_ASSEMBLER_HANDOFF_KEY)!==raw)
    throw Error('Transfert modifié pendant la lecture : nouveau transfert conservé');
   sessions.removeItem(WORLD_ASSEMBLER_HANDOFF_KEY);
   return Object.freeze({document:row.document,areaId:ref.areaId});
  }
 });
}
