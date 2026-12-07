import {quickQuestChoicesV1,quickQuestTargetsV1,appendQuickQuestV1} from './world-quick-quest-v1.js';

export function mountWorldQuickQuestV1({root,readWorld,apply,catalog}){
 const el=id=>root.querySelector('[data-quest="'+id+'"]');
 const fill=(select,choices,placeholder,optional=false)=>{
  const prior=select.value;
  select.replaceChildren(new Option(placeholder,''),...choices.map(x=>new Option(x.label,x.id)));
  if(choices.some(x=>x.id===prior)||optional&&prior==='')select.value=prior;
 };
 let worldId=null,choices=null,busy=false;
 const feedback=message=>{el('status').textContent=message;};
 function refreshTargets(){
  if(!choices)return;
  const kind=el('kind').value,collect=kind==='collect';
  fill(el('target'),quickQuestTargetsV1(choices,kind),'Choisir un objectif');
  el('quantity-row').hidden=!collect;el('quantity').disabled=!collect;
  el('consume-row').hidden=!collect||!el('return').checked;
  el('submit').disabled=busy||!choices.npcs.length||!quickQuestTargetsV1(choices,kind).length;
 }
 function refresh(){
  if(!root.open)return;
  try{
  const world=readWorld();
  if(worldId!==world.id){worldId=world.id;el('form').reset();feedback('');}
  choices=quickQuestChoicesV1(world,catalog);
  fill(el('giver'),choices.npcs,'Choisir un PNJ');
  fill(el('previous'),choices.quests,'Aucune',true);
  refreshTargets();
  el('list').replaceChildren();
  for(const q of world.questProgression?.quests??[]){
   const row=document.createElement('li');
   const title=document.createElement('strong');title.textContent=q.name;
   const note=document.createElement('small');note.textContent=' — '+q.objectives.map(o=>o.label).join(' → ');
   row.append(title,note);el('list').append(row);
  }
  el('empty').hidden=choices.quests.length>0;
  if(!choices.npcs.length)feedback('Place d’abord un PNJ sur une carte.');
  }catch(error){choices=null;el('submit').disabled=true;feedback('Configuration indisponible : '+error.message);}
 }
 root.addEventListener('toggle',refresh);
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
   const next=appendQuickQuestV1(readWorld(),input,{catalog});
   const ok=await apply(()=>next,'Quête créée et sauvegardée.');
   if(ok){el('form').reset();feedback('Quête enregistrée.');}
   else{
    if(readWorld()===next)el('form').reset();
    feedback('Enregistrement non confirmé. Vérifie la liste et exporte ton monde si nécessaire.');
   }
  }catch(error){feedback(error.message);}
  finally{busy=false;refresh();}
 });
 return Object.freeze({refresh});
}
