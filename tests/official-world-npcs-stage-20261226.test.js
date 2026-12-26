import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {stageOfficialWorldNpcs} from '../scripts/stage-official-world-npcs.mjs';

const sha=v=>createHash('sha256').update(v).digest('hex');
const media=[{definition:{id:'npc.user.a'}}];
const exported=Buffer.from(JSON.stringify({npcMedia:media}));
test('official NPC sheets are written only from the pinned Release bytes',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'npcs-'));
 writeFileSync(join(dir,'monde-alpha.release.v1.json'),JSON.stringify({npcs:{ids:['npc.user.a'],sha256:sha(JSON.stringify(media)),
  source:{url:'https://example.invalid/w.json',size:exported.length,sha256:sha(exported)}}}));
 writeFileSync(join(dir,'monde-alpha.npcs-extra.v1.json'),JSON.stringify({schema:'gensrpg.exploration.official-world-npcs-extra.v1',npcs:[]}));
 const out=join(dir,'Monde_alpha.npcs.json');
 await assert.rejects(stageOfficialWorldNpcs(dir,{fetcher:async()=>new Response('{}')}),/modifiée/);
 assert.equal(existsSync(out),false);
 assert.equal((await stageOfficialWorldNpcs(dir,{fetcher:async()=>new Response(exported)})).npcs,1);
 assert.equal(readFileSync(out,'utf8'),JSON.stringify(media));
});
