import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeQuestProgressionV1 as normalize,newQuestProgressionStateV1 as fresh,
 readQuestProgressionStateV1 as read,applyQuestProgressionV1 as apply,
 progressionTargetBlockedV1 as blocked,questStatusV1 as status,
 mintProgressionIdV1,assetQuestItemIdV1,worldPickupAvailableV1} from '../src/world/quest-progression-v1.js';

const item=(targetId,quantity=1)=>({kind:'hasItem',targetId,quantity});
const completed=targetId=>({kind:'questCompleted',targetId});
const opened=targetId=>({kind:'gateOpened',targetId});
const inventory=balance=>({quantityOf:id=>balance[id]??0});
const scenario=()=>normalize({quests:[
 {id:'forge',name:'Le marteau',giverId:'smith',turnInId:'smith',objectives:[
  {id:'talk',kind:'talk',targetId:'miner',label:'Parler au mineur'},
  {id:'ore',kind:'collect',targetId:'ore',quantity:3,label:'Trouver trois minerais'}],
  reward:{items:[{itemId:'hammer',quantity:1}]}},
 {id:'guard',name:'Le gardien',giverId:'mayor',requires:opened('rock'),objectives:[
  {id:'battle',kind:'victory',targetId:'guardian-placement',label:'Vaincre le gardien'}],
  reward:{currency:250}}],
 gates:[
  {id:'rock',targetKind:'object',targetId:'rock-placement',trigger:'interaction',
   requires:{kind:'any',conditions:[item('hammer'),completed('forge')]}},
  {id:'guardian',targetKind:'actor',targetId:'guardian-placement',trigger:'automatic',requires:completed('guard')},
  {id:'mountain',targetKind:'portal',targetId:'north-exit',trigger:'automatic',
   requires:{kind:'all',conditions:[opened('rock'),opened('guardian')]}}]});
