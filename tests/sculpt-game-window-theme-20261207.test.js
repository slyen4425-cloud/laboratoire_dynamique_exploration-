import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSculptGameWindowThemeV1,attachSculptGameWindowThemeV1,SCULPT_GAME_WINDOW_THEME_SCHEMA_V1} from '../src/ui/sculpt-game-window-theme-v1.js';
test('only validated window colors, opacity and local image bytes cross the presentation boundary',()=>{
 const image=new Blob(['sample'],{type:'image/png'});
 assert.deepEqual(normalizeSculptGameWindowThemeV1({windowBg:'#123456',opacity:65,windowImage:image}),{windowBg:'#123456',opacity:65,windowImage:image});
 for(const theme of [{windowBg:'url(https://example.com)'},{opacity:2},{windowImage:'https://example.com/image.png'},{windowImage:new Blob(['x'],{type:'text/html'})}])
  assert.throws(()=>normalizeSculptGameWindowThemeV1(theme));
});
test('native window theme accepts only immediate same-origin parent and releases the previous image',()=>{
 const handlers=new Map(),values=new Map(),revoked=[];
 const target={dataset:{},style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)}};
 const parent={},root={parent,location:{origin:'https://example.test'},document:{documentElement:target},
  URL:{createObjectURL:()=> 'blob:local',revokeObjectURL:v=>revoked.push(v)},
  addEventListener:(k,v)=>handlers.set(k,v),removeEventListener:k=>handlers.delete(k)};
 const view=attachSculptGameWindowThemeV1(root),send=(source,origin,theme)=>handlers.get('message')({source,origin,data:{schema:SCULPT_GAME_WINDOW_THEME_SCHEMA_V1,theme}});
 assert.equal(target.dataset.sculptGameWindowThemeReady,'true');
 send({},root.location.origin,{windowBg:'#ffffff'});assert.equal(values.size,0);
 send(parent,'https://other.test',{windowBg:'#ffffff'});assert.equal(values.size,0);
 send(parent,root.location.origin,{windowBg:'#123456',opacity:65,windowImage:new Blob(['sample'],{type:'image/png'})});
 assert.equal(values.get('--sculpt-game-window-bg'),'#123456');
 assert.equal(values.get('--sculpt-game-window-opacity'),'0.65');
 assert.ok(values.get('--sculpt-game-window-image').includes('blob:local'));
 send(parent,root.location.origin,{});assert.equal(values.size,0);assert.deepEqual(revoked,['blob:local']);
 view.dispose();assert.equal(handlers.has('message'),false);assert.equal(target.dataset.sculptGameWindowThemeReady,undefined);
});
