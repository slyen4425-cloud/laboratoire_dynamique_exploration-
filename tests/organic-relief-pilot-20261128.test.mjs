import test from 'node:test';
import assert from 'node:assert/strict';
import {contourAt,chamferLoop,reliefPlan,reliefWallPlan,organicPoint,normalizeReliefSettings,RELIEF_PRESETS,organicReliefPreviewBlockReason,organicReliefSafePatches,organicWetContactEdges,organicWetCornerPlan,organicWetCornerRoadProtected,organicComplexProtectionBounds,organicReliefAtMapBorder,organicProjectedCellProtected,organicReliefSegmentWindows,organicDryCornerPlan,organicWaterSeparated,organicWaterForegroundCompatible,organicWaterDepthGroups,organicWaterPlaneLevel,organicWaterPlanes} from '../prototypes/organic-relief-pilot.mjs';
const t=(rows)=>({width:rows[0].length,height:rows.length,levels:rows.flat()});
test('single continuous contour for connected staircase; no input mutation',()=>{
 const m=t([[0,1,1],[1,1,0],[1,0,0]]),before=JSON.stringify(m);
 const loops=contourAt(m,1);assert.equal(loops.length,1);
 const c=chamferLoop(loops[0]);assert.ok(c.some((p,i)=>{const q=c[(i+1)%c.length];return p[0]!==q[0]&&p[1]!==q[1];}));
 assert.equal(JSON.stringify(m),before);
});
test('diagonal touching islands do not merge',()=>assert.equal(contourAt(t([[1,0],[0,1]]),1).length,2));
test('hole remains a separate contour',()=>assert.equal(contourAt(t([[1,1,1],[1,0,1],[1,1,1]]),1).length,2));
test('zero chamfer reproduces grid and clamps extreme controls',()=>{
 const l=[[0,0],[1,0],[1,1],[0,1]];assert.deepEqual(chamferLoop(l,{amount:0}),[[0,0],[28,0],[28,21],[0,21]]);
 assert.deepEqual(chamferLoop(l,{amount:99}),chamferLoop(l,{amount:.5}));
});
test('height terraces use canonical levels, including 16',()=>{
 const p=reliefPlan(t([[0,4],[16,4]]));assert.deepEqual(p.terraces.map(x=>[x.lower,x.level]),[[0,4],[4,16]]);
});

test('full diagonal removes the micro stair between consecutive 1-cell turns',()=>{
 const m=t([[0,0,0,1],[0,0,1,1],[0,1,1,1],[1,1,1,1]]);
 const [loop]=contourAt(m,1),p=chamferLoop(loop,{amount:.5});
 const diagonal=p.some((a,i)=>{const b=p[(i+1)%p.length];return Math.abs(b[0]-a[0])>=56&&Math.abs(b[1]-a[1])>=42;});
 assert.ok(diagonal,'must collapse multiple adjacent stair turns into one diagonal');
 assert.ok(p.every((a,i)=>{const b=p[(i+1)%p.length];return a[0]!==b[0]||a[1]!==b[1];}));
});
test('chamfer keeps tiny diagonal-touching islands separate',()=>{
 const loops=contourAt(t([[1,0],[0,1]]),1).map(l=>chamferLoop(l,{amount:.5}));
 assert.equal(loops.length,2);assert.ok(loops.every(l=>l.length===4));
});

test('an unrelated height must not create a false horizontal cliff band',()=>{
 const map=t([[0,0,0,0,0],[0,4,4,0,3],[0,4,4,0,0],[0,0,0,0,0]]);
 const p=reliefWallPlan(map);
 const front=p.edges.filter(e=>e.b[0]<e.a[0]&&e.a[0]<90&&e.a[0]>28&&e.a[1]>50);
 assert.ok(front.length>0);
 assert.ok(front.every(e=>e.lower===0&&e.upper===4));
});
test('actual adjoining terrace keeps the correct wall rise',()=>{
 const p=reliefWallPlan(t([[0,0,0],[0,7,0],[0,4,0],[0,0,0]]),{amount:0});
 assert.ok(p.edges.some(e=>e.a[1]===42&&e.b[0]<e.a[0]&&e.lower===4&&e.upper===7));
});
test('natural perturbation is deterministic, bounded and disabled at zero',()=>{
 const a=[40,90],q=organicPoint(a);
 assert.deepEqual(q,organicPoint(a));assert.deepEqual(organicPoint(a,0),a);
 assert.ok(Math.abs(q[0]-a[0])<3&&Math.abs(q[1]-a[1])<3);
});

