import {buildRoadBorderField,roadBorderMappingAt,roadBorderFieldHasCell,roadBorderSpriteSamples} from './road-border-contour-v3.js';
import {ROAD_BORDER_ASSETS} from '../materials/road-border-catalog-v1.js';
export {ROAD_BORDER_ASSETS};
// Source PNG/WebP and IDs remain unchanged. The visible material is sampled
// from the original atlas, with alpha-only cleanup of the baked soil fringe.
// Anchors correspond to the actual object/vegetation, not the image midpoint.
const profiles=Object.freeze({
  naturelle:[59,0,0,70,84],cailloux:[58,0,0,68,83],
  pierre_taillee:[57,0,0,66,79],beton:[57,0,0,65,79],
  bois:[56,32,40,73,85],neige:[65,0,0,74,87]
});
const sourceProfiles=new Map();
export function roadBorderSourceProfile(id){
  // Asked once per pixel by the raster: the catalog is static, so keep it.
  let known=sourceProfiles.get(id);
  if(!known)sourceProfiles.set(id,known=Object.freeze(readSourceProfile(id)));
  return known;
}
function readSourceProfile(id){
  const asset=ROAD_BORDER_ASSETS.find(a=>a.id===id);
  const [anchor,topStart,topEnd,bottomStart,bottomEnd]=asset?.sourcePreparation?.profile??profiles[id?.replace('road-border.bordure_','')]??[64,0,0,128,128];
  return {anchor:anchor/128,topStart:topStart/128,topEnd:topEnd/128,bottomStart:bottomStart/128,bottomEnd:bottomEnd/128};
}
export function roadBorderSourceAlpha(profile,v){
  const clamp=x=>Math.max(0,Math.min(1,x));
  const top=profile.topEnd>profile.topStart?clamp((v-profile.topStart)/(profile.topEnd-profile.topStart)):1;
  const bottom=profile.bottomEnd>profile.bottomStart?clamp((profile.bottomEnd-v)/(profile.bottomEnd-profile.bottomStart)):1;
  return top*bottom;
}
// Repair only narrow FULL-HEIGHT alpha cuts in a declared opaque band core.
// Wrap horizontally, interpolate premultiplied pixels across a missing column,
// preserve the actual outer antialiasing and do not alter other images.
// A straight authored module has endpoints intended for manual assembly.
// Use only its central span, then reflect the longitudinal samples to obtain
// an exact periodic seam, without flattening alpha or copying an asset file.
// The transverse cross-section and V3 perspective stay unchanged.
export function prepareRoadBorderStraightModule(texture,settings){
  if(!settings||texture.w<4||texture.h<1)return texture;
  const {w,h,data}=texture;
  const trim=Math.max(0,Math.min(Math.floor((w-2)/2),Math.floor(w*settings.trimFraction)));
  const span=w-trim*2,period=span*2;
  const out=new Uint8ClampedArray(period*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<period;x++){
    const sx=trim+(x<span?x:period-1-x);
    const from=(y*w+sx)*4,to=(y*period+x)*4;
    out.set(data.subarray(from,from+4),to);
  }
  return {w:period,h,data:out};
}
export function prepareRoadBorderBand(texture,preparation){
  if(preparation?.moduleRepeat)texture=prepareRoadBorderStraightModule(texture,preparation.moduleRepeat);
  if(!preparation?.repairGapMax||!preparation.coreRows)return texture;
  const {w,h,data}=texture;
  if(w<3||h<3)return texture;
  const [top,bottom]=preparation.coreRows.map(v=>Math.min(h-1,Math.max(0,Math.round(v*h/128))));
  const bad=Array.from({length:w},(_,x)=>{
    let count=0;for(let y=top;y<=bottom;y++)if(data[(y*w+x)*4+3]<224)count++;
    return count/(bottom-top+1)>.55;
  });
  const first=bad.findIndex(v=>!v);if(first<0)return texture;
  const out=new Uint8ClampedArray(data);
  const maxGap=Math.max(1,Math.round(preparation.repairGapMax*w/512));
  for(let i=1;i<w;){
    const x=(first+i)%w;if(!bad[x]){i++;continue;}
    const start=i;
    while(i<w&&bad[(first+i)%w])i++;
    const span=i-start;if(span>maxGap)continue;
    const l=(first+start-1)%w,r=(first+i)%w;
    for(let j=0;j<span;j++){
      const dest=(first+start+j)%w,t=(j+1)/(span+1);
      for(let y=0;y<h;y++){
        const a=(y*w+l)*4,b=(y*w+r)*4,k=(y*w+dest)*4;
        const la=data[a+3]*(1-t),ra=data[b+3]*t,alpha=la+ra;
        out[k+3]=alpha;
        for(let c=0;c<3;c++)out[k+c]=alpha?(data[a+c]*la+data[b+c]*ra)/alpha:0;
      }
    }
  }
  return {w,h,data:out};
}
const fields=new WeakMap(),rasterCaches=new WeakMap(),decoded=new WeakMap();
function fieldFor(routes){
  if(fields.has(routes))return fields.get(routes);
  const f=buildRoadBorderField(routes,ROAD_BORDER_ASSETS);
  if(Object.isFrozen(routes))fields.set(routes,f);
  return f;
}
// Public pure mapping used by the renderer AND numerical/browser regression
// tests. No quads, miter expansion or clipped rotating texture strips remain.
export function roadBorderTextureAt(field,x,y){return roadBorderMappingAt(field,x,y,roadBorderSourceProfile);}
export function roadBorderField(routes){return fieldFor(routes);}
function makeCanvas(w,h){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function readImage(image){
  if(!image)return null;
  if(decoded.has(image))return decoded.get(image);
  const w=image.naturalWidth??image.width,h=image.naturalHeight??image.height;
  if(!w||!h)return null;
  const canvas=makeCanvas(w,h),ctx=canvas?.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  ctx.drawImage(image,0,0);const pixels={w,h,data:ctx.getImageData(0,0,w,h).data};decoded.set(image,pixels);return pixels;
}
function sampleTexture(tex,u,v,profile){
  if(v<0||v>1)return {r:0,g:0,b:0,a:0};
  const x=u*tex.w-.5,y=Math.max(0,Math.min(tex.h-1,v*tex.h-.5));
  const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;
  let a=0,r=0,g=0,b=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const xx=((x0+i)%tex.w+tex.w)%tex.w,yy=Math.min(tex.h-1,y0+j),k=(yy*tex.w+xx)*4;
    const weight=(i?fx:1-fx)*(j?fy:1-fy)*tex.data[k+3]/255*roadBorderSourceAlpha(profile,(yy+.5)/tex.h);
    a+=weight;r+=tex.data[k]*weight;g+=tex.data[k+1]*weight;b+=tex.data[k+2]*weight;
  }
  return {r,g,b,a};
}
const TILE_CACHE_LIMIT=768,MAX_RASTER_SCALE=2;
// Pixels per world unit of the destination: computing more than the ground
// raster can keep (1 on most desktops, 1.5 on phones) only costs load time.
export function roadBorderRasterScale(ctx){
  const t=typeof ctx?.getTransform==='function'?ctx.getTransform():null;
  const scale=t?Math.hypot(t.a,t.b):NaN;
  // Three steps only: a zooming view must not rebuild its tiles at every notch.
  return Number.isFinite(scale)?Math.min(MAX_RASTER_SCALE,Math.max(1,Math.ceil(scale*2-.01)/2)):MAX_RASTER_SCALE;
}
function cacheFor(field,tile,images,scale){
  const refs=[];
  for(const entry of field.entries)for(const {asset} of Object.values(entry.styles))if(!refs.some(x=>x[0]===asset.id))refs.push([asset.id,images.get(asset.id)]);
  // One cache per scale: the ground raster and a zoomed view alternate freely.
  if(!rasterCaches.has(field))rasterCaches.set(field,new Map());
  const byScale=rasterCaches.get(field),old=byScale.get(scale);
  if(old&&old.w===tile.width&&old.h===tile.height&&old.refs.length===refs.length&&refs.every(([id,ref],i)=>old.refs[i][0]===id&&old.refs[i][1]===ref))return old;
  const c={w:tile.width,h:tile.height,scale,refs,tiles:new Map(),emptyTiles:new Set(),bandCells:new Map(),textures:new Map(),spriteBuckets:new Map()};
  for(const [id,imgs] of refs){
    const asset=ROAD_BORDER_ASSETS.find(a=>a.id===id);
    if(asset?.kind==='band'&&imgs?.[0]){
      const texture=readImage(imgs[0]);if(texture)c.textures.set(id,prepareRoadBorderBand(texture,asset.sourcePreparation));
    }
  }
  for(const s of roadBorderSpriteSamples(field)){
    if(!images.has(s.asset.id))continue;
    for(let row=Math.floor((s.y-s.thick)/tile.height);row<=Math.floor((s.y+s.thick)/tile.height);row++)
      for(let col=Math.floor((s.x-s.thick)/tile.width);col<=Math.floor((s.x+s.thick)/tile.width);col++){
        const k=col+','+row;if(!c.spriteBuckets.has(k))c.spriteBuckets.set(k,[]);c.spriteBuckets.get(k).push(s);
      }
  }
  byScale.set(scale,c);return c;
}
function tileRaster(field,cache,col,row){
  const key=col+','+row;
  if(cache.emptyTiles.has(key))return null;
  if(cache.tiles.has(key)){const old=cache.tiles.get(key);cache.tiles.delete(key);cache.tiles.set(key,old);return old;}
  const w=Math.ceil(cache.w*cache.scale),h=Math.ceil(cache.h*cache.scale);
  const canvas=makeCanvas(w,h),ctx=canvas?.getContext('2d');if(!ctx)return null;
  const pixels=ctx.createImageData(w,h);let visible=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const wx=col*cache.w+(x+.5)*cache.w/w,wy=row*cache.h+(y+.5)*cache.h/h;
    let a=0,r=0,g=0,b=0;
    for(const s of roadBorderTextureAt(field,wx,wy)){
      const texture=cache.textures.get(s.asset.id);if(!texture)continue;
      let q=sampleTexture(texture,s.u,s.v,s.profile);
      if(s.alternateV!==null){
        const other=sampleTexture(texture,s.u,s.alternateV,s.profile),w=s.flip;
        q={r:q.r*(1-w)+other.r*w,g:q.g*(1-w)+other.g*w,b:q.b*(1-w)+other.b*w,a:q.a*(1-w)+other.a*w};
      }
      const opacity=s.style.opacity;
      const alpha=q.a*opacity;if(alpha<=0)continue;
      r=q.r*opacity+r*(1-alpha);g=q.g*opacity+g*(1-alpha);b=q.b*opacity+b*(1-alpha);a=alpha+a*(1-alpha);
    }
    if(a>0){const i=(y*w+x)*4;pixels.data[i]=r/a;pixels.data[i+1]=g/a;pixels.data[i+2]=b/a;pixels.data[i+3]=a*255;visible=true;}
  }
  if(visible)ctx.putImageData(pixels,0,0);
  if(!visible){if(cache.emptyTiles.size>4096)cache.emptyTiles.clear();cache.emptyTiles.add(key);return null;}
  cache.tiles.set(key,canvas);
  if(cache.tiles.size>TILE_CACHE_LIMIT)cache.tiles.delete(cache.tiles.keys().next().value);
  return canvas;
}
export function roadBorderCellPainter(ctx,terrain,tile,routes,images){
  if(!routes?.some(r=>r.border?.enabled))return null;
  const field=fieldFor(routes),cache=cacheFor(field,tile,images,roadBorderRasterScale(ctx));
  if(!cache.textures.size&&!cache.spriteBuckets.size)return null;
  const hasBand=(col,row)=>{
    if(!cache.textures.size)return false;
    const key=col+','+row;
    if(!cache.bandCells.has(key))cache.bandCells.set(key,roadBorderFieldHasCell(field,col*tile.width,row*tile.height,tile.width,tile.height));
    return cache.bandCells.get(key);
  };
  const paint=(col,row,level)=>{
    const key=col+','+row,band=hasBand(col,row)?tileRaster(field,cache,col,row):null;
    if(band){
      ctx.save();ctx.globalAlpha=1;
      ctx.drawImage(band,col*tile.width,row*tile.height-level*tile.rise,tile.width,tile.height);ctx.restore();
    }
    for(const s of cache.spriteBuckets.get(key)??[]){
      const imgs=images.get(s.asset.id),image=imgs?.[s.index%imgs.length];if(!image?.naturalWidth)continue;
      ctx.save();ctx.globalAlpha=s.style.opacity;ctx.translate(s.x,s.y-level*tile.rise);ctx.rotate(s.angle);
      ctx.drawImage(image,-s.thick/2,-s.thick/2,s.thick,s.thick);ctx.restore();
    }
  };
  paint.hasCell=(col,row)=>cache.spriteBuckets.has(col+','+row)||hasBand(col,row);
  return paint;
}
