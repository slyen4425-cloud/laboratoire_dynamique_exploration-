import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldObjectInteractionV1} from '../src/world/world-object-interaction-v1.js';
import {compileWorldQuestProgressionV1,worldProgressionPlacementRefV1,projectWorldQuestAreaV1} from '../src/world/world-quest-progression-v1.js';
import {newQuestProgressionStateV1,applyQuestProgressionV1} from '../src/world/quest-progression-v1.js';
import {createAdventureQuestOwnerAdapterV1} from '../src/play/adventure-quest-owner-adapter-v1.js';
import {createQuestProgressionClientV1} from '../src/play/quest-progression-client-v1.js';

const authored=(extra={})=>({enabled:true,action:'destroy',label:'Détruire',message:'Rocher brisé.',radius:80,once:true,
 requirement:{kind:'item',id:'asset:pickaxe',name:'Pioche'},consume:false,...extra});
const rock=worldProgressionPlacementRefV1('object','a','rock');
function world(interaction=authored(),questProgression){
 return {id:'w',portals:[],areas:[{id:'a',actors:[],objects:[
  {id:'rock',objectDefinitionId:'rock-model',transform:{x:0,y:0},overrides:{interaction}},
  {id:'tool',objectDefinitionId:'pickaxe',transform:{x:500,y:0},overrides:{interaction:{enabled:true,action:'pickup',label:'Ramasser',message:'ok',radius:70,once:true,quantity:1,respawn:'never'}}}
 ]}],...(questProgression?{questProgression}:{})};
}
const bag=(items={},skills=[])=>({quantityOf:id=>items[id]??0,knowsSkill:id=>skills.includes(id)});
const open=(def,state,inventory)=>applyQuestProgressionV1(def,state,{id:'e1',kind:'openGate',targetKind:'object',targetId:rock,gateId:rock},inventory);

test('a destructible placement needs a named item or skill',()=>{
 assert.equal(normalizeWorldObjectInteractionV1(authored()).requirement.name,'Pioche');
 assert.throws(()=>normalizeWorldObjectInteractionV1(authored({requirement:null})),/détruit/);
 assert.equal(normalizeWorldObjectInteractionV1(authored({consume:true,requirement:{kind:'skill',id:'s1',name:'Séisme'}})).consume,false);
});

test('the obstacle disappears only with the required item, consumed when asked',()=>{
 const w=world(authored({consume:true})),def=compileWorldQuestProgressionV1(w);
 assert.equal(open(def,newQuestProgressionStateV1(),bag()).reason,'blocked');
 const done=open(def,newQuestProgressionStateV1(),bag({'asset:pickaxe':1}));
 assert.equal(done.accepted,true);
 assert.deepEqual(done.effects,[{kind:'consume',gateId:rock,items:[{itemId:'asset:pickaxe',quantity:1}]}]);
 assert.deepEqual(projectWorldQuestAreaV1(w,def,done.state,'a',0).objects.map(o=>o.id),['tool']);
});

test('a team skill can break it',()=>{
 const def=compileWorldQuestProgressionV1(world(authored({requirement:{kind:'skill',id:'quake',name:'Séisme'}})));
 assert.equal(open(def,newQuestProgressionStateV1(),bag()).accepted,false);
 assert.equal(open(def,newQuestProgressionStateV1(),bag({},['quake'])).accepted,true);
});

test('quest « destroy » step: advances when broken, before or after accepting',()=>{
 const scenario={quests:[{id:'q',name:'Chemin',giverId:worldProgressionPlacementRefV1('actor','a','npc'),
  objectives:[{id:'o',label:'Détruire le rocher',kind:'destroy',targetId:rock}],reward:{currency:5}}],gates:[]};
 const w=world(authored(),scenario);w.areas[0].actors=[{id:'npc'}];
 const def=compileWorldQuestProgressionV1(w),giver=scenario.quests[0].giverId,inv=bag({'asset:pickaxe':1});
 const accept=(state,id)=>applyQuestProgressionV1(def,state,{id,kind:'accept',questId:'q',actorId:giver},inv);
 const first=accept(newQuestProgressionStateV1(),'a1').state;
 assert.equal(applyQuestProgressionV1(def,first,{id:'x',kind:'destroy',targetId:rock,quantity:1},inv).reason,'blocked');
 assert.equal(open(def,first,inv).state.quests[0].status,'completed');
 assert.equal(accept(open(def,newQuestProgressionStateV1(),inv).state,'a2').state.quests[0].status,'completed');
});

test('adventure owner reads items and team skills, and tells the game what is missing',()=>{
 const w=world(authored({requirement:{kind:'skill',id:'quake',name:'Séisme'}}));
 const owner=createAdventureQuestOwnerAdapterV1({world:w,worldFingerprint:'f',memberSkillIds:m=>m.skills});
 let session={schema:'gensrpg-capture-adventure-save-v1',version:1,sessionId:'s',status:'playing',world:{mapRef:'w'},
  inventory:{items:{},currency:0},rules:{loot:{items:[]}},party:{active:{skills:[]},reserve:[]}};
 const store={load:()=>structuredClone(session),save:next=>{session=structuredClone(next);}};
 const read=()=>owner.readConfirmed({store,now:1,eventId:'r'});
 const client=createQuestProgressionClientV1({world:w,sessionId:'s',worldFingerprint:'f'});
 assert.equal(client.accept(read()),true);
 assert.equal(client.objectGate('a','rock').destructible.met,false);
 session.party.reserve=[{skills:['quake']}];
 assert.equal(client.accept(read()),true);
 assert.equal(client.objectGate('a','rock').destructible.met,true);
});
