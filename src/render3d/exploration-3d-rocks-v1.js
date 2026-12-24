// 3D rocks validated by the author: planed blocks painted with the rock's own
// drawing. One line per rock; the shapes are always the same from one visit to
// the next. Coordinates are those of the drawing brought to 512 px.
const SIZE=512,K=140,RIM=[.024,.019,.021];
// blocks: [x, foot, width, top, z, depth] with x, foot and top in pixels.
// pebbles: [x, foot, width, z]. keep: share of the drawing above its dark foot.
const ROCKS={
 'moss.tall_monolith':{origin:[256,388],keep:.82,blocks:[[245,372,330,118,-.25,1.9],[410,365,130,215,-.1,1.1],[285,396,165,300,.95,.8],[105,365,120,235,.35,1],[200,385,150,250,.75,.8]],
  pebbles:[[60,335,70,.5],[118,365,60,.95],[455,350,60,.35],[185,380,36,1.15]],seed:73},
 'moss.split_cluster':{origin:[256,425],keep:.86,blocks:[[170,385,190,78,-.35,1.3],[225,350,120,110,-.7,1],[215,385,130,200,.1,.9],[395,415,170,182,-.1,1.3],[355,425,110,255,.45,.8]],
  pebbles:[[95,378,80,.55],[165,405,75,.75],[250,435,72,1.15],[310,420,90,.95],[445,400,50,.5]],seed:66},
 'gray.tall_spire':{origin:[256,425],keep:.74,blocks:[[245,425,370,78,-.2,2.3],[425,405,150,150,-.25,1.5],[75,385,110,255,.35,1]],pebbles:[[360,415,110,1.15]],seed:59},
 'desert.layered_plateau':{origin:[256,470],cut:'upright',blocks:[[262,470,135,30,-.25,1.1],[205,470,110,125,-.05,1],[165,470,120,220,.2,1],[345,470,125,160,-.1,1.1],[395,465,80,265,0,.9],[112,440,80,320,.3,.7],[215,480,130,348,.7,.8]],
  pebbles:[[350,465,120,.8],[150,470,60,1],[290,440,60,.7]],seed:73},
 'forest.plateau':{origin:[256,340],cut:'slab',blocks:[[270,340,155,290,-1.1,.75],[325,340,150,286,-.55,.6],[120,340,155,284,-.45,.75],[205,340,175,280,-.05,.7],[255,340,215,276,.6,.85],[415,340,95,288,.1,.9]],
  pebbles:[[165,340,60,-1],[375,340,55,-1],[465,340,60,-.45],[60,340,60,.45],[135,340,65,.85],[425,340,75,.85],[255,340,60,1.2],[345,340,45,1.05]],seed:73},
 'fantasy.pale_lichen_block':{origin:[256,425],keep:.82,blocks:[[190,300,190,72,-.7,1.2],[300,420,330,130,-.35,1.7],[270,425,215,195,.5,1.1],[150,400,130,160,.1,1.2]],
  pebbles:[[88,395,115,.75],[170,425,110,1.1],[425,405,115,.8],[462,350,60,-.1],[120,415,34,1.2],[262,430,34,1.35]],seed:73}
};
export const EXPLORATION_ROCKS_3D_V1=Object.freeze(Object.keys(ROCKS));
export const EXPLORATION_ROCK_WIDTH_3D_V1=SIZE/K;
export function explorationRock3DV1(assetId){
 const name=/(?:^|\.)rock\.([a-z]+\.[a-z_]+)\.01$/.exec(String(assetId??''))?.[1];
 return name&&Object.hasOwn(ROCKS,name)?name:null;
}
const mirrored=(v,from,to)=>{const n=to-from,t=((v-from)%(2*n)+2*n)%(2*n);return from+(t<n?t:2*n-1-t);};
// Stone everywhere: the drawing mirrored past its own edges, so that sides and
// backs have something to show.
export function paintedAllOver3DV1(image,keep=1){
 const canvas=document.createElement('canvas'),w=canvas.width=image.width,h=canvas.height=image.height;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
 const from=g.getImageData(0,0,w,h),to=g.createImageData(w,h),spans=[];
 for(let x=0;x<w;x++){
  let top=-1,foot=-1;
  for(let y=0;y<h;y++)if(from.data[(y*w+x)*4+3]>250){if(top<0)top=y;foot=y+1;}
  spans.push(foot-top>h*.12?[top+2,Math.max(top+4,Math.round(top+(foot-top)*keep)-2)]:null);
 }
 const left=spans.findIndex(Boolean),right=spans.findLastIndex(Boolean)+1;
 for(let x=0;x<w;x++){
  let sx=mirrored(x,left,right);while(!spans[sx])sx--;
  const [top,foot]=spans[sx];
  for(let y=0;y<h;y++){
   const s=(mirrored(y,top,foot)*w+sx)*4,d=(y*w+x)*4;
   for(let k=0;k<3;k++)to.data[d+k]=from.data[s+k];to.data[d+3]=255;
  }
 }
 g.putImageData(to,0,0);return canvas;
}
export function buildExplorationRock3DV1(THREE,name,image){
 const {origin,blocks,pebbles,seed,keep=1,cut}=ROCKS[name],round=!cut,slab=cut==='slab';
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),sun=V(-.5,.75,.55).normalize();
 let n=seed;const random=()=>(n=(n*16807)%2147483647)/2147483647;
 const stone={position:[],uv:[],tone:[]},rim=[];
 const middle=points=>points.reduce((sum,p)=>sum.add(p),V(0,0,0)).multiplyScalar(1/points.length);
 // Cuts a closed volume by a plane and closes the hole with a new facet.
 function plane(faces,normal,distance){
  const edge=[];
  const kept=faces.map(face=>{
   const out=[];
   face.forEach((a,i)=>{
    const b=face[(i+1)%face.length],da=a.dot(normal)-distance,db=b.dot(normal)-distance;
    if(da<=0)out.push(a);
    if(da*db<0){const p=a.clone().lerp(b,da/(da-db));out.push(p);edge.push(p);}
   });
   return out;
  }).filter(face=>face.length>2);
  if(edge.length<3)return kept;
  const m=middle(edge),e=edge[0].clone().sub(m).normalize(),g=normal.clone().cross(e);
  const facet=edge.map(p=>{const r=p.clone().sub(m);return {p,a:Math.atan2(r.dot(g),r.dot(e))};}).sort((a,b)=>a.a-b.a).map(o=>o.p)
   .filter((p,i,all)=>p.distanceTo(all[(i+1)%all.length])>1e-4);
  if(facet.length>2)kept.push(facet);
  return kept;
 }
 function rough(){
  if(round){
   const ball=new THREE.IcosahedronGeometry(1,1).attributes.position,bumps=new Map(),faces=[];
   for(let i=0;i<ball.count;i+=3)faces.push([0,1,2].map(k=>{
    const v=V(ball.getX(i+k),ball.getY(i+k),ball.getZ(i+k)),id=v.toArray().map(q=>q.toFixed(3)).join();
    if(!bumps.has(id))bumps.set(id,1.08+random()*.24);
    v.multiplyScalar(bumps.get(id));v.y=Math.max(v.y,-.72);return v;
   }));
   return faces;
  }
  return [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]].map(([axis,side])=>{
   const face=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([p,q])=>{const r=[0,0,0];r[axis]=side;r[(axis+1)%3]=p;r[(axis+2)%3]=q;return V(...r);});
   return side<0?face.reverse():face;
  });
 }
 function block(cx,foot,w,h,cz,d,small){
  let faces=rough();
  const cuts=round?(small?3:6):slab?12:17;
  for(let i=0;i<cuts;i++){
   const t=i*2.39996+random()*.5;
   const v=slab?(i<8?.05+random()*.15:.8+random()*.2):!round?(i%3===0?.6+random()*.4:random()*.35):1-(i+.5)/cuts*1.15;
   const q=Math.sqrt(Math.max(0,1-v*v));
   faces=plane(faces,V(Math.cos(t)*q,v,Math.sin(t)*q).normalize(),(slab?1.05:.88)+random()*(slab?.17:.32));
  }
  const yaw=(random()-.5)*.35,cos=Math.cos(yaw),sin=Math.sin(yaw),centre=V(cx,foot+h/2,cz);
  for(const face of faces){
   const P=face.map(p=>{const x=p.x*w/2,z=p.z*d/2;return V(cx+x*cos+z*sin,centre.y+p.y*h/2,cz-x*sin+z*cos);}),m=middle(P),normal=V(0,0,0);
   P.forEach((p,i)=>normal.add(p.clone().sub(m).cross(P[(i+1)%P.length].clone().sub(m))));normal.normalize();
   if(normal.y<-.7)continue;
   const lit=.8+.34*Math.max(0,normal.dot(sun))+.06*normal.y+(random()-.5)*.07;
   // Painted from the front, the back or the side, whichever the facet faces.
   const aside=Math.abs(normal.x)>Math.abs(normal.z)*1.25&&normal.y<.8,sign=aside?Math.sign(normal.x):normal.z<-.15?-1:1;
   const put=(p,light)=>{
    const across=aside?-p.z*sign:p.x*sign,near=aside?p.x*sign:p.z*sign;
    stone.position.push(p.x,p.y,p.z);stone.tone.push(light*(.9+.1*Math.min(1,Math.max(0,p.y/.45))));
    stone.uv.push((origin[0]+across*K)/SIZE,1-(origin[1]-(p.y*.97-near*.42)*K)/SIZE);
   };
   // A thin lit or shaded edge around each facet.
   const inset=Math.min(.3,.022/Math.max(.01,Math.min(...P.map(p=>p.distanceTo(m))))),I=P.map(p=>p.clone().lerp(m,inset));
   P.forEach((p,i)=>{
    const j=(i+1)%P.length,edge=lit*((p.y+P[j].y)/2>m.y?1.12:.84);
    for(const q of [p,P[j],I[j],p,I[j],I[i]])put(q,edge);
    put(I[i],lit);put(I[j],lit);put(m,lit);
   });
   for(let i=1;i<P.length-1;i++)for(const p of [P[0],P[i],P[i+1]]){
    const v=p.clone().add(p.clone().sub(centre).normalize().multiplyScalar(.02));rim.push(v.x,v.y,v.z);
   }
  }
 }
 const X=x=>(x-origin[0])/K,Y=y=>(origin[1]-y)/K;
 for(const [x,foot,w,top,z,d] of blocks){
  const low=Math.min(0,Y(foot)),h=Y(top)-low;
  block(X(x),low-(round?h*.14:.04),w/K,h*(round?1.1:1),z,d);
 }
 if(slab)block(X(268),-.14,290/K,.3,-.1,1.45);
 for(const [x,,w,z] of pebbles)block(X(x),round?-w/K*.14:-.06,w/K,w/K*.72,z,w/K*.85,true);
 return [{...stone,picture:paintedAllOver3DV1(image,keep)},
  {position:rim,uv:new Array(rim.length/3*2).fill(0),tone:rim.map((_,i)=>RIM[i%3]),outline:true}];
}
