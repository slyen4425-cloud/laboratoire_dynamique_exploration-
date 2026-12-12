import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadOfficialChampionArtsV1,projectNpcChampionArtsV1,filterNpcVisualEntriesV1} from '../src/actors/npc-visual-library-v1.js';
const root=new URL('../assets/exploration/actors/champions/',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('catalog.json',root),'utf8'));
test('ten champions match all elemental arenas and retain independent PNG art',async()=>{
 const rows=await loadOfficialChampionArtsV1({baseUrl:'https://example.test/lab/npc-editor.html',
 resolveUrl:p=>new URL(p,'https://example.test/lab/').href,
 fetchImpl:async url=>{assert.equal(url,'https://example.test/lab/assets/exploration/actors/champions/catalog.json');return {ok:true,json:async()=>catalog};}});
 assert.deepEqual(catalog.champions.map(c=>c.element).sort(),['air','arcane','eau','feu','foudre','glace','lumiere','nature','tenebres','terre']);
 assert.equal(new Set(rows.map(r=>r.id)).size,10);
 assert.equal(filterNpcVisualEntriesV1(rows,{category:'Glace'}).length,1);
 for(const [i,row] of rows.entries()){
  const entry=catalog.champions[i], bytes=readFileSync(new URL(entry.file,root));
  assert.equal(row.kind,'champion');assert.equal(row.thumbUrl,row.sourceUrl);
  assert.equal(bytes.readUInt32BE(0),0x89504e47);
  assert.equal(bytes.readUInt32BE(16),entry.width);assert.equal(bytes.readUInt32BE(20),entry.height);
  assert.equal(bytes[25],6);
  assert.ok(readFileSync(new URL('../assets/exploration/objects/buildings/arenas/arene_'+entry.element+'_2p5d.webp',import.meta.url)).length);
 }
});
test('reject duplicate and noncanonical art paths',()=>{
 assert.throws(()=>projectNpcChampionArtsV1({...catalog,champions:[{element:'air',label:'Air',file:'../x.png'}]},p=>p));
 assert.throws(()=>projectNpcChampionArtsV1({...catalog,champions:[catalog.champions[0],catalog.champions[0]]},p=>p));
});
test('champion uses the existing map visual and independent portrait without changing role',()=>{
 const html=readFileSync(new URL('../npc-editor.html',import.meta.url),'utf8');
 const editor=readFileSync(new URL('../src/actors/npc-editor-v1.js',import.meta.url),'utf8');
 assert.match(html,/data-npc-visual-tab="champion"/);
 assert.match(editor,/if\(source.kind==='champion'\)\{[^}]*chosenLibraryPortrait=file;[^}]*updatePortrait\(\);\s*\}/);
 assert.match(editor,/chosenLibraryImage=file;chosenLibraryDirections=loadedDirections;/);
 assert.doesNotMatch(editor,/if\(source.kind==='champion'\)\{[^}]*return;/);
 assert.match(editor,/else \$\('npc-mode'\).value='image'/);
 assert.match(editor,/await uploaded\(chosenLibraryPortrait\)/);
 assert.match(editor,/chosenLibraryDirections=null;chosenLibraryPortrait=null;/);
});
