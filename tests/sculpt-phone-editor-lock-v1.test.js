import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
  SCULPT_PHONE_EDITOR_LOCK_QUERY,
  sculptEditorRequestedFromSearch,
  shouldLockSculptEditorOnPhone,
  shouldLockWorldEditorOnPhone
} from '../src/ui/sculpt-phone-editor-lock-v1.js';

test('map editor is locked on phones only, never in play or encounter test',()=>{
  assert.equal(shouldLockSculptEditorOnPhone({search:'',phoneMatches:true}),true);
  assert.equal(shouldLockSculptEditorOnPhone({search:'?worldAssembler=1&areaId=a',phoneMatches:true}),true);
  assert.equal(shouldLockSculptEditorOnPhone({search:'?universe=u1',phoneMatches:true}),true);
  assert.equal(shouldLockSculptEditorOnPhone({search:'',phoneMatches:false}),false);
  assert.equal(shouldLockSculptEditorOnPhone({search:'?play=1&adventureSession=s',phoneMatches:true}),false);
  assert.equal(shouldLockSculptEditorOnPhone({search:'?encounterTest=1',phoneMatches:true}),false);
  assert.equal(sculptEditorRequestedFromSearch('?play=0'),true);
  assert.equal(shouldLockSculptEditorOnPhone({search:'?phoneEditorLock=off',phoneMatches:true}),false);
});

test('phone query covers portrait and landscape touch phones, not mouse windows',()=>{
  assert.match(SCULPT_PHONE_EDITOR_LOCK_QUERY,/\(pointer: coarse\) and \(max-width: 599px\)/);
  assert.match(SCULPT_PHONE_EDITOR_LOCK_QUERY,/\(pointer: coarse\) and \(max-height: 599px\)/);
});

test('sculpt-lab installs the phone lock before the mobile shell and the editor boot',async()=>{
  const html=await readFile(new URL('../sculpt-lab.html',import.meta.url),'utf8');
  const lock=html.indexOf('attachSculptPhoneEditorLockV1(window)');
  assert.ok(lock>0);
  assert.ok(lock<html.indexOf('attachSculptMobileShellV1(window)'));
  assert.ok(lock<html.indexOf('src="./src/sculpt-lab-main.js'));
});

test('world editor is locked on phones whatever its parameters, never on PC or tablet',()=>{
  assert.equal(shouldLockWorldEditorOnPhone({search:'',phoneMatches:true}),true);
  assert.equal(shouldLockWorldEditorOnPhone({search:'?universe=u1',phoneMatches:true}),true);
  assert.equal(shouldLockWorldEditorOnPhone({search:'?createArea=1',phoneMatches:true}),true);
  assert.equal(shouldLockWorldEditorOnPhone({search:'?play=1',phoneMatches:true}),true);
  assert.equal(shouldLockWorldEditorOnPhone({search:'',phoneMatches:false}),false);
  assert.equal(shouldLockWorldEditorOnPhone({search:'?phoneEditorLock=off',phoneMatches:true}),false);
});

test('world-assembler installs the phone lock before the world editor boot',async()=>{
  const html=await readFile(new URL('../world-assembler.html',import.meta.url),'utf8');
  const lock=html.indexOf('attachWorldPhoneEditorLockV1(window)');
  assert.ok(lock>0);
  assert.ok(lock<html.indexOf('src="./src/builder/world-assembler-main.js'));
});