test('R4 visual controls are independent and clamped, never change terrain',()=>{
 const m=t([[0,4],[0,4]]),before=JSON.stringify(m);
 const base=normalizeReliefSettings(),rear=normalizeReliefSettings({rearWidth:9,rearOpacity:.95});
 assert.equal(rear.rearWidth,9);assert.equal(rear.rearOpacity,.95);
 assert.equal(base.ambient,rear.ambient);assert.equal(base.contrast,rear.contrast);
 assert.equal(normalizeReliefSettings({ambient:5,rearWidth:-4,contrast:NaN}).ambient,1);
 assert.equal(normalizeReliefSettings({rearWidth:-4}).rearWidth,0);
 assert.equal(normalizeReliefSettings({contrast:NaN}).contrast,base.contrast);
 reliefWallPlan(m,rear);assert.equal(JSON.stringify(m),before);
 assert.ok(RELIEF_PRESETS.marked.rearWidth>RELIEF_PRESETS.natural.rearWidth);
 assert.ok(RELIEF_PRESETS.marked.ambient>RELIEF_PRESETS.light.ambient);
});

test('R5 front crest settings are independent from rear crest and lip',()=>{
 const base=normalizeReliefSettings(),front=normalizeReliefSettings({frontWidth:8,frontOpacity:.8});
 assert.equal(front.frontWidth,8);assert.equal(front.frontOpacity,.8);
 for(const k of ['rearWidth','rearOpacity','lip','ambient','contrast'])assert.equal(front[k],base[k]);
 assert.equal(normalizeReliefSettings({frontWidth:99}).frontWidth,10);
 assert.equal(normalizeReliefSettings({frontOpacity:0}).frontOpacity,0);
 assert.equal(normalizeReliefSettings({frontWidth:0}).frontWidth,0);
 assert.ok(RELIEF_PRESETS.marked.frontWidth>RELIEF_PRESETS.natural.frontWidth);
});

test('editor preview falls back rather than erasing unsupported native features',()=>{
 const m=t([[0,0,0],[0,4,0],[0,0,0]]),ok={texture:{width:128},rock:{}};
 assert.equal(organicReliefPreviewBlockReason(m,ok),'');
 const wet={...m,waterLevels:[1,-1,-1,-1,-1,-1,-1,-1,-1]};
 assert.equal(organicReliefPreviewBlockReason(wet,ok),'Contact eau/lave : rendu natif intégré');
 assert.match(organicReliefPreviewBlockReason(m,{...ok,paintSurface:{routes:[{}]}}),/routes/);
 assert.match(organicReliefPreviewBlockReason(m,{...ok,paintSurface:{zones:[{}]}}),/Textures/);
 assert.match(organicReliefPreviewBlockReason({...m,ramps:[{}]},ok),/Pentes/);
 assert.match(organicReliefPreviewBlockReason(t([[4,0],[0,0]]),ok),/bord/);
 assert.match(organicReliefPreviewBlockReason(m,{...ok,overlays:{road:{visible:true}}}),/Route/);
 assert.match(organicReliefPreviewBlockReason(m,{...ok,cliffMoss:true}),/Mousse/);
});

