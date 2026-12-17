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

test('native area projection removes only the correct obstacle and guardian, preserves world and portal geometry',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1:placed,projectWorldQuestAreaV1}=await import('../src/world/world-quest-progression-v1.js');
 const {resolveWorldAreaObjects}=await import('../src/world/world-area-model.js');
 const {worldObjectObstacleRect}=await import('../src/world/world-object-model.js');
 const {resolveWorldQuestPortalIntentV1}=await import('../src/play/world-quest-progression-runtime-v1.js');
 const rock=placed('object','forest','rock'),guardian=placed('actor','forest','guard');
 const area=id=>({id,width:1000,height:1000,spawns:[{id:'arrival',x:200,y:300}],
  objects:[{id:'rock',objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:{x:50,y:50}}],
  actors:[{id:'guard',actorDefinitionId:'npc.example',x:80,y:80}]});
 const world=normalizeWorldDocument({id:'story',areas:[area('forest'),area('mountain')],
  portals:[{id:'exit',sourceAreaId:'forest',targetAreaId:'mountain',targetSpawnId:'arrival',trigger:{kind:'point',x:500,y:500,radius:20}}],
  questProgression:{gates:[
   {id:'rockgate',targetKind:'object',targetId:rock,trigger:'interaction',requires:item('hammer')},
   {id:'guardgate',targetKind:'actor',targetId:guardian,trigger:'automatic',requires:{kind:'eventOccurred',eventKind:'victory',targetId:guardian}},
   {id:'exitgate',targetKind:'portal',targetId:'exit',trigger:'automatic',requires:{kind:'all',conditions:[opened('rockgate'),opened('guardgate')]}}
  ]}});
 const d=compileWorldQuestProgressionV1(world),initial=fresh(),nav={currentAreaId:'forest',x:500,y:500};
 const original=JSON.stringify(world);
 const collisionRects=area=>resolveWorldAreaObjects(area).map(worldObjectObstacleRect).filter(Boolean);
 assert.equal(collisionRects(projectWorldQuestAreaV1(world,d,initial,'forest',100)).length,1);
 assert.equal(resolveWorldQuestPortalIntentV1({world,definition:d,committedState:initial,navigation:nav,portalId:'exit'}),null);
 const s=apply(d,initial,{id:'hammer-use',kind:'openGate',gateId:'rockgate',targetKind:'object',targetId:rock},inventory({hammer:1})).state;
 assert.equal(collisionRects(projectWorldQuestAreaV1(world,d,s,'forest',100)).length,0);
 assert.equal(collisionRects(projectWorldQuestAreaV1(world,d,s,'mountain',100)).length,1);
 assert.equal(projectWorldQuestAreaV1(world,d,s,'forest',100).actors.length,1);
 const wrong=apply(d,s,{id:'wrong-win',kind:'victory',targetId:placed('actor','mountain','guard')}).state;
 assert.equal(resolveWorldQuestPortalIntentV1({world,definition:d,committedState:wrong,navigation:nav,portalId:'exit'}),null);
 const done=apply(d,wrong,{id:'win',kind:'victory',targetId:guardian}).state;
 assert.equal(projectWorldQuestAreaV1(world,d,done,'forest',100).actors.length,0);
 assert.equal(projectWorldQuestAreaV1(world,d,done,'mountain',100).actors.length,1);
 assert.deepEqual(resolveWorldQuestPortalIntentV1({world,definition:d,committedState:done,navigation:nav,portalId:'exit'}),
  {currentAreaId:'mountain',x:200,y:300,viaPortalId:'exit'});
 assert.equal(JSON.stringify(world),original);
 assert.throws(()=>compileWorldQuestProgressionV1({...world,questProgression:{gates:[
  {id:'missing',targetKind:'object',targetId:placed('object','mountain','missing'),trigger:'automatic',requires:item('hammer')}]}}),/Unknown object/);
 assert.notEqual(placed('object','a:b','c'),placed('object','a','b:c'));
});
test('pickup adapter uses native proximity, altitude and committed state, not a local fake inventory',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1,projectWorldQuestAreaV1}=await import('../src/world/world-quest-progression-v1.js');
 const {proposeWorldPickupV1}=await import('../src/play/world-quest-progression-runtime-v1.js');
 const world=normalizeWorldDocument({id:'flowers',areas:[{id:'forest',width:1000,height:1000,objects:[
  {id:'flower',objectDefinitionId:'flower.blue',transform:{x:100,y:100},overrides:{interaction:{
   enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true,quantity:1,respawn:'never'}}}
 ]}]});
 const definition=compileWorldQuestProgressionV1(world),committedState=fresh(),base={world,definition,committedState,
  navigation:{currentAreaId:'forest',x:110,y:100},placementId:'flower',eventId:'pickup-1',now:100,sampleLevel:()=>0,inventory:inventory({})};
 assert.equal(proposeWorldPickupV1({...base,navigation:{...base.navigation,x:500}}).reason,'too-far');
 assert.equal(proposeWorldPickupV1({...base,sampleLevel:x=>x>105?1:0}).reason,'too-far');
 assert.equal(proposeWorldPickupV1({...base,placementId:'fake'}).reason,'unavailable');
 const proposal=proposeWorldPickupV1(base);
 assert.equal(proposal.accepted,true);
 assert.deepEqual(proposal.effects[0].items,[{itemId:'asset:flower.blue',quantity:1}]);
 // Before the host commits, the flower remains available and visible.
 assert.equal(projectWorldQuestAreaV1(world,definition,committedState,'forest',100).objects.length,1);
 assert.equal(projectWorldQuestAreaV1(world,definition,proposal.state,'forest',100).objects.length,0);
 assert.equal(proposeWorldPickupV1({...base,committedState:proposal.state}).reason,'duplicate');
 assert.equal(proposeWorldPickupV1({...base,committedState:proposal.state,eventId:'retry-new'}).reason,'unavailable');
});

