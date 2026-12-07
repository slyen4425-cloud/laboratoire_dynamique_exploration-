import {drawWorldObjectSprite} from './world-object-frame-selector.js';
// One reusable scratch surface (at most 512² pixels). Tint respects source alpha.
let scratch=null,maskedScratch=null;
// One bounded transient layer, reused across visible objects. The native
// terrain water mask is sampled in the exact camera transform, never rebuilt.
function paintMaskedWater(ctx,mask,rect,paint){
 if(!mask){paint(ctx);return;}
 const t=ctx.getTransform(),radius=Math.hypot(rect.width,rect.height)*2+12;
 const rx=radius*Math.hypot(t.a,t.c),ry=radius*Math.hypot(t.b,t.d);
 const left=Math.max(0,Math.floor(t.e-rx)),top=Math.max(0,Math.floor(t.f-ry));
 const width=Math.min(ctx.canvas.width,Math.ceil(t.e+rx))-left;
 const height=Math.min(ctx.canvas.height,Math.ceil(t.f+ry))-top;
 if(width<=0||height<=0)return;
 const scale=Math.min(1,1024/width,1024/height),w=Math.ceil(width*scale),h=Math.ceil(height*scale);
 if(!maskedScratch)maskedScratch=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):ctx.canvas.ownerDocument.createElement('canvas');
 const bucket=n=>Math.min(1024,Math.ceil(n/64)*64);
 if(maskedScratch.width!==bucket(w))maskedScratch.width=bucket(w);
 if(maskedScratch.height!==bucket(h))maskedScratch.height=bucket(h);
 const layer=maskedScratch.getContext('2d');
 layer.setTransform(1,0,0,1,0,0);layer.globalAlpha=1;layer.globalCompositeOperation='source-over';
 layer.clearRect(0,0,maskedScratch.width,maskedScratch.height);
 const apply=m=>layer.setTransform(m.a*scale,m.b*scale,m.c*scale,m.d*scale,(m.e-left)*scale,(m.f-top)*scale);
 apply(t);paint(layer);
 layer.globalAlpha=1;layer.globalCompositeOperation='destination-in';
 apply(mask.matrix);layer.drawImage(mask.image,mask.x,mask.y);
 layer.globalCompositeOperation='source-over';
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 ctx.drawImage(maskedScratch,0,0,w,h,left,top,w/scale,h/scale);ctx.restore();
}

