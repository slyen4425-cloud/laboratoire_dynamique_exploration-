import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectRecruitedNpcsV1,normalizeRecruitNameV1} from '../src/actors/npc-recruited-projection-v1.js';

const names={am_kaito:'Kaito',am_aiko:'Aiko',am_yoru:'Yoru',am_ren:'Ren',crea_fire:'Pyrolin'};
const resolve=id=>names[id]??null;
const actors=Object.freeze([
 Object.freeze({id:'am-akane',npc:{kind:'quest',name:'Maîtresse Akane'}}),
 Object.freeze({id:'am-yoru',npc:{kind:'trainer',name:'Yoru'}}),
 Object.freeze({id:'am-ren',npc:{kind:'dialogue',name:' REN '}}),
 Object.freeze({id:'wild-1',npc:{kind:'wild',name:'Pyrolin'}}),
 Object.freeze({id:'shop',npc:{kind:'merchant',name:'Aiko'}}),
 Object.freeze({id:'deco'})
]);
const party=(...reserve)=>({active:{speciesId:'am_kaito'},reserve:reserve.map(speciesId=>({speciesId}))});

test('a recruited hero leaves the map (trainer or dialogue NPC of the same name)',()=>{
 assert.deepEqual(projectRecruitedNpcsV1(actors,party('am_aiko','am_yoru'),resolve).map(a=>a.id),
  ['am-akane','am-ren','wild-1','shop','deco']);
 assert.deepEqual(projectRecruitedNpcsV1(actors,party('am_yoru','am_ren'),resolve).map(a=>a.id),
  ['am-akane','wild-1','shop','deco'],'name match ignores case, accents and spaces');
});
test('before recruitment, outside a game, or for wild/merchant NPCs nothing is hidden',()=>{
 assert.equal(projectRecruitedNpcsV1(actors,party('am_aiko'),resolve),actors);
 assert.equal(projectRecruitedNpcsV1(actors,null,resolve),actors,'editor / Tester keeps every NPC');
 assert.equal(projectRecruitedNpcsV1(actors,party('crea_fire'),resolve),actors,
  'owning a creature never removes the wild creature of the same species');
 assert.equal(projectRecruitedNpcsV1(actors,party('unknown'),resolve),actors);
 assert.equal(actors.length,6,'authored placements are never mutated');
 assert.equal(normalizeRecruitNameV1('  Élodie  Noire '),'elodie noire');
});
test('the projection feeds drawing, dialogs and trainer checks through npcActorsWithDefinitions',()=>{
 const sculpt=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
 assert.match(sculpt,/function npcActorsWithDefinitions\(\)[\s\S]*?projectRecruitedNpcsV1\(remaining,scopedEncounter\?\.party\?\?null,/);
});