test('World Builder rejects dangling scenario targets instead of exporting a broken quest world',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {validateWorldBuilderDraft}=await import('../src/builder/world-builder-draft.js');
 const draft=normalizeWorldDocument({id:'broken',areas:[{id:'forest',width:1000,height:1000,spawns:[{id:'start',x:200,y:200}]}],
  questProgression:{gates:[{id:'gate',targetKind:'object',targetId:placed('object','forest','deleted'),trigger:'automatic',requires:item('key')}]}});
 const checked=validateWorldBuilderDraft(draft);
 assert.equal(checked.valid,false);
 assert.ok(checked.errors.some(e=>e.startsWith('quest-progression-invalid:Unknown object')));
});

test('host transaction keeps failed saves invisible, prevents concurrent actions and verifies actual commit',async()=>{
 const {createQuestProgressionTransactionV1}=await import('../src/play/quest-progression-transaction-v1.js');
 const definition=normalize({quests:[{id:'q',name:'Une fleur',giverId:'npc',objectives:[{id:'o',kind:'collect',targetId:'asset:flower.blue',label:'Ramasser',quantity:1}]}],
 pickups:[{areaId:'forest',placementId:'flower',objectDefinitionId:'flower.blue'}]});
 const world={id:'world',areas:[{id:'forest',actors:[],objects:[{id:'flower',objectDefinitionId:'flower.blue',transform:{x:10,y:10},
 overrides:{interaction:{enabled:true,action:'pickup',radius:30,once:true}}}]}]};
 let state=apply(definition,fresh(),{id:'start',kind:'accept',questId:'q',actorId:'npc'}).state;
 let revision='1',balance=0,mode='fail',release;
 const readCommitted=()=>({sessionId:'save1',worldId:'world',revision,state,
  navigation:{currentAreaId:'forest',x:10,y:10},inventory:inventory({'asset:flower.blue':balance})});
 const tx=createQuestProgressionTransactionV1({world,definition,sessionId:'save1',readCommitted,
  commit:async request=>{
   assert.equal(request.expectedRevision,revision);
   if(mode==='fail')return {committed:false,reason:'save-failed'};
   if(mode==='false-ack')return {committed:true};
   await new Promise(resolve=>{release=resolve;});
   state=request.state;balance+=request.effects[0].items[0].quantity;revision='2';
   return {committed:true};
  }});
 const cmd={placementId:'flower',eventId:'pick',now:100,sampleLevel:()=>0};
 assert.equal((await tx.pickup(cmd)).reason,'save-failed');
 assert.equal(tx.read().collectedPickups.length,0);assert.equal(balance,0);
 mode='false-ack';assert.equal((await tx.pickup(cmd)).reason,'unconfirmed-commit');
 assert.equal(tx.read().collectedPickups.length,0);
 mode='ok';const pending=tx.pickup(cmd);
 assert.equal((await tx.pickup(cmd)).reason,'pending');release();
 assert.equal((await pending).ok,true);assert.equal(balance,1);
 assert.equal(tx.read().quests[0].status,'completed');
 assert.equal((await tx.pickup(cmd)).reason,'duplicate');assert.equal(balance,1);
});
test('journal hides unavailable quests and NPC offers reflect real inventory at turn-in',async()=>{
 const {questJournalV1,questActorOffersV1}=await import('../src/world/quest-journal-v1.js');
 const definition=normalize({quests:[
 {id:'q',name:'Fleurs bleues',giverId:'npc',turnInId:'npc',objectives:[{id:'o',kind:'collect',targetId:'flower',label:'Ramasser les fleurs',quantity:2}],turnInItems:[{itemId:'flower',quantity:2}]},
 {id:'next',name:'La montagne',giverId:'npc',requires:completed('q'),objectives:[{id:'o',kind:'visit',targetId:'mountain',label:'Explorer'}]}]});
 let s=fresh();
 assert.deepEqual(questJournalV1(definition,s),{current:[],completed:[]});
 assert.deepEqual(questActorOffersV1(definition,s,'npc').map(x=>x.action),['accept']);
 s=apply(definition,s,{id:'accept',kind:'accept',questId:'q',actorId:'npc'}).state;
 s=apply(definition,s,{id:'one',kind:'collect',targetId:'flower'}).state;
 assert.equal(questJournalV1(definition,s).current[0].currentObjective.current,1);
 assert.equal(questActorOffersV1(definition,s,'npc')[0].action,'remind');
 s=apply(definition,s,{id:'two',kind:'collect',targetId:'flower'}).state;
 assert.equal(questActorOffersV1(definition,s,'npc',inventory({flower:1}))[0].canTurnIn,false);
 assert.equal(questActorOffersV1(definition,s,'npc',inventory({flower:2}))[0].canTurnIn,true);
 s=apply(definition,s,{id:'return',kind:'turnIn',questId:'q',actorId:'npc'},inventory({flower:2})).state;
 assert.equal(questJournalV1(definition,s).completed.length,1);
 assert.equal(questJournalV1(definition,s).current.length,0);
 assert.equal(questActorOffersV1(definition,s,'npc')[0].questId,'next');
});

