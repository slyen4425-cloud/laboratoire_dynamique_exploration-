import test from 'node:test';
import assert from 'node:assert/strict';
import {createSculptTerrain,serializeSculptTerrain,applySculptWaterStroke} from '../src/world/sculpt-height-model.js';
import {sculptOrganicWaterShorePlan,drawOrganicWaterShore} from '../src/render/sculpt-organic-water-shore-v1.js';
import {SCULPT_TILE} from '../src/render/sculpt-height-renderer.js';
const W=12,H=12,T=SCULPT_TILE;
const settings={amount:.5,organic:0};
const make=(wet,levels=Array(W*H).fill(2))=>{
 const waterLevels=Array(W*H).fill(-1);
 for(const [x,y,z=3] of wet)waterLevels[y*W+x]=z;
 return createSculptTerrain({width:W,height:H,levels,waterLevels});
};
const plan=t=>sculptOrganicWaterShorePlan(t,T,settings);
const pointIn=(loops,x,y)=>{
 let inside=false;
 for(const loop of loops)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [ax,ay]=loop[i],[bx,by]=loop[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
};
test('organic connected water uses the same diagonal chamfer, fills concave quarters and cuts convex corners; no gameplay writes',()=>{
 const terrain=make([[3,4],[4,4],[3,5]]),before=serializeSculptTerrain(terrain);
 const p=plan(terrain),plane=p.planes.get(3),{loops}=plane;
 assert.equal(loops.length,1);assert.equal(plane.cells.size,3);
 assert.ok(pointIn(loops,4*T.width+3,5*T.height-3*T.rise+2),'concave dry quarter is visually filled');
 assert.ok(!pointIn(loops,3*T.width+3,4*T.height-3*T.rise+2),'convex corner is cut');
 assert.ok(plane.runs.some(r=>r.points.some((a,i)=>i&&a[0]!==r.points[i-1][0]&&a[1]!==r.points[i-1][1])),'foam follows the diagonal');
 assert.equal(plan(terrain),p);assert.equal(serializeSculptTerrain(terrain),before);
 assert.equal(terrain.waterLevels[5*W+4],-1,'visual extension does not grant water volume');
 assert.equal(sculptOrganicWaterShorePlan(terrain,T,null),null);
 assert.equal(sculptOrganicWaterShorePlan(terrain,T,{amount:0}),null);
 const changed=applySculptWaterStroke(terrain,{points:[{x:5.5,y:5.5}],radius:.5,mode:'water-fill',target:3});
 assert.notEqual(plan(changed),p);
});
test('water contours keep holes and separate diagonal islands',()=>{
 const ring=[];for(let row=3;row<6;row++)for(let col=3;col<6;col++)if(row!==4||col!==4)ring.push([col,row]);
 const p=plan(make(ring)).planes.get(3);
 assert.equal(p.loops.length,2);
 assert.ok(!pointIn(p.loops,4.5*T.width,4.5*T.height-3*T.rise));
 assert.equal(plan(make([[3,4],[4,5]])).planes.get(3).loops.length,2);
});
test('water levels and map boundaries stay pinned, no foam at wet-to-wet seams',()=>{
 const t=make([[0,4,3],[1,4,4],[2,4,4]]);
 const p=plan(t);assert.deepEqual([...p.planes.keys()],[3,4]);
 const a=p.planes.get(3),b=p.planes.get(4),x=T.width;
 assert.ok(a.loops.flat().some(v=>v[0]===0));
 for(const [plane,level] of [[a,3],[b,4]]){
  const y=4*T.height-level*T.rise;
  assert.ok(plane.loops.flat().some(v=>v[0]===x&&v[1]>y&&v[1]<y+T.height));
  assert.ok(!plane.runs.some(r=>r.points.some((v,i)=>i&&v[0]===x&&r.points[i-1][0]===x&&v[1]>y+2&&v[1]<y+T.height-2)));
 }
});
test('painted materials retain their own cells and no internal material shoreline; lava never produces white foam',()=>{
 let t=make([[3,4],[4,4]]);
 t=applySculptWaterStroke(t,{points:[{x:4.5,y:4.5}],radius:.5,mode:'water-paint',waterMaterialId:'water.lava'});
 const p=plan(t).planes.get(3);
 assert.equal(p.materials.size,2);assert.equal(p.cells.get(4*W+4).material,'water.lava');
 assert.ok(!p.runs.some(r=>r.points.some((v,i)=>i&&v[0]===4*T.width&&r.points[i-1][0]===4*T.width&&v[1]>4*T.height-3*T.rise+3&&v[1]<5*T.height-3*T.rise-3)));
 const colors=[];const ctx=new Proxy({stroke(){colors.push(this.strokeStyle);}},{
  get(o,k){return k in o?o[k]:(()=>{});}
 });
 drawOrganicWaterShore(ctx,p.materials.get('water.lava'),{foamPct:100});
 assert.ok(colors.length>0&&colors.every(c=>c==='#ff8b24'));
});
test('native delayed extensions do not overwrite higher dry land, and never assign another wet tile',()=>{
 const levels=Array(W*H).fill(2);levels[5*W+4]=5;
 const p=plan(make([[3,4],[4,4],[3,5]],levels)).planes.get(3);
 assert.ok([...p.cells.values()].some(c=>c.rects.some(r=>r.row===5&&Math.floor(r.x/T.width)===4)));
 assert.ok([...p.cells.values()].every(c=>!c.nativeRects.some(r=>r.row===5&&Math.floor(r.x/T.width)===4)));
 assert.ok([...(p.nativeExtras.get(5)??[])].every(({rect})=>Math.floor(rect.x/T.width)!==4));
});
