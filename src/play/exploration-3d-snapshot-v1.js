// Turns what the 2.5D session is already showing into the plain data read by
// the 3D view. Every picture comes from the native 2D painters.

const FOOT=.85; // foot line of an actor inside its square picture
const loaded=image=>!!image&&!(image instanceof HTMLImageElement&&!image.complete)&&(image.naturalWidth??image.width)>0;

export function createExploration3DSnapshotV1({tile,drawTerrain,rockPalettes,rockPicture,paintHills,hillTop,createTerrain,sphereLift,heightAt,water,borderLines=()=>[]}){
 const ids=new WeakMap();let serial=0;
 const id=value=>{if(!value)return 0;if(typeof value!=='object')return String(value);if(!ids.has(value))ids.set(value,++serial);return ids.get(value);};
 let groundCache=null;const actorPictures=new Map(),frames=new WeakMap();
 // The authored ground (textures, paths) seen straight from above.
 // Road borders stand on the ground in 3D: here the roads are painted without them.
 const bare=new WeakMap();
 function borderless(surface){
  if(!surface?.routes?.some(r=>r.border?.enabled))return surface;
  if(!bare.has(surface))bare.set(surface,{...surface,routes:surface.routes.map(r=>r.border?.enabled?{...r,border:{...r.border,enabled:false}}:r)});
  return bare.get(surface);
 }
 function ground({terrain,surface,material,texture,overlays,paintImages,rock,cliffHD,wallImages,corridors,organicReliefPreview}){
  const painted=[...paintImages.values(),...Object.values(wallImages),cliffHD].filter(loaded).length;
  const key=[id(terrain),id(surface),id(texture),material?.id,rock,painted,id(organicReliefPreview),corridors.length].join('|');
  if(groundCache?.key===key)return groundCache;
  const flat=createTerrain({width:terrain.width,height:terrain.height,levels:new Array(terrain.width*terrain.height).fill(0),
   reliefMaterials:terrain.reliefMaterials});
  // Native sharpness. A scaled context loses the partly covered cells of wide zones.
  const picture=document.createElement('canvas');
  picture.width=terrain.width*tile.width;picture.height=terrain.height*tile.height;
  const g=picture.getContext('2d');
  drawTerrain(g,{terrain:flat,material,texture,overlays,paintSurface:borderless(surface),paintImages,tile,drawOuterSouthRim:false,organicReliefPreview,
   rockPalette:rock,cliffHD,sphereWallImages:wallImages});
  paintHills(g,{terrain,tile,rockTexture:cliffHD,rockPalette:rock,rockPaletteColors:rockPalettes[rock],sphereWallImages:wallImages});
  const faces=wallPictures(terrain,rock,cliffHD,wallImages);
  groundCache={key,picture,terrain,tile,corridors,borders:borderless(surface)===surface?[]:borderLines(surface.routes),water:water(terrain),rock:rockPalettes[rock]??rockPalettes.warm,faces,
   hills:(terrain.spheres??[]).map(s=>({x:s.x,y:s.y,radius:s.radius,inner:hillTop(s),baseLevel:s.baseLevel,wall:faces.has(s.wallMaterial)?s.wallMaterial:'rock'})),
   // The wall chosen by the author for the relief standing here, as in 2.5D.
   faceAt(x,y,level){
    if(!terrain.reliefMaterials)return null;
    const c=Math.floor(x/tile.width),r=Math.floor(y/tile.height);
    for(const row of [r,r-1,r+1])for(const col of [c,c-1,c+1]){
     const i=row*terrain.width+col,id=col>=0&&col<terrain.width&&terrain.levels[i]>=level?terrain.reliefMaterials[i]?.wallMaterial:null;
     if(id)return faces.has(id)&&id!=='rock'?id:null;
    }
    return null;
   },
   lift:(x,y)=>sphereLift(terrain,x,y),
   levelAt:(x,y)=>heightAt(terrain,Math.floor(x/tile.width),Math.floor(y/tile.height))};
  return groundCache;
 }
 // Pictures of the cliffs with the map pixels one repeat covers, as in 2.5D.
 function wallPictures(terrain,rock,cliffHD,wallImages){
  const out=new Map(),native=rockPicture(cliffHD,rock),colors=rockPalettes[rock];
  if(native){
   const canvas=document.createElement('canvas');canvas.width=native.width;canvas.height=native.height;
   const g=canvas.getContext('2d');g.drawImage(native,0,0);
   if(rock==='dark'){g.globalAlpha=.34;g.globalCompositeOperation='multiply';g.fillStyle=colors[2];g.fillRect(0,0,canvas.width,canvas.height);}
   if(rock==='granite'){g.globalAlpha=.12;g.fillStyle=colors[1];g.fillRect(0,0,canvas.width,canvas.height);}
   out.set('rock',{image:canvas,span:[canvas.width,canvas.height]});
  }
  for(const id of new Set([...Object.values(terrain.reliefMaterials??{}),...(terrain.spheres??[])].map(f=>f.wallMaterial))){
   const image=wallImages[id];if(!id||id==='rock'||!loaded(image))continue;
   const w=image.naturalWidth??image.width,h=image.naturalHeight??image.height,scale=Math.min(.83,224/Math.max(w,h));
   out.set(id,{image,span:[w*scale,h*scale]});
  }
  return out;
 }
 function animationFrame(image,asset,draw){
  let entry=frames.get(image);
  if(!entry){
   const canvas=document.createElement('canvas');
   canvas.width=asset.animation.frameWidth;canvas.height=asset.animation.frameHeight;
   let tick=-1;
   entry={canvas,update(time){
    const next=Math.floor(time*asset.animation.fps);if(next===tick)return false;tick=next;
    const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);
    draw(g,image,asset,{x:0,y:0,width:canvas.width,height:canvas.height},time);return true;
   }};
   entry.update(0);frames.set(image,entry);
  }
  return entry;
 }
 function scenery({terrain,objects,visualRect,imageFor,assetFor,drawSprite,bridgeDeck,corridorOf=()=>null,contactOf=()=>null,waterOf=()=>null,neutral=[]}){
  const list=[];
  for(const object of objects){
   if(object.navigationOnly&&object.kind!=='bridge')continue;
   // Slopes belong to the ground; stairs keep their own model above the slope.
   if(object.kind==='ramp')continue;
   if(object.kind==='stairs'){
    const climb=corridorOf(object);
    if(climb)list.push({id:object.id,kind:'stairs',assetId:object.visual?.assetId,climb});
    continue;
   }
   const t=object.transform;
   if(object.kind==='bridge'){
    const deck=bridgeDeck(object);
    if(deck){list.push({id:object.id,kind:'bridge',assetId:object.visual?.assetId,x:deck.x,y:deck.y,level:deck.level,lift:(object.lift3d??0)/100,angle:deck.rotation,deck});continue;}
   }
   const image=imageFor(object.visual?.assetId);if(!loaded(image))continue;
   const {rect,artShift}=visualRect(object),asset=assetFor(object.visual?.assetId);
   list.push({id:object.id,kind:object.kind,assetId:object.visual?.assetId,x:t.x,y:t.y,level:(t.y-rect.y)/tile.rise,lift:(object.lift3d??0)/100,
    width:rect.width,height:rect.height,footOffset:artShift,angle:rect.angle,flipX:t.flipX===true,image,contact:contactOf(object),water:waterOf(object),
    frame:asset?.animation?animationFrame(image,asset,drawSprite):null});
  }
  // Models for the scenery around the map, when the map has too few of its own.
  const spare=neutral.map(n=>({...n,image:imageFor(n.assetId),footOffset:0,angle:0,frame:null})).filter(n=>loaded(n.image));
  return {key:[id(terrain),id(objects),list.length,spare.length].join('|'),objects:list,neutral:spare};
 }
 // One small canvas per character, painted by the native Map Actor Renderer.
 // entries: [{id,x,y,level,renderer,actor,name}]
 function actors(entries,time){
  const seen=new Set(),out=[];
  for(const e of entries){
   const height=e.actor.mapVisual.targetHeight*(e.actor.visualScale??1),size=height*2;
   seen.add(e.id);
   let picture=actorPictures.get(e.id);
   if(!picture){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    picture={canvas,revision:0,signature:''};actorPictures.set(e.id,picture);
   }
   const signature=[Math.floor(time*12),e.actor.moving,e.actor.directionX,e.actor.directionY,e.actor.facingX,size,e.name].join('|');
   if(signature!==picture.signature){
    const g=picture.canvas.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,256,256);
    g.setTransform(256/size,0,0,256/size,128,256*FOOT);
    try{
     e.renderer.draw(g,{camera:{x:0,y:0},timeSeconds:time,actors:[{...e.actor,x:0,y:0,
      mapVisual:{...e.actor.mapVisual,shadow:{...e.actor.mapVisual.shadow,enabled:false}}}]});
     if(e.name){
      g.setTransform(1,0,0,1,128,Math.max(22,256*(FOOT-height/size)-6));
      g.font='bold 22px system-ui,sans-serif';g.textAlign='center';g.lineWidth=5;g.lineJoin='round';
      g.strokeStyle='rgba(10,22,33,.9)';g.strokeText(e.name,0,0,250);g.fillStyle='#e9fff8';g.fillText(e.name,0,0,250);
     }
     picture.signature=signature;picture.revision++;
    }catch{/* visual still loading: keep the previous picture */}
   }
   out.push({id:e.id,x:e.x,y:e.y,level:e.level,lift:e.lift??0,size,footLine:FOOT,canvas:picture.canvas,revision:picture.revision});
  }
  for(const key of actorPictures.keys())if(!seen.has(key))actorPictures.delete(key);
  return out;
 }
 return Object.freeze({ground,scenery,actors});
}
