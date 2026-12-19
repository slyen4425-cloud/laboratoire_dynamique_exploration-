import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pinchView,shellShouldBeActive,SCULPT_MOBILE_SHELL_MORE_IDS} from '../src/ui/sculpt-mobile-shell-v1.js';

const clampZoom=v=>Math.max(.32,Math.min(2.4,v));

test('pinch keeps the world point under the fingers and respects editor zoom limits',()=>{
  const start={startZoom:1,startPan:{x:10,y:20},startMid:{x:110,y:120},startDist:100,clampZoom};
  const doubled=pinchView({...start,mid:{x:110,y:120},dist:200});
  assert.equal(doubled.zoom,2);
  // world point (100,100) stays at screen (110,120)
  assert.equal(doubled.pan.x+100*doubled.zoom,110);
  assert.equal(doubled.pan.y+100*doubled.zoom,120);
  const panned=pinchView({...start,mid:{x:150,y:100},dist:100});
  assert.deepEqual(panned,{zoom:1,pan:{x:50,y:0}});
  assert.equal(pinchView({...start,mid:start.startMid,dist:1000}).zoom,2.4);
  assert.equal(pinchView({...start,mid:start.startMid,dist:1}).zoom,.32);
});

test('mobile shell stays off on desktop, in Tester and in play mode',()=>{
  const classes=(...names)=>({contains:n=>names.includes(n)});
  assert.equal(shellShouldBeActive({mediaMatches:true,bodyClasses:classes()}),true);
  assert.equal(shellShouldBeActive({mediaMatches:false,bodyClasses:classes()}),false);
  assert.equal(shellShouldBeActive({mediaMatches:true,bodyClasses:classes('navigation-testing')}),false);
  assert.equal(shellShouldBeActive({mediaMatches:true,bodyClasses:classes('sculpt-play-mode')}),false);
});

test('Plus sheet only proxies existing editor buttons; brushes yield to a pinch',async()=>{
  const html=await readFile(new URL('../sculpt-lab.html',import.meta.url),'utf8');
  for(const id of SCULPT_MOBILE_SHELL_MORE_IDS)assert.match(html,new RegExp(`id="${id}"`));
  assert.match(html,/src\/ui\/sculpt-mobile-shell-v1\.css/);
  assert.match(html,/attachSculptMobileShellV1\(window\)/);
  const main=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
  assert.match(main,/function begin\(event\)\{\n  if\(navigationTesting\)return;\n[^\n]*\n  if\(sculptTouchCamera\?\.owns\(event\)\)return;/);
  assert.match(main,/function stroke\(event\)\{\n  if\(sculptTouchCamera\?\.owns\(event\)\)return;/);
  const css=await readFile(new URL('../src/ui/sculpt-mobile-shell-v1.css',import.meta.url),'utf8');
  // Every phone rule excludes Tester and play mode.
  for(const line of css.split('\n').filter(l=>l.startsWith('body.mobile-shell-on')&&!l.startsWith('body.mobile-shell-on{')))
    assert.match(line,/:not\(\.navigation-testing,\.sculpt-play-mode\)/,line);
});
