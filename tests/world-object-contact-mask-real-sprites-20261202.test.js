import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {compileWorldObjectContactMaskV1} from '../src/core/world-object-contact-mask-v1.js';

test('approved native sprite sources produce nontrivial contact masks without altering assets',()=>{
  const process=spawnSync('python3',['tools/compile_native_contact_pilot.py'],{encoding:'utf8'});
  assert.equal(process.status,0,process.stderr);
  const profiles=JSON.parse(process.stdout);
  assert.equal(Object.keys(profiles).length,2);
  for(const [id,p] of Object.entries(profiles)){
    assert.ok(compileWorldObjectContactMaskV1(p.contactMask),id);
    assert.ok(p.contactMask.rows.some(r=>r.includes('0')),id);
    assert.ok(p.contactMask.rows.some(r=>r.includes('1')),id);
    assert.ok(p.offsetY<0&&p.offsetY>-.5,id);
  }
  console.log('REAL_CONTACT_PILOT_JSON '+JSON.stringify(profiles));
});
