// The official NPC sheets carry their images (11 MB): they stay in the author's
// Release, never in Git. Each publisher downloads that one pinned export and
// writes the sheets next to the world, with those built from the game's own art.
// Fails closed on any different byte.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {composeOfficialWorldExtraNpcsV1,OFFICIAL_WORLD_EXTRA_NPCS_FILE_V1} from '../src/storage/official-world-npc-compose-v1.js';
import {fileURLToPath,pathToFileURL} from 'node:url';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=fileURLToPath(new URL('..',import.meta.url));
export async function stageOfficialWorldNpcs(worldsDir,{fetcher=globalThis.fetch}={}){
 const {npcs}=JSON.parse(readFileSync(join(worldsDir,'monde-alpha.release.v1.json'),'utf8'));
 if(!npcs)return null;
 const response=await fetcher(npcs.source.url,{signal:AbortSignal.timeout(300000)});
 if(!response.ok)throw Error('Release du monde officiel indisponible : '+response.status);
 const raw=Buffer.from(await response.arrayBuffer());
 if(raw.length!==npcs.source.size||sha256(raw)!==npcs.source.sha256)throw Error('Release du monde officiel modifiée');
 const extra=JSON.parse(readFileSync(join(worldsDir,OFFICIAL_WORLD_EXTRA_NPCS_FILE_V1),'utf8'));
 const bytes=Buffer.from(JSON.stringify([...JSON.parse(raw.toString('utf8')).npcMedia,
  ...await composeOfficialWorldExtraNpcsV1(extra,path=>readFileSync(join(root,path)))]));
 if(sha256(bytes)!==npcs.sha256)throw Error('Fiches PNJ officielles différentes du manifeste');
 writeFileSync(join(worldsDir,'Monde_alpha.npcs.json'),bytes);
 return {npcs:npcs.ids.length,bytes:bytes.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
 console.log(JSON.stringify(await stageOfficialWorldNpcs(resolve(process.argv[2]??'site/assets/worlds'))));
