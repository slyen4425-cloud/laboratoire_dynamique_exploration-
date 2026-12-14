import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterWorldLibraryV1} from '../src/builder/world-library-view-v1.js';
const records=Object.freeze([{id:'Zone 10',areaCount:1},{id:'Forêt',areaCount:9},{id:'Zone 2',areaCount:2}].map(Object.freeze));
test('world library filtering ignores accents and sorts without changing source records',()=>{
 assert.deepEqual(filterWorldLibraryV1(records).map(x=>x.id),['Forêt','Zone 2','Zone 10']);
 assert.deepEqual(filterWorldLibraryV1(records,{query:' FORET '}).map(x=>x.id),['Forêt']);
 assert.deepEqual(filterWorldLibraryV1(records,{sort:'name-desc'}).map(x=>x.id),['Zone 10','Zone 2','Forêt']);
 assert.deepEqual(filterWorldLibraryV1(records,{sort:'areas'}).map(x=>x.id),['Forêt','Zone 2','Zone 10']);
 assert.deepEqual(filterWorldLibraryV1(records,{query:'absent'}),[]);
 assert.deepEqual(records.map(x=>x.id),['Zone 10','Forêt','Zone 2']);
});
test('existing native world manager exposes search, sort and archive export without opening another world',()=>{
 const html=readFileSync(new URL('../world-assembler.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../src/builder/world-assembler-main.js',import.meta.url),'utf8');
 for(const id of ['world-library-search','world-library-sort','world-library-count','world-library-export'])assert.ok(html.includes('id="'+id+'"'));
 const start=js.indexOf("if(libraryExport)on(libraryExport,'click'");
 const end=js.indexOf("on(byId('world-library-delete')",start);
 const handler=js.slice(start,end);
 assert.ok(handler.includes('await access.load(id)'));
 assert.ok(handler.includes('await exportWorldWithArenasV1(document)'));
 assert.doesNotMatch(handler,/access\.(activate|archive|remove|saveDraft)\(/);
 assert.ok(js.includes("byId('world-library-delete').disabled=Boolean(worldProjects)||!selected"));
});
