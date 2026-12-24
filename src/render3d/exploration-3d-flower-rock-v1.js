// The flowered rock of the Japanese village, validated by the author on
// 2026-12-24: each stone is its drawn outline, thickened in facets and painted
// with the drawing; ferns and red flowers stand on fixed crossed planes.
// Pixels of the drawing; cell: its painting in the 3 x 2 sheet.
const S=94,ORIGIN=[257,432],RIM=[.0194,.0242,.0232],STONES={
 top:{cell:0,outline:[[203,130],[217,117],[243,107],[283,100],[313,110],[327,130],[333,157],[345,177],[348,210],[360,240],[337,300],[303,347],[237,353],[190,313],[165,220],[170,193],[180,180],[190,147]]},
 left:{cell:1,outline:[[113,247],[133,230],[163,223],[190,233],[213,250],[227,267],[240,293],[230,320],[207,347],[177,367],[150,377],[100,367],[75,347],[77,320],[87,297],[100,280]]},
 right:{cell:2,outline:[[290,267],[313,243],[347,212],[380,223],[398,240],[408,267],[427,317],[433,347],[413,363],[380,377],[350,380],[310,367],[283,340],[277,293]]},
 front:{cell:3,outline:[[163,343],[183,330],[210,320],[237,312],[263,315],[290,330],[300,347],[310,373],[283,383],[270,400],[263,417],[237,427],[207,428],[177,420],[153,400],[148,383]]},
 small:{cell:4,outline:[[270,397],[283,382],[310,373],[330,380],[347,397],[353,417],[337,430],[310,438],[283,433],[265,420],[265,408]]},
 pebble:{cell:4,outline:[[233,433],[243,420],[257,418],[270,425],[274,435],[263,443],[243,443]]}
};
// [stone, z, depth, seed]; the last two close the back, which is not drawn.
const PILE=[['top',-.45,.62,3],['left',.12,.6,11],['right',.02,.6,23],['front',.72,.52,41],['small',1.05,.36,57],['pebble',1.42,.15,61],['left',-.9,.5,71],['right',-.95,.45,83]];
// [picture, x, y, size, z, turn]; from the ninth on, sides and back.
const PLANTS=[[0,128,242,1.05,.25,-.6],[1,385,238,1,.1,.5],[2,418,380,1.15,.85,.3],[3,128,401,1.2,.95,-.4],[4,82,307,.9,.3,.2],[5,421,276,.8,-.1,-.3],[6,257,326,.75,1.05,-.8],[7,358,426,1.05,1,-.8],
 [4,205,330,.75,-1.2,3.1],[6,305,349,.75,-1.25,2.2],[0,274,415,.9,-1.3,3.3],[4,163,415,.7,-.9,1.9],[1,343,415,.95,-1.05,3.4],[7,243,422,.8,-1.3,2.6],[2,174,411,.85,-.75,4.2],[5,397,419,.7,-.5,1.2]];