test('quick quest authoring selects existing PNJ and asset, generates IDs and preserves prior scenario',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {quickQuestChoicesV1,appendQuickQuestV1}=await import('../src/builder/world-quick-quest-v1.js');
 const {compileWorldQuestProgressionV1}=await import('../src/world/world-quest-progression-v1.js');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'village',label:'Village',width:1000,height:1000,spawns:[{id:'start',x:200,y:200}],
  actors:[{id:'npc',actorDefinitionId:'npc.example',x:200,y:200,npc:{kind:'quest',name:'Jardinier',dialogue:'Bonjour'}}],
  objects:['a','b'].map(id=>({id,objectDefinitionId:'flower.blue',transform:{x:50,y:50},overrides:{interaction:{
   enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true}}}))}]});
 const catalog={get:()=>({label:'Fleur bleue'})};
 const choices=quickQuestChoicesV1(world,catalog);
 assert.equal(choices.npcs.length,1);assert.equal(choices.items.length,1);
 assert.equal(choices.npcs[0].label,'Jardinier · Village');
 let sequence=0;const cryptoApi={randomUUID:()=> 'e3b0c442-98fc-4c14-9afb-'+String(++sequence).padStart(12,'0')};
 const input={name:'Les fleurs',giverId:choices.npcs[0].id,kind:'collect',targetId:choices.items[0].id,quantity:2,
  returnToGiver:true,consume:true,currency:15};
 const one=appendQuickQuestV1(world,input,{catalog,cryptoApi});
 const q=one.questProgression.quests[0];
 assert.match(q.id,/^progression\./);assert.notEqual(q.id,q.objectives[0].id);
 assert.equal(q.objectives[0].label,'Ramasser 2 × Fleur bleue');
 assert.deepEqual(q.turnInItems,[{itemId:'asset:flower.blue',quantity:2}]);
 assert.equal(compileWorldQuestProgressionV1(one).pickups.length,2);
 assert.equal(Object.hasOwn(world,'questProgression'),false);
 const two=appendQuickQuestV1(one,{...input,name:'Suite',kind:'visit',targetId:'village',consume:false,previousQuestId:q.id},{catalog,cryptoApi});
 assert.equal(two.questProgression.quests.length,2);
 assert.deepEqual(two.questProgression.quests[0],q);
 assert.deepEqual(two.questProgression.quests[1].requires,completed(q.id));
 assert.throws(()=>appendQuickQuestV1(world,{...input,targetId:'missing'},{catalog,cryptoApi}),/existants/);
});

test('advanced authoring keeps IDs, appends ordered steps and opens the correct obstacle',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {quickQuestChoicesV1,appendQuickQuestV1,editQuestV1,appendQuestObjectiveV1,appendQuickGateV1}=await import('../src/builder/world-quick-quest-v1.js');
 const {compileWorldQuestProgressionV1,projectWorldQuestAreaV1}=await import('../src/world/world-quest-progression-v1.js');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'village',label:'Village',width:1000,height:1000,
  spawns:[{id:'start',x:200,y:200}],
  actors:[{id:'npc',actorDefinitionId:'npc.example',x:200,y:200,npc:{kind:'quest',name:'Jardinier',dialogue:'Bonjour'}}],
  objects:[{id:'flower',objectDefinitionId:'flower.blue',transform:{x:50,y:50},overrides:{interaction:{
   enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true}}},
   {id:'rock',objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:{x:70,y:50}}]}]});
 const catalog={get:id=>({label:id})};
 let seq=0;const options={catalog,cryptoApi:{randomUUID:()=> 'e3b0c442-98fc-4c14-9afb-'+String(++seq).padStart(12,'0')}};
 const choices=quickQuestChoicesV1(world,catalog),giverId=choices.npcs[0].id,itemId=choices.items[0].id;
 assert.equal(choices.obstacles.length,1);
 let w=appendQuickQuestV1(world,{name:'Les fleurs',giverId,kind:'collect',targetId:itemId,quantity:1,returnToGiver:true,consume:true},options);
 const original=w.questProgression.quests[0],id=original.id;
 w=editQuestV1(w,id,{name:'Le passage fleuri'},options);
 w=appendQuestObjectiveV1(w,id,{kind:'collect',targetId:itemId,quantity:2,consume:true},options);
 w=appendQuestObjectiveV1(w,id,{kind:'visit',targetId:'village'},options);
 const q=w.questProgression.quests[0];
 assert.equal(q.name,'Le passage fleuri');assert.equal(q.id,id);
 assert.deepEqual(q.objectives[0],original.objectives[0]);
 assert.equal(q.objectives.length,3);assert.deepEqual(q.turnInItems,[{itemId,quantity:3}]);
 const gateInput={targetKind:'object',targetId:choices.obstacles[0].id,conditionKind:'questCompleted',conditionTargetId:id};
 w=appendQuickGateV1(w,gateInput,options);
 assert.throws(()=>appendQuickGateV1(w,gateInput,options),/déjà/);
 const d=compileWorldQuestProgressionV1(w);
 let s=apply(d,fresh(),{id:'accept',kind:'accept',questId:id,actorId:giverId}).state;
 s=apply(d,s,{id:'early-visit',kind:'visit',targetId:'village'}).state;
 assert.deepEqual(s.quests[0].progress,[0,0,0]);
 s=apply(d,s,{id:'first',kind:'collect',targetId:itemId}).state;
 s=apply(d,s,{id:'second',kind:'collect',targetId:itemId,quantity:2}).state;
 s=apply(d,s,{id:'visit',kind:'visit',targetId:'village'}).state;
 assert.equal(projectWorldQuestAreaV1(w,d,s,'village',100).objects.length,2);
 s=apply(d,s,{id:'return',kind:'turnIn',questId:id,actorId:giverId},inventory({[itemId]:3})).state;
 assert.deepEqual(projectWorldQuestAreaV1(w,d,s,'village',100).objects.map(o=>o.id),['flower']);
 assert.equal(world.areas[0].objects.length,2);
 const keyWorld=appendQuickGateV1(world,{targetKind:'object',targetId:choices.obstacles[0].id,conditionKind:'hasItem',conditionTargetId:itemId,consume:true},options);
 const keyDef=compileWorldQuestProgressionV1(keyWorld),gate=keyDef.gates[0];
 assert.equal(gate.trigger,'interaction');assert.deepEqual(gate.consume,[{itemId,quantity:1}]);
});

