import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {npcOwnUniverseTextV1,mountNpcOwnUniverseWordsV1} from '../src/actors/npc-own-universe-words-v1.js';

test('an own universe speaks of characters, idempotently',()=>{
 const out=npcOwnUniverseTextV1('Créature publiée · Créature errante');
 assert.equal(out,'Personnage de l’univers · Personnage errant');
 assert.equal(npcOwnUniverseTextV1(out),out);
});
test('Monster InvoC keeps its words and the editor mounts the module',async()=>{
 assert.equal(mountNpcOwnUniverseWordsV1({document:null,search:''})('Créature errante'),'Créature errante');
 const editor=await readFile(new URL('../src/actors/npc-editor-v1.js',import.meta.url),'utf8');
 assert.match(editor,/words=mountNpcOwnUniverseWordsV1\(/);
});
