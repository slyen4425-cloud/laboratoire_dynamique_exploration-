import test from 'node:test';
import assert from 'node:assert/strict';
import {blankObjectPassageProfileV1,normalizeObjectPassageProfileV1} from '../src/world/world-object-passage-profile-v1.js';
import {sculptNavigationRoute} from '../src/core/sculpt-navigation-collision.js';
import {sculptStairCorridor,sculptStairSupportGeometry} from '../src/core/sculpt-stair-traversal.js';
import {createSculptTerrain} from '../src/world/sculpt-height-model.js';
const rows=fn=>Array.from({length:32},(_,y)=>Array.from({length:32},(_,x)=>String(fn(x,y))).join(''));
const base=blankObjectPassageProfileV1('fixture');
const red=normalizeObjectPassageProfileV1({...base,rows:rows(x=>x===16?2:0)});
const bridge={id:'bridge',kind:'bridge',transform:{x:210,y:168,rotationDeg:0,scaleX:1,scaleY:1},baseSize:{length:196,width:54},traversal:{enabled:true,lengthRatio:1,widthRatio:1}};
const ground={locomotion:{modes:['ground']},radius:3};
test('red bridge mask stops ground approach even outside carrier and is not a flight blocker',()=>{
 const terrain=createSculptTerrain({width:18,height:16});
 const actor={...ground,x:210,y:115};
 const config={terrain,bridges:[{...bridge,passageProfile:red}]};
 assert.equal(sculptNavigationRoute({terrain,bridges:[bridge]},actor,210,150).reason,null);
 assert.equal(sculptNavigationRoute(config,actor,210,150).reason?.kind,'object-passage-mask');
 assert.equal(sculptNavigationRoute(config,{...actor,locomotion:{modes:['fly']}},210,150).reason,null);
});
test('red V2 exterior cells are still real barriers on a flat bridge',()=>{
 const p=(x,y)=>({x,y});
 const profile=normalizeObjectPassageProfileV1({...base,version:2,sections:[{t:0,left:p(.1,.325),right:p(.1,.675)},{t:1,left:p(.9,.325),right:p(.9,.675)}],rows:rows((x,y)=>x>=15&&x<=17&&y>=6&&y<=9?2:0)});
 assert.ok(profile);
 const terrain=createSculptTerrain({width:18,height:16});
 const actor={...ground,x:210,y:100};
 assert.equal(sculptNavigationRoute({terrain,bridges:[{...bridge,passageProfile:profile}]},actor,210,145).reason?.kind,'object-passage-mask');
});
test('ground below an elevated bridge retains its independent layer',()=>{
 const width=18,height=16,terrain=createSculptTerrain({width,height,levels:Array.from({length:width*height},(_,i)=>i%width<5||i%width>=10?3:0)});
 const actor={...ground,x:210,y:115};
 assert.equal(sculptNavigationRoute({terrain,bridges:[{...bridge,passageProfile:red}]},actor,210,150).reason,null);
});
test('flat stair red is enforced even when no height transition exists',()=>{
 const terrain=createSculptTerrain({width:18,height:22});
 const stair={id:'stair',kind:'stairs',transform:{x:238,y:260,rotationDeg:0,scaleX:1,scaleY:1},baseSize:{width:80,height:120},passageProfile:normalizeObjectPassageProfileV1({...blankObjectPassageProfileV1('fixture',{stairs:true}),rows:rows((x,y)=>y===16?2:0)})};
 assert.equal(sculptStairCorridor(terrain,stair),null);assert.ok(sculptStairSupportGeometry(stair));
 const actor={...ground,x:238,y:220};
 assert.equal(sculptNavigationRoute({terrain,stairs:[{...stair,passageProfile:null}]},actor,238,180).reason,null);
 assert.equal(sculptNavigationRoute({terrain,stairs:[stair]},actor,238,180).reason?.kind,'object-passage-mask');
});
