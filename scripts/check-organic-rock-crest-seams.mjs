// Real Canvas pixels, native organic wall and cap, contrasting substrate.
// A diagonal with separate antialiased fills used to expose the substrate.
export async function checkOrganicRockCrestSeams({run}){
 const result=await run(`(async()=>{
  const {drawOrganicPilot,organicPoint}=await import('./src/render/sculpt-organic-relief-v1.js');
  const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
  const solid=colour=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle=colour;g.fillRect(0,0,16,16);return c;};
  const surface=solid('#005000'),rock=solid('#000090');
  const w=14,h=14,levels=Array(w*h).fill(0);
  for(let row=4;row<=10;row++)for(let col=4;col<=10;col++)if(col+row<=15)levels[row*w+col]=4;
  const terrain=createSculptTerrain({width:w,height:h,levels}),before=JSON.stringify(terrain),out=[];
  for(const scale of [.75,1,1.5,2]){
   const make=()=>{const c=document.createElement('canvas');c.width=Math.ceil(w*28*scale);c.height=Math.ceil(h*21*scale);const g=c.getContext('2d',{willReadFrequently:true});g.scale(scale,scale);return {c,g};};
   const {c,g}=make(),mask=make();
   mask.g.fillStyle='#fff';mask.g.fillRect(0,0,w*28,h*21);
   const plan=drawOrganicPilot(g,terrain,{surface,rock,amount:.5,organic:.7,ambient:0,contrast:0,lip:0,frontWidth:0,rearWidth:0,
    paintBaseWater:()=>{g.fillStyle='#ff00ff';g.fillRect(0,0,w*28,h*21);},occlusionMask:mask.g});
   const pixels=g.getImageData(0,0,c.width,c.height).data,alpha=mask.g.getImageData(0,0,c.width,c.height).data;
   let count=0,leaks=0,maskLeaks=0,maxRed=0,maxAlpha=0;
   for(const edge of plan.edges){
    if(edge.b[0]>=edge.a[0]||Math.abs(edge.b[1]-edge.a[1])<.1)continue;
    const a=organicPoint(edge.a,.7),b=organicPoint(edge.b,.7),z=edge.upper*18;
    if(a[0]-b[0]<2)continue;
    for(let x=Math.ceil((b[0]+1)*scale);x<(a[0]-1)*scale;x++){
     const u=((x+.5)/scale-b[0])/(a[0]-b[0]);
     const y=Math.floor((b[1]+u*(a[1]-b[1])-z)*scale);
     if(y<1||y>=c.height-1)continue;
     const i=(y*c.width+x)*4;count++;maxRed=Math.max(maxRed,pixels[i]);maxAlpha=Math.max(maxAlpha,alpha[i+3]);
     if(pixels[i]>35)leaks++;if(alpha[i+3]>20)maskLeaks++;
    }
   }
   out.push({scale,count,leaks,maskLeaks,maxRed,maxAlpha,unchanged:before===JSON.stringify(terrain)});
  }
  return out;
 })()`);
 if(result.some(x=>x.count<15||x.leaks||x.maskLeaks||!x.unchanged))throw Error('Organic rock crest seam leaks: '+JSON.stringify(result));
 console.log('GREEN real organic rock crest coverage, four scales: '+JSON.stringify(result));
}
