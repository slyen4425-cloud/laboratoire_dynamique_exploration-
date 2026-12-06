import {drawWorldObjectSprite} from './world-object-frame-selector.js';
// One reusable scratch surface (at most 512² pixels). Tint respects source alpha.
let scratch=null;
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
function surfaceClip(ctx,rect,angle,flipX,below){
 ctx.save();surfaceSpace(ctx,angle,flipX);
 const r=Math.hypot(rect.width,rect.height)*3+20;
 const y=(rect.y+rect.height)*Math.cos(angle);
 ctx.beginPath();ctx.rect(-r,below?y:y-r,r*2,r);ctx.restore();ctx.clip();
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
 ctx.lineWidth=Math.max(.65,Math.min(2,rect.width*.012));
 for(let i=0;i<2;i++){
  const phase=((time*.65+i*.5)%1+1)%1;
  if(strength){
   ctx.globalAlpha=strength*(1-phase)*.75;
   ctx.beginPath();ctx.ellipse(0,y,rx*(1+phase*.6),ry*(1+phase*.6),0,
    front?0:Math.PI,front?Math.PI:Math.PI*2);ctx.stroke();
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
export function drawImmersedWorldObjectV1(ctx,{image,asset,rect,settings,material,time=0,angle=0,flipX=false,foregroundOnly=false}){
 const offset=worldObjectImmersionOffsetV1(settings,rect.height,time,angle,flipX);
 const shifted={...rect,x:rect.x+offset.x,y:rect.y+offset.y};
 if(!foregroundOnly)waterContact(ctx,rect,settings,material,time,angle,flipX,false);
 ctx.save();surfaceClip(ctx,rect,angle,flipX,false);
 drawWorldObjectSprite(ctx,image,asset,shifted,time);ctx.restore();
 if(settings.visibilityPct){
  ctx.save();surfaceClip(ctx,rect,angle,flipX,true);
  ctx.globalAlpha*=settings.visibilityPct/100;
  const tint=tintedSprite(ctx,image,asset,rect,time,material.waterColor,settings.tintPct/100);
  if(tint)ctx.drawImage(tint,shifted.x,shifted.y,shifted.width,shifted.height);
  else drawWorldObjectSprite(ctx,image,asset,shifted,time);
  ctx.restore();
 }
 if(!foregroundOnly)waterContact(ctx,rect,settings,material,time,angle,flipX,true);
}