test('mixed map keeps an isolated hill eligible despite a distant lake and route',()=>{
 const w=36,h=24,levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=5;
 for(let y=16;y<=18;y++)for(let x=24;x<=27;x++)waterLevels[y*w+x]=4;
 const terrain={width:w,height:h,levels,waterLevels},before=JSON.stringify(terrain);
 const options={paintSurface:{routes:[{points:[{x:700,y:120},{x:860,y:130}],width:20}]}};
 const patches=organicReliefSafePatches(terrain,options);
 assert.equal(patches.length,1);assert.equal(JSON.stringify(terrain),before);
 assert.equal(patches[0].terrain.levels[8*w+5],5);
 assert.equal(patches[0].terrain.levels[0],2);
});
test('mixed map skips hills whose projected pixels meet painted features or water',()=>{
 const w=36,h=24,levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=5;
 const terrain={width:w,height:h,levels,waterLevels};
 assert.equal(organicReliefSafePatches(terrain,{paintSurface:{zones:[{points:[{x:150,y:180},{x:230,y:210}],width:30}]}}).length,0);
 waterLevels[12*w+7]=4;
 assert.equal(organicReliefSafePatches(terrain).length,0);
});

test('ready painted zones are eligible without unprotecting routes or water',()=>{
 const m=t([[0,0,0],[0,4,0],[0,0,0]]),ok={texture:{width:128},rock:{},paintZonesReady:true,paintSurface:{zones:[{}]}};
 assert.equal(organicReliefPreviewBlockReason(m,ok),'');
 assert.match(organicReliefPreviewBlockReason(m,{...ok,paintZonesReady:false}),/Textures/);
 assert.match(organicReliefPreviewBlockReason(m,{...ok,paintSurface:{...ok.paintSurface,routes:[{}]}}),/routes/);
 const w=36,h=24,levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=5;
 const terrain={width:w,height:h,levels,waterLevels};
 const zone={points:[{x:150,y:180},{x:230,y:210}],width:30};
 assert.equal(organicReliefSafePatches(terrain,{paintSurface:{zones:[zone]},paintZonesReady:true}).length,1);
 assert.equal(organicReliefSafePatches(terrain,{paintSurface:{zones:[zone],routes:[zone]},paintZonesReady:true}).length,0);
 waterLevels[12*w+7]=4;
 assert.equal(organicReliefSafePatches(terrain,{paintSurface:{zones:[zone]},paintZonesReady:true}).length,0);
});

test('ready route art allows dry hills to be filtered; unready roads remain protected',()=>{
 const w=36,h=24,levels=Array(w*h).fill(2),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=5;
 const terrain={width:w,height:h,levels,waterLevels};
 const paintSurface={routes:[{points:[{x:120,y:200},{x:300,y:200}],width:24}]};
 assert.equal(organicReliefSafePatches(terrain,{paintSurface}).length,0);
 assert.equal(organicReliefSafePatches(terrain,{paintSurface,paintRoutesReady:true}).length,1);
 waterLevels[12*w+7]=4;
 assert.equal(organicReliefSafePatches(terrain,{paintSurface,paintRoutesReady:true}).length,0);
});

test('wet contact finish only marks dry caps above actual water surface',()=>{
 const m=t([[0,0,0],[0,5,0],[0,1,0]]);
 m.waterLevels=Array(9).fill(-1);m.waterLevels[7]=3;
 assert.deepEqual(organicWetContactEdges(m,1,1),[{side:'south',water:3,level:5,exposed:2}]);
 assert.deepEqual(organicWetContactEdges(m,1,2),[]);
 m.waterLevels[7]=5;assert.deepEqual(organicWetContactEdges(m,1,1),[]);
 m.waterLevels[7]=1;assert.deepEqual(organicWetContactEdges(m,1,1),[]);
 m.waterLevels[7]=3;m.waterLevels[4]=6;assert.deepEqual(organicWetContactEdges(m,1,1),[]);
});

test('wet bevel requires convex exposed front corners and respects zero amount',()=>{
 const m=t([[0,0,0],[0,5,0],[0,1,0]]);
 m.waterLevels=Array(9).fill(-1);m.waterLevels[7]=3;
 const before=JSON.stringify(m);
 assert.deepEqual(organicWetCornerPlan(m,1,1),[{side:'west',amount:.5},{side:'east',amount:.5}]);
 assert.deepEqual(organicWetCornerPlan(m,1,1,{amount:0}),[]);
 assert.equal(JSON.stringify(m),before);
 m.levels[3]=5;assert.deepEqual(organicWetCornerPlan(m,1,1),[{side:'east',amount:.5}]);
 m.levels[8]=5;assert.deepEqual(organicWetCornerPlan(m,1,1),[]);
});
test('wet bevel protection includes authored road borders beyond the core',()=>{
 const route={width:12,points:[{x:40,y:30},{x:90,y:30}],border:{enabled:true,left:{width:16,scale:2,offset:10}}};
 assert.equal(organicWetCornerRoadProtected({routes:[route]},1,3,28,21),true);
 assert.equal(organicWetCornerRoadProtected({routes:[route]},15,15,28,21),false);
 assert.equal(organicWetCornerRoadProtected({routes:[]},1,3,28,21),false);
});

