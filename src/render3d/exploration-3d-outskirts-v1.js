// What stands on the countryside around a map: trees, bushes and rocks taken
// from the map itself, completed by neutral ones, and a stream with its bridge
// when no water leaves the map. Scenery only, always the same for a given map.
import {explorationPlant3DV1} from './exploration-3d-plants-v1.js';

// Map pixels between two spots, for each choice of the author.
export const EXPLORATION_OUTSKIRTS_GAP_V1=Object.freeze({few:220,normal:145,many:110});
const REACH=1100;                       // map pixels, as far as the camera sees
const MARGIN={tree:110,rock:55,plant:40};
const smooth=t=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k);};
const chance=(a,b,n)=>{const v=Math.sin(a*127.1+b*311.7+n*74.7)*43758.5453;return v-Math.floor(v);};
const grove=(x,y)=>.5+.3*Math.sin(x/310+Math.sin(y/270)*1.4)+.2*Math.sin(y/190-x/420);

export function outskirtsKind3DV1(object){
 if(object.kind==='tree'||object.kind==='rock')return object.kind;
 return explorationPlant3DV1(object.assetId)?'plant':null;
}
// The stream runs along the calmest side without water. bank: dry level of the
// border cells by side; exits: where paths leave the map, for the bridge;
// dry(side): no water on it nor near its two corners.
const STREAM={away:235,half:58,bank:95,past:330};
export function explorationStream3DV1({width,height,low,sides,exits=[]}){
 const side=['north','east','west','south'].filter(name=>sides[name].dry)
  .map((name,rank)=>({name,score:Math.abs(sides[name].level-low)+rank*.4})).sort((a,b)=>a.score-b.score)[0]?.name;
 if(!side)return null;
 const flat=side==='north'||side==='south',length=flat?width:height,level=low-.6;
 const middle=along=>STREAM.away+Math.sin(along/230)*30+Math.sin(along/97+1)*9;
 // [along the side, away from it]
 const local=(x,y)=>side==='north'?[x,-y]:side==='south'?[x,y-height]:side==='west'?[y,-x]:[y,x-width];
 const point=(along,away)=>side==='north'?{x:along,y:-away}:side==='south'?{x:along,y:height+away}:side==='west'?{x:-away,y:along}:{x:width+away,y:along};
 // Distance to the water's edge, negative in the water. Both ends close in a pool.
 const distance=(x,y)=>{
  const [along,away]=local(x,y),over=Math.max(0,-STREAM.past+STREAM.half-along,along-length-STREAM.past+STREAM.half);
  return Math.hypot(over,away-middle(along))-STREAM.half;
 };
 // The bridge carries on the path that leaves the map there.
 const path=exits.map(p=>local(p.x,p.y)).filter(([,away])=>away>-110).sort((a,b)=>Math.abs(a[0]-length/2)-Math.abs(b[0]-length/2))[0];
 const at=path?.[0]??length*.42,center=point(at,middle(at));
 return Object.freeze({side,level,distance,
  // Digs the bed and lowers the banks of a point of natural height `natural`.
  carve(x,y,natural){
   const d=distance(x,y);if(d>=STREAM.bank)return natural;
   if(d<0)return level-1.2*smooth(-d/24);
   return level+.12+(Math.max(natural,level+.12)-level-.12)*smooth(d/STREAM.bank);
  },
  bridge:Object.freeze({...center,angle:flat?Math.PI/2:0,length:STREAM.half*2+84,width:62})});
}
// around: {at(x,y): ground level, wet(x,y): water there, stream}, in map pixels.
export function placeExplorationOutskirts3DV1({objects,neutral=[],exits=[],width,height,around,amount='normal'}){
 const gap=EXPLORATION_OUTSKIRTS_GAP_V1[amount];if(!gap)return [];
 const models={tree:[],rock:[],plant:[]},counts=new Map();
 for(const o of objects){
  const kind=o.image&&!o.frame&&!o.angle&&o.height<=420?outskirtsKind3DV1(o):null;if(!kind)continue;
  const known=counts.get(o.assetId);if(known)known.count++;else counts.set(o.assetId,{o,kind,count:1});
 }
 for(const {o,kind} of [...counts.values()].sort((a,b)=>b.count-a.count))if(models[kind].length<5)models[kind].push(o);
 for(const o of neutral){const list=models[outskirtsKind3DV1(o)];if(list&&list.length<2&&!list.some(m=>m.assetId===o.assetId))list.push(o);}
 const out=[],{stream}=around;
 for(let row=Math.floor(-REACH/gap);row*gap<height+REACH;row++)for(let col=Math.floor(-REACH/gap);col*gap<width+REACH;col++){
  const x=(col+.1+.8*chance(col,row,1))*gap,y=(row+.1+.8*chance(col,row,2))*gap;
  const away=Math.hypot(Math.max(0,-x,x-width),Math.max(0,-y,y-height));
  if(!away||away>REACH||chance(col,row,3)>.38+grove(x,y)*.7)continue;
  // Woods where the groves are, stones and bushes in between.
  const pick=chance(col,row,4),want=pick<.25+grove(x,y)*.6?'tree':pick<.8?'plant':'rock';
  const kind=[want,'plant','rock','tree'].find(k=>models[k].length&&away>=MARGIN[k]);if(!kind)continue;
  if(exits.some(p=>Math.hypot(p.x-x,p.y-y)<150))continue;
  if(stream&&Math.hypot(stream.bridge.x-x,stream.bridge.y-y)<150)continue;
  const list=models[kind],size=(kind==='rock'?.6:.82)+.36*chance(col,row,5),model=list[Math.floor(chance(col,row,7)*list.length)];
  // A stone is as wide as its picture; a tree only stands on its trunk.
  const reach=kind==='rock'?model.width*size*.5:34;
  if([[0,0],[-reach,0],[reach,0],[0,-reach],[0,reach]].some(([a,b])=>around.wet(x+a,y+b)))continue;
  const put=(o,px,py,k)=>out.push({...o,id:`around:${out.length}`,x:px,y:py,level:around.at(px,py)-.12,lift:0,width:o.width*k,height:o.height*k,
   flipX:chance(col,row,6+out.length)>.5,contact:null,frame:null});
  put(model,x,y,size);
  // A few plants at the foot of a tree or a stone.
  if(kind!=='plant'&&models.plant.length&&chance(col,row,8)<.4){
   const px=x+(chance(col,row,9)-.5)*110,py=y+26+chance(col,row,10)*22;
   const beside=Math.hypot(Math.max(0,-px,px-width),Math.max(0,-py,py-height));
   if(beside>=MARGIN.plant&&!around.wet(px,py))put(models.plant[Math.floor(chance(col,row,11)*models.plant.length)],px,py,size*.9);
  }
 }
 if(stream){
  const b=stream.bridge,ends=[-1,1].map(s=>around.at(b.x+Math.cos(b.angle)*b.length/2*s,b.y+Math.sin(b.angle)*b.length/2*s));
  const own=objects.find(o=>o.deck&&/_2p5d\.|\.japan_/.test(o.assetId??''));
  out.push({id:'around:bridge',kind:'bridge',assetId:own?.assetId??'object.bridge.wood_rustic_2p5d.horizontal.01',x:b.x,y:b.y,
   level:Math.max(stream.level+.3,(ends[0]+ends[1])/2),lift:0,angle:b.angle,deck:{length:b.length,width:b.width}});
 }
 return out;
}
