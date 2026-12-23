import {normalizeWorldObjectInteractionV1} from '../world/world-object-interaction-v1.js';
// Form state belongs to the selected placement only. Saving uses the existing
// objectCommit/undo path; opening a form never changes the WorldDocument.
export function createSculptObjectInteractionControlsV1({get,selected,commit,choices,requestCatalog,requirements=()=>[],canBeDestructible=()=>null,scope=()=>null}){
 const details=get('object-interaction-details');if(!details)return null;
 const el=k=>get('object-interaction-'+k);
 let owner=null,items=[];
 const status=text=>{el('status').textContent=text;};
 function refreshItems(){
  const catalog=choices(),picker=el('item'),old=picker.value;
  picker.replaceChildren(new Option('Choisir un objet publié…',''),...catalog.map(x=>new Option(x.name,x.id)));
  if(catalog.some(x=>x.id===old))picker.value=old;
  el('add').disabled=!catalog.length;
  el('items').replaceChildren();
  for(const item of items){
   const row=document.createElement('div'),label=document.createElement('span'),remove=document.createElement('button');
   label.textContent=(catalog.find(x=>x.id===item.itemId)?.name??'Objet indisponible — référence conservée')+' × '+item.quantity;
   remove.type='button';remove.textContent='✕';remove.setAttribute('aria-label','Retirer cet objet');
   remove.onclick=()=>{items=items.filter(x=>x.itemId!==item.itemId);refreshItems();};row.append(label,remove);el('items').append(row);
  }
 }
 let requirement=null;
 function refreshRequirements(){
  if(el('action').value!=='destroy')return;
  const kind=el('need-kind').value,picker=el('need'),kept=requirement?.kind===kind?requirement:null;
  const rows=[...requirements(kind)];
  if(kept&&!rows.some(x=>x.id===kept.id))rows.unshift(kept);
  const old=picker.value||kept?.id;
  picker.replaceChildren(new Option(rows.length?'Choisir…':kind==='item'?'Aucun objet récupérable dans ce monde':'Chargement des compétences…',''),...rows.map(x=>new Option(x.name,x.id)));
  if(rows.some(x=>x.id===old))picker.value=old;
  el('consume-row').hidden=kind!=='item';
  el('need-help').textContent=kind==='item'?'Pour ajouter un objet à la liste : pose-le, puis choisis « Récupérer cet objet ».':'Une créature de l’équipe doit connaître cette compétence.';
 }
 function visibility(){
  el('fields').hidden=!el('enabled').checked;
  const reward=el('action').value==='reward';el('rewards').hidden=!reward;
  const rest=el('action').value==='rest';
  const pickup=el('action').value==='pickup';
  el('pickup').hidden=!pickup;
  el('delay-row').hidden=!pickup||el('respawn').value!=='delay';
  const destroy=el('action').value==='destroy';
  el('destroy').hidden=!destroy;
  el('once-row').hidden=pickup||destroy;
  el('once').disabled=reward||rest||pickup||destroy;if(reward||destroy)el('once').checked=true;else if(rest)el('once').checked=false;else if(pickup)el('once').checked=el('respawn').value==='never';
 }
 function sync(object){
  details.hidden=!object;
  if(!object){owner=null;details.open=false;return;}
  const next=object.overrides?.interaction??null;
  if(owner?.id===object.id&&owner.scope===scope()&&JSON.stringify(owner.interaction)===JSON.stringify(next))return;
  owner={id:object.id,scope:scope(),interaction:next};
  el('enabled').checked=!!next;el('action').value=next?.action??'message';
  el('label').value=next?.label??'Fouiller';el('message').value=next?.message??'Tu as fouillé cet objet.';
  el('radius').value=String(next?.radius??70);el('once').checked=next?.once??true;
  el('pickup-quantity').value=String(next?.quantity??1);
  el('respawn').value=next?.respawn??'never';el('delay').value=String(next?.delaySeconds??60);
  el('currency').value=String(next?.currency??0);items=(next?.items??[]).map(x=>({...x}));
  requirement=next?.requirement??null;el('need-kind').value=requirement?.kind??'item';el('need').value='';
  el('consume').checked=next?.consume??false;el('blocked').value=next?.blockedMessage??'';
  el('summary').textContent=next?next.label:'Inactive';status('');visibility();refreshItems();refreshRequirements();
 }
 el('enabled').addEventListener('change',visibility);
 el('respawn').addEventListener('change',visibility);
 el('action').addEventListener('change',()=>{
  const rest=el('action').value==='rest';
  if(rest){el('label').value='Se reposer';el('message').value='Ton équipe a récupéré tous ses PV, y compris les créatures KO.';}
  if(el('action').value==='pickup'){
   el('label').value='Ramasser';el('message').value='Objet récupéré.';
  }
  if(el('action').value==='destroy'){el('label').value='Détruire';el('message').value='Obstacle détruit.';}
  refreshRequirements();
  visibility();if(el('action').value==='reward')requestCatalog();
 });
 el('need-kind').addEventListener('change',()=>{el('need').value='';refreshRequirements();});
 el('catalog').addEventListener('click',requestCatalog);
 el('add').addEventListener('click',()=>{
  const id=el('item').value,n=Number(el('quantity').value);
  if(!choices().some(x=>x.id===id)||!Number.isSafeInteger(n)||n<1||n>999)return status('Choisis un objet officiel et une quantité valide.');
  const prior=items.find(x=>x.itemId===id),quantity=(prior?.quantity??0)+n;
  if(quantity>999||(!prior&&items.length>=16))return status('Limite de récompense atteinte.');
  items=[...items.filter(x=>x.itemId!==id),{itemId:id,quantity}];refreshItems();
 });
 el('save').addEventListener('click',()=>{
  if(!owner||selected()?.id!==owner.id||owner.scope!==scope())return status('Sélection modifiée : recommence le réglage.');
  const destroy=el('enabled').checked&&el('action').value==='destroy';
  const refusal=destroy?canBeDestructible(selected()):null;
  if(refusal)return status(refusal);
  const kind=el('need-kind').value,needId=el('need').value;
  const need=destroy?requirements(kind).find(x=>x.id===needId)??(requirement?.id===needId?requirement:null):null;
  try{
   const interaction=normalizeWorldObjectInteractionV1(el('enabled').checked?{enabled:true,action:el('action').value,label:el('label').value,message:el('message').value,radius:Number(el('radius').value),once:el('once').checked,currency:Number(el('currency').value),items,
    ...(el('action').value==='pickup'?{quantity:Number(el('pickup-quantity').value),respawn:el('respawn').value,delaySeconds:Number(el('delay').value)}:{}),
    ...(destroy?{requirement:need&&{kind,id:need.id,name:need.name},consume:el('consume').checked,blockedMessage:el('blocked').value}:{})}:null);
   commit(interaction);
   if(JSON.stringify(selected()?.overrides?.interaction??null)!==JSON.stringify(interaction))return status('Modification refusée par le moteur.');
   status('Interaction enregistrée sur cet objet. Annuler disponible.');
  }catch(error){status(error.message);}
 });
 return Object.freeze({sync,refreshItems,refreshRequirements,catalogStatus:status});
}
