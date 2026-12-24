// The countryside around a map, so that its edge never opens on an empty sky.
// It continues every border cell outwards, then settles at one low level. It is
// scenery only: nobody walks there. Pure geometry.
import {explorationHeight3DV1,EXPLORATION_3D_UNIT as U,EXPLORATION_3D_STEP as STEP} from './exploration-3d-ground-v1.js';

import {explorationStream3DV1} from './exploration-3d-outskirts-v1.js';

const REACH=18;   // cells before the ground is level
const SHORE=6;    // cells before border water meets its other bank
const SPREAD=.32; // cells
const FAR=[24,40,80,240];
const smooth=t=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);};
const noise=(x,y)=>Math.sin(x*.71+Math.sin(y*.43)*1.7)*.6+Math.sin(y*.57+x*.31)*.4;
// levels: cell levels with the beds already dug (explorationWater3DV1).
// stream: also dig a stream outside when no water crosses one of the borders.
// edge[]: height of the corners of the map border, for the rim to stand on.
export function buildExplorationSurroundings3DV1({terrain,levels,pools=[],tileWidth,tileHeight,lift=()=>0,stream:wanted=false,exits=[]}){
 const {width:W,height:H}=terrain,wet=new Map(pools.filter(c=>c.wet).map(c=>[c.row*W+c.col,c]));
 // The border, once around: dry level of each cell, water counting as its bank.
 const loop=[];
 for(let x=0;x<W;x++)loop.push([x,0]);
 for(let y=1;y<H;y++)loop.push([W-1,y]);
 for(let x=W-2;x>=0;x--)loop.push([x,H-1]);
 for(let y=H-2;y>0;y--)loop.push([0,y]);
 const rank=new Map(loop.map(([x,y],i)=>[y*W+x,i])),border=loop.map(([x,y])=>wet.get(y*W+x)??null);
 const bank=loop.map(([x,y],i)=>border[i]?border[i].level+.3:levels[y*W+x]);
 const low=[...bank].sort((a,b)=>a-b)[Math.floor(bank.length*.2)];
 const clamp=(v,max)=>Math.max(0,Math.min(max,v)),at=i=>(i+loop.length)%loop.length;
 // A river narrows before it ends.
 const shoreAt=i=>{let inner=0;while(inner<3&&border[at(i-inner-1)]&&border[at(i+inner+1)])inner++;return SHORE-(3-inner)*1.3+noise(i*.9,3)*.7;};
 const cellAt=(x,y)=>rank.get(clamp(y,H-1)*W+clamp(x,W-1));
 const away=(x,y)=>Math.hypot(Math.max(0,-x,x-W),Math.max(0,-y,y-H));
 // One side of the border with the start of its two neighbours.
 const side=(from,count)=>{
  const cells=Array.from({length:count},(_,k)=>at(from+k));
  return {level:cells.reduce((sum,i)=>sum+bank[i],0)/count,dry:Array.from({length:count+40},(_,k)=>at(from+k-20)).every(i=>!border[i])};
 };
 const stream=wanted?explorationStream3DV1({width:W*tileWidth,height:H*tileHeight,low,exits,
  sides:{north:side(0,W),east:side(W-1,H),south:side(W+H-2,W),west:side(2*W+H-3,H)}}):null;
 // Height, in levels, of a corner of the grid on or outside the border.
 const level=(x,y)=>stream&&away(x,y)>0?stream.carve(x*tileWidth,y*tileHeight,natural(x,y)):natural(x,y);
 function natural(x,y){
  const d=away(x,y),touching=[cellAt(x-1,y-1),cellAt(x,y-1),cellAt(x-1,y),cellAt(x,y)];
  const cells=[0,1,2,3].map(k=>levels[clamp(y-1+(k>>1),H-1)*W+clamp(x-1+(k&1),W-1)]);
  const raised=lift(clamp(x,W)*tileWidth,clamp(y,H)*tileHeight)*(1-smooth(d/5));
  if(d===0)return Math.min(...cells)+raised;
  const here=touching[3],spread=Math.min(12,Math.round(d));
  let sum=0,water=-Infinity;
  for(let k=-spread;k<=spread;k++)sum+=bank[at(here+k)];
  for(let k=-3;k<=3;k++)if(border[at(here+k)])water=Math.max(water,border[at(here+k)].level);
  if(touching.every(i=>border[i])&&d<shoreAt(here))return Math.min(...cells);
  const near=Math.min(...touching.map(i=>bank[i])),mean=sum/(spread*2+1),base=near+(mean-near)*smooth(d/4);
  // Water never spills: its banks stay above it before the ground goes down.
  const start=water>-Infinity?SHORE+4:0,held=Math.max(base,water+.1);
  return held+(low-held)*smooth((d-start)/REACH)+noise(x,y)*.45*smooth(d/4)*(water>-Infinity&&d<start?0:1)+raised;
 }
 const line=max=>[...FAR.map(v=>-v).reverse(),...Array.from({length:max+37},(_,i)=>i-18),...FAR.map(v=>max+v)];
 const xs=line(W),ys=line(H),h=xs.map(x=>ys.map(y=>x>0&&x<W&&y>0&&y<H?0:level(x,y)));
 const out={position:[],uv:[],tone:[]};
 const put=(i,j)=>{
  // Off the border the grid is uneven, so that no bank is a straight line.
  const d=away(xs[i],ys[j]),loose=.38*smooth(d-.2),x=xs[i]+noise(xs[i]*2.3,ys[j]*2.9)*loose,y=ys[j]+noise(ys[j]*2.7+9,xs[i]*2.1)*loose,shade=1-.3*smooth(away(x,y)/5);
  out.position.push((x-W/2)*tileWidth/U,explorationHeight3DV1(h[i][j]),(y-H/2)*tileHeight/U);
  out.uv.push(x/W,1-y/H);out.tone.push(shade,shade,shade);
 };
 for(let i=0;i+1<xs.length;i++)for(let j=0;j+1<ys.length;j++){
  if(xs[i]>=0&&xs[i+1]<=W&&ys[j]>=0&&ys[j+1]<=H)continue;
  for(const [a,b] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]])put(i+a,j+b);
 }
 // The same water goes on outside, under the opposite bank.
 const cells=[];
 if(wet.size)for(let row=-10;row<H+10;row++)for(let col=-10;col<W+10;col++){
  if(col>=0&&row>=0&&col<W&&row<H)continue;
  const here=cellAt(col,row),source=border[here];
  if(source&&away(col+.5,row+.5)<shoreAt(here)+1)cells.push({...source,col,row});
 }
 if(stream){
  // Without water on the map, `from` only gives the native water and no depth.
  const from=pools.find(c=>c.wet)?.from??0;
  for(let row=-19;row<H+19;row++)for(let col=-19;col<W+19;col++){
   if(col>=0&&row>=0&&col<W&&row<H)continue;
   const d=stream.distance((col+.5)*tileWidth,(row+.5)*tileHeight);
   if(d<34)cells.push({col,row,level:stream.level,from,wet:d<-5});
  }
 }
 // Ground level under any point outside, in map pixels, as the mesh draws it.
 const slot=(list,v)=>{let i=0;while(i+2<list.length&&list[i+1]<=v)i++;return [i,Math.max(0,Math.min(1,(v-list[i])/(list[i+1]-list[i])))];};
 const groundAt=(px,py)=>{
  const [i,u]=slot(xs,px/tileWidth),[j,v]=slot(ys,py/tileHeight);
  return u>v?h[i][j]+(h[i+1][j]-h[i][j])*u+(h[i+1][j+1]-h[i+1][j])*v:h[i][j]+(h[i][j+1]-h[i][j])*v+(h[i+1][j+1]-h[i][j+1])*u;
 };
 const watered=new Set(cells.map(c=>c.col+','+c.row));
 return {ground:out,cells,stream,at:groundAt,wet:(px,py)=>watered.has(Math.floor(px/tileWidth)+','+Math.floor(py/tileHeight)),edge:(x,y)=>explorationHeight3DV1(level(x,y)),low};
}
// Rock face of the map border, wherever it stands above its surroundings.
export function buildExplorationRim3DV1({terrain,levels,tileWidth,tileHeight,edge}){
 const rim={position:[],uv:[]},{width:W,height:H}=terrain;
 const wall=(a,b,fa,fb,h)=>{
  for(const [p,y] of [[a,fa],[b,fb],[b,h],[a,fa],[b,h],[a,h]]){
   rim.position.push((p[0]-W/2)*tileWidth/U,y,(p[1]-H/2)*tileHeight/U);rim.uv.push((p[0]*tileWidth+p[1]*tileHeight)/55,y/1.3);
  }
 };
 const side=(count,cell,corner)=>{
  for(let i=0;i<count;i++){
   const own=levels[cell(i)],h=explorationHeight3DV1(own),fa=edge(...corner(i))-.05,fb=edge(...corner(i+1))-.05;
   if(h-Math.min(fa,fb)<STEP/2)continue;
   wall(corner(i),corner(i+1),fa,fb,h);
   // The foot of a rounded cliff spreads a little over the lower cell beside it.
   if(i>0&&levels[cell(i-1)]<own-1)wall(corner(i-SPREAD),corner(i),fa,fa,h);
   if(i+1<count&&levels[cell(i+1)]<own-1)wall(corner(i+1),corner(i+1+SPREAD),fb,fb,h);
  }
 };
 side(W,i=>i,i=>[i,0]);side(W,i=>(H-1)*W+i,i=>[i,H]);
 side(H,i=>i*W,i=>[0,i]);side(H,i=>i*W+W-1,i=>[W,i]);
 return rim;
}