function tintedSprite(ctx,image,asset,rect,time,color,strength){
 if(!strength)return null;
 if(!scratch) scratch=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):
   ctx.canvas?.ownerDocument?.createElement('canvas');
 if(!scratch)return null;
 const scale=Math.min(512/rect.width,512/rect.height,2);
 const w=Math.max(1,Math.ceil(rect.width*scale)),h=Math.max(1,Math.ceil(rect.height*scale));
 if(scratch.width!==w)scratch.width=w;
 if(scratch.height!==h)scratch.height=h;
 const paint=scratch.getContext('2d');
 if(!paint)return null;
 paint.clearRect(0,0,w,h);
 paint.globalAlpha=1;paint.globalCompositeOperation='source-over';
 drawWorldObjectSprite(paint,image,asset,{x:0,y:0,width:w,height:h},time);
 paint.globalCompositeOperation='source-atop';paint.globalAlpha=strength;
 paint.fillStyle=color;paint.fillRect(0,0,w,h);
 paint.globalAlpha=1;paint.globalCompositeOperation='source-over';
 return scratch;
}
export function worldObjectImmersionOffsetV1(settings,height,time=0,angle=0,flipX=false){
 const depth=height*settings.depthPct/100;
 const bob=Math.sin(time*2.2)*Math.min(5,height*.025)*settings.floatPct/100;
 const sink=depth+bob;
 return {x:Math.sin(angle)*sink*(flipX?-1:1),y:Math.cos(angle)*sink};
}
function surfaceSpace(ctx,angle,flipX){
 if(flipX)ctx.scale(-1,1);
 ctx.rotate(-angle);
}
function surfaceClip(ctx,rect,angle,flipX,below,rounded=true){
 ctx.save();surfaceSpace(ctx,angle,flipX);
 const r=Math.hypot(rect.width,rect.height)*3+20;
 const y=(rect.y+rect.height)*Math.cos(angle);
 // A shallow curved meniscus in projected surface space, shared by both
 // complementary clips. Keep the water mask, immersion depth and sprite
 // transform unchanged. Smooth tangents at each end avoid visible corners.
 const span=Math.max(1,(Math.abs(Math.cos(angle))*rect.width+
   Math.abs(Math.sin(angle))*rect.height)*.5);
 const bow=rounded?Math.min(7,span*.16,rect.height*.07):0;
 const edge=below?y+r:y-r;
 ctx.beginPath();
 ctx.moveTo(-r,y);ctx.lineTo(-span,y);
 ctx.bezierCurveTo(-span*.65,y,-span*.45,y+bow,0,y+bow);
 ctx.bezierCurveTo(span*.45,y+bow,span*.65,y,span,y);
 ctx.lineTo(r,y);ctx.lineTo(r,edge);ctx.lineTo(-r,edge);ctx.closePath();
 ctx.restore();ctx.clip();
}
function waterContact(ctx,rect,settings,material,time,angle,flipX,front){
 const rx=Math.max(2,rect.width*.30),ry=Math.max(1,rx*.20);
 ctx.save();surfaceSpace(ctx,angle,flipX);
 const y=(rect.y+rect.height)*Math.cos(angle);
 if(!front&&settings.shadowPct){
  ctx.fillStyle='#153940';ctx.globalAlpha=settings.shadowPct/100*.65;
  ctx.beginPath();ctx.ellipse(0,y+ry*.75,rx*.82,ry,0,0,Math.PI*2);ctx.fill();
 }
 const strength=settings.ripplePct/100,foam=settings.foamPct/100;
 ctx.strokeStyle=material.highlightColor;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.lineWidth=Math.max(.65,Math.min(2,rect.width*.012));
 for(let i=0;i<2;i++){
  const phase=((time*.65+i*.5)%1+1)%1;
  if(strength){
   ctx.globalAlpha=strength*(1-phase)*.75;
   // Uneven fragments rather than complete concentric rings; the existing
   // terrain animation and shore foam remain independently visible.
   const start=(front?0:Math.PI)+.12+.18*Math.sin(time*1.6+i*2);
   for(let j=0;j<2;j++){
    const a=start+j*1.55;
    ctx.beginPath();ctx.ellipse(0,y,rx*(1+phase*.6),ry*(1+phase*.6),0,a,a+.72+.21*Math.sin(time+i+j));ctx.stroke();
   }
  }
 }
 if(foam){
  ctx.globalAlpha=foam*(.65+.15*Math.sin(time*3));ctx.lineWidth*=1.6;
  for(let i=0;i<3;i++){
   const start=(front?0:Math.PI)+i*Math.PI/3+.10;
   ctx.beginPath();ctx.ellipse(0,y,rx*.92,ry*.92,0,start,start+.56);ctx.stroke();
  }
 }
 ctx.restore();
}
export function drawImmersedWorldObjectV1(ctx,{image,asset,rect,settings,material,time=0,angle=0,flipX=false,foregroundOnly=false,waterMask=null}){
 const offset=worldObjectImmersionOffsetV1(settings,rect.height,time,angle,flipX);
 const shifted={...rect,x:rect.x+offset.x,y:rect.y+offset.y};
 paintMaskedWater(ctx,waterMask,rect,layer=>{
  if(!foregroundOnly)waterContact(layer,rect,settings,material,time,angle,flipX,false);
  if(settings.visibilityPct){
   layer.save();surfaceClip(layer,rect,angle,flipX,true);
   layer.globalAlpha*=settings.visibilityPct/100;
   const tint=tintedSprite(layer,image,asset,rect,time,material.waterColor,settings.tintPct/100);
   if(tint)layer.drawImage(tint,shifted.x,shifted.y,shifted.width,shifted.height);
   else drawWorldObjectSprite(layer,image,asset,shifted,time);
   layer.restore();
  }
  // The curved exposed strip extends below the historical contact plane.
  // Keep that strip inside the native water mask as well, so it cannot
  // leak onto dry land when an immersed object touches a bank.
  if(waterMask){
   layer.save();
   surfaceClip(layer,rect,angle,flipX,true,false);
   surfaceClip(layer,rect,angle,flipX,false);
   drawWorldObjectSprite(layer,image,asset,shifted,time);
   layer.restore();
  }
 });
 ctx.save();surfaceClip(ctx,rect,angle,flipX,false,!waterMask);
 drawWorldObjectSprite(ctx,image,asset,shifted,time);ctx.restore();
 if(!foregroundOnly&&(settings.ripplePct||settings.foamPct))paintMaskedWater(ctx,waterMask,rect,layer=>waterContact(layer,rect,settings,material,time,angle,flipX,true));
}
