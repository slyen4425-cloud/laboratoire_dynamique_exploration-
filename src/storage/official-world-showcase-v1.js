// Immutable official source; all installation goes through the native owner.
import {importWorldBuilderDocument} from '../builder/world-builder-draft.js';
const manifestUrl=new URL('../../assets/worlds/monde-alpha.release.v1.json',import.meta.url);
export async function loadOfficialWorldShowcaseV1({fetcher=globalThis.fetch,subtle=globalThis.crypto?.subtle}={}){
 if(typeof fetcher!=='function'||!subtle)throw Error('Chargement officiel indisponible');
 const response=await fetcher(manifestUrl,{cache:'no-cache'});
 if(!response.ok)throw Error('Catalogue officiel indisponible');
 const release=await response.json();
 if(release.schema!=='gensrpg.exploration.official-world.v1'||release.id!=='Monde_alpha'||!(/^[a-f0-9]{64}$/).test(release.sha256))throw Error('Catalogue officiel invalide');
 const url=new URL('Monde_alpha.world.json',manifestUrl);
 url.searchParams.set('revision',release.sha256);
 const raw=await fetcher(url);
 if(!raw.ok)throw Error('Monde Alpha officiel indisponible');
 const bytes=await raw.arrayBuffer();
 const digest=Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==release.sha256)throw Error('Intégrité du monde officiel invalide');
 const document=importWorldBuilderDocument(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(document.id!==release.id)throw Error('Identifiant officiel incompatible');
 return {document,revision:digest};
}
export async function ensureOfficialWorldShowcaseV1(access,options){
 const {document,revision}=await loadOfficialWorldShowcaseV1(options);
 return access.installOfficialShowcase(document,{revision});
}
