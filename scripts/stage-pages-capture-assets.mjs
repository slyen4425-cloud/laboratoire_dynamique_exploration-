#!/usr/bin/env node
// Package ONLY the assets referenced by the official Capture visual catalog.
// The global-assets author branch (and its originals, ZIPs, drafts and .git)
// is never touched. The copied files retain their original relative paths.
import {readFileSync,mkdirSync,copyFileSync,statSync,existsSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join,posix,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

// Reuse the canonical Hub transport at its immutable approved commit.
// Only the transport and descriptor are downloaded, never another catalog.
const hubCommit='d4c5e5390abbb10bca51595f503f75d221dc35a2';
const transportFiles={
 "tools/prepare_official_release_media_v1.mjs": "9555c31cbd4d190d29448f5df32f79e2ba0ae187",
 "tools/materialize_veldra_release_v2.py": "8cfd06499e3386f9c12deaa7964af34769dcca1b",
 "tools/materialize_creature_release_replacements.py": "cccde0121a911886bead00bb1a38da3b818bd79e",
 "tools/capture_v2_pages_preview_pin.json": "fdd04532bb05b4cf231787f85bb20b721688e57d",
 "release-packs/veldra-animations-v2.json": "1bb495c79784cc9724b613e864979a0a00c7d756",
 "release-packs/dracendre-moussados-v2.json": "bc8550a9847f8703a2bf98440999527c0d749c43",
 "release-packs/voltige-v3.json": "56027469f5c6443fc86b01454fbd77b746b10a60",
 "release-packs/polocendre-v8-512.json": "d2defb658a7b6cb449fe7f42559bfcd423684238",
 "release-packs/manteor-v1.json": "313ff88e9b924cccb84b6683cae1f050edb01400",
 "release-packs/golems-v1.json": "18c346e37a52a9f9e25810acf28b94ec6193ac29",
 "release-packs/ephemus-v1.json": "4f1ab0e16b791890f8b9a40fded9c825dd043c76",
 "release-packs/animations-refaites-v1.json": "6b07ad4f344202be5effd67facd531cb8e2de92f"
};
async function prepareReleaseTransport(catalog){
 const rows=catalog.assets.filter(a=>/^capture\/creatures\/(veldra|braisombre|golem-moussu|voltige|cheval-de-feu|manteor|gravok|fonderak|astrolithe|ephemus|gemmor|gorice|lumilo|scarabacier|selachombre|sylvorne|veuve-jaune|pourpre|heriplante)\/release-v[1238]\//.test(a.resource?.file??''));
 if(!rows.length)return {files:new Map(),proof:[],dispose(){}};
 const work=mkdtempSync(join(tmpdir(),'exploration-release-transport-'));
 let prepared;
 try{
  for(const [rel,expected] of Object.entries(transportFiles)){
   const response=await fetch('https://raw.githubusercontent.com/slyen4425-cloud/Zombicide-40k/'+hubCommit+'/'+rel,
    {signal:AbortSignal.timeout(60000)});
   if(!response.ok)throw Error('Transport Release officiel indisponible : '+rel);
   const bytes=Buffer.from(await response.arrayBuffer());
   const blobSha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   if(blobSha!==expected)throw Error('Transport Release modifié : '+rel);
   const target=join(work,rel);
   mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes);
  }
  const pin=JSON.parse(readFileSync(join(work,'tools/capture_v2_pages_preview_pin.json'),'utf8'));
  const {prepareOfficialReleaseMediaV1}=await import(pathToFileURL(join(work,'tools/prepare_official_release_media_v1.mjs')).href);
  // Match the canonical Hub publisher's pinned Pillow version.
  const pythonDeps=join(work,'python');
  execFileSync('python3',['-m','pip','install','--target',pythonDeps,'Pillow==11.3.0'],{stdio:'inherit',timeout:120000});
  const previousPythonPath=process.env.PYTHONPATH;
  process.env.PYTHONPATH=[pythonDeps,previousPythonPath].filter(Boolean).join(':');
  try{
   const prefixes={'veldra-animations-v2':['capture/creatures/veldra/release-v2/'],'dracendre-moussados-v2':['capture/creatures/braisombre/release-v2/','capture/creatures/golem-moussu/release-v2/'],'voltige-v3':['capture/creatures/voltige/release-v3/'],'polocendre-v8-512':['capture/creatures/cheval-de-feu/release-v8/'],'manteor-v1':['capture/creatures/manteor/release-v1/'],'golems-v1':['gravok','fonderak','astrolithe'].map(n=>'capture/creatures/'+n+'/release-v1/'),'ephemus-v1':['capture/creatures/ephemus/release-v1/'],'animations-refaites-v1':['gemmor','gorice','lumilo','scarabacier','selachombre','sylvorne','veuve-jaune','pourpre','heriplante'].map(n=>'capture/creatures/'+n+'/release-v1/')};
   const packs=pin.releaseMediaPacks.filter(p=>prefixes[p.id]?.some(prefix=>rows.some(row=>row.resource.file.startsWith(prefix))));
   prepared=prepareOfficialReleaseMediaV1({catalog,packs});
  }finally{
   if(previousPythonPath===undefined)delete process.env.PYTHONPATH;
   else process.env.PYTHONPATH=previousPythonPath;
  }
  return {files:prepared.files,proof:prepared.proof,dispose(){try{prepared.dispose();}finally{rmSync(work,{recursive:true,force:true});}}};
 }catch(error){try{prepared?.dispose();}finally{rmSync(work,{recursive:true,force:true});}throw error;}
}

const source=resolve(process.argv[2]??'capture-source');
const dest=resolve(process.argv[3]??'site/preview/encounters-v80/capture-assets');
const catalogPath='data/assets/catalog/global-visual-assets.v1.json';
const library='assets/library/';
function safeRel(value){
 if(typeof value!=='string'||!value||value.startsWith('/')||value.includes('\\'))throw Error('Chemin Capture interdit: '+value);
 const normalized=posix.normalize(value);
 if(normalized==='.'||normalized==='..'||normalized.startsWith('../')||normalized!==value)throw Error('Chemin Capture non canonique: '+value);
 return normalized;
}
function full(base,rel){return join(base,safeRel(rel));}
function stage(rel,releaseFiles){
 const src=rel.startsWith(library)?releaseFiles.get(rel.slice(library.length))??full(source,rel):full(source,rel);
 const target=full(dest,rel);
 if(!existsSync(src)||!statSync(src).isFile())throw Error('Asset Capture publié manquant: '+rel);
 mkdirSync(dirname(target),{recursive:true});
 copyFileSync(src,target);
 if(statSync(src).size!==statSync(target).size)throw Error('Copie Capture corrompue: '+rel);
 return statSync(src).size;
}
const catalog=JSON.parse(readFileSync(full(source,catalogPath),'utf8'));
if(!Array.isArray(catalog.assets)||catalog.assets.length<300||catalog.storage?.libraryRoot!==library)
 throw Error('Catalogue Capture global non validé : refus de publication');
const needed=new Set([catalogPath]);
for(const asset of catalog.assets){
 const res=asset?.resource;
 if(!res||(!res.file&&!res.manifest))throw Error('Asset Capture sans fichier référencé: '+asset?.id);
 if(res.file)needed.add(library+safeRel(res.file));
 if(res.manifest){
  const manifestRel=library+safeRel(res.manifest);
  needed.add(manifestRel);
  const value=JSON.parse(readFileSync(full(source,manifestRel),'utf8'));
  const folder=posix.dirname(res.manifest);
  const relatives=[...(Array.isArray(value.frames)?value.frames:[]),...(value.atlas?[value.atlas]:[])];
  if(relatives.length===0)throw Error('Manifest sans frames ni atlas: '+manifestRel);
  for(const rel of relatives){
   if(typeof rel!=='string')throw Error('Frame non textuelle : '+manifestRel);
   needed.add(library+safeRel(posix.join(folder,safeRel(rel))));
  }
 }
}
const release=await prepareReleaseTransport(catalog);
try{
let bytes=0;
const files=process.argv.includes('--release-only')?[...release.files.keys()].map(rel=>library+rel):[...needed].sort();
for(const rel of files)bytes+=stage(rel,release.files);
console.log(JSON.stringify({
 type:'capture-public-assets-v1',catalog:catalog.catalogId,assets:catalog.assets.length,
 stagedFiles:files.length,bytes,releaseMedia:release.proof,source:'Combat global-assets',dest,
 statement:'Only catalog-referenced files. No author originals or archives deleted.'
}));
}finally{release.dispose();}
