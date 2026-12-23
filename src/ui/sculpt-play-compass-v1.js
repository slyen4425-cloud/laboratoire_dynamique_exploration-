// Player landmarks in Jouer: a north-up overview of the current map and a
// "warmer / colder" bar. Presentation only; the map never shows characters or
// quest targets, otherwise the bar would be pointless.
import {explorationHudShowsV1} from '../world/exploration-hud-settings-v1.js';
import {questProximityHeatV1,questProximityLabelV1} from '../play/quest-proximity-v1.js';

const GROUND={plain:'#7fae55',forest:'#4c8a48',sea:'#3f7fb5',mountain:'#8d8678',volcano:'#7a4a3d',snow:'#dfe9ee',road:'#c2a26a',sand:'#d8c084'};
const OBJECT={building:'#7b3f35',rock:'#6d6a66'};
// The painted texture decides the colour; the terrain family is only a fallback.
const TEXTURE=[[/snow/,'snow'],[/sand/,'sand'],[/volcan|lava/,'volcano'],[/water|sea/,'sea'],[/dirt|road|path|wood/,'road'],[/rock|stone|concrete|tile/,'mountain'],[/forest_floor/,'road'],[/forest/,'forest']];
const groundColor=(materialId,familyId)=>GROUND[TEXTURE.find(([p])=>p.test(materialId??''))?.[1]??familyId]??GROUND.plain;
// Anything the player can use may be a quest target: only buildings stay.
export const minimapShowsObjectV1=object=>object.kind==='building'||!(object.interaction??object.overrides?.interaction)?.action;

export function drawSculptMinimapV1(canvas,{terrain,surface,objects,portalPoints=[],tile,size=240}){
 const width=terrain.width*tile.width,height=terrain.height*tile.height;
 const scale=size/Math.max(width,height);
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=groundColor(surface?.baseMaterialId,surface?.baseTerrainFamilyId);ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.scale(scale,scale);ctx.lineCap=ctx.lineJoin='round';
 for(const stroke of [...surface?.zones??[],...surface?.routes??[]]){
  ctx.strokeStyle=groundColor(stroke.materialId,stroke.terrainFamilyId);ctx.lineWidth=stroke.width;
  ctx.beginPath();stroke.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
 }
 // Cells are painted on whole pixels so that translucent relief leaves no grid.
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 const px=(n,unit)=>Math.round(n*unit*scale);
 for(let row=0;row<terrain.height;row++)for(let col=0;col<terrain.width;col++){
  const i=row*terrain.width+col,level=terrain.levels[i];
  if(terrain.waterLevels[i]>level)ctx.fillStyle=GROUND.sea;
  else if(level>0)ctx.fillStyle='rgba(40,28,16,'+Math.min(.45,level*.05)+')';
  else continue;
  const x=px(col,tile.width),y=px(row,tile.height);
  ctx.fillRect(x,y,px(col+1,tile.width)-x,px(row+1,tile.height)-y);
 }
 ctx.restore();
 const dot=Math.max(1.5,size/110)/scale;
 for(const object of (objects??[]).filter(minimapShowsObjectV1)){
  const base=object.baseSize??{},k=object.transform?.scale??1;
  const x=object.transform?.x??object.x,y=object.transform?.y??object.y;
  if(object.kind==='building'){
   const w=Math.max(dot*2,(base.width??90)*k*.7),h=Math.max(dot*2,(base.height??70)*k*.5);
   ctx.fillStyle=OBJECT.building;ctx.fillRect(x-w/2,y-h,w,h);
  }else{
   ctx.fillStyle=OBJECT[object.kind]??'#2f6136';
   ctx.fillRect(x-dot/2,y-dot/2,dot,dot);
  }
 }
 ctx.fillStyle='#fff4c2';
 for(const p of portalPoints){ctx.beginPath();ctx.arc(p.x,p.y,dot*1.2,0,Math.PI*2);ctx.fill();}
 ctx.restore();
 return scale;
}

export function mountSculptPlayCompassV1({get,documentRef=document,now=()=>performance.now()}){
 const map=get('play-minimap'),bar=get('play-proximity');
 if(!map||!bar)return null; // frozen legacy V80 markup
 const view=get('play-minimap-canvas'),layer=documentRef.createElement('canvas');
 const fill=get('play-proximity-fill'),label=get('play-proximity-label'),title=get('play-proximity-title');
 let layerKey=[],scale=1,last=-Infinity,tracked=null,quests=[];
 map.addEventListener('click',()=>{map.dataset.large=map.dataset.large==='true'?'false':'true';});
 bar.addEventListener('click',()=>{
  if(quests.length<2)return;
  tracked=quests[(quests.findIndex(q=>q.questId===tracked)+1)%quests.length].questId;
  last=-Infinity;render();
 });
 let input=null;
 function render(){
  const {world,areaId,actor,terrain,surface,objects,tile,portalPoints,journal,stepPlaces}=input;
  map.hidden=!explorationHudShowsV1(world,'minimap');
  if(!map.hidden){
   const key=[areaId,terrain,surface,objects];
   if(key.some((v,i)=>v!==layerKey[i])){
    layerKey=key;scale=drawSculptMinimapV1(layer,{terrain,surface,objects,tile,portalPoints:portalPoints()});
    view.width=layer.width;view.height=layer.height;
   }
   const ctx=view.getContext('2d');
   ctx.drawImage(layer,0,0);
   ctx.fillStyle='#ff3b30';ctx.strokeStyle='#fff';ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(actor.x*scale,actor.y*scale,7,0,Math.PI*2);ctx.fill();ctx.stroke();
   map.dataset.player=Math.round(actor.x)+','+Math.round(actor.y);
  }
  // Only quests whose current step has a place in this world can be followed.
  quests=explorationHudShowsV1(world,'proximity')?(journal?.current??[])
   .map(q=>({...q,places:stepPlaces(q.questId)})).filter(q=>q.places.length):[];
  const quest=quests.find(q=>q.questId===tracked)??quests[0];
  const heat=quest?questProximityHeatV1(world,quest.places,areaId,actor.x,actor.y):null;
  bar.hidden=heat===null;
  if(bar.hidden)return;
  tracked=quest.questId;
  title.textContent=quest.title+(quests.length>1?' ⇄':'');
  label.textContent=questProximityLabelV1(heat);
  fill.style.width=Math.round(8+92*heat)+'%';
  // Grey when cold, then more and more saturated green.
  fill.style.backgroundColor='hsl(130 '+Math.round(8+72*heat)+'% '+Math.round(58-12*heat)+'%)';
  bar.dataset.heat=heat.toFixed(2);
  bar.setAttribute('aria-label','Proximité de l’objectif « '+quest.title+' » : '+label.textContent);
 }
 return Object.freeze({
  // Called after each paint; redraws at most ten times a second.
  update(next){
   input=next;
   const time=now();
   if(time-last<100)return;
   last=time;render();
  },
  refresh(){last=-Infinity;},
  hide(){map.hidden=true;bar.hidden=true;input=null;}
 });
}
