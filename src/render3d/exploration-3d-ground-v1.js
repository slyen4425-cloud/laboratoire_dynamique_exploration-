// Pure geometry of the 3D ground, read from the SculptTerrain that Collision
// World already owns. Nothing here moves an actor or changes a map.
export const EXPLORATION_3D_UNIT=40;      // map pixels per scene unit
export const EXPLORATION_3D_STEP=.5;      // scene units per terrain level
export const EXPLORATION_3D_BASE_LEVEL=2; // ordinary ground sits at height 0
export const explorationHeight3DV1=level=>(level-EXPLORATION_3D_BASE_LEVEL)*EXPLORATION_3D_STEP;
const Q=7;
const DISK=[];
for(let dx=-18;dx<=18;dx+=6)for(let dy=-18;dy<=18;dy+=6)if(dx*dx+dy*dy<=330)DISK.push([dx+.5,dy+.5]);
const bump=(x,y)=>Math.sin(x*.071+Math.sin(y*.043)*2.3)*Math.cos(y*.063+Math.sin(x*.037)*1.9)*.6+Math.sin((x+y)*.19)*Math.sin((x-y)*.147)*.4;
// Room kept past the head of a slope, where the rounded cliff may recede.
const HEAD_ROOM=20;
// corridor: the walking corridor of a ramp or stair, from its low foot.
function inCorridor(c,x,y){
 const dx=x-c.foot.x,dy=y-c.foot.y,along=dx*c.ux+dy*c.uy;
 return along>=0&&along<=c.length+HEAD_ROOM&&Math.abs(dy*c.ux-dx*c.uy)<=c.width/2;
}
// A rounded plateau per level with its cliff. Returns flat triangle arrays in
// scene units: tops and lips use the ground picture, walls the rock picture.
export function buildExplorationGround3DV1({terrain,tileWidth=28,tileHeight=21,lift=()=>0,corridors=[]}){
 const width=terrain.width*tileWidth,height=terrain.height*tileHeight;
 const NX=Math.round(width/Q)+1,NY=Math.round(height/Q)+1;
 const cellLevel=(x,y)=>{
  const c=Math.min(terrain.width-1,Math.max(0,Math.floor(x/tileWidth))),r=Math.min(terrain.height-1,Math.max(0,Math.floor(y/tileHeight)));
  return terrain.levels[r*terrain.width+c];
 };
 const levels=[...new Set(terrain.levels)].sort((a,b)=>a-b),lowest=levels[0];
 const fields=levels.map(()=>new Float32Array(NX*NY));
 const near=new Array(DISK.length);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const x=i*Q,y=j*Q;let min=Infinity,max=-Infinity;
  for(let k=0;k<DISK.length;k++){const l=cellLevel(x+DISK[k][0],y+DISK[k][1]);near[k]=l;if(l<min)min=l;if(l>max)max=l;}
  const n=min===max?0:bump(x,y)*.2;
  for(let t=0;t<levels.length;t++){
   const T=levels[t];let v=1;
   if(T>max)v=0;else if(T>min){let count=0;for(const l of near)if(l>=T)count++;v=count/near.length+n;}
   fields[t][j*NX+i]=v;
  }
 }
 const tops={position:[],uv:[]},lips={position:[],uv:[]},walls={position:[],uv:[]};
 const Y=(level,x,y)=>explorationHeight3DV1(level)+lift(x,y)*EXPLORATION_3D_STEP;
 const vertex=(target,x,y,h,u,v)=>{target.position.push((x-width/2)/EXPLORATION_3D_UNIT,h,(y-height/2)/EXPLORATION_3D_UNIT);target.uv.push(u,v);};
 const ground=(target,x,y,h)=>vertex(target,x,y,h,x/width,1-y/height);
 const sample=(field,x,y)=>{
  const gx=Math.min(NX-1.001,Math.max(0,x/Q)),gy=Math.min(NY-1.001,Math.max(0,y/Q)),i=gx|0,j=gy|0,u=gx-i,v=gy-j,k=j*NX+i;
  return (field[k]*(1-u)+field[k+1]*u)*(1-v)+(field[k+NX]*(1-u)+field[k+NX+1]*u)*v;
 };
 let previous=lowest;
 for(let t=0;t<levels.length;t++){
  const T=levels[t],field=fields[t],above=fields[t+1];
  for(let j=0;j<NY-1;j++)for(let i=0;i<NX-1;i++){
   const at=[j*NX+i,j*NX+i+1,(j+1)*NX+i+1,(j+1)*NX+i];
   if(t>0&&at.every(k=>field[k]<.5))continue;
   const mx=(i+.5)*Q,my=(j+.5)*Q;
   // A ramp replaces the cliff it climbs.
   const slope=corridors.find(c=>inCorridor(c,mx,my));
   if(t>0&&slope&&T>slope.bottomLevel)continue;
   const corner=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b],k)=>({x:a*Q,y:b*Q,v:t===0?1:field[at[k]]}));
   const polygon=[];
   for(let k=0;k<4;k++){
    const a=corner[k],b=corner[(k+1)%4];
    if(a.v>=.5)polygon.push([a.x,a.y,false]);
    if((a.v>=.5)!==(b.v>=.5)){const s=(.5-a.v)/(b.v-a.v);polygon.push([a.x+(b.x-a.x)*s,a.y+(b.y-a.y)*s,true]);}
   }
   // Hidden under the next plateau: no need to send it to the graphics card.
   if(!above||slope||!at.every(k=>above[k]>=.5))for(let k=1;k+1<polygon.length;k++)
    for(const p of [polygon[0],polygon[k+1],polygon[k]])ground(tops,p[0],p[1],Y(T,p[0],p[1]));
   if(t===0)continue;
   const drop=(T-previous)*EXPLORATION_3D_STEP;
   for(let k=0;k<polygon.length;k++){
    const a=polygon[k],b=polygon[(k+1)%polygon.length];
    if(!(a[2]&&b[2]))continue;
    const ring=([px,py],spread,down)=>{
     const gx=sample(field,px+6,py)-sample(field,px-6,py),gy=sample(field,px,py+6)-sample(field,px,py-6),l=Math.hypot(gx,gy)||1;
     // The first ring is the plateau edge itself: any offset would open a gap.
     const d=down===0?0:spread+bump(px*3.1+down*40,py*3.1)*1.8;
     return [px-gx/l*d,py-gy/l*d,Y(T,px,py)-down];
    };
    const steps=[[0,0],[2.5,.09],[2,drop*.2],[6,drop*.58],[5,drop-.03],[9,drop+.02]];
    for(let s=0;s+1<steps.length;s++){
     const quad=[ring(a,...steps[s]),ring(b,...steps[s]),ring(b,...steps[s+1]),ring(a,...steps[s+1])];
     for(const n of [0,1,2,0,2,3]){
      const [px,py,h]=quad[n];
      if(s===0)ground(lips,px,py,h);else vertex(walls,px,py,h,(px+py)/55,h/1.3);
     }
    }
   }
  }
  previous=T;
 }
 return {tops,lips,walls,width,height,lowest};
}
// The slope itself, with a rock face wherever the ground beside it is higher
// or lower. levelAt(x,y) is the authored cell level.
export function buildExplorationSlopes3DV1({corridors,width,height,levelAt}){
 const top={position:[],uv:[]},walls={position:[],uv:[]};
 const put=(target,x,y,h,u,v)=>{target.position.push((x-width/2)/EXPLORATION_3D_UNIT,h,(y-height/2)/EXPLORATION_3D_UNIT);target.uv.push(u,v);};
 for(const c of corridors){
  const parts=16,start=-4,end=c.length+HEAD_ROOM+7,half=c.width/2+5;
  const at=(i,side)=>{
   const along=start+(end-start)*i/parts,x=c.foot.x+c.ux*along-c.uy*side*half,y=c.foot.y+c.uy*along+c.ux*side*half;
   const level=c.bottomLevel+(c.topLevel-c.bottomLevel)*Math.max(0,Math.min(1,along/c.length));
   return {x,y,h:explorationHeight3DV1(level)+.02,beside:explorationHeight3DV1(levelAt(x-c.uy*side*9,y+c.ux*side*9)??level),along};
  };
  for(let i=0;i<parts;i++){
   const quad=[at(i,-1),at(i,1),at(i+1,1),at(i+1,-1)];
   for(const n of [0,1,2,0,2,3])put(top,quad[n].x,quad[n].y,quad[n].h,quad[n].x/width,1-quad[n].y/height);
   for(const [a,b] of [[quad[0],quad[3]],[quad[1],quad[2]]]){
    const beside=a.beside,face=[[a,a.h],[b,b.h],[b,beside],[a,beside]];
    for(const n of [0,1,2,0,2,3])put(walls,face[n][0].x,face[n][0].y,face[n][1],face[n][0].along/55,face[n][1]/1.3);
   }
  }
 }
 return {top,walls};
}
// Authored water lies on cells as high as their banks. In 3D its bed is dug one
// level below the bank and its surface stops just under it. Each pond is read as
// a whole; its water continues below the banks so a rounded shore has no gap.
// Cells are listed once: transparent quads must not overlap.
export function explorationWater3DV1(terrain){
 const {width:W,height:H}=terrain,levels=[...terrain.levels],cells=new Map(),seen=new Set();
 const wet=i=>terrain.waterLevels[i]>terrain.levels[i];
 for(let start=0;start<W*H;start++){
  if(!wet(start)||seen.has(start))continue;
  const pond=[start],banks=new Map(),surface=terrain.waterLevels[start];seen.add(start);
  for(let n=0;n<pond.length;n++){
   const x=pond[n]%W,y=Math.floor(pond[n]/W);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const a=x+dx,b=y+dy,k=b*W+a;if(a<0||b<0||a>=W||b>=H)continue;
    if(!wet(k))banks.set(terrain.levels[k],(banks.get(terrain.levels[k])??0)+1);
    else if(terrain.waterLevels[k]===surface&&!seen.has(k)){seen.add(k);pond.push(k);}
   }
  }
  const bank=[...banks].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??surface,level=Math.min(surface,bank);
  for(const i of pond){levels[i]=Math.min(levels[i],level-1);cells.set(i,level);}
 }
 for(const [i,level] of [...cells])for(let dy=-2;dy<=2;dy++)for(let dx=-1;dx<=1;dx++){
  const x=i%W+dx,y=Math.floor(i/W)+dy,k=y*W+x;
  if(x>=0&&y>=0&&x<W&&y<H&&!cells.has(k)&&terrain.levels[k]>=level)cells.set(k,level);
 }
 return {levels,cells:[...cells].map(([i,level])=>({col:i%W,row:Math.floor(i/W),level}))};
}
// Outer side of the map, down to the surrounding meadow.
export function buildExplorationRim3DV1({terrain,tileWidth,tileHeight,outside}){
 const rim={position:[],uv:[]},width=terrain.width*tileWidth,height=terrain.height*tileHeight,floor=explorationHeight3DV1(outside);
 const side=(cells,point)=>cells.forEach((level,i)=>{
  const h=explorationHeight3DV1(level);if(h<=floor)return;
  const a=point(i),b=point(i+1);
  for(const [p,y] of [[a,floor],[b,floor],[b,h],[a,floor],[b,h],[a,h]]){
   rim.position.push((p[0]-width/2)/EXPLORATION_3D_UNIT,y,(p[1]-height/2)/EXPLORATION_3D_UNIT);rim.uv.push((p[0]+p[1])/55,y/1.3);
  }
 });
 const row=r=>terrain.levels.slice(r*terrain.width,(r+1)*terrain.width),col=c=>Array.from({length:terrain.height},(_,r)=>terrain.levels[r*terrain.width+c]);
 side(row(0),i=>[i*tileWidth,0]);side(row(terrain.height-1),i=>[i*tileWidth,height]);
 side(col(0),i=>[0,i*tileHeight]);side(col(terrain.width-1),i=>[width,i*tileHeight]);
 return rim;
}
// The surroundings continue the most common level of the map border.
export function explorationOutsideLevel3DV1(terrain){
 const count=new Map(),{width:W,height:H,levels}=terrain;
 for(let i=0;i<W*H;i++){const x=i%W,y=Math.floor(i/W);
  if((x===0||y===0||x===W-1||y===H-1)&&terrain.waterLevels[i]<=levels[i])count.set(levels[i],(count.get(levels[i])??0)+1);}
 return [...count].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??EXPLORATION_3D_BASE_LEVEL;
}