// Rings from back to front: [share of the depth, share of the outline]. The
// third one is exactly the drawn outline.
const RINGS=[[-1,.5],[-.66,.85],[-.15,1],[.4,.96],[.78,.8],[1,.46]],AROUND=44;
const FRONT=0,SIDE=1,BACK=2,PLAIN=5;
const part=()=>({position:[],uv:[],tone:[]});
function addStone(stone,rim,[name,z,depth,seed]){
 const {cell,outline}=STONES[name],xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),cx=(x0+x1)/2,cy=(y0+y1)/2;
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647;
 const next=i=>outline[(i+1)%outline.length],length=[0];
 outline.forEach((p,i)=>length.push(length[i]+Math.hypot(next(i)[0]-p[0],next(i)[1]-p[1])));
 const edge=Array.from({length:AROUND},(_,i)=>{
  const d=i/AROUND*length.at(-1),s=length.findIndex((l,j)=>j>0&&l>=d)-1,t=(d-length[s])/(length[s+1]-length[s]);
  return outline[s].map((v,k)=>v+(next(s)[k]-v)*t);
 });
 const rings=RINGS.map(([deep,wide],j)=>edge.map(([x,y])=>{
  const play=j===2?1:1+(random()-.5)*.09;
  return [cx+(x-cx)*wide*play,cy+(y-cy)*wide*play,deep*depth+(j===2?0:(random()-.5)*depth*.16)];
 }));
 const inside=v=>Math.min(.99,Math.max(.01,v)),points=[];
 // A band keeps one way of being painted: no saw-toothed seams on the sides.
 const put=(kind,p,i)=>{
  let u=(p[0]-x0)/(x1-x0),v=(p[1]-y0)/(y1-y0),lit=1,painting=cell;
  if(kind===SIDE){
   const q=edge[i%AROUND],dx=(q[0]-cx)/(x1-x0),dy=(q[1]-cy)/(y1-y0),r=Math.hypot(dx,dy)||1;
   lit=.88-.08*dx/r-.12*dy/r;painting=PLAIN;
   if(-dy/r>.7)v=.3+p[2]/depth*.25;else u=.5+(dx<0?1:-1)*p[2]/depth*.42;
  }else if(kind===BACK){painting=PLAIN;u=1-u;lit=.9;}
  points.push([(p[0]-ORIGIN[0])/S,(ORIGIN[1]-p[1])/S,p[2]+z]);
  stone.position.push(...points.at(-1));stone.tone.push(lit,lit,lit);
  stone.uv.push((painting%3+inside(u))/3,1-(Math.floor(painting/3)+inside(v))/2);
 };
 for(let j=0;j+1<rings.length;j++)for(let i=0;i<AROUND;i++){
  const kind=j===0?BACK:j<3?SIDE:FRONT,k=(i+1)%AROUND;
  for(const [r,at,side] of [[j,i,i],[j+1,i,i],[j+1,k,i+1],[j,i,i],[j+1,k,i+1],[j,k,i+1]])put(kind,rings[r][at],side);
 }
 for(let i=0;i<AROUND;i++){
  const k=(i+1)%AROUND;
  put(FRONT,rings[5][i],i);put(FRONT,[cx,cy,depth*1.1],i);put(FRONT,rings[5][k],i+1);
  put(BACK,rings[0][i],i);put(BACK,rings[0][k],i+1);put(BACK,[cx,cy,-depth*1.05],i);
 }
 const centre=[0,1,2].map(k=>{let low=Infinity,high=-Infinity;for(const p of points){low=Math.min(low,p[k]);high=Math.max(high,p[k]);}return (low+high)/2;});
 for(const p of points){rim.position.push(...p.map((v,k)=>centre[k]+(v-centre[k])*1.022));rim.uv.push(0,0);rim.tone.push(...RIM);}
}
export const EXPLORATION_FLOWER_ROCK_WIDTH_3D_V1=429/S;
export const explorationFlowerRock3DV1=assetId=>/(?:^|\.)rock\.japan\.flower_rock\.01$/.test(String(assetId??''));
export const explorationFlowerRockPictures3DV1=()=>['rocks/japon_rocher_pierre','rocks/japon_rocher_plantes'];
export function buildExplorationFlowerRock3DV1(_name,[painting,sheet]){
 const stone=part(),rim=part(),plants=part();
 for(const line of PILE)addStone(stone,rim,line);
 for(const [cell,x,y,size,z,turn] of PLANTS)for(const a of [turn,turn+Math.PI/2]){
  const foot=Math.max(0,(ORIGIN[1]-y)/S);
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const d=(u-.5)*size;
   plants.position.push((x-ORIGIN[0])/S+Math.cos(a)*d,foot+v*size,z-Math.sin(a)*d);plants.uv.push((cell+.01+u*.98)/8,v);plants.tone.push(1,1,1);
  }
 }
 return [{...stone,picture:painting},{...rim,outline:true},{...plants,picture:sheet,soft:true}];
}
