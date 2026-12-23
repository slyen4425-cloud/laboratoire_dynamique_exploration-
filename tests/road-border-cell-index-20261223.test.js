import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRoadBorderField,roadBorderMappingAt} from '../src/render/road-border-contour-v3.js';

// The per-cell segment narrowing is a speed-up only: these digests were taken
// from the exhaustive search it replaces (same routes, same sample points).
function digest(width,brushShape){
  let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const routes=[];
  for(let i=0;i<5;i++){
    let x=rand()*384,y=rand()*384;const points=[{x,y}];
    for(let j=0;j<60;j++){x+=rand()*24-10;y+=rand()*24-12;points.push({x,y});}
    routes.push({points,width,brushShape,border:{enabled:true,
      left:{assetId:'a',opacity:1,width:12,scale:1,offset:rand()*8-4},
      right:{assetId:'a',opacity:1,width:20,scale:1,offset:0}}});
  }
  const field=buildRoadBorderField(routes,[{id:'a',kind:'band'}]);
  let hits=0,u=0,v=0;
  for(let y=80;y<330;y+=1.25)for(let x=80;x<330;x+=1.25)
    for(const m of roadBorderMappingAt(field,x,y,()=>({anchor:.45}))){hits++;u+=m.u;v+=m.v;}
  return [hits,u.toFixed(3),v.toFixed(3)];
}

test('road border mapping: round brush matches the exhaustive search',()=>{
  assert.deepEqual(digest(24,'round'),[4115,"2072.826","1914.523"]);
});
test('road border mapping: square brush matches the exhaustive search',()=>{
  assert.deepEqual(digest(64,'square'),[3406,"1749.824","1752.248"]);
});
