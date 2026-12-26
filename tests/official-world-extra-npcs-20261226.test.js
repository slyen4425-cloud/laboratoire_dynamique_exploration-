import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composeOfficialWorldExtraNpcsV1} from '../src/storage/official-world-npc-compose-v1.js';
import {decodeWorldNpcBundleV1} from '../src/actors/user-npc-definition-v1.js';
import {compileWorldQuestProgressionV1} from '../src/world/world-quest-progression-v1.js';

const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root));
const json=path=>JSON.parse(read(path));
const manifest=json('assets/worlds/monde-alpha.release.v1.json');
const spec=json('assets/worlds/monde-alpha.npcs-extra.v1.json');
const world=json('assets/worlds/Monde_alpha.world.json');

test('the added characters build into ordinary editable NPC sheets, identically each time',async()=>{
 const first=await composeOfficialWorldExtraNpcsV1(spec,read);
 assert.deepEqual(await composeOfficialWorldExtraNpcsV1(spec,read),first);
 assert.equal(first.length,13);
 for(const record of first.map(decodeWorldNpcBundleV1))assert.ok(manifest.npcs.ids.includes(record.id),record.name);
 for(const area of world.areas)for(const actor of area.actors)
  assert.ok(manifest.npcs.ids.includes(actor.actorDefinitionId),area.id+' '+actor.id);
});
test('the official scenario compiles and keeps the author quest and guardian',()=>{
 const definition=compileWorldQuestProgressionV1(world);
 assert.equal(definition.quests.length,11);
 assert.equal(definition.quests[0].name,'Du foin pour les poules');
 assert.equal(definition.gates.length,1);
 assert.equal(definition.pickups.length,10);
});
