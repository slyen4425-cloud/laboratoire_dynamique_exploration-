import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('an adventure party may hold a playable hero plus six allies',()=>{
 const src=readFileSync(new URL('../src/encounters/adventure-playing-party-v1.js',import.meta.url),'utf8');
 assert.match(src,/reserve\.length>6/);
 assert.doesNotMatch(src,/reserve\.length>5/);
});
