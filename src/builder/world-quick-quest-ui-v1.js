import {createUserWorldObjectStore} from '../storage/user-world-object-store.js';
import {resolveWorldObjectAsset} from '../assets/world-object-asset-adapter.js';
import {createUserNpcStoreV1} from '../storage/user-npc-store-v1.js';
import {loadCaptureShowcaseEncounterSourceV1} from '../capture/capture-showcase-encounter-source-v1.js';
import {quickQuestChoicesV1,quickQuestAreaChoicesV1,quickQuestTargetsV1,appendQuickQuestV1,editQuestV1,appendQuestObjectiveV1,quickGateTargetsV1,quickGateConditionsV1,appendQuickGateV1,editQuestRewardV1,editQuestAssetLabelV1,appendQuestOpensV1,quickQuestRewardChoicesV1,removeGateV1,removeQuestV1} from './world-quick-quest-v1.js';

export function mountWorldQuickQuestV1({root,readWorld,readAreaId,apply,catalog,confirmAction=message=>window.confirm(message)}){
 const el=id=>root.querySelector('[data-quest="'+id+'"]');
 const fill=(select,choices,placeholder,optional=false)=>{
  const prior=select.value;
  select.replaceChildren(new Option(placeholder,''),...choices.map(x=>new Option(x.label,x.id)));
  if(choices.some(x=>x.id===prior)||optional&&prior==='')select.value=prior;
 };
 let worldId=null,areaId=null,choices=null,localChoices=null,targetChoices=null,busy=false,npcDefs=new Map(),userObjects=new Map(),catalogLoading=false,creatures=[],officialItems=[],rewardRequest=null;
 const rewardChoices=()=>quickQuestRewardChoicesV1(choices,creatures,officialItems);
 const hint=document.createElement('small');
 el('giver').closest('label').after(hint);
 const updateHint=()=>{
  const selected=el('giver').value;
  hint.textContent=selected&&!localChoices.npcs.some(n=>n.id===selected)?
   'La quête sera enregistrée sur la carte du PNJ donneur.':'';
 };
 el('giver').addEventListener('change',updateHint);
 const fillObjective=(id,kind,rows)=>{
  const select=el(id);
  fill(select,rows,rows.length?'Choisir un objectif':({
   destroy:'Aucun obstacle libre',interact:'Aucun objet libre',collect:'Aucun objet récupérable',victory:'Aucun dresseur ou PNJ sauvage',catch:'Aucun PNJ à attraper',escort:'Aucun PNJ à escorter',talk:'Aucun PNJ disponible'
  }[kind]??'Aucune cible'));
  let help=el(id+'-help');
  if(!help){
   help=document.createElement('small');help.dataset.quest=id+'-help';
   select.closest('label').after(help);
  }
  help.textContent=kind==='collect'?
   'Pour ajouter un objet, sélectionne-le sur sa carte, coche « Objet activable » et choisis « Récupérer cet objet ». Un modèle compte dans tout le monde. Choisis un placement pour imposer un lieu.':
   !rows.length?'Vérifie le filtre « Carte de la cible » ou choisis toutes les cartes.':'';
 };
 const objectiveRows=kind=>quickQuestTargetsV1(targetChoices,kind).map(row=>kind==='collect'&&!row.placementId?{...row,label:row.label+' · tous les exemplaires'}:row);
 function requestOfficialRewards(){
  if(window.parent===window)return;
  rewardRequest=crypto.randomUUID();
  window.parent.postMessage({schema:'gensrpg.exploration.npc.reward.catalog.request.v1',requestId:rewardRequest},window.location.origin);
 }
 window.addEventListener('message',event=>{
  if(event.origin!==window.location.origin||event.source!==window.parent||!rewardRequest||
   event.data?.schema!=='gensrpg.capture.v2.npc.reward.catalog.response.v1'||event.data.requestId!==rewardRequest)return;
  rewardRequest=null;
  officialItems=Array.isArray(event.data.items)?event.data.items.filter(i=>typeof i?.name==='string'&&i.name.length<=80&&typeof i.id==='string'&&!i.id.startsWith('fragment:')):[];
  refresh();
 });

 const displayCatalog={get:id=>catalog?.get?.(id)??userObjects.get(id)??null};
 const previewUrls=new Map();
 function clearPreviews(){for(const url of previewUrls.values())URL.revokeObjectURL(url);previewUrls.clear();}
 function renderPreview(selectId,rows){
  const preview=el(selectId+'-preview');if(!preview)return;
  preview.replaceChildren();const row=rows.find(x=>x.id===el(selectId).value);
  preview.hidden=!row?.definitionId;if(preview.hidden)return;
  const def=displayCatalog.get(row.definitionId),user=userObjects.get(row.definitionId);
  let src=resolveWorldObjectAsset(def?.visual?.assetId)?.path;
  if(user?.blob instanceof Blob){if(!previewUrls.has(row.definitionId))previewUrls.set(row.definitionId,URL.createObjectURL(user.blob));src=previewUrls.get(row.definitionId);}
  if(src){const img=document.createElement('img');img.src=src;img.alt=row.label;img.width=56;img.height=56;img.style.objectFit='contain';preview.append(img);}
  const label=document.createElement('span');label.textContent=row.label+(row.location?' · '+row.location:'')+(row.count?' · '+row.count+' placement(s)':'');preview.append(label);
 }
 function additionalPickupIds(selectId){
  return [...el(selectId+'-group').querySelectorAll('input:checked')].map(input=>input.value);
 }
 function renderPickupGroup(selectId,kind){
  const fieldset=el(selectId+'-group'),list=el(selectId+'-group-list');
  const quantity=el(selectId==='target'?'quantity':'step-quantity');
  const target=kind==='collect'?targetChoices?.pickupPlacements.find(p=>p.id===el(selectId).value):null;
  const rows=target?targetChoices.pickupPlacements.filter(p=>p.id!==target.id&&p.itemId===target.itemId):[];
  const prior=fieldset.dataset.anchor===target?.id?new Set(additionalPickupIds(selectId)):new Set();
  const wasGroup=quantity.dataset.pickupGroup==='true';
  fieldset.dataset.anchor=target?.id??'';
  fieldset.hidden=!rows.length;list.replaceChildren();
  const sync=()=>{
   const n=additionalPickupIds(selectId).length;
   if(n){quantity.value=String(n+1);quantity.disabled=true;quantity.dataset.pickupGroup='true';}
   else{if(quantity.dataset.pickupGroup==='true'||wasGroup)quantity.value='1';quantity.dataset.pickupGroup='false';quantity.disabled=kind!=='collect';}
  };
  for(const row of rows){
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='checkbox';input.value=row.id;input.checked=prior.has(row.id);
   input.addEventListener('change',sync);label.append(input,' '+row.label);list.append(label);
  }
  sync();
 }
 const resolveNpcDefinition=id=>npcDefs.get(id)??null;
 async function refreshNpcCatalog(){
  if(catalogLoading)return;catalogLoading=true;
  try{const rows=await createUserNpcStoreV1().list();npcDefs=new Map(rows.map(n=>[n.id,n]));}
  catch(error){console.warn('Catalogue PNJ de quêtes indisponible',error);}
  finally{
   try{const rows=await createUserWorldObjectStore().list();clearPreviews();userObjects=new Map(rows.filter(o=>o.definitionId).map(o=>[o.definitionId,o]));}
   catch(error){console.warn('Catalogue objets de quête indisponible',error);}
   if(root.open)refresh();
   try{
    creatures=(await loadCaptureShowcaseEncounterSourceV1()).creatures;
    el('reward-catalog-status').textContent=creatures.length+' créatures du bestiaire officiel disponibles pour les fragments.';
   }catch(error){creatures=[];el('reward-catalog-status').textContent='Bestiaire indisponible : les nouveaux fragments ne peuvent pas être sélectionnés.';}
   catalogLoading=false;refresh();requestOfficialRewards();
  }
 }
 const feedback=message=>{el('status').textContent=message;};
 // Rewards picked before the quest exists; several objects are allowed.
 let draftRewards=[];
 function renderRewardRows(host,rows,remove){
  host.replaceChildren(...rows.map(item=>{
   const row=document.createElement('li'),text=document.createElement('span'),button=document.createElement('button');
   text.textContent=item.quantity+' × '+item.label;
   button.type='button';button.textContent='✕ Retirer';button.disabled=busy;
   button.addEventListener('click',()=>remove(item));
   row.append(text,button);return row;
  }));
 }
 function refreshNewRewards(){
  fill(el('new-reward-item'),rewardChoices(),'Choisir un objet');
  renderPreview('new-reward-item',rewardChoices());
  el('new-reward-add').disabled=!el('new-reward-item').value;
  renderRewardRows(el('new-reward-list'),draftRewards,item=>{draftRewards=draftRewards.filter(x=>x!==item);refreshNewRewards();});
 }
 // Lock targets the quest can open, on the open map (or any whole map).
 function openTargets(kind,quest=null){
  const taken=readWorld().questProgression?.gates??[];
  const destroyed=new Set((quest?[quest]:readWorld().questProgression?.quests??[]).flatMap(q=>q.objectives.filter(o=>o.kind==='destroy').map(o=>o.targetId)));
  return quickGateTargetsV1(localChoices,kind).filter(t=>!taken.some(g=>g.targetKind===kind&&g.targetId===t.id)&&!(kind==='object'&&destroyed.has(t.id)));
 }
 function refreshNewOpens(){
  const kind=el('new-open-kind').value;
  el('new-open-row').hidden=!kind;
  fill(el('new-open-target'),kind?openTargets(kind):[],'Choisir');
 }
 function refreshEditOpens(quest){
  const kind=el('open-kind').value;
  fill(el('open-target'),openTargets(kind),'Choisir');
  fill(el('open-when'),(quest?.objectives??[]).map((o,i)=>({id:o.id,label:'Dès l’étape '+(i+1)+' : '+o.label})),'Quand la quête est validée',true);
  el('open-submit').disabled=busy||!quest||!openTargets(kind).length;
  const linked=(readWorld().questProgression?.gates??[]).filter(g=>quest&&['questCompleted','objectiveReached'].includes(g.requires.kind)&&g.requires.targetId===quest.id);
  el('open-list').replaceChildren(...linked.map(g=>{
   const row=document.createElement('li'),text=document.createElement('span'),button=document.createElement('button');
   text.textContent='🔓 '+gateName(g)+' — '+conditionText(g.requires);
   button.type='button';button.textContent='🗑 Retirer';button.disabled=busy;
   button.addEventListener('click',()=>{
    if(!confirmAction('Ne plus fermer : '+gateName(g)+' ?'))return;
    return advancedAction(world=>removeGateV1(world,g.id),'Passage retiré de cette quête.');
   });
   row.append(text,button);return row;
  }));
 }
 // Bestiary sheet used when the escorted character joins the player's fights.
 function refreshFighters(name,kind){
  el(name+'-row').hidden=kind!=='escort';
  fill(el(name),creatures.map(c=>({id:c.id,label:c.displayName??c.name??c.id})),'Non, il suit seulement',true);
 }
 function refreshTargets(){
  if(!choices)return;
  const kind=el('kind').value,collect=kind==='collect';
  el('respawn-row').hidden=kind!=='catch'&&kind!=='escort';
  el('defeat-row').hidden=kind!=='escort';
  refreshFighters('fighter',kind);
  el('destination-row').hidden=kind!=='escort';fill(el('destination'),choices.destinations,'Choisir un lieu',true);
  fillObjective('target',kind,objectiveRows(kind));
  renderPreview('target',objectiveRows(kind));
  el('quantity-row').hidden=!collect&&kind!=='catch';renderPickupGroup('target',kind);
  if(kind==='catch')el('quantity').disabled=false;
  el('consume-row').hidden=!collect||!el('return').checked;
  refreshNewRewards();refreshNewOpens();
  el('submit').disabled=busy||!choices.npcs.length||!objectiveRows(kind).length;
 }
 const advancedFeedback=message=>{el('advanced-status').textContent=message;};
 let editId=null;
 function refreshEdit(force=false){
  if(!choices)return;
  const quest=readWorld().questProgression?.quests.find(q=>q.id===el('edit-select').value);
  if(force||editId!==quest?.id){editId=quest?.id??null;el('edit-name').value=quest?.name??'';if(el('reward-currency'))el('reward-currency').value=String(quest?.reward.currency??0);
   el('reward-item').value='';el('reward-quantity').value='1';el('open-target').value='';el('open-when').value='';
   el('xp-stone-quantity').value=String(quest?.reward.xpStones?.quantity??0);
   el('xp-stone-xp').value=String(quest?.reward.xpStones?.xp??100);}
  const kind=el('step-kind').value,collect=kind==='collect';
  const targets=objectiveRows(kind);
  fillObjective('step-target',kind,targets);renderPreview('step-target',targets);
  if(el('reward-item')){
   const available=rewardChoices();
   const rewardRows=[...available,...(quest?.reward.items??[]).filter(i=>!available.some(x=>x.id===i.itemId)).map((i,index)=>({id:i.itemId,label:i.label??'Récompense indisponible nº '+(index+1)+' — référence conservée'}))];
   fill(el('reward-item'),rewardRows,'Aucun objet à ajouter',true);
   renderRewardRows(el('reward-list'),(quest?.reward.items??[]).map(i=>({itemId:i.itemId,quantity:i.quantity,label:rewardRows.find(x=>x.id===i.itemId)?.label??'Objet'})),item=>
    advancedAction(world=>editQuestRewardV1(world,quest.id,{currency:world.questProgression.quests.find(q=>q.id===quest.id).reward.currency,itemId:item.itemId,quantity:0},{catalog:displayCatalog,resolveNpcDefinition,creatures,officialItems}),'Objet retiré.'));
   renderPreview('reward-item',rewardRows);
   el('reward-save').disabled=busy||!quest;
   el('reward-summary').textContent=quest?(quest.reward.currency+' pièces'+quest.reward.items.map(i=>' · '+(rewardRows.find(x=>x.id===i.itemId)?.label??'Objet')+' × '+i.quantity).join('')+(quest.reward.xpStones?' · '+quest.reward.xpStones.quantity+' pierre(s) d’XP de '+quest.reward.xpStones.xp+' XP':'')):'';
  }
  el('step-quantity-row').hidden=!collect&&kind!=='catch';renderPickupGroup('step-target',kind);
  if(kind==='catch')el('step-quantity').disabled=false;
  el('step-respawn-row').hidden=kind!=='catch'&&kind!=='escort';
  el('step-defeat-row').hidden=kind!=='escort';
  refreshFighters('step-fighter',kind);
  el('step-destination-row').hidden=kind!=='escort';fill(el('step-destination'),choices.destinations,'Choisir un lieu',true);
  refreshEditOpens(quest);
  el('step-consume-row').hidden=!collect||!quest?.turnInId;
  el('rename').disabled=busy||!quest;el('quest-delete').disabled=busy||!quest;el('step-submit').disabled=busy||!quest||!targets.length;
 }
 let gateEditId=null;
 // Every lock target the author can name, whatever map is open.
 const gateName=g=>{
  const rows=quickGateTargetsV1(g.targetKind==='area'?{lockableAreas:choices.areas}:choices,g.targetKind);
  const label=rows.find(t=>t.id===g.targetId)?.label;
  return ({area:'Carte ',portal:'Passage ',object:'Obstacle ',actor:'Gardien '})[g.targetKind]+(label??'disparu de la carte');
 };
 const conditionKindOf=c=>c.kind==='eventOccurred'&&c.eventKind==='victory'?'victory':['objectiveReached','questCompleted','hasItem'].includes(c.kind)?c.kind:null;
 const conditionIdOf=c=>c.kind==='objectiveReached'?JSON.stringify([c.targetId,c.objectiveId]):c.targetId;
 const conditionText=c=>{
  const kind=conditionKindOf(c);
  if(!kind)return 'condition avancée';
  const label=quickGateConditionsV1(choices,kind).find(t=>t.id===conditionIdOf(c))?.label??'élément disparu';
  return ({objectiveReached:'étape réussie : ',questCompleted:'quête terminée : ',hasItem:'objet possédé : ',victory:'gardien vaincu : '})[kind]+label;
 };
 function resetGateForm(){gateEditId=null;el('gate-form').reset();}
 function editGate(g){
  resetGateForm();gateEditId=g.id;
  el('gate-kind').value=g.targetKind;el('gate-condition').value=conditionKindOf(g.requires);
  refreshGate();
  el('gate-target').value=g.targetId;el('gate-condition-target').value=conditionIdOf(g.requires);
  el('gate-message').value=g.blockedMessage;el('gate-consume').checked=g.consume.length>0;
  refreshGate();el('gate-title').scrollIntoView?.({block:'nearest'});
 }
 function refreshGate(){
  if(!choices)return;
  const kind=el('gate-kind').value,condition=el('gate-condition').value;
  const existing=readWorld().questProgression?.gates??[];
  if(gateEditId&&!existing.some(g=>g.id===gateEditId))gateEditId=null;
  const all=quickGateTargetsV1(localChoices,kind);
  const targets=all.filter(t=>!existing.some(g=>g.id!==gateEditId&&g.targetKind===kind&&g.targetId===t.id));
  const conditions=quickGateConditionsV1(choices,condition);
  fill(el('gate-target'),targets,'Choisir');renderPreview('gate-target',targets);
  fill(el('gate-condition-target'),conditions,'Choisir');renderPreview('gate-condition-target',conditions);
  el('gate-consume-row').hidden=!(kind==='object'&&condition==='hasItem');
  el('gate-submit').disabled=busy||!targets.length||!conditions.length;
  el('gate-submit').textContent=gateEditId?'💾 Enregistrer la modification':'🔒 Verrouiller';
  el('gate-title').textContent=gateEditId?'Modifier le verrou':'Nouveau verrou';
  el('gate-cancel').hidden=!gateEditId;
  // An empty list must say why, otherwise it just looks broken.
  const noTarget={area:'Aucune carte n’a de passage d’entrée : crée d’abord une sortie vers elle.',portal:'Aucun passage au départ de cette carte.',object:'Aucun obstacle libre sur cette carte.',actor:'Aucune créature gardienne sur cette carte.'};
  const noCondition={objectiveReached:'Crée d’abord une quête.',questCompleted:'Crée d’abord une quête.',hasItem:'Rends d’abord un objet « récupérable » sur une carte.',victory:'Place d’abord un dresseur ou une créature.'};
  el('gate-hint').textContent=!targets.length?(all.length?'Tout est déjà verrouillé ici : utilise « Modifier » ci-dessus.':noTarget[kind]):!conditions.length?noCondition[condition]:'';
  const known=g=>quickGateTargetsV1(g.targetKind==='area'?{lockableAreas:choices.areas}:choices,g.targetKind).some(t=>t.id===g.targetId);
  // Map locks are listed everywhere; a lock whose target vanished stays removable.
  const shown=existing.filter(g=>g.targetKind==='area'||quickGateTargetsV1(localChoices,g.targetKind).some(t=>t.id===g.targetId)||!known(g));
  el('gate-empty').hidden=shown.length>0;
  el('gate-list').replaceChildren(...shown.map(g=>{
   const row=document.createElement('li'),text=document.createElement('span');
   text.textContent='🔒 '+gateName(g)+' — s’ouvre si '+conditionText(g.requires);
   const edit=document.createElement('button'),remove=document.createElement('button');
   edit.type=remove.type='button';edit.textContent='✏️ Modifier';remove.textContent='🗑 Supprimer';
   edit.disabled=busy||!conditionKindOf(g.requires)||!known(g);remove.disabled=busy;
   edit.addEventListener('click',()=>editGate(g));
   remove.addEventListener('click',()=>{
    if(!confirmAction('Supprimer ce verrou ?\n'+gateName(g)))return;
    return advancedAction(world=>removeGateV1(world,g.id),'Verrou supprimé.',()=>{if(gateEditId===g.id)resetGateForm();},'gate-status');
   });
   row.append(text,edit,remove);return row;
  }));
 }
 async function advancedAction(command,success,after,output='advanced-status'){
  if(busy)return;
  busy=true;
  const say=message=>{el(output).textContent=message;};
  try{
   refreshTargets();refreshEdit();refreshGate();
   const next=command(readWorld());
   const ok=await apply(()=>next,success);
   if(ok){after?.();say(success);}
   else say('Enregistrement non confirmé. Vérifie le monde avant de réessayer.');
  }catch(error){say(error.message);}
  finally{busy=false;refresh();}
 }
 function refresh(){
  if(!root.open)return;
  try{
  const source=readWorld(),selectedAreaId=readAreaId();
  // Qualify interior labels in the picker only. Commands always use the original world.
  const world={...source,areas:source.areas.map((a,i)=>a.kind==='interior'?
   {...a,label:'Intérieur · '+(a.label||'Salle')+' (carte '+(i+1)+')'}:a)};
  const changed=worldId!==world.id||areaId!==selectedAreaId;
  if(changed){worldId=world.id;areaId=selectedAreaId;editId=null;draftRewards=[];el('form').reset();el('step-form').reset();resetGateForm();el('gate-status').textContent='';el('asset-label-form').reset();feedback('');advancedFeedback('');}
  choices=quickQuestChoicesV1(world,displayCatalog,resolveNpcDefinition);
  localChoices=quickQuestAreaChoicesV1(world,displayCatalog,resolveNpcDefinition,areaId);
  el('area-name').textContent=world.areas.find(a=>a.id===areaId)?.label??'Carte';
  fill(el('target-area'),[...choices.areas,{id:'*',label:'Toutes les cartes et tous les intérieurs'}],'Choisir une carte');
  if(changed||!el('target-area').value)el('target-area').value='*';
  targetChoices=el('target-area').value==='*'?choices:quickQuestAreaChoicesV1(world,displayCatalog,resolveNpcDefinition,el('target-area').value);
  fill(el('asset-label-target'),localChoices.assets,'Choisir un asset placé');
  el('asset-label-save').disabled=busy||!el('asset-label-target').value;
  renderPreview('asset-label-target',localChoices.assets);
  const localIds=new Set(localChoices.npcs.map(n=>n.id));
  fill(el('giver'),[...localChoices.npcs,...choices.npcs.filter(n=>!localIds.has(n.id))],'Choisir un PNJ');
  updateHint();
  fill(el('previous'),choices.quests,'Aucune',true);
  refreshTargets();
  fill(el('edit-select'),localChoices.quests,'Choisir une quête');refreshEdit();refreshGate();
  el('list').replaceChildren();
  for(const q of (world.questProgression?.quests??[]).filter(q=>localChoices.quests.some(x=>x.id===q.id))){
   const row=document.createElement('li');
   const title=document.createElement('strong');title.textContent=q.name;
   const note=document.createElement('small');note.textContent=' — '+q.objectives.map(o=>o.label).join(' → ');
   row.append(title,note);el('list').append(row);
  }
  el('empty').hidden=localChoices.quests.length>0;
  if(!choices.npcs.length)feedback('Place d’abord un PNJ dans le monde.');
  }catch(error){choices=null;for(const id of ['submit','quest-delete','rename','step-submit','gate-submit'])el(id).disabled=true;feedback('Configuration indisponible : '+error.message);}
 }
 root.addEventListener('toggle',()=>{refresh();if(root.open)void refreshNpcCatalog();else clearPreviews();});
 window.addEventListener('focus',()=>{if(root.open)void refreshNpcCatalog();});
 window.addEventListener('pagehide',clearPreviews,{once:true});
 for(const field of ['target','step-target','gate-target','gate-condition-target','reward-item','new-reward-item'])el(field)?.addEventListener('change',()=>{
  if(!choices)return;
  const rows=field==='target'?objectiveRows(el('kind').value):field==='step-target'?objectiveRows(el('step-kind').value):field==='gate-target'?quickGateTargetsV1(localChoices,el('gate-kind').value):field==='gate-condition-target'?quickGateConditionsV1(choices,el('gate-condition').value):rewardChoices();
  if(field==='new-reward-item')el('new-reward-add').disabled=!el(field).value;
  if(field==='reward-item'){
   const q=readWorld().questProgression?.quests.find(x=>x.id===el('edit-select').value);
   el('reward-quantity').value=String(q?.reward.items.find(i=>i.itemId===el(field).value)?.quantity??1);
  }
  renderPreview(field,rows);
  if(field==='target'||field==='step-target')renderPickupGroup(field,el(field==='target'?'kind':'step-kind').value);
 });
 el('reward-form')?.addEventListener('submit',event=>{
  event.preventDefault();const id=el('edit-select').value;
  const input={currency:el('reward-currency').value,itemId:el('reward-item').value||null,quantity:el('reward-quantity').value,xpStoneQuantity:el('xp-stone-quantity').value,xpStoneXp:el('xp-stone-xp').value};
  return advancedAction(world=>editQuestRewardV1(world,id,input,{catalog:displayCatalog,resolveNpcDefinition,creatures,officialItems}),'Récompenses enregistrées.',()=>refreshEdit(true));
 });
 el('asset-label-target').addEventListener('change',()=>{
  const id=el('asset-label-target').value;
  el('asset-label-name').value=readWorld().questProgression?.assetLabels?.find(x=>x.definitionId===id)?.label??localChoices?.assets.find(x=>x.id===id)?.label??'';
  el('asset-label-save').disabled=busy||!id;
  renderPreview('asset-label-target',localChoices?.assets??[]);
 });
 el('asset-label-form').addEventListener('submit',event=>{
  event.preventDefault();
  const id=el('asset-label-target').value,name=el('asset-label-name').value;
  return advancedAction(world=>editQuestAssetLabelV1(world,id,name,{catalog:displayCatalog,resolveNpcDefinition}),'Nom de quête de l’asset enregistré.');
 });
 el('new-reward-add').addEventListener('click',()=>{
  const row=rewardChoices().find(x=>x.id===el('new-reward-item').value),quantity=Number(el('new-reward-quantity').value);
  if(!row||!Number.isSafeInteger(quantity)||quantity<1||quantity>999){feedback('Choisis un objet et une quantité.');return;}
  draftRewards=[...draftRewards.filter(x=>x.itemId!==row.id),{itemId:row.id,quantity,label:row.label}];
  el('new-reward-item').value='';el('new-reward-quantity').value='1';refreshNewRewards();
 });
 el('new-open-kind').addEventListener('change',refreshNewOpens);
 el('open-kind').addEventListener('change',()=>refreshEdit());
 el('open-form').addEventListener('submit',event=>{
  event.preventDefault();
  const id=el('edit-select').value,input={targetKind:el('open-kind').value,targetId:el('open-target').value,step:el('open-when').value||null};
  return advancedAction(world=>appendQuestOpensV1(world,id,input,{catalog:displayCatalog,resolveNpcDefinition}),'Passage lié à la quête.',()=>{el('open-target').value='';});
 });
 el('target-area').addEventListener('change',refresh);
 el('kind').addEventListener('change',refreshTargets);
 el('return').addEventListener('change',refreshTargets);
 el('form').addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  busy=true;el('submit').disabled=true;
  const kind=el('kind').value;
  const input={name:el('name').value,giverId:el('giver').value,kind,targetId:el('target').value,
   quantity:el('quantity').value,respawn:el('respawn').checked,destinationId:el('destination').value,failOnDefeat:el('defeat').checked,fighterId:el('fighter').value,additionalPickupIds:kind==='collect'?additionalPickupIds('target'):[],returnToGiver:el('return').checked,
   consume:kind==='collect'&&el('return').checked&&el('consume').checked,
   currency:el('currency').value,previousQuestId:el('previous').value,rewardItems:draftRewards,
   xpStoneQuantity:el('new-xp-stone-quantity').value,xpStoneXp:el('new-xp-stone-xp').value};
  const opens={targetKind:el('new-open-kind').value,targetId:el('new-open-target').value,when:el('new-open-when').value};
  try{
   const options={catalog:displayCatalog,resolveNpcDefinition};
   let next=appendQuickQuestV1(readWorld(),input,options);
   if(opens.targetKind){
    if(!opens.targetId)throw new Error('Choisis le passage que la quête doit ouvrir.');
    const quest=next.questProgression.quests.at(-1);
    next=appendQuestOpensV1(next,quest.id,{...opens,step:opens.when==='step'?quest.objectives[0].id:null},options);
   }
   const ok=await apply(()=>next,'Quête créée et sauvegardée.');
   if(ok){el('form').reset();draftRewards=[];feedback('Quête enregistrée.');}
   else{
    if(readWorld()===next){el('form').reset();draftRewards=[];}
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
  return advancedAction(world=>editQuestV1(world,id,{name},{catalog:displayCatalog,resolveNpcDefinition}),'Nom enregistré.',()=>refreshEdit(true));
 });
 el('step-form').addEventListener('submit',event=>{
  event.preventDefault();
  const id=el('edit-select').value,kind=el('step-kind').value;
  const q=readWorld().questProgression?.quests.find(q=>q.id===id);
  const input={kind,targetId:el('step-target').value,quantity:el('step-quantity').value,respawn:el('step-respawn').checked,destinationId:el('step-destination').value,failOnDefeat:el('step-defeat').checked,fighterId:el('step-fighter').value,additionalPickupIds:kind==='collect'?additionalPickupIds('step-target'):[],
   consume:kind==='collect'&&!!q?.turnInId&&el('step-consume').checked};
  return advancedAction(world=>appendQuestObjectiveV1(world,id,input,{catalog:displayCatalog,resolveNpcDefinition}),'Étape ajoutée.',()=>el('step-form').reset());
 });
 el('gate-form').addEventListener('submit',event=>{
  event.preventDefault();
  const targetKind=el('gate-kind').value,conditionKind=el('gate-condition').value;
  const input={gateId:gateEditId,targetKind,conditionKind,targetId:el('gate-target').value,conditionTargetId:el('gate-condition-target').value,
   consume:targetKind==='object'&&conditionKind==='hasItem'&&el('gate-consume').checked,
   blockedMessage:el('gate-message').value};
  return advancedAction(world=>appendQuickGateV1(world,input,{catalog:displayCatalog,resolveNpcDefinition}),'Verrou enregistré.',resetGateForm,'gate-status');
 });
 el('gate-cancel').addEventListener('click',()=>{resetGateForm();refreshGate();});
 el('quest-delete').addEventListener('click',()=>{
  const id=el('edit-select').value,name=el('edit-name').value;
  if(!id||!confirmAction('Supprimer la quête « '+name+' » ?'))return;
  return advancedAction(world=>removeQuestV1(world,id),'Quête supprimée.',()=>refreshEdit(true));
 });
 return Object.freeze({refresh});
}
