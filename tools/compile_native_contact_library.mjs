// Authoring tool: all currently solid native ObjectDefinitions and all their
// visual variants. The generated data is compact and independent of image loading.
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {listNativeObjectDefinitions} from '../src/objects/object-definition-catalog.js';
import {resolveWorldObjectAsset} from '../src/assets/world-object-asset-adapter.js';
import {contactProfileFromAlphaGridV1} from '../src/assets/contact-alpha-profile-v1.js';

const structural=new Set(['bridge','stairs','ramp']);
const entries=new Map();
for(const d of listNativeObjectDefinitions()){
 if(structural.has(d.kind)||d.id.startsWith('objectdef.relief.'))continue;
 // Preserve explicit non-solid decor; Sculpt's current solid types remain solid.
 if(!['building','tree','rock'].includes(d.kind)&&d.collision?.role!=='obstacle'&&d.footprint?.enabled!==true)continue;
 for(const id of new Set([d.visual?.assetId,...(d.visual?.variants??[]).map(v=>v.assetId)].filter(Boolean))){
  const asset=resolveWorldObjectAsset(id);
  if(!asset?.path)throw Error('Missing native asset '+id);
  if(entries.has(id)&&entries.get(id).kind!==d.kind)throw Error('Incompatible shared asset '+id);
  entries.set(id,{id,kind:d.kind,path:asset.path,animation:asset.animation??null});
 }
}
const ordered=[...entries.values()].sort((a,b)=>a.id.localeCompare(b.id,'en'));
const decoded=spawnSync('python3',['tools/decode_native_contact_alpha.py'],{input:JSON.stringify(ordered),encoding:'utf8',maxBuffer:24*1024*1024});
if(decoded.status!==0)throw Error(decoded.stderr||'Sprite decoder failed');
const profiles={},fallback=[];
for(const data of JSON.parse(decoded.stdout)){
 if(data.error)throw Error(data.id+': '+data.error);
 const p=contactProfileFromAlphaGridV1(Uint8Array.from(data.grid,c=>c==='1'?1:0),entries.get(data.id).kind);
 if(p)profiles[data.id]=p;else fallback.push(data.id);
}
const manifest={version:1,eligible:ordered.length,fallback,profiles};
if(process.argv.includes('--write'))writeFileSync('src/core/sculpt-native-contact-library-v1.json',JSON.stringify(manifest)+'\n');
else{
 console.log('CONTACT_LIBRARY_SUMMARY '+JSON.stringify({eligible:ordered.length,masks:Object.keys(profiles).length,fallback}));
 // Small independently recoverable lines; CI log output does not truncate JSON.
 for(const [id,p] of Object.entries(profiles))console.log('CONTACT_LIBRARY_ROW '+JSON.stringify([id,p]));
}