test('quest acceptance, sequential objectives, turn-in and combat gate survive reload',()=>{
 const d=scenario();let s=fresh();
 const run=(id,kind,args={},items={})=>{const out=apply(d,s,{id,kind,...args},inventory(items));s=out.state;return out;};
 assert.equal(status(d,s,'guard'),'locked');
 assert.equal(run('a0','accept',{questId:'forge',actorId:'wrong'}).accepted,false);
 assert.equal(run('a1','accept',{questId:'forge',actorId:'smith'}).accepted,true);
 run('c0','collect',{targetId:'ore',quantity:3});
 assert.deepEqual(s.quests[0].progress,[0,0]);
 run('t1','talk',{targetId:'miner'});
 run('c1','collect',{targetId:'ore',quantity:2});
 assert.equal(run('c1','collect',{targetId:'ore',quantity:2}).reason,'duplicate');
 run('c2','collect',{targetId:'ore'});
 assert.equal(status(d,s,'forge'),'ready');
 assert.equal(run('v0','turnIn',{questId:'forge',actorId:'wrong'}).accepted,false);
 assert.deepEqual(run('v1','turnIn',{questId:'forge',actorId:'smith'}).effects,
  [{kind:'reward',questId:'forge',currency:0,items:[{itemId:'hammer',quantity:1}]}]);
 assert.equal(run('v1','turnIn',{questId:'forge',actorId:'smith'}).effects.length,0);
 assert.equal(blocked(d,s,'object','rock-placement'),true);
 run('open','openGate',{gateId:'rock',targetKind:'object',targetId:'rock-placement'});
 assert.equal(blocked(d,s,'object','rock-placement'),false);
 assert.equal(status(d,s,'guard'),'available');
 run('g1','accept',{questId:'guard',actorId:'mayor'});
 assert.equal(run('loss','defeat',{targetId:'guardian-placement'}).accepted,false);
 assert.equal(blocked(d,s,'portal','north-exit'),true);
 assert.equal(run('win','victory',{targetId:'guardian-placement'}).effects[0].currency,250);
 assert.equal(blocked(d,s,'actor','guardian-placement'),false);
 assert.equal(blocked(d,s,'portal','north-exit'),false);
 s=read(d,JSON.parse(JSON.stringify(s)));
 assert.equal(blocked(d,s,'portal','north-exit'),false);
 assert.equal(blocked(d,fresh(),'portal','north-exit'),true);
});
test('item gate fails closed, consumes exactly once and evaluates projected balance',()=>{
 const d=normalize({gates:[
  {id:'door',targetKind:'object',targetId:'door1',trigger:'interaction',requires:item('key'),consume:[{itemId:'key',quantity:1}]},
  {id:'other',targetKind:'portal',targetId:'exit2',trigger:'automatic',requires:{kind:'all',conditions:[opened('door'),item('key')]}}]});
 const s=fresh(),cmd={id:'try',kind:'openGate',gateId:'door',targetKind:'object',targetId:'door1'};
 assert.equal(apply(d,s,cmd,inventory({})).reason,'blocked');
 const out=apply(d,s,cmd,inventory({key:1}));
 assert.deepEqual(out.effects,[{kind:'consume',gateId:'door',items:[{itemId:'key',quantity:1}]}]);
 assert.equal(blocked(d,out.state,'portal','exit2'),true);
 assert.equal(apply(d,out.state,cmd,inventory({key:0})).effects.length,0);
 assert.equal(blocked(d,s,'object','door1'),true);
});
test('reward can unlock an automatic gate in same atomic transaction',()=>{
 const d=normalize({quests:[{id:'q',name:'Q',giverId:'a',objectives:[{id:'o',kind:'talk',targetId:'b',label:'Talk'}],reward:{items:[{itemId:'key',quantity:1}]}}],
  gates:[{id:'g',targetKind:'portal',targetId:'p',trigger:'automatic',requires:item('key')}]});
 const s=apply(d,fresh(),{id:'a',kind:'accept',questId:'q',actorId:'a'},inventory({})).state;
 const out=apply(d,s,{id:'b',kind:'talk',targetId:'b'},inventory({}));
 assert.equal(blocked(d,out.state,'portal','p'),false);
 assert.equal(out.effects[0].items[0].itemId,'key');
});
test('invalid references, cyclic dependencies and corrupt saves are rejected',()=>{
 const gate=(id,requires)=>({id,targetKind:'portal',targetId:id,trigger:'automatic',requires});
 assert.throws(()=>normalize({gates:[gate('one',opened('unknown'))]}),/Unknown gate/);
 assert.throws(()=>normalize({gates:[gate('one',opened('two')),gate('two',opened('one'))]}),/Cyclic/);
 assert.throws(()=>normalize({gates:[gate('one',item('key',0))]}),/quantity/);
 assert.throws(()=>read(scenario(),{schema:fresh().schema}),/save/);
 assert.throws(()=>read(scenario(),{...fresh(),openedGateIds:['missing']}),/Unknown opened/);
 assert.match(mintProgressionIdV1({randomUUID:()=> 'e3b0c442-98fc-4c14-9afb-123456789abc'}),/^progression\./);
});

test('guardian victory opens passage without requiring a quest',()=>{
 const d=normalize({gates:[
  {id:'guardian',targetKind:'actor',targetId:'guardian1',trigger:'automatic',
   requires:{kind:'eventOccurred',eventKind:'victory',targetId:'guardian1'}},
  {id:'exit',targetKind:'portal',targetId:'north',trigger:'automatic',requires:opened('guardian')}]});
 const s=fresh();
 assert.equal(apply(d,s,{id:'wrong',kind:'victory',targetId:'other'}).state.facts.length,0);
 assert.equal(apply(d,s,{id:'loss',kind:'defeat',targetId:'guardian1'}).accepted,false);
 const out=apply(d,s,{id:'win',kind:'victory',targetId:'guardian1'});
 assert.equal(blocked(d,out.state,'actor','guardian1'),false);
 assert.equal(blocked(d,read(d,JSON.parse(JSON.stringify(out.state))),'portal','north'),false);
});