test('native quest client exposes only confirmed snapshots for the exact saved world and session',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {createQuestProgressionClientV1,QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1:schema}=await import('../src/play/quest-progression-client-v1.js');
 const world=normalizeWorldDocument({id:'story',areas:[
  {id:'forest',width:1000,height:1000,spawns:[{id:'start',x:200,y:200}],
   actors:[{id:'npc',actorDefinitionId:'npc.example',x:200,y:200,npc:{kind:'quest',name:'Jardinier'}}],
   objects:[{id:'flower',objectDefinitionId:'flower.blue',transform:{x:50,y:50},overrides:{interaction:{
    enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:false,respawn:'delay',delaySeconds:5}}}]},
  {id:'mountain',width:1000,height:1000,spawns:[{id:'arrival',x:200,y:200}]}],
  portals:[{id:'exit',sourceAreaId:'forest',targetAreaId:'mountain',targetSpawnId:'arrival',trigger:{kind:'point',x:500,y:500,radius:20}}],
  questProgression:{quests:[{id:'q',name:'Les fleurs',giverId:placed('actor','forest','npc'),objectives:[
   {id:'o',kind:'collect',targetId:'asset:flower.blue',label:'Ramasser une fleur'}]}],
   gates:[{id:'gate',targetKind:'portal',targetId:'exit',trigger:'automatic',requires:completed('q')}]}});
 const definition=compileWorldQuestProgressionV1(world),initial=fresh();
 const client=createQuestProgressionClientV1({world,sessionId:'session-a',worldFingerprint:'fingerprint-a'});
 const snapshot={schema,sessionId:'session-a',worldId:'story',worldFingerprint:'fingerprint-a',revision:0,now:1000,state:initial};
 assert.equal(client.ready(),false);assert.equal(client.journal(),null);assert.equal(client.portalAllowed('exit'),false);
 assert.equal(client.accept({...snapshot,sessionId:'session-b'}),false);
 assert.equal(client.accept({...snapshot,worldFingerprint:'old-world'}),false);
 assert.equal(client.accept(snapshot),true);assert.equal(client.pickupAllowed('forest','flower'),true);
 let s=apply(definition,initial,{id:'accept',kind:'accept',questId:'q',actorId:placed('actor','forest','npc')}).state;
 assert.equal(client.accept({...snapshot,revision:0,state:s}),false);
 assert.equal(client.accept({...snapshot,revision:1,state:s}),true);
 s=apply(definition,s,{id:'pickup-request',kind:'pickup',areaId:'forest',placementId:'flower',now:1000}).state;
 assert.equal(client.projectArea('forest').objects.length,1);
 assert.equal(client.accept({...snapshot,revision:2,state:s}),true);
 assert.equal(client.hasEvent('pickup-request'),true);
 assert.equal(client.projectArea('forest').objects.length,0);
 assert.equal(client.portalAllowed('exit'),true);assert.equal(client.journal().completed.length,1);
 assert.equal(client.nextPickupRefreshMs('forest'),5000);
 assert.equal(client.accept(snapshot),false);
 assert.equal(client.accept({...snapshot,revision:2,state:s,now:6000}),true);
 assert.equal(client.projectArea('forest').objects.length,1);
 assert.equal(client.nextPickupRefreshMs('forest'),null);
 assert.equal(world.areas[0].objects.length,1);
 const legacy=createQuestProgressionClientV1({world:normalizeWorldDocument({id:'old'}),sessionId:'old',worldFingerprint:'old'});
 assert.equal(legacy.enabled,false);assert.equal(legacy.portalAllowed('exit'),true);assert.equal(legacy.accept(snapshot),false);
});

