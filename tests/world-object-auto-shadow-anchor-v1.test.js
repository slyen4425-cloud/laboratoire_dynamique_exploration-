import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorldLightingV1} from '../src/world/world-lighting-v1.js';
import {worldObjectAlphaFootV1,worldObjectShadowMaskV1} from '../src/render/world-object-shadow-silhouette-v1.js';
import {worldObjectShadowAnchorV1,worldObjectShadowProjectionV1,worldObjectShadowRotationV1} from '../src/render/world-object-renderer.js';
import {sculptStaticVisualBoundsV1} from '../src/render/sculpt-static-visual-bounds-v1.js';

const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('automatic alpha support detects asymmetric tree trunk, transparent margins and paired feet',()=>{
 const trunk=worldObjectAlphaFootV1([5,5,5,5,5,5,16,16,5,5],10,20,0,17);
 approx(trunk.x,.7);approx(trunk.y,.85);
 const pair=worldObjectAlphaFootV1([-1,12,12,4,4,4,4,12,12,-1],10,15,0,13);
 approx(pair.x,.5);approx(pair.y,13/15);
 const a=worldObjectShadowAnchorV1({foot:trunk},{width:100,height:200,footOffset:10});
 approx(a.x,20);approx(a.y,-20);
 const mirror=worldObjectShadowAnchorV1({foot:trunk},{width:100,height:200,footOffset:10,flipX:true});
 approx(mirror.x,-20);approx(mirror.y,-20);
});
test('opt-in global policy preserves old world documents and manual profiles',()=>{
 const legacy=normalizeWorldLightingV1({enabled:true,directionDeg:315});
 assert.equal(Object.hasOwn(legacy,'autoShadowAnchor'),false);
 assert.deepEqual(normalizeWorldLightingV1({...legacy,autoShadowAnchor:false}),legacy);
 const automatic=normalizeWorldLightingV1({...legacy,autoShadowAnchor:true});
 assert.equal(automatic.autoShadowAnchor,true);
 assert.deepEqual(normalizeWorldLightingV1(JSON.parse(JSON.stringify(automatic))),automatic);
 const shadow=Object.freeze({mode:'custom',widthPct:150,heightPct:130,offsetXPct:20,offsetYPct:10,opacityPct:20,rotationDeg:60});
 const args={width:100,height:200,footOffset:10,shadow};
 const p=worldObjectShadowProjectionV1({...args,lighting:automatic});
 const q=worldObjectShadowProjectionV1({...args,shadow:null,lighting:automatic});
 assert.deepEqual(p,q);
 assert.equal(worldObjectShadowProjectionV1({...args,lighting:legacy}).rotationDeg,60);
 assert.equal(shadow.offsetXPct,20);
});
test('south-west light projects north-east independent of sprite rotation',()=>{
 const lighting=normalizeWorldLightingV1({enabled:true,autoShadowAnchor:true,directionDeg:315});
 for(const angle of [0,.5,Math.PI,4.2]){
  const p=worldObjectShadowProjectionV1({width:100,height:200,lighting});
  const t=worldObjectShadowRotationV1(lighting,angle,p)+angle;
  const x=-p.shear*Math.cos(t)+p.flatten*Math.sin(t);
  const y=-p.shear*Math.sin(t)-p.flatten*Math.cos(t);
  const n=Math.hypot(x,y);
  approx(x/n,Math.SQRT1_2);approx(y/n,-Math.SQRT1_2);
 }
});
test('conservative raster bounds contain alpha-foot shadow at any supported anchor',()=>{
 const lighting=normalizeWorldLightingV1({enabled:true,autoShadowAnchor:true,directionDeg:315});
 const width=100,height=200,footOffset=8,angle=.7;
 const p=worldObjectShadowProjectionV1({width,height,footOffset,lighting});
 const t=worldObjectShadowRotationV1(lighting,angle,p);
 const c=Math.cos(t),s=Math.sin(t),a=p.scaleX*c,b=p.scaleX*s,d=p.shear*c-p.flatten*s,e=p.shear*s+p.flatten*c;
 for(const flipX of [false,true]){
  const bounds=sculptStaticVisualBoundsV1({kind:'tree',width,height,footOffset,angle,flipX,lighting});
  for(const foot of [{x:.1,y:.3},{x:.9,y:.95},{x:.5,y:1}]){
   const anchor=worldObjectShadowAnchorV1({foot},{width,height,footOffset,flipX});
   for(const x of [-width/2-anchor.localX,width/2-anchor.localX])for(const y of [-height,0]){
    const lx=anchor.x+a*x*(flipX?-1:1)+d*y,ly=anchor.y+1+b*x*(flipX?-1:1)+e*y;
    const px=Math.cos(angle)*lx-Math.sin(angle)*ly,py=Math.sin(angle)*lx+Math.cos(angle)*ly;
    assert.ok(px>=bounds.minX-1e-8&&px<=bounds.maxX+1e-8);
    assert.ok(py>=bounds.minY-1e-8&&py<=bounds.maxY+1e-8);
   }
  }
 }
});

test('changing opaque world shadow tint reuses alpha support, not a second pixel scan',()=>{
 let scans=0,draws=0;
 const source={width:10,height:20,src:'tree.png',ownerDocument:{createElement(){
  const canvas={width:0,height:0,getContext(){return {
   drawImage(){draws++;},
   getImageData(){scans++;const data=new Uint8ClampedArray(canvas.width*canvas.height*4);
    for(let y=2;y<18;y++)for(let x=6;x<8;x++)data[(y*canvas.width+x)*4+3]=255;
    return {data};
   },fillRect(){}
  }}};
  return canvas;
 }}};
 const a=worldObjectShadowMaskV1(source,null,'#112233');
 const b=worldObjectShadowMaskV1(source,null,'#445566');
 assert.ok(a&&b);assert.equal(scans,1);assert.equal(draws,2);
 assert.equal(a.foot,b.foot);assert.notEqual(a.canvas,b.canvas);
 assert.equal(worldObjectShadowMaskV1(source,null,'#445566'),b);
 source.src='other-tree.png';
 const c=worldObjectShadowMaskV1(source,null,'#445566');
 assert.ok(c);assert.equal(scans,2);assert.notEqual(c,b);
});
