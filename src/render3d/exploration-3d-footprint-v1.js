// Ground taken by what the 3D view shows, in the format of the compiled native
// contact masks. It only adds to the native obstacles while the hero walks in 3D.
const CELLS=16;
const runsOf=spans=>Object.freeze({width:CELLS,height:CELLS,runs:spans.map(s=>s?[s]:[])});
const ROUND=runsOf(Array.from({length:CELLS},(_,row)=>{
 const half=Math.sqrt(1-((row+.5)*2/CELLS-1)**2)*CELLS/2;
 return [Math.round(CELLS/2-half),Math.round(CELLS/2+half)];
}));
// Outline seen from above of the lowest part of a model (positions: flat lists
// of triangles). `part` is the share of its height that a walker bumps into.
export function modelFootprint3DV1(positions,part){
 let top=-Infinity;
 for(const p of positions)for(let i=1;i<p.length;i+=3)top=Math.max(top,p[i]);
 const limit=top*part,points=[];
 for(const p of positions)for(let i=0;i+8<p.length;i+=9){
  if(Math.min(p[i+1],p[i+4],p[i+7])>limit)continue;
  const reach=Math.max(...[0,1,2].map(k=>Math.abs(p[i+k]-p[i+3+k])+Math.abs(p[i+k]-p[i+6+k])));
  const n=Math.min(40,Math.max(2,Math.ceil(reach/top*CELLS*2)));
  for(let a=0;a<=n;a++)for(let b=0;a+b<=n;b++){
   const c=n-a-b,at=k=>(p[i+k]*a+p[i+3+k]*b+p[i+6+k]*c)/n;
   if(at(1)<=limit)points.push([at(0),at(2)]);
  }
 }
 if(!points.length)return null;
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(const [x,z] of points){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
 const cell=(v,from,to)=>Math.max(0,Math.min(CELLS-1,Math.floor((v-from)/Math.max(1e-6,to-from)*CELLS))),spans=new Array(CELLS).fill(null);
 // Filled between its outer walls: nobody walks inside a model.
 for(const [x,z] of points){
  const row=cell(z,z0,z1),col=cell(x,x0,x1),s=spans[row];
  spans[row]=s?[Math.min(s[0],col),Math.max(s[1],col+1)]:[col,col+1];
 }
 return Object.freeze({x:(x0+x1)/2,z:(z0+z1)/2,length:x1-x0,width:z1-z0,contactMask:runsOf(spans)});
}
// The same outline once the model is placed. `at` turns scene units into map pixels.
export function placedFootprint3DV1(foot,{x,z,turn,scaleX,scaleZ},at){
 const cos=Math.cos(turn),sin=Math.sin(turn),fx=foot.x*scaleX,fz=foot.z*scaleZ;
 return Object.freeze({...at(x+fx*cos+fz*sin,z-fx*sin+fz*cos),rotation:-turn,
  length:foot.length*Math.abs(scaleX)*at.unit,width:foot.width*Math.abs(scaleZ)*at.unit,
  contactMask:foot.contactMask,contactMaskFlipX:scaleX<0});
}
// A picture has no volume: give it a rounded one, whose front is the front of
// its native contact. `contact` is the native obstacle, in map pixels.
export function pictureFootprint3DV1(contact,pictureWidth=0){
 const mask=contact.contactMask;let from=0,to=1,bottom=1;
 if(mask){
  const spans=mask.runs.flat();
  from=Math.min(...spans.map(s=>s[0]))/mask.width;to=Math.max(...spans.map(s=>s[1]))/mask.width;
  bottom=(mask.runs.findLastIndex(r=>r.length)+1)/mask.height;
  if(contact.contactMaskFlipX)[from,to]=[1-to,1-from];
 }
 const length=Math.max((to-from)*contact.length,pictureWidth),width=length*.7;
 const lx=((from+to)/2-.5)*contact.length,ly=(bottom-.5)*contact.width-width/2,cos=Math.cos(contact.rotation),sin=Math.sin(contact.rotation);
 return Object.freeze({x:contact.x+lx*cos-ly*sin,y:contact.y+lx*sin+ly*cos,rotation:contact.rotation,length,width,contactMask:ROUND});
}
