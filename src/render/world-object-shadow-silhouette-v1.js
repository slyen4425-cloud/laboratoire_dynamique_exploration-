// One official WorldObject source. A single cached alpha silhouette is
// projected by the native WorldObject renderer. No extra contact decal.
import {drawWorldObjectSprite} from './world-object-frame-selector.js?rev=waterfalls-v3';
const shadowSilhouettes=new WeakMap();
const MAX_MASK_VARIANTS_PER_IMAGE=4;

// A bounded, separable inward feather on the original alpha silhouette.
// Never extends its bounds or changes the sprite foot, depth or collision.
// Work is paid only when a new mask variant is generated, not on each draw.
export function softenWorldObjectShadowAlphaV1(rgba,w,h,softnessPct=0){
 const strength=Math.max(0,Math.min(100,Number(softnessPct)||0));
 if(!strength)return rgba;
 const r=Math.max(1,Math.round(strength/20)),stride=r*2+1;
 const horizontal=new Float32Array(w*h);
 for(let y=0;y<h;y++){
  let sum=0;for(let x=0;x<=r&&x<w;x++)sum+=rgba[(y*w+x)*4+3];
  for(let x=0;x<w;x++){
   horizontal[y*w+x]=sum/stride;
   if(x-r>=0)sum-=rgba[(y*w+x-r)*4+3];
   if(x+r+1<w)sum+=rgba[(y*w+x+r+1)*4+3];
  }
 }
 for(let x=0;x<w;x++){
  let sum=0;for(let y=0;y<=r&&y<h;y++)sum+=horizontal[y*w+x];
  for(let y=0;y<h;y++){
   const i=(y*w+x)*4+3,a=rgba[i];
   rgba[i]=Math.round(a+(Math.min(a,sum/stride)-a)*strength/100);
   if(y-r>=0)sum-=horizontal[(y-r)*w+x];
   if(y+r+1<h)sum+=horizontal[(y+r+1)*w+x];
  }
 }
 return rgba;
}

export function worldObjectShadowMaskV1(image,asset,color='#081116',softnessPct=0){
 if(!image||typeof image!=='object')return null;
 const doc=image.ownerDocument??globalThis.document;
 const softness=Math.round(Math.max(0,Math.min(100,Number(softnessPct)||0))/10)*10;
 if(typeof doc?.createElement!=='function')return null;
 const frame=asset?.animation;
 const srcW=Number.isFinite(frame?.frameWidth)?frame.frameWidth:(image.naturalWidth??image.width);
 const srcH=Number.isFinite(frame?.frameHeight)?frame.frameHeight:(image.naturalHeight??image.height);
 if(!(srcW>0&&srcH>0))return null;
 const key=JSON.stringify([color,softness,asset?.id??null,frame??null,srcW,srcH,image.naturalWidth??image.width,image.naturalHeight??image.height]);
 let variants=shadowSilhouettes.get(image);
 if(!variants){variants=new Map();shadowSilhouettes.set(image,variants);}
 if(variants.has(key)){const hit=variants.get(key);variants.delete(key);variants.set(key,hit);return hit;}
 const scale=Math.min(1,192/Math.max(srcW,srcH));
 const w=Math.max(1,Math.round(srcW*scale)),h=Math.max(1,Math.round(srcH*scale));
 const canvas=doc.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 if(!c)return null;
 try{
  drawWorldObjectSprite(c,image,asset,{x:0,y:0,width:w,height:h},0);
  const pixels=c.getImageData(0,0,w,h),rgba=pixels.data;
  let left=w,right=-1,top=h,bottom=-1;
  const bottomColumns=Array(w).fill(-1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>18){
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
   bottomColumns[x]=y;
  }
  if(right<left)return null;
  if(softness){softenWorldObjectShadowAlphaV1(rgba,w,h,softness);c.putImageData(pixels,0,0);}
  c.globalCompositeOperation='source-in';
  c.fillStyle=color;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  const base=Object.freeze({canvas,w,h,left,top,right:1+right,bottom:1+bottom,
   bottomColumns:Object.freeze(bottomColumns)});
  variants.set(key,base);
  while(variants.size>MAX_MASK_VARIANTS_PER_IMAGE)variants.delete(variants.keys().next().value);
  return base;
 }catch{return null;}
}
