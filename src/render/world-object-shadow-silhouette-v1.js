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
 if(cached?.color===color)return cached.mask;
 if(typeof doc?.createElement!=='function')return null;
 const frame=asset?.animation;
 const srcW=Number.isFinite(frame?.frameWidth)?frame.frameWidth:(image.naturalWidth??image.width);
 const srcH=Number.isFinite(frame?.frameHeight)?frame.frameHeight:(image.naturalHeight??image.height);
 if(!(srcW>0&&srcH>0))return null;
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
  shadowSilhouettes.set(image,{color,mask:base});
  return base;
 }catch{return null;}
}