test('complex projection protects ramp foot, head and all heights without huge lateral exclusion',()=>{
 const m={spheres:[{x:800,y:500,radius:40}],ramps:[{x:500,y:400,length:220,width:40,rotationDeg:0}]};
 const bounds=organicComplexProtectionBounds(m);
 assert.equal(bounds.length,2);
 assert.ok(organicProjectedCellProtected(bounds,490,170,28,21));
 assert.ok(organicProjectedCellProtected(bounds,490,390,28,21));
 assert.ok(!organicProjectedCellProtected(bounds,200,220,28,21));
 assert.equal(organicComplexProtectionBounds({ramps:[{}]}),null);
 assert.equal(organicProjectedCellProtected(null,0,0,28,21),true);
});
test('map edge fallback detects raised border but never invents terrain data',()=>{
 const m=t([[0,0,0],[0,4,0],[0,0,0]]);
 assert.equal(organicReliefAtMapBorder(m),false);
 m.levels[3]=4;const before=JSON.stringify(m);
 assert.equal(organicReliefAtMapBorder(m),true);
 assert.equal(JSON.stringify(m),before);
});
test('distant hill stays eligible beside a native ramp and sphere',()=>{
 const w=36,h=24,levels=Array(w*h).fill(0);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
 const m={width:w,height:h,levels,spheres:[{x:850,y:350,radius:40}],
   ramps:[{x:600,y:350,length:220,width:40,rotationDeg:0}]};
 assert.equal(organicReliefSafePatches(m).length,1);
 m.ramps[0]={x:200,y:350,length:220,width:40,rotationDeg:0};
 assert.equal(organicReliefSafePatches(m).length,0);
});

test('C2: border-connected mountain no longer loses the entire organic filter',()=>{
 const w=48,h=32,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
 for(let row=5;row<=17;row++)for(let col=0;col<=10+Math.floor(row/2);col++)levels[row*w+col]=4;
 const terrain={width:w,height:h,levels,waterLevels,
   ramps:[{x:260,y:420,width:40,length:130,rotationDeg:0}],
   spheres:[{x:1000,y:500,radius:50}]};
 const before=JSON.stringify(terrain),paintSurface={routes:[{width:20,points:[{x:245,y:330},{x:245,y:440}]}]};
 assert.equal(organicReliefSafePatches(terrain,{paintSurface}).length,0);
 const windows=organicReliefSegmentWindows(terrain,{paintSurface,settings:{amount:.5}});
 assert.ok(windows.length>20,'local protection must not disable a connected mountain');
 assert.ok(windows.some(b=>b.x<160));
 assert.ok(windows.every(b=>!organicProjectedCellProtected(organicComplexProtectionBounds(terrain),b.x,b.y,b.r-b.x,b.b-b.y)));
 assert.equal(JSON.stringify(terrain),before);
 assert.deepEqual(organicReliefSegmentWindows(terrain,{overlays:{road:{visible:true}}}),[]);
});