test('confirmed quest offers support NPCs without dialogue, exact session availability and native obstacle proximity',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {createQuestProgressionClientV1,QUEST_PROGRESSION_SNAPSHOT_SCHEMA_V1:schema}=await import('../src/play/quest-progression-client-v1.js');
 const {questOfferAvailabilityV1}=await import('../src/world/quest-journal-v1.js');
 const {nearestDialogNpcV1}=await import('../src/actors/map-actor-npc-settings-v1.js');
 const {nearestSculptObjectInteractionV1,objectInteractionDescriptorV1}=await import('../src/play/sculpt-object-interaction-runtime-v1.js');
 const giver=placed('actor','forest','giver'),target=placed('actor','forest','guide'),rock=placed('object','forest','rock');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'forest',width:1000,height:1000,
  actors:[{id:'giver',actorDefinitionId:'npc.example',x:10,y:10,npc:{kind:'quest',name:'Jardinier'}},
   {id:'guide',actorDefinitionId:'npc.example',x:60,y:10,npc:{kind:'dialogue',name:'Guide'}}],
  objects:[{id:'rock',objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:{x:200,y:200}}]}],
  questProgression:{quests:[{id:'q',name:'La mission',giverId:giver,turnInId:giver,
   objectives:[{id:'o',kind:'talk',targetId:target,label:'Parler au guide'}],
   requires:item('key'),turnInItems:[{itemId:'key',quantity:1}]}],
   gates:[{id:'gate',targetKind:'object',targetId:rock,trigger:'interaction',requires:item('key'),consume:[{itemId:'key',quantity:1}],blockedMessage:'Il manque la clé.'}]}});
 const definition=compileWorldQuestProgressionV1(world),client=createQuestProgressionClientV1({world,sessionId:'a',worldFingerprint:'finger'});
 const base={schema,sessionId:'a',worldId:'story',worldFingerprint:'finger',now:100};
 const stock=inventory({key:1}),empty=inventory({});
 let state=fresh();
 const accept=(revision,inv)=>client.accept({...base,revision,state,availability:questOfferAvailabilityV1(definition,state,inv)});
 assert.equal(accept(0,empty),true);assert.deepEqual(client.actorOffers('forest','giver'),[]);
 assert.equal(client.accept({...base,revision:0,state,availability:{availableQuestIds:['q'],turnInReadyQuestIds:[]}}),false);
 assert.equal(accept(1,stock),true);
 assert.equal(client.actorOffers('forest','giver')[0].action,'accept');
 const npc={id:'giver',x:10,y:10,npc:{kind:'quest',name:'Jardinier',dialogue:''}};
 assert.equal(nearestDialogNpcV1([npc],{x:10,y:10}),null);
 assert.equal(nearestDialogNpcV1([npc],{x:10,y:10},undefined,undefined,undefined,a=>client.actorOffers('forest',a.id).length>0),npc);
 assert.equal(nearestDialogNpcV1([npc],{x:200,y:200},undefined,undefined,undefined,()=>true),null);
 state=apply(definition,state,{id:'accept',kind:'accept',questId:'q',actorId:giver},stock).state;
 assert.equal(accept(2,stock),true);assert.equal(client.needsTalk('forest','guide'),true);
 assert.equal(client.needsTalk('other','guide'),false);
 state=apply(definition,state,{id:'talk',kind:'talk',targetId:target}).state;
 assert.equal(accept(3,empty),true);assert.equal(client.needsTalk('forest','guide'),false);
 assert.equal(client.actorOffers('forest','giver')[0].canTurnIn,false);
 assert.equal(accept(4,stock),true);assert.equal(client.actorOffers('forest','giver')[0].canTurnIn,true);
 const object=world.areas[0].objects[0],gateFor=o=>client.objectGate('forest',o.id);
 assert.equal(objectInteractionDescriptorV1(object,gateFor(object)).action,'openGate');
 assert.equal(nearestSculptObjectInteractionV1([object],{x:200,y:200},{areaId:'forest',sampleLevel:()=>0}),null);
 assert.equal(nearestSculptObjectInteractionV1([object],{x:250,y:200},{areaId:'forest',sampleLevel:()=>0,gateFor}),object);
 assert.equal(nearestSculptObjectInteractionV1([object],{x:500,y:200},{areaId:'forest',sampleLevel:()=>0,gateFor}),null);
 const proposal=apply(definition,state,{id:'unlock',kind:'openGate',gateId:'gate',targetKind:'object',targetId:rock},stock);
 assert.equal(proposal.accepted,true);assert.equal(client.projectArea('forest').objects.length,1);
 state=proposal.state;assert.equal(accept(5,empty),true);
 assert.equal(client.hasEvent('unlock'),true);assert.equal(client.objectGate('forest','rock'),null);
 assert.equal(client.projectArea('forest').objects.length,0);
 assert.equal(client.accept({...base,revision:6,state,availability:{availableQuestIds:['missing'],turnInReadyQuestIds:[]}}),false);
});

test('host command adapter refuses forged victory, wrong area and distant PNJ or obstacle',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {proposeWorldQuestCommandV1}=await import('../src/play/world-quest-progression-runtime-v1.js');
 const giver=placed('actor','forest','giver'),rock=placed('object','forest','rock');
 const world=normalizeWorldDocument({id:'story',areas:[
  {id:'forest',width:1000,height:1000,actors:[{id:'giver',actorDefinitionId:'npc.example',x:10,y:10,npc:{kind:'quest',name:'Jardinier'}}],
   objects:[{id:'rock',objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:{x:200,y:200}}]},
  {id:'other',width:1000,height:1000}],
  questProgression:{quests:[{id:'q',name:'La mission',giverId:giver,objectives:[{id:'o',kind:'visit',targetId:'other',label:'Explorer'}]}],
   gates:[{id:'gate',targetKind:'object',targetId:rock,trigger:'interaction',requires:item('key')}]}});
 const definition=compileWorldQuestProgressionV1(world),initial=fresh();
 const actorViews=[{id:'giver',x:50,y:10,npc:{kind:'quest',name:'Jardinier'}}];
 const base={world,definition,committedState:initial,areaId:'forest',eventId:'request',now:100,
  navigation:{currentAreaId:'forest',x:50,y:10},actorViews,sampleLevel:()=>0,inventory:inventory({key:1})};
 const command={kind:'accept',questId:'q',actorId:'giver'};
 assert.equal(proposeWorldQuestCommandV1({...base,command}).accepted,true);
 assert.equal(proposeWorldQuestCommandV1({...base,command,areaId:'other'}).reason,'position-unavailable');
 assert.equal(proposeWorldQuestCommandV1({...base,command,actorViews:[]}).reason,'unavailable');
 assert.equal(proposeWorldQuestCommandV1({...base,command,navigation:{currentAreaId:'forest',x:300,y:300}}).reason,'too-far');
 assert.equal(proposeWorldQuestCommandV1({...base,command:{kind:'victory',actorId:'giver'}}).reason,'invalid-command');
 const unlock={kind:'openGate',targetKind:'object',gateId:'gate',areaId:'forest',objectId:'rock'};
 assert.equal(proposeWorldQuestCommandV1({...base,command:unlock}).reason,'too-far');
 const near={...base,navigation:{currentAreaId:'forest',x:250,y:200},command:unlock};
 assert.equal(proposeWorldQuestCommandV1({...near,inventory:inventory({})}).reason,'blocked');
 assert.equal(proposeWorldQuestCommandV1(near).accepted,true);
 assert.equal(proposeWorldQuestCommandV1({...near,sampleLevel:x=>x>200?1:0}).reason,'too-far');
 assert.equal(initial.openedGateIds.length,0);
});

