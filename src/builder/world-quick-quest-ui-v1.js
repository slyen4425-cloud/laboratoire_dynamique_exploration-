import {createUserNpcStoreV1} from '../storage/user-npc-store-v1.js';
import {quickQuestChoicesV1,quickQuestTargetsV1,appendQuickQuestV1,editQuestV1,appendQuestObjectiveV1,quickGateTargetsV1,quickGateConditionsV1,appendQuickGateV1} from './world-quick-quest-v1.js';

export function mountWorldQuickQuestV1({root,readWorld,apply,catalog}){
 const el=id=>root.querySelector('[data-quest="'+id+'"]');
 const fill=(select,choices,placeholder,optional=false)=>{
  const prior=select.value;
  select.replaceChildren(new Option(placeholder,''),...choices.map(x=>new Option(x.label,x.id)));
  if(choices.some(x=>x.id===prior)||optional&&prior==='')select.value=prior;
 };
 let worldId=null,choices=null,busy=false,npcDefs=new Map(),catalogLoading=false;
 const resolveNpcDefinition=id=>npcDefs.get(id)??null;
 async function refreshNpcCatalog(){
  if(catalogLoading)return;catalogLoading=true;
  try{const rows=await createUserNpcStoreV1().list();npcDefs=new Map(rows.map(n=>[n.id,n]));}
  catch(error){console.warn('Catalogue PNJ de quêtes indisponible',error);}
  finally{catalogLoading=false;refresh();}
 }
 const feedback=message=>{el('status').textContent=message;};
 function refreshTargets(){
  if(!choices)return;
  const kind=el('kind').value,collect=kind==='collect';
  fill(el('target'),quickQuestTargetsV1(choices,kind),'Choisir un objectif');
  el('quantity-row').hidden=!collect;el('quantity').disabled=!collect;
  el('consume-row').hidden=!collect||!el('return').checked;
  el('submit').disabled=busy||!choices.npcs.length||!quickQuestTargetsV1(choices,kind).length;
 }
 const advancedFeedback=message=>{el('advanced-status').textContent=message;};
 let editId=null;
 function refreshEdit(force=false){
  if(!choices)return;
  const quest=readWorld().questProgression?.quests.find(q=>q.id===el('edit-select').value);
  if(force||editId!==quest?.id){editId=quest?.id??null;el('edit-name').value=quest?.name??'';}
  const kind=el('step-kind').value,collect=kind==='collect';
  const targets=quickQuestTargetsV1(choices,kind);
  fill(el('step-target'),targets,'Choisir un objectif');
  el('step-quantity-row').hidden=!collect;el('step-quantity').disabled=!collect;
  el('step-consume-row').hidden=!collect||!quest?.turnInId;
  el('rename').disabled=busy||!quest;el('step-submit').disabled=busy||!quest||!targets.length;
 }
 function refreshGate(){
  if(!choices)return;
  const kind=el('gate-kind').value,condition=el('gate-condition').value;
  const existing=readWorld().questProgression?.gates??[];
  const targets=quickGateTargetsV1(choices,kind).filter(t=>!existing.some(g=>g.targetKind===kind&&g.targetId===t.id));
  const conditions=quickGateConditionsV1(choices,condition);
  fill(el('gate-target'),targets,'Choisir un élément');
  fill(el('gate-condition-target'),conditions,'Choisir une condition');
  el('gate-consume-row').hidden=!(kind==='object'&&condition==='hasItem');
  el('gate-submit').disabled=busy||!targets.length||!conditions.length;
  el('gate-list').replaceChildren();
  for(const g of existing){
   const row=document.createElement('li');
   const target=quickGateTargetsV1(choices,g.targetKind).find(t=>t.id===g.targetId);
   row.textContent=(target?.label??'Élément indisponible')+' — '+g.blockedMessage;
   el('gate-list').append(row);
  }
 }
 async function advancedAction(command,success,after){
  if(busy)return;
  busy=true;
  try{
   refreshTargets();refreshEdit();refreshGate();
   const next=command(readWorld());
   const ok=await apply(()=>next,success);
   if(ok){after?.();advancedFeedback(success);}
   else advancedFeedback('Enregistrement non confirmé. Vérifie le monde avant de réessayer.');
  }catch(error){advancedFeedback(error.message);}
  finally{busy=false;refresh();}
 }
 function refresh(){
  if(!root.open)return;
  try{
  const world=readWorld();
  if(worldId!==world.id){worldId=world.id;editId=null;el('form').reset();el('step-form').reset();el('gate-form').reset();feedback('');advancedFeedback('');}
  choices=quickQuestChoicesV1(world,catalog,resolveNpcDefinition);
  fill(el('giver'),choices.npcs,'Choisir un PNJ');
  fill(el('previous'),choices.quests,'Aucune',true);
  refreshTargets();
  fill(el('edit-select'),choices.quests,'Choisir une quête');refreshEdit();refreshGate();
  el('list').replaceChildren();
  for(const q of world.questProgression?.quests??[]){
   const row=document.createElement('li');
   const title=document.createElement('strong');title.textContent=q.name;
   const note=document.createElement('small');note.textContent=' — '+q.objectives.map(o=>o.label).join(' → ');
   row.append(title,note);el('list').append(row);
  }
  el('empty').hidden=choices.quests.length>0;
  if(!choices.npcs.length)feedback('Place d’abord un PNJ sur une carte.');
  }catch(error){choices=null;for(const id of ['submit','rename','step-submit','gate-submit'])el(id).disabled=true;feedback('Configuration indisponible : '+error.message);}
 }
 root.addEventListener('toggle',()=>{refresh();if(root.open)void refreshNpcCatalog();});
 window.addEventListener('focus',()=>{if(root.open)void refreshNpcCatalog();});
 el('kind').addEventListener('change',refreshTargets);
 el('return').addEventListener('change',refreshTargets);
 el('form').addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  busy=true;el('submit').disabled=true;
  const kind=el('kind').value;
  const input={name:el('name').value,giverId:el('giver').value,kind,targetId:el('target').value,
   quantity:el('quantity').value,returnToGiver:el('return').checked,
   consume:kind==='collect'&&el('return').checked&&el('consume').checked,
   currency:el('currency').value,previousQuestId:el('previous').value};
  try{
   const next=appendQuickQuestV1(readWorld(),input,{catalog,resolveNpcDefinition});
   const ok=await apply(()=>next,'Quête créée et sauvegardée.');
   if(ok){el('form').reset();feedback('Quête enregistrée.');}
   else{
    if(readWorld()===next)el('form').reset();
    feedback('Enregistrement non confirmé. Vérifie la liste et exporte ton monde si nécessaire.');
   }
  }catch(error){feedback(error.message);}
  finally{busy=false;refresh();}
 });
 el('edit-select').addEventListener('change',()=>refreshEdit(true));
 el('step-kind').addEventListener('change',()=>refreshEdit());
 el('gate-kind').addEventListener('change',refreshGate);
 el('gate-condition').addEventListener('change',refreshGate);
 el('rename').addEventListener('click',()=>{
  const id=el('edit-select').value,name=el('edit-name').value;
  return advancedAction(world=>editQuestV1(world,id,{name},{catalog,resolveNpcDefinition}),'Nom enregistré.',()=>refreshEdit(true));
 });
 el('step-form').addEventListener('submit',event=>{
  event.preventDefault();
  const id=el('edit-select').value,kind=el('step-kind').value;
  const q=readWorld().questProgression?.quests.find(q=>q.id===id);
  const input={kind,targetId:el('step-target').value,quantity:el('step-quantity').value,
   consume:kind==='collect'&&!!q?.turnInId&&el('step-consume').checked};
  return advancedAction(world=>appendQuestObjectiveV1(world,id,input,{catalog,resolveNpcDefinition}),'Étape ajoutée.',()=>el('step-form').reset());
 });
 el('gate-form').addEventListener('submit',event=>{
  event.preventDefault();
  const targetKind=el('gate-kind').value,conditionKind=el('gate-condition').value;
  const input={targetKind,conditionKind,targetId:el('gate-target').value,conditionTargetId:el('gate-condition-target').value,
   consume:targetKind==='object'&&conditionKind==='hasItem'&&el('gate-consume').checked,
   blockedMessage:el('gate-message').value};
  return advancedAction(world=>appendQuickGateV1(world,input,{catalog,resolveNpcDefinition}),'Verrou enregistré.',()=>el('gate-form').reset());
 });
 return Object.freeze({refresh});
}
