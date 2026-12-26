// Immutable official source; all installation goes through the native owner.
import {importWorldBuilderDocument} from '../builder/world-builder-draft.js';
import {decodeWorldNpcBundleV1} from '../actors/user-npc-definition-v1.js';
import {createUserNpcStoreV1} from './user-npc-store-v1.js';
const manifestUrl=new URL('../../assets/worlds/monde-alpha.release.v1.json',import.meta.url);
const hex=/^[a-f0-9]{64}$/;
// Downloads one release file and refuses any byte that the manifest did not pin.
async function pinnedText(name,sha256,label,{fetcher,subtle}){
 const url=new URL(name,manifestUrl);
 url.searchParams.set('revision',sha256);
 const raw=await fetcher(url);
 if(!raw.ok)throw Error(label+' : indisponible');
 const bytes=await raw.arrayBuffer();
 const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==sha256)throw Error('Intégrité invalide : '+label);
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
export async function loadOfficialWorldShowcaseV1({fetcher=globalThis.fetch,subtle=globalThis.crypto?.subtle}={}){
 if(typeof fetcher!=='function'||!subtle)throw Error('Chargement officiel indisponible');
 const response=await fetcher(manifestUrl,{cache:'no-cache'});
 if(!response.ok)throw Error('Catalogue officiel indisponible');
 const release=await response.json();
 const npcs=release.npcs;
 if(release.schema!=='gensrpg.exploration.official-world.v1'||release.id!=='Monde_alpha'||!hex.test(release.sha256)||
  (npcs!==undefined&&(!hex.test(npcs?.sha256)||!Array.isArray(npcs.ids))))throw Error('Catalogue officiel invalide');
 const document=importWorldBuilderDocument(await pinnedText('Monde_alpha.world.json',release.sha256,'Monde Alpha officiel',{fetcher,subtle}));
 if(document.id!==release.id)throw Error('Identifiant officiel incompatible');
 return {document,revision:release.sha256,npcs:npcs??null};
}
// The authored NPC sheets of the official world. Only absent ones are added: a
// sheet already on this device (the author's own edit) always wins, and nothing
// is downloaded once they are all there.
export async function ensureOfficialWorldNpcsV1(npcs,{fetcher=globalThis.fetch,subtle=globalThis.crypto?.subtle,getNpcStore=createUserNpcStoreV1}={}){
 if(!npcs?.ids.length)return 0;
 const store=await getNpcStore(),absent=new Set();
 for(const id of npcs.ids)if(!await store.get(id))absent.add(id);
 if(!absent.size)return 0;
 const bundles=JSON.parse(await pinnedText('Monde_alpha.npcs.json',npcs.sha256,'PNJ officiels',{fetcher,subtle}));
 const records=bundles.map(decodeWorldNpcBundleV1).filter(record=>absent.has(record.id));
 if(records.length!==absent.size)throw Error('PNJ officiels incomplets');
 await store.addMissing(records);
 return records.length;
}
export async function ensureOfficialWorldShowcaseV1(access,options){
 const {document,revision,npcs}=await loadOfficialWorldShowcaseV1(options);
 // A missing NPC file must not hide the world: it is retried at the next opening.
 let npcError=null;
 try{await ensureOfficialWorldNpcsV1(npcs,options);}catch(error){npcError=String(error?.message??error);}
 const installed=access.installOfficialShowcase(document,{revision});
 return npcError===null?installed:Object.freeze({...await installed,npcError});
}