test('confirmed area change advances visit exactly once and unlocks the following gate',()=>{
 const d=normalize({quests:[{id:'q',name:'Explorer',giverId:'npc',objectives:[{id:'o',kind:'visit',targetId:'mountain',label:'Rejoindre la montagne'}]}],
  gates:[{id:'g',targetKind:'portal',targetId:'exit',trigger:'automatic',requires:completed('q')}]});
 let s=apply(d,fresh(),{id:'accept',kind:'accept',questId:'q',actorId:'npc'}).state;
 const event={id:'arrival',kind:'areaChanged',fromAreaId:'forest',toAreaId:'mountain'};
 s=apply(d,s,event).state;
 assert.equal(s.quests[0].status,'completed');assert.deepEqual(s.openedGateIds,['g']);
 assert.equal(apply(d,s,event).accepted,false);
});

test('Adventure owner composes a single durable save for quest rewards, pickup and gate, with no second balance',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {createAdventureQuestOwnerAdapterV1}=await import('../src/play/adventure-quest-owner-adapter-v1.js');
 const {createQuestProgressionClientV1}=await import('../src/play/quest-progression-client-v1.js');
 const giver=placed('actor','forest','giver'),rock=placed('object','forest','rock');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'forest',width:1000,height:1000,
  actors:[{id:'giver',actorDefinitionId:'npc.example',x:10,y:10,npc:{kind:'quest',name:'Jardinier'}}],
  objects:[{id:'flower',objectDefinitionId:'flower.blue',transform:{x:10,y:10},overrides:{interaction:{
   enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true}}},
   {id:'rock',objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:{x:70,y:50}}]}],
  questProgression:{quests:[{id:'q',name:'Les fleurs',giverId:giver,turnInId:giver,
   objectives:[{id:'o',kind:'collect',targetId:'asset:flower.blue',label:'Ramasser une fleur'}],
   turnInItems:[{itemId:'asset:flower.blue',quantity:1}],reward:{currency:15,items:[{itemId:'key',quantity:1}]}}],
   gates:[{id:'g',targetKind:'object',targetId:rock,trigger:'interaction',requires:item('key'),consume:[{itemId:'key',quantity:1}]}]}});
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'finger'});
 const client=createQuestProgressionClientV1({world,sessionId:'save-a',worldFingerprint:'finger'});
 let stored={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'save-a',status:'playing',world:{mapRef:'story'},
  inventory:{currency:5,items:{}},rules:{loot:{items:[{id:'key'}]}},party:{active:{hp:30}},processedEncounterKeys:[]};
 let writes=0,fail=false;
 const store={load:()=>structuredClone(stored),save:next=>{if(fail)throw Error('disk failed');writes++;stored=structuredClone(next);}};
 const base={store,now:100,areaId:'forest',navigation:{currentAreaId:'forest',x:10,y:10},sampleLevel:()=>0,
  actorViews:[{id:'giver',x:10,y:10,npc:{kind:'quest',name:'Jardinier'}}]};
 assert.equal(client.accept(owner.readConfirmed({store,now:100,eventId:'read1'})),true);
 assert.equal(writes,1);assert.equal(client.actorOffers('forest','giver')[0].action,'accept');
 owner.readConfirmed({store,now:100,eventId:'read2'});assert.equal(writes,1);
 let reply=owner.transact({...base,kind:'command',eventId:'accept',command:{kind:'accept',questId:'q',actorId:'giver'}});
 assert.equal(reply.ok,true);assert.equal(writes,2);
 fail=true;assert.throws(()=>owner.transact({...base,kind:'pickup',eventId:'pick',objectId:'flower'}),/disk failed/);
 assert.equal(stored.inventory.items['asset:flower.blue'],undefined);assert.equal(stored.questProgression.state.collectedPickups.length,0);
 fail=false;reply=owner.transact({...base,kind:'pickup',eventId:'pick',objectId:'flower'});
 assert.equal(reply.ok,true);assert.equal(writes,3);assert.equal(stored.inventory.items['asset:flower.blue'],1);
 assert.equal(client.accept(reply.progression),true);assert.equal(client.projectArea('forest').objects.length,1);
 assert.equal(owner.transact({...base,kind:'pickup',eventId:'pick',objectId:'flower'}).ok,false);
 assert.equal(writes,3);
 reply=owner.transact({...base,kind:'command',eventId:'turn',command:{kind:'turnIn',questId:'q',actorId:'giver'}});
 assert.equal(reply.ok,true);assert.equal(writes,4);
 assert.deepEqual(stored.inventory,{currency:20,items:{key:1}});
 assert.equal(stored.questProgression.state.quests[0].status,'completed');
 reply=owner.transact({...base,kind:'command',eventId:'open',navigation:{currentAreaId:'forest',x:70,y:50},
  command:{kind:'openGate',targetKind:'object',areaId:'forest',objectId:'rock',gateId:'g'}});
 assert.equal(reply.ok,true);assert.equal(writes,5);assert.deepEqual(stored.inventory,{currency:20,items:{}});
 assert.equal(client.accept(reply.progression),true);assert.equal(client.projectArea('forest').objects.length,0);
 assert.deepEqual(stored.party,{active:{hp:30}});
 const incompatible=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'other'});
 assert.throws(()=>incompatible.readConfirmed({store,now:100,eventId:'read'}),/another world revision/);
});
test('Adventure owner composes guardian quest victory with the canonical Combat proposal before one save',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {worldProgressionPlacementRefV1:placed}=await import('../src/world/world-quest-progression-v1.js');
 const {createAdventureQuestOwnerAdapterV1}=await import('../src/play/adventure-quest-owner-adapter-v1.js');
 const guard=placed('actor','forest','guard');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'forest',width:1000,height:1000,
  actors:[{id:'guard',actorDefinitionId:'npc.example',x:10,y:10,npc:{kind:'trainer',name:'Gardien'}}]}],
  questProgression:{gates:[{id:'g',targetKind:'actor',targetId:guard,trigger:'automatic',
   requires:{kind:'eventOccurred',eventKind:'victory',targetId:guard}}]}});
 const owner=createAdventureQuestOwnerAdapterV1({world,worldFingerprint:'finger'});
 const previous={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'save-a',status:'playing',world:{mapRef:'story'},
  inventory:{currency:5,items:{}},rules:{loot:{items:[]}},processedEncounterKeys:[]};
 const result={applied:true,session:{...previous,inventory:{currency:25,items:{}},processedEncounterKeys:['battle:token'],
  trainerVictories:[{areaId:'forest',actorId:'guard'}]}};
 const envelope={snapshot:{source:'npc-trainer',encounterId:'battle',returnToken:'token',context:{areaId:'forest',trainerActorId:'guard'}},
  result:{outcome:'victory'}};
 const composed=owner.composeCombat({previous,result,envelope,now:100});
 assert.equal(composed.session.inventory.currency,25);
 assert.deepEqual(composed.session.questProgression.state.openedGateIds,['g']);
 assert.equal(Object.hasOwn(previous,'questProgression'),false);
 assert.equal(Object.hasOwn(result.session,'questProgression'),false);
 assert.equal(owner.composeCombat({previous,result:{...result,applied:false},envelope,now:100}).applied,false);
 assert.equal(owner.composeCombat({previous,result,envelope:{...envelope,result:{outcome:'defeat'}},now:100}),result);
 assert.throws(()=>owner.composeCombat({previous,result:{...result,session:{...result.session,processedEncounterKeys:[]}},envelope,now:100}),/Unconfirmed/);
});

