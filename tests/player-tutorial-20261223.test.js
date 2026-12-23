import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTutorialGuideV1,createTutorialPrefsV1,TUTORIAL_DEVICE_KEY_V1} from '../src/play/player-tutorial-v1.js';
import {normalizeWorldTutorialV1,tutorialTextV1,TUTORIAL_DEFAULT_TEXTS_V1} from '../src/world/tutorial-settings-v1.js';

function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
const view=(patch={})=>({x:0,y:0,talkAvailable:false,dialogueOpen:false,encounterPending:false,combatActive:false,hasBag:true,...patch});

test('the tutorial is off until this device switches it on',()=>{
 const storage=memory(),prefs=createTutorialPrefsV1(storage);
 assert.equal(prefs.enabled(),false);
 prefs.setEnabled(true);assert.equal(prefs.enabled(),true);
 prefs.setEnabled(false);assert.equal(prefs.enabled(),false);
 assert.equal(storage.getItem(TUTORIAL_DEVICE_KEY_V1),null);
});

test('move, talk, first combat then team, each one once; switching on replays',()=>{
 const prefs=createTutorialPrefsV1(memory()),guide=createTutorialGuideV1(prefs);
 assert.equal(guide.next(view()),'move');
 assert.equal(guide.next(view({x:200})),null);
 assert.equal(guide.next(view({x:200,talkAvailable:true})),'talk');
 assert.equal(guide.next(view({x:200,talkAvailable:true,dialogueOpen:true})),null);
 assert.equal(guide.next(view({x:200,talkAvailable:true})),null);
 assert.equal(guide.next(view({x:200,encounterPending:true})),'combat');
 assert.equal(guide.next(view({x:200,encounterPending:true,combatActive:true})),null,'nothing over the fight');
 assert.equal(guide.next(view({x:200})),'team');
 guide.dismiss();
 assert.equal(guide.next(view({x:200,encounterPending:true})),null);
 assert.equal(guide.next(view({x:200})),null);
 prefs.setEnabled(true);guide.reset();
 assert.equal(guide.next(view()),'move');
});

test('« Compris » closes a hint and no bag hint outside an adventure',()=>{
 const guide=createTutorialGuideV1(createTutorialPrefsV1(memory()));
 guide.next(view());guide.dismiss();
 assert.equal(guide.next(view()),null);
 guide.next(view({encounterPending:true}));
 assert.equal(guide.next(view({hasBag:false})),null);
});

test('world settings are stored only when the author changes them',()=>{
 assert.equal(normalizeWorldTutorialV1(undefined),null);
 assert.equal(normalizeWorldTutorialV1({disabled:false,texts:{move:'  ',talk:TUTORIAL_DEFAULT_TEXTS_V1.talk}}),null);
 const custom=normalizeWorldTutorialV1({disabled:true,texts:{move:' Marche. '}});
 assert.deepEqual(custom,{disabled:true,texts:{move:'Marche.'}});
 assert.equal(tutorialTextV1({tutorial:custom},'move'),'Marche.');
 assert.equal(tutorialTextV1({tutorial:custom},'team'),TUTORIAL_DEFAULT_TEXTS_V1.team);
});

test('the page carries the hint card and its editor controls',()=>{
 const page=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');
 for(const id of ['play-tutorial','play-tutorial-text','play-tutorial-ok','play-tutorial-off',
   ...['device','offered','move','talk','combat','team'].map(k=>'world-tutorial-'+k)])
  assert.ok(page.includes('id="'+id+'"'),id);
});
