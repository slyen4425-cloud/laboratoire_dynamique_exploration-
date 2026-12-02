// CI-only standalone ergonomic review of the real native inspector.
// Not a game, world editor, alternate navigation engine or Pages release.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {Script} from 'node:vm';
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Missing source revision');
const [model,ui,lab,art]=await Promise.all([
 readFile('src/world/world-object-passage-profile-v1.js','utf8'),
 readFile('src/ui/sculpt-object-passage-controls-v1.js','utf8'),
 readFile('sculpt-lab.html','utf8'),
 readFile('assets/exploration/objects/bridges/bridge_stone_arch_2p5d_diagonal_right_01.webp')
]);
const markup=lab.match(/<details id="object-passage-profile"[\s\S]*?<\/details>/)?.[0];
if(!markup)throw Error('Native passage inspector missing');
const importLine="import {PASSAGE_GRID_V1 as N,blankObjectPassageProfileV1,normalizeObjectPassageProfileV1} from '../world/world-object-passage-profile-v1.js';";
if(!ui.startsWith(importLine))throw Error('Unexpected native UI import contract');
const native=model.replace(/^export /gm,'')+'\nconst N=PASSAGE_GRID_V1;\n'+ui.slice(importLine.length).replace(/^export /gm,'');
const imageData='data:image/webp;base64,'+art.toString('base64');
const adapter=
"const root=document.getElementById('object-passage-profile'),status=document.getElementById('review-status'),out=document.getElementById('review-json');\n"+
"let art=null,token=0,localUrl=null;\n"+
"const fixture={id:'review-only',kind:'bridge',visual:{assetId:'review-only-bridge'},overrides:{passageProfiles:[]}};\n"+
"const controller=mountSculptObjectPassageControlsV1({root,getSelected:()=>fixture,resolve:o=>({...o,passageProfile:o.overrides.passageProfiles[0]}),imageFor:()=>art,assetFor:()=>null,onCommit:patch=>{fixture.overrides={...fixture.overrides,...patch};out.value=JSON.stringify(fixture.overrides.passageProfiles,null,2);status.textContent=patch.passageProfiles.length?'Profil enregistré dans cette recette. Rouvre pour vérifier.':'Profil réinitialisé.';}});\n"+
"async function load(url,temporary=false){const mine=++token;const img=new Image();try{img.src=url;await img.decode();if(mine!==token){if(temporary)URL.revokeObjectURL(url);return;}controller.close();if(localUrl)URL.revokeObjectURL(localUrl);localUrl=temporary?url:null;art=img;fixture.overrides={passageProfiles:[]};out.value='[]';root.open=true;controller.sync();root.querySelector('[data-passage=open]').click();status.textContent='Sprite prêt. Peins et enregistre le profil de test.';}catch(e){if(temporary)URL.revokeObjectURL(url);if(mine===token)status.textContent='Image non décodable.';}}\n"+
"document.getElementById('review-image').addEventListener('change',e=>{const f=e.target.files[0];if(f){if(f.size>8*1024*1024){status.textContent='Image de test trop volumineuse (8 Mio maximum).';return;}load(URL.createObjectURL(f),true);}});\n"+
"document.getElementById('review-official').addEventListener('click',()=>load("+JSON.stringify(imageData)+"));\n"+
"load("+JSON.stringify(imageData)+");\n";
const bundle=native+'\n'+adapter;
// Parse the exact inlined JS before exposing it as a downloadable artifact.
new Script(bundle,{filename:'object-passage-mobile-review-inline.js'});
if(/<\/script/i.test(bundle))throw Error('Unexpected script terminator');
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GenSRPG — Recette tactile passage</title><style>'+
'html{color-scheme:dark}body{font:16px system-ui,sans-serif;background:#101b22;color:#e8f4f3;margin:0;padding:12px}main{max-width:760px;margin:auto}h1{font-size:1.35rem;margin:0 0 8px}p,small{line-height:1.4}label{display:block;margin:8px 0}button,select,input{font:inherit;max-width:100%}button,select{min-height:44px;margin:3px;padding:8px;border:1px solid #6b9b9a;border-radius:6px;background:#233b43;color:#fff}input[type=range]{width:100%}canvas{display:block;box-sizing:border-box}output{display:block;margin:7px 0}summary{cursor:pointer;min-height:36px}textarea{width:100%;box-sizing:border-box;min-height:85px;font:12px monospace}code{overflow-wrap:anywhere}button:disabled{opacity:.5}[hidden]{display:none!important}</style></head><body><main>'+
'<h1>GenSRPG — Recette tactile passage / occlusion</h1><p>Composant natif du laboratoire, sans carte ni moteur de déplacement. Cette page ne modifie aucun monde ou sauvegarde. Révision : <code>'+sha+'</code>.</p>'+
'<button id="review-official" type="button">Recharger le pont officiel</button><label>Ou tester ton propre sprite fixe <input id="review-image" type="file" accept="image/png,image/webp,image/jpeg"></label>'+
markup+'<output id="review-status" role="status">Chargement…</output><label>Profil de test enregistré (JSON, lecture seule)<textarea id="review-json" readonly>\\[\\]</textarea></label>'+
'<p>Recette : peins comme avant. Pour un contour complexe, choisis les points multiples, glisse les points jaunes et touche les + sur les bords. Peins vert/rouge/bleu, superposer deux masques, essayer gomme et annuler/rétablir, enregistrer puis rouvrir. Aucun test de déplacement du héros n’est réalisé par cette page.</p></main><script>'+bundle+'</script></body></html>';
const clean=html.replace('readonly>\\[\\]','readonly>[]');
if(Buffer.byteLength(clean)>512*1024)throw Error('Review artifact exceeds 512 KiB');
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/object-passage-mobile-review.html',clean);
console.log('Native mobile review HTML generated:',Buffer.byteLength(clean),'bytes, source',sha);
