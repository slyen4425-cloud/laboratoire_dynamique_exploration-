// One official WorldObject source. A single cached alpha silhouette is
// projected by the native WorldObject renderer. No extra contact decal.
import {drawWorldObjectSprite} from './world-object-frame-selector.js?rev=waterfalls-v3';
const shadowSilhouettes=new WeakMap();

// The foot is the median support column near the lowest opaque row.
// Symmetric multi-foot sprites center naturally; an asymmetric tree uses
// its trunk instead of the center of the padded bitmap. One pass per mask.
export function worldObjectAlphaFootV1(bottomColumns,w,h,top,bottom){
 if(!(w>0&&h>0&&bottom>top))return Object.freeze({x:.5,y:1});
 const band=Math.max(1,Math.round((bottom-top)*.05));
 const support=[];
 for(let x=0;x<w;x++)if(bottomColumns[x]>=bottom-1-band)support.push(x+.5);
 const n=support.length;
 const x=n?(support[(n-1)>>1]+support[n>>1])/2:w/2;
 return Object.freeze({x:x/w,y:bottom/h});
}

export function worldObjectShadowMaskV1(image,asset,color='#081116'){
 if(!image||typeof image!=='object')return null;
 const doc=image.ownerDocument??globalThis.document;
 const cached=shadowSilhouettes.get(image);
 if(typeof doc?.createElement!=='function')return null;
 const frame=asset?.animation;
 const srcW=Number.isFinite(frame?.frameWidth)?frame.frameWidth:(image.naturalWidth??image.width);
 const srcH=Number.isFinite(frame?.frameHeight)?frame.frameHeight:(image.naturalHeight??image.height);
 if(!(srcW>0&&srcH>0))return null;
 // A new tint does not change alpha, dimensions or the inferred support.
 // Reuse the scanned geometry and the previous alpha raster, even during
 // live world-light color editing. Keep just one tinted canvas per image.
 const source=image.currentSrc||image.src||null;
 const frameKey=frame?[frame.frames,frame.columns,frame.frameWidth,frame.frameHeight,frame.fps].join(':'):'static';
 const sameSource=cached&&cached.source===source&&cached.srcW===srcW&&cached.srcH===srcH&&cached.frameKey===frameKey;
 if(sameSource&&cached.color===color)return cached.mask;
 if(sameSource&&/^#[0-9a-f]{6}$/i.test(cached.color)&&/^#[0-9a-f]{6}$/i.test(color)){
  const old=cached.mask,canvas=doc.createElement('canvas');
  canvas.width=old.w;canvas.height=old.h;
  const c=canvas.getContext('2d');
  if(c)try{
   c.drawImage(old.canvas,0,0);
   c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,old.w,old.h);
   c.globalCompositeOperation='source-over';
   const mask=Object.freeze({...old,canvas});
   shadowSilhouettes.set(image,{...cached,color,mask});
   return mask;
  }catch{/* fall through to the canonical scan */}
 }
 const scale=Math.min(1,192/Math.max(srcW,srcH));
 const w=Math.max(1,Math.round(srcW*scale)),h=Math.max(1,Math.round(srcH*scale));
 const canvas=doc.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 if(!c)return null;
 try{
  drawWorldObjectSprite(c,image,asset,{x:0,y:0,width:w,height:h},0);
  const rgba=c.getImageData(0,0,w,h).data;
  let left=w,right=-1,top=h,bottom=-1;
  const bottomColumns=Array(w).fill(-1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>18){
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
   bottomColumns[x]=y;
  }
  if(right<left)return null;
  c.globalCompositeOperation='source-in';
  c.fillStyle=color;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  const base=Object.freeze({canvas,w,h,left,top,right:1+right,bottom:1+bottom,
   bottomColumns:Object.freeze(bottomColumns),foot:worldObjectAlphaFootV1(bottomColumns,w,h,top,1+bottom)});
  shadowSilhouettes.set(image,{color,mask:base,source,srcW,srcH,frameKey});
  return base;
 }catch{return null;}
}