test('three placed flowers share one inventory identity; hand-in consumes actual stock once',()=>{
 const flower=assetQuestItemIdV1('flower.blue');
 const d=normalize({quests:[{id:'flowers',name:'Fleurs bleues',giverId:'npc',turnInId:'npc',
  objectives:[{id:'o',kind:'collect',targetId:flower,quantity:3,label:'Ramasser trois fleurs'}],
  turnInItems:[{itemId:flower,quantity:3}],reward:{currency:25}}],
  pickups:['a','b','c'].map(placementId=>({areaId:'forest',placementId,objectDefinitionId:'flower.blue'}))});
 let s=apply(d,fresh(),{id:'accept',kind:'accept',questId:'flowers',actorId:'npc'}).state;
 for(const [index,placementId] of ['a','b','c'].entries()){
  const cmd={id:'pick'+index,kind:'pickup',areaId:'forest',placementId,now:100};
  const out=apply(d,s,cmd,inventory({[flower]:index}));
  assert.deepEqual(out.effects[0].items,[{itemId:flower,quantity:1}]);
  s=out.state;
  assert.equal(worldPickupAvailableV1(d,s,'forest',placementId,200),false);
  assert.equal(apply(d,s,{...cmd,id:'other'+index}).accepted,false);
 }
 s=read(d,JSON.parse(JSON.stringify(s)));
 assert.equal(status(d,s,'flowers'),'ready');
 const cmd={id:'give',kind:'turnIn',questId:'flowers',actorId:'npc'};
 assert.equal(apply(d,s,cmd,inventory({[flower]:2})).reason,'missing-items');
 const out=apply(d,s,cmd,inventory({[flower]:3}));
 assert.deepEqual(out.effects,[{kind:'consume',questId:'flowers',items:[{itemId:flower,quantity:3}]},
  {kind:'reward',questId:'flowers',currency:25,items:[]}]);
 assert.equal(apply(d,out.state,cmd).effects.length,0);
 assert.equal(worldPickupAvailableV1(d,fresh(),'forest','a',100),true);
});
test('respawn is per placement and per save; delay and actual area departure are distinct',()=>{
 const d=normalize({pickups:[
  {areaId:'a',placementId:'flower',objectDefinitionId:'flower.blue',respawn:'delay',delaySeconds:5},
  {areaId:'b',placementId:'flower',objectDefinitionId:'flower.blue',respawn:'areaChange'},
  {areaId:'b',placementId:'rare',objectDefinitionId:'flower.blue'}]});
 let s=fresh();
 for(const [areaId,placementId] of [['a','flower'],['b','flower'],['b','rare']]){
  s=apply(d,s,{id:areaId+placementId,kind:'pickup',areaId,placementId,now:1000}).state;
 }
 assert.equal(worldPickupAvailableV1(d,s,'a','flower',5999),false);
 assert.equal(worldPickupAvailableV1(d,s,'a','flower',6000),true);
 assert.equal(worldPickupAvailableV1(d,s,'b','flower',99999),false);
 assert.equal(apply(d,s,{id:'same',kind:'areaChanged',fromAreaId:'b',toAreaId:'b'}).accepted,false);
 s=apply(d,s,{id:'leave',kind:'areaChanged',fromAreaId:'b',toAreaId:'a'}).state;
 assert.equal(worldPickupAvailableV1(d,s,'b','flower',2000),true);
 assert.equal(worldPickupAvailableV1(d,s,'b','rare',99999),false);
 assert.equal(worldPickupAvailableV1(d,s,'a','flower',2000),false);
 assert.equal(apply(d,s,{id:'bflower',kind:'pickup',areaId:'b',placementId:'flower',now:2000}).reason,'duplicate');
 assert.equal(apply(d,s,{id:'new',kind:'pickup',areaId:'b',placementId:'flower',now:2000}).accepted,true);
});

