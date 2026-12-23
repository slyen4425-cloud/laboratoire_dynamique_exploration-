// Authoring of the player answers of one NPC. The caller owns persistence; this
// control only edits a draft and hands back a normalized, valid list.
import {normalizeNpcChoicesV1,NPC_CHOICE_LIMIT_V1,NPC_CHOICE_DEPTH_V1,
 NPC_CHOICE_GIFT_ITEM_LIMIT_V1} from '../actors/map-actor-npc-settings-v1.js';

const ACTIONS=[['','Rien (dialogue seulement)'],['quest','Lancer une quête'],['battle','Combat contre une créature'],
 ['duel','Duel avec l’équipe de ce PNJ'],['gift','Donner un objet ou des pièces']];
const copy=value=>JSON.parse(JSON.stringify(value??[]));
const mintGiftId=()=>'g'+globalThis.crypto.randomUUID().replace(/-/g,'').slice(0,16);

export function mountNpcDialogueChoicesEditorV1(host,{getContext,onChange}){
 if(!host)return null;
 const document=host.ownerDocument;
 let draft=[],saved='[]',error='';
 const el=(tag,text,props={})=>{const node=Object.assign(document.createElement(tag),props);if(text)node.textContent=text;return node;};
 const button=(text,onClick,disabled=false)=>{const b=el('button',text,{type:'button',disabled});b.addEventListener('click',onClick);return b;};
 const field=(text,control)=>{const label=el('label',text+' ');label.append(control);return label;};
 const select=(options,value,onPick)=>{
  const node=el('select');
  for(const [id,name,disabled] of options)node.append(Object.assign(el('option',name),{value:id,disabled:!!disabled}));
  if(value&&!options.some(o=>o[0]===value))node.append(Object.assign(el('option','Référence conservée (indisponible ici)'),{value}));
  node.value=value??'';
  node.addEventListener('change',()=>onPick(node.value));
  return node;
 };
 const number=(value,min,max,onValue)=>{
  const input=el('input','',{type:'number',min:String(min),max:String(max),step:'1',value:String(value)});
  input.addEventListener('change',()=>onValue(Number(input.value)));
  return input;
 };
 function commit(){
  let value;
  try{value=normalizeNpcChoicesV1(draft);error='';}
  catch(e){error='Réponses non enregistrées : '+e.message;render();return;}
  saved=JSON.stringify(value);
  onChange(value);render();
 }
 function defaultAction(kind,context){
  if(kind==='quest')return context.quests[0]?{kind,questId:context.quests[0].id}:null;
  if(kind==='battle')return context.creatures[0]?{kind,creatureId:context.creatures[0].id,level:5}:null;
  if(kind==='duel')return {kind};
  if(kind==='gift')return {kind,giftId:mintGiftId(),items:[],currency:10};
  return null;
 }
 function actionFields(choice,context,box){
  const action=choice.action;
  if(action?.kind==='quest')box.append(field('Quête',select(context.quests.map(q=>[q.id,q.name]),action.questId,
   id=>{action.questId=id;commit();})));
  if(action?.kind==='battle'){
   box.append(field('Créature',select(context.creatures.map(c=>[c.id,c.name]),action.creatureId,
    id=>{action.creatureId=id;commit();})),field('Niveau',number(action.level,1,9999,n=>{action.level=n;commit();})));
  }
  if(action?.kind!=='gift')return;
  box.append(field('Pièces',number(action.currency,0,100000000,n=>{action.currency=n;commit();})));
  action.items.forEach((item,index)=>{
   const row=el('div','',{className:'npc-choice-row'});
   const name=context.items.find(i=>i.id===item.itemId)?.name??item.label??'Objet';
   row.append(el('span',name),number(item.quantity,1,9999,n=>{item.quantity=n;commit();}),
    button('✕',()=>{action.items.splice(index,1);commit();}));
   box.append(row);
  });
  const free=context.items.filter(i=>!action.items.some(x=>x.itemId===i.id));
  if(free.length)box.append(field('Ajouter un objet',select([['','Choisir un objet publié…'],...free.map(i=>[i.id,i.name])],'',id=>{
   const item=free.find(i=>i.id===id);
   if(!item||action.items.length>=NPC_CHOICE_GIFT_ITEM_LIMIT_V1)return;
   action.items.push({itemId:item.id,quantity:1,label:item.name});commit();
  })));
  else if(!context.items.length&&context.requestItems)box.append(button('Charger les objets officiels',context.requestItems));
  box.append(el('small','Le cadeau n’est donné qu’une fois par partie.'));
 }
 function list(choices,depth,context){
  const root=el('div','',{className:'npc-choice-list'});
  choices.forEach((choice,index)=>{
   const box=el('fieldset','',{className:'npc-choice'});
   box.append(el('legend',(depth>1?'Réponse suivante ':'Réponse ')+(index+1)));
   const label=el('input','',{type:'text',maxLength:80,value:choice.label});
   label.addEventListener('change',()=>{choice.label=label.value;commit();});
   const reply=el('textarea','',{rows:2,maxLength:600,value:choice.reply??''});
   reply.addEventListener('change',()=>{choice.reply=reply.value;commit();});
   const available={quest:context.canQuest&&context.quests.length,battle:context.canBattle&&context.creatures.length,
    duel:context.canDuel,gift:context.canGift};
   const options=ACTIONS.filter(([id])=>!id||available[id]||choice.action?.kind===id);
   box.append(field('Le joueur répond',label),field('Le PNJ dit ensuite (facultatif)',reply),
    field('Effet',select(options,choice.action?.kind??'',kind=>{
     const action=defaultAction(kind,context);
     if(action)choice.action=action;else delete choice.action;
     if(kind==='battle'||kind==='duel')delete choice.choices;
     commit();
    })));
   actionFields(choice,context,box);
   const fights=choice.action?.kind==='battle'||choice.action?.kind==='duel';
   if(choice.choices?.length)box.append(list(choice.choices,depth+1,context));
   const tools=el('div','',{className:'npc-choice-row'});
   if(!fights&&depth<NPC_CHOICE_DEPTH_V1)tools.append(button('＋ Suite à choix',()=>{
    (choice.choices??=[]).push({label:'Réponse '+((choice.choices?.length??0)+1)});commit();
   },(choice.choices?.length??0)>=NPC_CHOICE_LIMIT_V1));
   tools.append(button('Retirer cette réponse',()=>{choices.splice(index,1);commit();}));
   box.append(tools);
   root.append(box);
  });
  return root;
 }
 function render(){
  const context={quests:[],items:[],creatures:[],...getContext()};
  host.replaceChildren(el('strong','🗨 Réponses du joueur'),
   el('small','Proposées à la fin du dialogue. Sans réponse, le dialogue reste comme avant.'));
  if(!context.enabled)return;
  host.append(list(draft,1,context),button('＋ Ajouter une réponse',()=>{
   draft.push({label:'Réponse '+(draft.length+1)});commit();
  },draft.length>=NPC_CHOICE_LIMIT_V1));
  if(error)host.append(el('small',error,{role:'alert'}));
 }
 return Object.freeze({
  set(choices){
   const next=JSON.stringify(choices??[]);
   if(next!==saved){draft=copy(choices);saved=next;error='';}
   render();
  },
  reset(choices){draft=copy(choices);saved=JSON.stringify(choices??[]);error='';render();},
  value:()=>JSON.parse(saved),
  refresh:render
 });
}