test('authoring is scoped to the current map but can target a different map and a precise pickup',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {quickQuestAreaChoicesV1,quickQuestChoicesV1,appendQuickQuestV1}=await import('../src/builder/world-quick-quest-v1.js');
 const {compileWorldQuestProgressionV1}=await import('../src/world/world-quest-progression-v1.js');
 const mkArea=(id,label)=>({id,label,width:1000,height:1000,spawns:[{id:'start',x:200,y:200}],
  actors:[{id:'npc',actorDefinitionId:'npc.example',x:200,y:200,npc:{kind:'quest',name:label}}],
  objects:['a','b'].map((id,i)=>({id,objectDefinitionId:'flower.blue',transform:{x:50+i*30,y:50},overrides:{interaction:{
   enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true}}}))});
 const world=normalizeWorldDocument({id:'story',areas:[mkArea('forest','Forêt'),mkArea('village','Village')]});
 const catalog={get:()=>({label:'Fleur bleue'})};
 const forest=quickQuestAreaChoicesV1(world,catalog,undefined,'forest');
 const village=quickQuestAreaChoicesV1(world,catalog,undefined,'village');
 assert.equal(forest.npcs.length,1);assert.equal(village.npcs.length,1);
 assert.notEqual(forest.npcs[0].id,village.npcs[0].id);
 assert.equal(forest.items[0].count,2);assert.equal(quickQuestChoicesV1(world,catalog).items[0].count,4);
 assert.equal(forest.pickupPlacements.length,2);
 assert.notEqual(forest.pickupPlacements[0].id,village.pickupPlacements[0].id);
 let seq=0;const cryptoApi={randomUUID:()=> 'e3b0c442-98fc-4c14-9afb-'+String(++seq).padStart(12,'0')};
 const target=village.pickupPlacements[0];
 const next=appendQuickQuestV1(world,{name:'Fleur précise',giverId:forest.npcs[0].id,kind:'collect',
  targetId:target.id,quantity:1,returnToGiver:true,consume:true},{catalog,cryptoApi});
 const q=next.questProgression.quests[0];
 assert.deepEqual(q.objectives[0].pickup,{areaId:'village',placementId:'a'});
 assert.deepEqual(q.turnInItems,[{itemId:'asset:flower.blue',quantity:1}]);
 assert.equal(quickQuestAreaChoicesV1(next,catalog,undefined,'forest').quests.length,1);
 assert.equal(quickQuestAreaChoicesV1(next,catalog,undefined,'village').quests.length,0);
 const d=compileWorldQuestProgressionV1(normalizeWorldDocument(JSON.parse(JSON.stringify(next))));
 let s=apply(d,fresh(),{id:'accept',kind:'accept',questId:q.id,actorId:q.giverId}).state;
 s=apply(d,s,{id:'wrong-area',kind:'pickup',areaId:'forest',placementId:'a',now:1}).state;
 s=apply(d,s,{id:'wrong-placement',kind:'pickup',areaId:'village',placementId:'b',now:2}).state;
 s=apply(d,s,{id:'generic',kind:'collect',targetId:'asset:flower.blue',quantity:1}).state;
 assert.equal(s.quests[0].progress[0],0);
 s=apply(d,s,{id:'correct',kind:'pickup',areaId:'village',placementId:'a',now:3}).state;
 assert.equal(s.quests[0].status,'ready');
});