test('native WorldDocument retains pickup settings and scenario rules without duplicate pickup definitions',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1}=await import('../src/world/world-quest-progression-v1.js');
 const {nearestSculptObjectInteractionV1,objectInteractionPreviewV1}=await import('../src/play/sculpt-object-interaction-runtime-v1.js');
 const raw={id:'world',areas:[{id:'forest',width:1000,height:1000,objects:[
  {id:'flower1',objectDefinitionId:'flower.blue',transform:{x:50,y:50},
   overrides:{interaction:{enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true,quantity:1,respawn:'never'}}},
  {id:'flower2',objectDefinitionId:'flower.blue',transform:{x:60,y:50},
   overrides:{interaction:{enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:false,quantity:1,respawn:'delay',delaySeconds:20}}}
 ]}],questProgression:{quests:[],gates:[]}};
 const world=normalizeWorldDocument(raw);
 const restored=normalizeWorldDocument(JSON.parse(JSON.stringify(world)));
 assert.deepEqual(restored,world);
 assert.equal(Object.hasOwn(restored.questProgression,'pickups'),false);
 const d=compileWorldQuestProgressionV1(restored);
 assert.equal(d.pickups.length,2);
 assert.equal(d.pickups[0].itemId,d.pickups[1].itemId);
 assert.equal(d.pickups[1].delaySeconds,20);
 const objects=restored.areas[0].objects;
 // The legacy handler must not grant a fake success or consume these objects.
 assert.equal(nearestSculptObjectInteractionV1(objects,{x:50,y:50},{areaId:'forest',sampleLevel:()=>0}),null);
 const consumed=new Set();
 assert.equal(objectInteractionPreviewV1(objects[0],{areaId:'forest',consumed}),null);
 assert.equal(consumed.size,0);
 assert.equal(Object.hasOwn(normalizeWorldDocument({id:'old'}),'questProgression'),false);
 assert.throws(()=>normalizeWorldDocument({...raw,questProgression:{pickups:[]}}),/placements/);
});

test('pickup editor uses existing placement commit and restores each placement independently',async()=>{
 const {createSculptObjectInteractionControlsV1}=await import('../src/ui/sculpt-object-interaction-controls-v1.js');
 class Field{
  constructor(){this.value='';this.checked=false;this.hidden=false;this.listeners={};this.children=[];}
  addEventListener(type,fn){this.listeners[type]=fn;}
  replaceChildren(...children){this.children=children;}
  fire(type){this.listeners[type]?.();}
 }
 const fields=new Map();
 const get=id=>{if(!fields.has(id))fields.set(id,new Field());return fields.get(id);};
 const el=k=>get('object-interaction-'+k);
 let current={id:'a',overrides:{}},scope='forest',commits=0,catalogRequests=0;
 const priorOption=globalThis.Option;
 globalThis.Option=class{constructor(label,value){this.label=label;this.value=value;}};
 try{
  const controls=createSculptObjectInteractionControlsV1({get,selected:()=>current,scope:()=>scope,
   commit:interaction=>{commits++;current.overrides.interaction=interaction;},choices:()=>[],requestCatalog:()=>{catalogRequests++;}});
  controls.sync(current);
  el('enabled').checked=true;el('enabled').fire('change');
  el('action').value='pickup';el('action').fire('change');
  assert.equal(el('label').value,'Ramasser');
  assert.equal(el('pickup').hidden,false);assert.equal(el('rewards').hidden,true);
  assert.equal(el('once-row').hidden,true);assert.equal(el('delay-row').hidden,true);
  el('respawn').value='delay';el('respawn').fire('change');
  assert.equal(el('delay-row').hidden,false);
  el('pickup-quantity').value='3';el('delay').value='90';el('save').fire('click');
  assert.equal(commits,1);assert.equal(current.overrides.interaction.quantity,3);
  assert.equal(current.overrides.interaction.delaySeconds,90);
  assert.equal(current.overrides.interaction.once,false);assert.equal(catalogRequests,0);
  const a=current;current={id:'a',overrides:{}};scope='mountain';controls.sync(current);
  assert.equal(el('action').value,'message');assert.equal(el('pickup').hidden,true);
  current=a;scope='forest';controls.sync(current);
  assert.equal(el('action').value,'pickup');assert.equal(el('delay').value,'90');
  el('respawn').value='never';el('respawn').fire('change');el('save').fire('click');
  assert.equal(current.overrides.interaction.once,true);
  assert.equal(Object.hasOwn(current.overrides.interaction,'delaySeconds'),false);
  el('pickup-quantity').value='0';el('save').fire('click');
  assert.equal(commits,2);assert.match(el('status').textContent,/invalide/);
 }finally{if(priorOption===undefined)delete globalThis.Option;else globalThis.Option=priorOption;}
});
