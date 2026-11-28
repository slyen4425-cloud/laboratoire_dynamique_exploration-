import test from 'node:test';
import assert from 'node:assert/strict';
import {sculptStaticVisualBoundsV1,createSculptStaticVisualBoundsCacheV1,sculptStaticVisualOutsideV1} from '../src/render/sculpt-static-visual-bounds-v1.js';
import {worldObjectContactShadowV1,worldObjectShadowProjectionV1} from '../src/render/world-object-renderer.js';
import {worldShadowLocalRotationV1} from '../src/world/world-lighting-v1.js';
test('bounds include actual native bitmap, rotated mirror, full shadow and contact at extreme settings',()=>{
 for(const angle of [0,.3,1.5,3.1])for(const flipX of [false,true])for(const pitch of [.45,.7,1])for(const rotationDeg of [0,90,175,270]){
  const args={kind:'tree',width:205,height:245,angle,objectAngle:angle,flipX,pitch,footOffset:0,
   shadow:{mode:'custom',widthPct:200,heightPct:200,offsetXPct:-60,offsetYPct:60,opacityPct:65,rotationDeg},
   lighting:{directionDeg:45,flattenPct:100,ambientOcclusionPct:50}};
  const bounds=sculptStaticVisualBoundsV1(args),p=worldObjectShadowProjectionV1(args),contact=worldObjectContactShadowV1(args);
  const inside=(x,y)=>{const u=(flipX?-1:1)*x,px=Math.cos(angle)*u-Math.sin(angle)*y,py=Math.sin(angle)*u+Math.cos(angle)*y;
   assert.ok(px>=bounds.minX-1e-8&&px<=bounds.maxX+1e-8&&py>=bounds.minY-1e-8&&py<=bounds.maxY+1e-8);};
  const theta=p.rotationDeg===undefined?worldShadowLocalRotationV1(45,angle,flipX,p.flatten,p.shear):p.rotationDeg*Math.PI/180;
  for(const x of [-args.width/2,args.width/2])for(const y of [-args.height,0]){
   inside(x,y);
   const c=Math.cos(theta),s=Math.sin(theta);
   inside(p.x+p.scaleX*c*x+(p.shear*c-p.flatten*s)*y,p.footY+p.scaleX*s*x+(p.shear*s+p.flatten*c)*y);
  }
  for(let i=0;i<32;i++){const t=i*Math.PI/16;inside(contact.x+contact.radiusX*Math.cos(t),contact.y+contact.radiusY*Math.sin(t));}
 }
});
test('offscreen bound is conservative; special objects always keep original path; cache changes with settings',()=>{
 const rect=Object.freeze({width:100,height:150,angle:0}),options={kind:'tree',pitch:.7,flipX:false,footOffset:0,lighting:null,shadow:null};
 const cache=createSculptStaticVisualBoundsCacheV1(),a=cache.get(rect,options);
 assert.strictEqual(cache.get(rect,options),a);
 const b=cache.get(rect,{...options,pitch:1});assert.notStrictEqual(a,b);
 const viewport={minX:0,minY:0,maxX:100,maxY:100};
 assert.equal(sculptStaticVisualOutsideV1(a,{x:50,y:150},viewport,2),false);
 assert.equal(sculptStaticVisualOutsideV1(a,{x:500,y:500},viewport,2),true);
 assert.equal(sculptStaticVisualBoundsV1({...rect,kind:'bridge'}),null);
 assert.equal(sculptStaticVisualOutsideV1(null,{x:500,y:500},viewport),false);
});