test('precise pickup group counts each selected placement once in any order even after respawn and save',()=>{
 const selected=['a','b','c'].map(placementId=>({areaId:'forest',placementId}));
 const d=normalize({quests:[{id:'flowers',name:'Trois fleurs',giverId:'npc',turnInId:'npc',
  objectives:[{id:'collection',kind:'collect',targetId:'asset:flower.blue',label:'Trois fleurs précises',quantity:3,pickupGroup:selected}],
  turnInItems:[{itemId:'asset:flower.blue',quantity:3}]}],
  pickups:[...selected,{areaId:'forest',placementId:'other'},{areaId:'village',placementId:'a'}].map(p=>({...p,objectDefinitionId:'flower.blue',quantity:1,respawn:'delay',delaySeconds:1}))});
 let s=apply(d,fresh(),{id:'accept-group',kind:'accept',questId:'flowers',actorId:'npc'}).state;
 const pick=(id,areaId,placementId,now)=>{s=apply(d,s,{id,kind:'pickup',areaId,placementId,now}).state;};
 pick('third','forest','c',1);pick('unselected','forest','other',2);pick('foreign','village','a',3);
 assert.equal(s.quests[0].progress[0],1);
 s=read(d,JSON.parse(JSON.stringify(s)));
 pick('third-again','forest','c',2001);assert.equal(s.quests[0].progress[0],1);
 pick('first','forest','a',2002);pick('second','forest','b',2003);
 assert.equal(s.quests[0].status,'ready');assert.equal(s.quests[0].progress[0],3);
 assert.equal(s.quests[0].pickupProgress[0].picked.length,3);
 assert.equal(apply(d,s,{id:'finish',kind:'turnIn',questId:'flowers',actorId:'npc'},inventory({'asset:flower.blue':3})).state.quests[0].status,'completed');
});
test('author can group a set of same-model placements and retains an ordinary inventory turn-in',async()=>{
 const {normalizeWorldDocument}=await import('../src/world/world-document-model.js');
 const {quickQuestAreaChoicesV1,appendQuickQuestV1}=await import('../src/builder/world-quick-quest-v1.js');
 const {compileWorldQuestProgressionV1}=await import('../src/world/world-quest-progression-v1.js');
 const world=normalizeWorldDocument({id:'story',areas:[{id:'forest',width:1000,height:1000,spawns:[{id:'start',x:200,y:200}],
  actors:[{id:'npc',actorDefinitionId:'npc.example',x:200,y:200,npc:{kind:'quest',name:'Jardinier'}}],
  objects:['a','b','c'].map((id,i)=>({id,objectDefinitionId:'flower.blue',transform:{x:50+i*30,y:50},overrides:{interaction:{enabled:true,action:'pickup',label:'Ramasser',message:'Fleur récupérée',radius:30,once:true}}}))}]});
 const catalog={get:()=>({label:'Fleur bleue'})};
 const local=quickQuestAreaChoicesV1(world,catalog,undefined,'forest');
 let seq=0;const cryptoApi={randomUUID:()=> 'e3b0c442-98fc-4c14-9afb-'+String(++seq).padStart(12,'0')};
 const input={name:'Les fleurs',giverId:local.npcs[0].id,kind:'collect',targetId:local.pickupPlacements[0].id,quantity:1,additionalPickupIds:local.pickupPlacements.slice(1).map(p=>p.id),returnToGiver:true,consume:true};
 const next=appendQuickQuestV1(world,input,{catalog,cryptoApi});
 const d=compileWorldQuestProgressionV1(normalizeWorldDocument(JSON.parse(JSON.stringify(next))));
 assert.equal(d.quests[0].objectives[0].quantity,3);
 assert.equal(d.quests[0].objectives[0].pickupGroup.length,3);
 assert.deepEqual(d.quests[0].turnInItems,[{itemId:'asset:flower.blue',quantity:3}]);
 assert.throws(()=>appendQuickQuestV1(world,{...input,additionalPickupIds:[input.targetId]},{catalog,cryptoApi}),/distinct/);
});

import {applyQuestProgressionV1,newQuestProgressionStateV1} from '../src/world/quest-progression-v1.js';
test('a map lock closes every passage into the map and opens on a reached quest step; locks and quests can be removed',async()=>{
 const {appendQuickGateV1,removeGateV1,removeQuestV1}=await import('../src/builder/world-quick-quest-v1.js');
 const {compileWorldQuestProgressionV1,questPortalGatesV1,worldQuestPortalAllowedV1,worldProgressionPlacementRefV1:placedRef}=await import('../src/world/world-quest-progression-v1.js');
 const actor=placedRef('actor','village','npc');
 const world={areas:[{id:'village',actors:[{id:'npc'}],objects:[]},{id:'cave',actors:[],objects:[]}],
  portals:[{id:'door',sourceAreaId:'village',targetAreaId:'cave',enabled:true},{id:'back',sourceAreaId:'cave',targetAreaId:'village',enabled:true}],
  questProgression:{gates:[{id:'lock',targetKind:'area',targetId:'cave',trigger:'automatic',requires:{kind:'objectiveReached',targetId:'q',objectiveId:'first'}}],
   quests:[{id:'q',name:'Deux étapes',giverId:actor,objectives:[{id:'first',label:'Parler',kind:'talk',targetId:actor,quantity:1},{id:'second',label:'Parler encore',kind:'talk',targetId:actor,quantity:1}]}]}};
 const def=compileWorldQuestProgressionV1(world),stock={quantityOf:()=>0};
 assert.deepEqual(questPortalGatesV1(world,def,'door').map(g=>g.id),['lock']);
 assert.equal(questPortalGatesV1(world,def,'back').length,0);
 const run=(state,command)=>applyQuestProgressionV1(def,state,command,stock).state;
 let state=run(newQuestProgressionStateV1(),{id:'a',kind:'accept',questId:'q',actorId:actor});
 assert.equal(worldQuestPortalAllowedV1(world,def,state,'door'),false);
 assert.equal(worldQuestPortalAllowedV1(world,def,state,'back'),true);
 state=run(state,{id:'b',kind:'talk',targetId:actor,quantity:1});
 assert.equal(worldQuestPortalAllowedV1(world,def,state,'door'),true);
 assert.throws(()=>removeQuestV1(world,'q'),/verrou/);
 assert.throws(()=>removeGateV1(world,'missing'),/introuvable/);
});
