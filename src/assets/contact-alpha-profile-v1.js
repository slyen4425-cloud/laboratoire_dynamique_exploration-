// Shared, deterministic alpha-to-contact compiler, used by offline catalog
// preparation and by the browser import path. No image access in Collision World.
export const CONTACT_GRID_SIZE=64;
export const CONTACT_PROFILE_VERSION=1;
export const CONTACT_ALPHA_THRESHOLD=128;
const FRACTIONS=Object.freeze({tree:.22,rock:.32,building:.25,decor:.30,door:.25});
export function contactProfileFromAlphaGridV1(grid,kind,{size=CONTACT_GRID_SIZE}={}){
 if(!Number.isInteger(size)||size<4||size>64||grid?.length!==size*size)return null;
 let top=size,bottom=-1,occupied=0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(grid[y*size+x]){
  top=Math.min(top,y);bottom=Math.max(bottom,y);occupied++;
 }
 // No alpha information (e.g. JPEG) or empty sprite: preserve legacy geometry.
 if(!occupied||occupied===size*size)return null;
 const band=Math.max(2,Math.ceil((bottom-top+1)*(FRACTIONS[kind]??.30)));
 const y0=Math.max(top,bottom-band+1);
 let left=size,right=-1;
 for(let y=y0;y<=bottom;y++)for(let x=0;x<size;x++)if(grid[y*size+x]){
  left=Math.min(left,x);right=Math.max(right,x);
 }
 if(right<left)return null;
 const rows=[];
 for(let y=y0;y<=bottom;y++){
  let row='';for(let x=left;x<=right;x++)row+=grid[y*size+x]?'1':'0';
  rows.push(row);
 }
 return Object.freeze({widthRatio:(right-left+1)/size,heightRatio:(bottom-y0+1)/size,
  offsetX:(left+right+1)/(2*size)-.5,offsetY:(y0+bottom+1)/(2*size)-1,
  contactMask:Object.freeze({rows:Object.freeze(rows)})});
}
// Pool each source pixel into one cell. The union of animation frames is
// conservative and static, so collision never flickers with the animation.
export function accumulateContactAlphaV1(grid,rgba,width,height,frame=null){
 const size=CONTACT_GRID_SIZE;
 if(grid?.length!==size*size||rgba?.length!==width*height*4)throw Error('Invalid alpha source');
 const f=frame??{x:0,y:0,width,height};
 if(![f.x,f.y,f.width,f.height].every(Number.isInteger)||f.x<0||f.y<0||
  f.width<1||f.height<1||f.x+f.width>width||f.y+f.height>height)throw Error('Invalid alpha frame');
 // Every grid cell samples its exact source rectangle, including small images.
 for(let gy=0;gy<size;gy++){
  const y0=Math.floor(gy*f.height/size),y1=Math.ceil((gy+1)*f.height/size);
  for(let gx=0;gx<size;gx++){
   const index=gy*size+gx;if(grid[index])continue;
   const x0=Math.floor(gx*f.width/size),x1=Math.ceil((gx+1)*f.width/size);
   outer:for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)
    if(rgba[((f.y+y)*width+f.x+x)*4+3]>=CONTACT_ALPHA_THRESHOLD){grid[index]=1;break outer;}
  }
 }
 return grid;
}
export function normalizeContactProfileV1(p){
 if(!p||typeof p!=='object')return null;
 const {widthRatio:w,heightRatio:h,offsetX:x,offsetY:y}=p;
 const rows=p.contactMask?.rows;
 if(![w,h,x,y].every(Number.isFinite)||w<=0||w>1||h<=0||h>1||
  x-w/2<-.500001||x+w/2>.500001||y-h/2<-1.000001||y+h/2>.000001||
  !Array.isArray(rows)||!rows.length||rows.length>64||typeof rows[0]!=='string'||!rows[0].length||rows[0].length>64||
  rows.some(r=>typeof r!=='string'||r.length!==rows[0].length||!/^[01]+$/.test(r))||
  !rows.some(r=>r.includes('1')))return null;
 return Object.freeze({widthRatio:w,heightRatio:h,offsetX:x,offsetY:y,
  contactMask:Object.freeze({rows:Object.freeze([...rows])})});
}