test('C3 dry chamfer requires a real convex dry front drop, never an equal-height seam',()=>{
 const m=t([[0,0,0],[0,5,0],[0,0,0]]);m.waterLevels=Array(9).fill(-1);
 const before=JSON.stringify(m);
 assert.equal(organicDryCornerPlan(m,1,1,{amount:.5,organic:0}).length,2);
 assert.deepEqual(organicDryCornerPlan(m,1,1,{amount:0}),[]);
 assert.equal(JSON.stringify(m),before);
 m.levels[3]=5;assert.equal(organicDryCornerPlan(m,1,1).length,1);
 m.levels[8]=5;assert.deepEqual(organicDryCornerPlan(m,1,1),[]);
 m.levels[7]=5;assert.deepEqual(organicDryCornerPlan(m,1,1),[]);
 m.levels.fill(5);assert.deepEqual(organicDryCornerPlan(m,1,1),[]);
});
test('C3 dry bevel never creates a water or outside-map corner',()=>{
 const m=t([[0,0,0],[0,5,0],[0,0,0]]);m.waterLevels=Array(9).fill(-1);m.waterLevels[7]=2;
 assert.deepEqual(organicDryCornerPlan(m,1,1),[]);
 m.waterLevels[7]=-1;m.levels[3]=5;
 assert.ok(organicDryCornerPlan(m,0,1).every(c=>c.side!=='west'));
});

test('C3-c isolated water preserves full R5; touching or raised water does not',()=>{
 const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
 for(let row=8;row<=11;row++)for(let col=5;col<=9;col++)levels[row*w+col]=4;
 for(let row=16;row<=18;row++)for(let col=24;col<=27;col++)waterLevels[row*w+col]=2;
 const terrain={width:w,height:h,levels,waterLevels},before=JSON.stringify(terrain);
 assert.equal(organicWaterSeparated(terrain),true);
 const options={texture:{width:32},rock:{}};
 assert.match(organicReliefPreviewBlockReason(terrain,options),/eau/i);
 assert.equal(organicReliefPreviewBlockReason(terrain,{...options,separatedWater:true}),'');
 assert.equal(JSON.stringify(terrain),before);
 waterLevels[12*w+7]=2;assert.equal(organicWaterSeparated(terrain),false);
 waterLevels[12*w+7]=-1;waterLevels[9*w+7]=6;
 assert.equal(organicWaterSeparated(terrain),false);
});
test('C3-c projected water overlap rejects even when logical cells are remote',()=>{
 const w=24,h=32,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
 levels[20*w+9]=16;waterLevels[9*w+9]=2;
 assert.equal(organicWaterSeparated({width:w,height:h,levels,waterLevels}),false);
});

test('C4 foreground water can overlap organic cliff foot, rear water stays protected',()=>{
 const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
 for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
 const terrain={width:w,height:h,levels,waterLevels},before=JSON.stringify(terrain);
 assert.equal(organicWaterSeparated(terrain),false);
 assert.equal(organicWaterForegroundCompatible(terrain),true);
 assert.equal(organicReliefPreviewBlockReason(terrain,{texture:{width:32},rock:{},foregroundWater:true}),'');
 assert.equal(JSON.stringify(terrain),before);
 waterLevels[7*w+7]=2;assert.equal(organicWaterForegroundCompatible(terrain),false);
 waterLevels[7*w+7]=-1;waterLevels[9*w+7]=6;assert.equal(organicWaterForegroundCompatible(terrain),false);
});

test('C5 dry north-edge plateau preserves attachment and full internal diagonals',()=>{
 const m=t([[0,4,4,0,0],[0,4,4,4,0],[0,0,4,4,0],[0,0,0,0,0]]),before=JSON.stringify(m);
 const ok={texture:{width:128},rock:{}};
 assert.match(organicReliefPreviewBlockReason(m,ok),/bord/);
 assert.equal(organicReliefPreviewBlockReason(m,{...ok,pinNorth:true}),'');
 const p=reliefWallPlan(m,{amount:.5,pinNorth:true});
 assert.ok(p.terraces[0].loops[0].some(v=>v[0]===28&&v[1]===0));
 assert.ok(p.terraces[0].loops[0].some(v=>v[0]===84&&v[1]===0));
 assert.ok(p.edges.some(e=>e.a[0]!==e.b[0]&&e.a[1]!==e.b[1]&&e.a[1]>0&&e.b[1]>0));
 assert.equal(JSON.stringify(m),before);
 m.levels[0]=4;assert.match(organicReliefPreviewBlockReason(m,{...ok,pinNorth:true}),/bord/);
});

