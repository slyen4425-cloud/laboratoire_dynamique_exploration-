import test from 'node:test';
import assert from 'node:assert/strict';
import {createNewExplorationPlay,createExplorationPlayReader,readExplorationPlay} from '../src/play/exploration-play-session.js';
import {createQuestLabFixtureV1} from '../src/play/quest-lab-fixture-v1.js';

test('the host reader returns the same checkpoint and hashes its world once',()=>{
 const world=structuredClone(createQuestLabFixtureV1({actorDefinitionId:'npc.user.test'}));
 let hashes=0;
 Object.defineProperty(world,'toJSON',{enumerable:false,value(){hashes++;return {...this};}});
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 createNewExplorationPlay(storage,world,{sessionId:'s'});
 const read=createExplorationPlayReader(storage,world,{sessionId:'s'});
 hashes=0;
 const first=read();read();read();
 assert.equal(hashes,1);
 assert.deepEqual(first,readExplorationPlay(storage,world,{sessionId:'s'}));
 const key=[...data.keys()][0];
 data.set(key,JSON.stringify({...JSON.parse(data.get(key)),worldFingerprint:'other'}));
 assert.throws(read,/monde a été modifié/);
});
