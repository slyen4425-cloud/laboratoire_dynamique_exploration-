import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldEvent} from '../src/world/world-event-model.js';
import {createSculptZoneEventsV1,sculptZoneEventsKeyV1} from '../src/play/sculpt-zone-events-v1.js';
import {zoneEventFromFormV1,zoneEventsOfAreaV1} from '../src/ui/sculpt-zone-events-controls-v1.js';

const form=extra=>({areaId:'a',x:100,y:100,radius:64,repeat:'once',kind:'wild-battle',
  creatureId:'braisombre',level:'12',text:'',label:'Pont',...extra});
const worldWith=(...events)=>({id:'w',areas:[{id:'a',width:800,height:800,objects:[]}],
  events:events.map((event,i)=>normalizeWorldEvent({id:'e'+i,...zoneEventFromFormV1(form(event))}))});
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};};
const inside={x:100,y:100},outside={x:600,y:600};
const step=(runtime,world,entity)=>runtime.step({world,areaId:'a',entity});
const ended=(id,outcome)=>({snapshot:{encounterId:id},result:{outcome}});

test('the form builds events the WorldDocument keeps',()=>{
  const events=['wild-battle','message'].map(kind=>normalizeWorldEvent(zoneEventFromFormV1(form({kind,text:'Surprise'}))));
  assert.deepEqual(events.map(e=>e.action.kind),['wild-battle','message']);
  assert.equal(events[0].action.level,12);
  assert.equal(events[0].label,'Pont');
  const trainer=normalizeWorldEvent(zoneEventFromFormV1(form({kind:'trainer-battle',actorId:'npc-1',optional:true})));
  assert.deepEqual({...trainer.action},{kind:'trainer-battle',actorId:'npc-1',optional:true});
  assert.equal(zoneEventsOfAreaV1({events},'a').length,2);
});

test('the form and the model refuse incomplete events',()=>{
  assert.throws(()=>zoneEventFromFormV1(form({creatureId:''})),/créature/);
  assert.throws(()=>zoneEventFromFormV1(form({kind:'message'})),/message/);
  assert.throws(()=>zoneEventFromFormV1(form({kind:'trainer-battle'})),/dresseur/);
  assert.equal(normalizeWorldEvent({sourceAreaId:'a',activation:'on-enter',trigger:{kind:'point',x:1,y:1},
    action:{kind:'wild-battle',creatureId:'x',level:0}}),null);
});

test('a once message plays once, also after a reload',()=>{
  const world=worldWith({kind:'message',text:'Surprise'}),store=storage();
  const first=createSculptZoneEventsV1({storage:store,sessionId:'s1'});
  assert.equal(step(first,world,outside),null);
  assert.equal(step(first,world,inside).id,'e0');
  step(first,world,outside);
  assert.equal(step(first,world,inside),null);
  assert.equal(step(createSculptZoneEventsV1({storage:store,sessionId:'s1'}),world,inside),null);
  assert.ok(store.data.has(sculptZoneEventsKeyV1('s1')));
  assert.equal(step(createSculptZoneEventsV1({storage:store,sessionId:'s2'}),world,inside).id,'e0');
});

test('a repeatable zone fires on each entry, not while staying inside',()=>{
  const world=worldWith({kind:'message',text:'Encore',repeat:'repeatable'});
  const runtime=createSculptZoneEventsV1();
  assert.ok(step(runtime,world,inside));
  assert.equal(step(runtime,world,inside),null);
  step(runtime,world,outside);
  assert.ok(step(runtime,world,inside));
});

test('a once fight stays armed until it is won, and does not restart on return',()=>{
  const world=worldWith({}),store=storage();
  const runtime=createSculptZoneEventsV1({storage:store});
  assert.ok(step(runtime,world,inside));
  runtime.battleStarted('e0','enc-1');
  runtime.battleEnded(world,ended('enc-1','fled'));
  assert.equal(step(runtime,world,inside),null);
  step(runtime,world,outside);
  assert.ok(step(runtime,world,inside));
  runtime.battleStarted('e0','enc-2');
  // Page reloaded while fighting: the result still finds its zone.
  const reloaded=createSculptZoneEventsV1({storage:store});
  reloaded.battleEnded(world,ended('enc-2','victory'));
  assert.equal(step(reloaded,world,inside),null);
  step(reloaded,world,outside);
  assert.equal(step(reloaded,world,inside),null);
});