test('C6 separates low-plane rear and front water; refuses ambiguous or raised wet floors',()=>{
 const w=36,h=24,levels=Array(w*h).fill(0),waterLevels=Array(w*h).fill(-1);
 for(let y=8;y<=11;y++)for(let x=5;x<=9;x++)levels[y*w+x]=4;
 for(let y=4;y<=7;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
 for(let y=12;y<=15;y++)for(let x=5;x<=9;x++)waterLevels[y*w+x]=2;
 const terrain={width:w,height:h,levels,waterLevels},before=JSON.stringify(terrain);
 const groups=organicWaterDepthGroups(terrain);
 assert.equal(groups.behind.size,20);assert.equal(groups.front.size,20);
 assert.ok(groups.behind.has(7*w+7));assert.ok(groups.front.has(12*w+7));
 assert.equal(organicReliefPreviewBlockReason(terrain,{texture:{width:32},rock:{},depthOrderedWater:true}),'');
 assert.equal(JSON.stringify(terrain),before);
 waterLevels[9*w+4]=2;assert.equal(organicWaterDepthGroups(terrain),null);
 waterLevels[9*w+4]=-1;waterLevels[9*w+7]=6;assert.equal(organicWaterDepthGroups(terrain),null);
});

test('C7 uniform water plane is compatible with raised floors and ambiguous sides; multiple planes remain protected',()=>{
 const m=t([[0,4,4],[0,3,6],[0,0,0]]);m.waterLevels=[-1,-1,-1,5,5,-1,-1,-1,-1];
 const before=JSON.stringify(m);
 assert.equal(organicWaterPlaneLevel(m),5);
 assert.equal(organicReliefPreviewBlockReason(t([[0,0,0],[0,4,0],[0,0,0]]),{texture:{width:32},rock:{},planeWater:true}),'');
 assert.equal(JSON.stringify(m),before);
 m.waterLevels[3]=2;assert.equal(organicWaterPlaneLevel(m),null);
 m.waterLevels[3]=-1;m.waterLevels[4]=3;assert.equal(organicWaterPlaneLevel(m),null);
});

test('C8 indexes wet cells by altitude without changing data or dry cells',()=>{
 const m=t([[0,4,4],[0,3,6],[0,0,0]]);m.waterLevels=[-1,-1,-1,2,5,6,-1,-1,-1];
 const before=JSON.stringify(m),groups=organicWaterPlanes(m);
 assert.deepEqual([...groups].map(([z,ids])=>[z,[...ids]]),[[2,[3]],[5,[4]]]);
 assert.equal(JSON.stringify(m),before);
});

test('C9 real playable map borders can use organic contours without fringe',()=>{
 const m=t([[4,4,0,0],[4,4,0,6],[0,0,6,6],[3,3,0,0]]);
 const before=JSON.stringify(m),ok={texture:{width:32},rock:{},pinNorth:true};
 assert.match(organicReliefPreviewBlockReason(m,ok),/bord/);
 assert.equal(organicReliefPreviewBlockReason(m,{...ok,allowMapEdges:true}),'');
 const p=reliefWallPlan(m,{amount:.5,pinNorth:true});
 assert.ok(p.edges.some(e=>e.a[0]!==e.b[0]&&e.a[1]!==e.b[1]));
 assert.equal(JSON.stringify(m),before);
});

test('C10 loaded routes and invisible navigation corridors do not disable organic relief',()=>{
 const m=t([[0,0,0],[0,4,0],[0,0,0]]);
 const options={texture:{width:32},rock:{},allowInvisibleCorridors:true,paintRoutesReady:true,paintSurface:{routes:[{}]}};
 const corridor={navigationOnly:true};
 assert.equal(organicReliefPreviewBlockReason({...m,ramps:[corridor]},options),'');
 assert.match(organicReliefPreviewBlockReason({...m,ramps:[{}]},options),/Pentes/);
 assert.match(organicReliefPreviewBlockReason({...m,ramps:[{...corridor,support:'footbridge'}]},options),/Pentes/);
 assert.match(organicReliefPreviewBlockReason(m,{...options,paintRoutesReady:false}),/routes/);
 assert.match(organicReliefPreviewBlockReason({...m,spheres:[{}]},options),/Pentes/);
});
