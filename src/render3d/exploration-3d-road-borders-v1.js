// Road borders in volume: kerbs, logs, pebbles, flowered banks and snow. All of
// them are dressed with one small picture cut out of the authored borders.
// Pure geometry: measures are map pixels, heights are pixels above the ground.
export const EXPLORATION_ROAD_BORDER_PICTURE_3D_V1='road-borders/bordures_atlas';
const WIDE=512,HIGH=416,LEAST=20;
// Rows of the picture: [first row, rows]. Each one repeats along the road.
const ROWS={slab:[3,12],slabSide:[21,8],fringe:[35,20],cut:[61,12],cutSide:[79,8],kerb:[93,34],kerbSide:[133,21],grass:[160,14],meadow:[180,33],snow:[219,12],frost:[237,33]};
const TUFTS=[[1,336,23,21],[28,336,22,21],[54,336,21,17],[79,336,13,10],[96,336,20,21],[120,336,15,27],[139,336,22,14]];
const JOINTS=17; // blocks of cut stone in one repeat
const dice=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
const light=(nx,ny)=>.86+.12*(ny*.8-nx*.45);

// Points at even steps, slightly smoothed, moved to the middle of the border.
function resample(line,step){
 let points=line.points;
 for(let pass=0;pass<3;pass++)points=points.map((p,i)=>{
  const n=points.length,a=points[i-1]??(line.closed?points[n-2]:null),b=points[i+1]??(line.closed?points[1]:null);
  if(!a||!b)return p;
  const nx=a.nx+p.nx*2+b.nx,ny=a.ny+p.ny*2+b.ny,l=Math.hypot(nx,ny)||1;
  return {x:(a.x+p.x*2+b.x)/4,y:(a.y+p.y*2+b.y)/4,nx:nx/l,ny:ny/l};
 });
 points=points.map(p=>({...p,x:p.x+p.nx*line.center,y:p.y+p.ny*line.center}));
 const at=[0];for(let i=1;i<points.length;i++)at.push(at[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
 const length=at.at(-1),count=Math.max(1,Math.round(length/step)),out=[];
 for(let i=0,k=0;i<=count;i++){
  const s=length*i/count;while(k<points.length-2&&at[k+1]<s)k++;
  const t=Math.min(1,(s-at[k])/((at[k+1]-at[k])||1)),a=points[k],b=points[k+1],mix=f=>a[f]+(b[f]-a[f])*t,l=Math.hypot(mix('nx'),mix('ny'))||1;
  out.push({x:mix('x'),y:mix('y'),nx:mix('nx')/l,ny:mix('ny')/l,s});
 }
 return {points:out,length};
}
export function createRoadBorderBrush3DV1(place){
 const position=[],uv=[],tone=[];
 const put=(x,y,h,u,row,t)=>{position.push(...place(x,y,h));uv.push(u,1-row/HIGH);tone.push(t,t,t);};
 const quad=(a,b,c,d)=>{for(const p of [a,b,c,a,c,d])put(...p);};
 return {position,uv,tone,put,quad,
  // Strips along the points. profile: [[side, height, row], ...] two by two.
  sweep(points,uAt,profile,ends=null){
   for(let i=0;i+1<points.length;i++){
    const p=points[i],q=points[i+1],u=uAt(p.s),v=uAt(q.s),wide=[p.wide??1,q.wide??1];
    for(const [[o0,h0,r0],[o1,h1,r1],shade] of profile){
     // The side turned towards the light is paler.
     const out=Math.sign(o0),t=o0===o1?light(p.nx*out,p.ny*out)*1.12:shade??1;
     const c=(n,o,h,uu,r,w)=>[n.x+n.nx*o*w,n.y+n.ny*o*w,h,uu,r,t];
     quad(c(p,o0,h0,u,r0,wide[0]),c(q,o0,h0,v,r0,wide[1]),c(q,o1,h1,v,r1,wide[1]),c(p,o1,h1,u,r1,wide[0]));
    }
   }
   if(ends)for(const p of [points[0],points.at(-1)]){
    const {half,high,rows:[top,rows]}=ends,u=uAt(p.s),w=half*(p.wide??1);
    if(w>.05)quad([p.x-p.nx*w,p.y-p.ny*w,0,u+.02,top+rows,.9],[p.x+p.nx*w,p.y+p.ny*w,0,u+.1,top+rows,.9],[p.x+p.nx*w,p.y+p.ny*w,high,u+.1,top,.9],[p.x-p.nx*w,p.y-p.ny*w,high,u+.02,top,.9]);
   }
  },
  // A drawn tuft on crossed planes.
  tuft(cell,x,y,h,size,turn,t=1){
   const [cx,cy,w,tall]=TUFTS[cell],half=w*size/2,u0=cx/WIDE,u1=(cx+w)/WIDE;
   for(const a of [turn,turn+Math.PI/2]){
    const dx=Math.cos(a)*half,dy=Math.sin(a)*half;
    quad([x-dx,y-dy,h,u0,cy+tall,t*.9],[x+dx,y+dy,h,u1,cy+tall,t*.9],[x+dx,y+dy,h+tall*size,u1,cy,t*1.05],[x-dx,y-dy,h+tall*size,u0,cy,t*1.05]);
   }
  },
  log(x,y,radius,high,which){
   const sides=8,bark=(256+(which&7)*32)/WIDE,top=((which&7)*32+16)/WIDE,lean=which*.7;
   const ring=a=>[Math.cos(a),Math.sin(a)];
   for(let i=0;i<sides;i++){
    const [ax,ay]=ring(lean+i/sides*6.2832),[bx,by]=ring(lean+(i+1)/sides*6.2832),ta=light(ax,ay)*1.12,tb=light(bx,by)*1.12;
    const u0=bark+(2+28*(i%4)/4)/WIDE,u1=bark+(2+28*(i%4+1)/4)/WIDE;
    quad([x+ax*radius,y+ay*radius,-1,u0,402,ta*.8],[x+bx*radius,y+by*radius,-1,u1,402,tb*.8],[x+bx*radius,y+by*radius,high,u1,372,tb],[x+ax*radius,y+ay*radius,high,u0,372,ta]);
    put(x,y,high+radius*.06,top,386,1.06);put(x+bx*radius,y+by*radius,high,top+bx*13/WIDE,386+by*12,1);put(x+ax*radius,y+ay*radius,high,top+ax*13/WIDE,386+ay*12,1);
   }
  },
  // A faceted pebble; its drawing goes around, mirrored at the back.
  stone(x,y,radius,high,which,turn){
   const sides=8,levels=[[0,1.02],[.34,1.08],[.7,.86],[.94,.46]],left=(which&7)*64;
   const at=(i,k)=>{
    const [h,r]=levels[k],a=i%sides,g=turn+i/sides*6.2832,n=(.86+.26*dice(which*9.1+a*3.3+k*17.7))*r*radius,m=i<=sides/2?i/(sides/2):2-i/(sides/2);
    const nx=Math.cos(g),ny=Math.sin(g);
    return [x+nx*n,y+ny*n*.86,high*h*(k?.93+.14*dice(which*5.7+a*7.9+k):1)-(k?0:1),(left+3+58*m)/WIDE,331-40*h,(light(nx,ny)+.06)*(k?1:.8)];
   };
   for(let i=0;i<sides;i++){
    for(let k=0;k<3;k++)quad(at(i,k),at(i+1,k),at(i+1,k+1),at(i,k+1));
    put(x,y,high,(left+32)/WIDE,291,1.08);put(...at(i+1,3));put(...at(i,3));
   }
  }
 };
}
const across=(rows,t)=>rows[0]+rows[1]*t;
// Section of a kerb: two sides, two narrow bevels and the top.
export function kerbSection3DV1(half,high,top,side){
 const bevel=Math.min(half*.22,high*.3);
 return [[[half,0,across(side,1)],[half,high-bevel,across(side,.05)]],[[half,high-bevel,across(side,.05)],[half-bevel,high,across(top,0)],1.04],
  [[half-bevel,high,across(top,0)],[bevel-half,high,across(top,1)],1.03],[[bevel-half,high,across(top,1)],[-half,high-bevel,across(side,.05)],1.02],[[-half,high-bevel,across(side,.05)],[-half,0,across(side,1)]]];
}
const upright=(offset,rows,size,flip=false)=>{const h=rows[1]*size;return [[offset,-1,across(rows,flip?0:1)],[offset+.001,h-1,across(rows,flip?1:0)]];};
const kind=id=>id.replace('road-border.','').replace('bordure_','');

// lines: see roadBorderLines. groundAt(x, y) is the ground, in pixels.
export function buildExplorationRoadBorders3DV1({lines,place,groundAt}){
 // A log, a pebble or a tuft stands on the ground of its own middle.
 let stand=null;const brush=createRoadBorderBrush3DV1((x,y,h)=>place(x,y,(stand??groundAt(x,y)??0)+h));
 lines.forEach((line,rank)=>{
  const type=kind(line.asset.id),thick=Math.max(LEAST,line.thick),k=thick/128,{points:all,length}=resample(line,Math.max(4,thick*.16));
  // A cliff or the edge of the map cuts the border: nothing hangs across it.
  const runs=[];let run=[];
  for(const p of all){
   const h=groundAt(p.x,p.y),last=run.at(-1);
   if(last&&(h===null||Math.abs(h-last.h)>9)){runs.push(run);run=[];}
   if(h!==null)run.push({...p,h});
  }
  runs.push(run);
  const nominal=thick*4*(type==='ville_module_droit'?4/3:1),period=line.closed?length/Math.max(1,Math.round(length/nominal)):nominal,uAt=s=>s/period;
  const along=(gap,visit)=>{
   for(const points of runs){
    if(points.length<2)continue;
    const from=points[0].s,to=points.at(-1).s,count=Math.max(1,Math.round((to-from)/gap));
    for(let i=0,j=0;i<count;i++){
     const s=from+(to-from)*(i+.5)/count;while(j<points.length-2&&points[j+1].s<s)j++;
     const a=points[j],b=points[j+1],t=(s-a.s)/((b.s-a.s)||1);
     stand=a.h+(b.h-a.h)*t;
     visit({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,nx:a.nx,ny:a.ny,s},rank*1000+Math.round(from)+i);
    }
   }
   stand=null;
  };
  const sweep=(profile,ends,shift=0)=>{for(const points of runs)if(points.length>1)brush.sweep(points,s=>uAt(s)+shift,profile,line.closed&&runs.length===1?null:ends);};
  const beside=(p,o)=>[p.x+p.nx*o,p.y+p.ny*o];
  if(['beton','pierre_taillee','trottoir_pierre_beige','ville_module_droit'].includes(type)){
   const block=type.startsWith('t')||type.startsWith('v'),f=type.startsWith('v')?4/3:1;
   const [top,side]=block?[ROWS.kerb,ROWS.kerbSide]:type==='beton'?[ROWS.slab,ROWS.slabSide]:[ROWS.cut,ROWS.cutSide];
   const half=(block?22*f:9)*k,high=(block?20*f:14)*k;
   sweep(kerbSection3DV1(half,high,top,side),{half,high,rows:side});
   if(block)return;
   // Grass at the foot; leaves grow between the blocks of cut stone.
   sweep([upright(half+1.2*k,ROWS.fringe,k*1.1,true),upright(-half-1.2*k,ROWS.fringe,k*1.1,true)]);
   if(type==='pierre_taillee')along(period/JOINTS,(p,n)=>{
    if(dice(n*3.7)>.62)return;
    const big=dice(n*2.3)>.7,o=(dice(n*1.9)<.5?-1:1)*half*(.5+.7*dice(n*5.1));
    brush.tuft(big?n&1:2+(n&1),...beside(p,o),high*.35,k*(big?1.15:1),dice(n)*3);
   });
  }else if(type==='bois'){
   along(15.4*k,(p,n)=>{
    const radius=(6.9+2.1*dice(n*1.7))*k,high=(22+17*dice(n*2.9+1))*k;
    const [x,y]=beside(p,(dice(n*4.3)-.5)*3*k);brush.log(x,y,radius,high,Math.floor(dice(n*7.7)*8));
    if(dice(n*6.1)<.42){const o=(dice(n*8.3)<.5?-1:1)*(9.5+3*dice(n))*k;brush.tuft([0,2,6,3][n&3],...beside(p,o),-1,k*(.8+.5*dice(n*2.2)),dice(n*3.9)*3);}
   });
   sweep([upright(8*k,ROWS.fringe,k*1.1,true),upright(-8*k,ROWS.fringe,k*1.1,true)]);
  }else if(type==='cailloux'){
   if(line.asset.kind==='sprites')along(Math.max(thick*.45,line.thick+line.style.spacing),(p,n)=>{
    const radius=thick*(.25+.05*dice(n)),turn=dice(n*3.1)*6;
    brush.stone(p.x,p.y,radius,thick*(.36+.1*dice(n*1.3)),n,turn);
    for(let i=0;i<4;i++){const a=turn+i*1.7;brush.tuft([0,2,3,6][(n+i)&3],p.x+Math.cos(a)*radius*1.02,p.y+Math.sin(a)*radius*.9,-1,thick/128*(.75+.35*dice(n+i*7)),a);}
   });
   else{
    along(19*k,(p,n)=>{
     const size=(7+8*dice(n*1.7)**1.5)*k,o=(dice(n*4.3)-.5)*12*k,[x,y]=beside(p,o);
     brush.stone(x,y,size*1.15,size*1.45,n*5+3,dice(n*2.1)*6);
     if(dice(n*6.1)<.6)brush.tuft([0,1,2,6][n&3],...beside(p,(o>0?-1:1)*(7+4*dice(n))*k),-1,k*(.9+.4*dice(n*2.2)),dice(n*3.9)*3);
    });
    sweep([upright(6*k,ROWS.fringe,k*1.2,true),upright(-6*k,ROWS.fringe,k*1.2,true)]);
   }
  }else{
   // A low bank under several rows of the drawn plants, or of the drawn snow.
   const snow=type==='neige',face=snow?ROWS.snow:ROWS.grass,plants=snow?ROWS.frost:ROWS.meadow,w=(snow?15:14)*k,h=(snow?11:7)*k;
   const arc=[[1,-.1],[.8,.55],[.35,.94],[-.35,1],[-.8,.55],[-1,-.1]],bank=[];
   for(let i=0;i+1<arc.length;i++)bank.push([[arc[i][0]*w,arc[i][1]*h,across(face,i/5)],[arc[i+1][0]*w,arc[i+1][1]*h,across(face,(i+1)/5)],[.84,.95,1.04,.99,.9][i]]);
   // Uneven, like earth or snow pushed aside.
   for(const points of runs)for(const p of points)p.wide=1+.16*Math.sin(p.s/(9*k))+.12*Math.sin(p.s/(3.7*k)+rank);
   sweep(bank);
   sweep([upright(.4*k,plants,k*(snow?.9:1.05))]);
   sweep([upright(-7*k,plants,k*(snow?.62:.8))],null,.37);sweep([upright(7*k,plants,k*(snow?.62:.8))],null,.71);
   along((snow?44:26)*k,(p,n)=>{brush.tuft(snow?4+(n&1):[0,1,2,6][n&3],...beside(p,(dice(n*4.3)-.5)*18*k),h*.4,k*(.95+.4*dice(n*2.2)),dice(n*3.9)*3,snow?1.05:1);});
  }
 });
 return {position:brush.position,uv:brush.uv,tone:brush.tone};
}

// ---- modular kerbs, placed as objects ----
// Blocks follow the middle of the drawing, in its pixels: [[x, y, width], ...].
const arc=(cx,cy,r,from,to,steps=6)=>Array.from({length:steps+1},(_,i)=>{const a=(from+(to-from)*i/steps)*Math.PI/180;return [cx+Math.sin(a)*r,cy-Math.cos(a)*r];});
const NOSE=[[99,38],[132,38],[140,38,.96],[147,38,.84],[152,38,.64],[155,38,.42]];
const KERBS={
 bordure_droite_horizontale:{size:[335,88],blocks:[[[14,35],[114,35]],[[116,35],[219,35]],[[221,35],[321,35]]]},
 bordure_droite_verticale:{size:[77,252],blocks:[[[33,15],[33,83]],[[33,85],[33,155]],[[33,157],[33,231]]]},
 bordure_angle_droit:{size:[197,188],blocks:[[[14,35],[97,35]],[[99,35],[120,35],[140,36],[152,42],[160,53],[162,68],[162,88]],[[162,90],[162,168]]]},
 bordure_angle_arrondi:{size:[195,193],blocks:[[[14,35],[70,35],...arc(70,123,88,4,17,3)],arc(70,123,88,18.5,73,9),[...arc(70,123,88,74.5,90,3),[158,174]]]},
 bordure_jonction_t:{size:[275,177],blocks:[[[14,35],[98,35]],[[100,35],[177,35]],[[179,35],[261,35]],[[138,50],[138,85]],[[138,87],[138,157]]]},
 bordure_extremite:{size:[171,95],width:48,blocks:[[[15,38],[97,38]],NOSE]}
};
const LAMP='trottoir_angle_lumineux',BLOCKS=[[3,125],[128,256],[259,382],[387,507]];
export function explorationKerb3DV1(assetId){
 const name=assetId?.match(/^object\.decor\.city\.(\w+)\.01$/)?.[1];
 return KERBS[name]?{name,turn:0,drawn:KERBS[name].size[0],tall:KERBS[name].size[1]}:name===LAMP?{name,turn:0,drawn:393,tall:400}:null;
}
export const explorationKerbPictures3DV1=()=>[EXPLORATION_ROAD_BORDER_PICTURE_3D_V1];
export function buildExplorationKerb3DV1(name,[picture],_filled,_THREE,image){
 const [w,h]=KERBS[name]?.size??[393,400],brush=createRoadBorderBrush3DV1((x,y,z)=>[x-w/2,z,y-h/2]);
 const out=()=>({position:brush.position,uv:brush.uv,tone:brush.tone,picture});
 if(name!==LAMP){
  const half=(KERBS[name].width??42)/2,high=19;
  KERBS[name].blocks.forEach((block,n)=>{
   const points=[];let s=0;
   block.forEach(([x,y,wide=1],i)=>{
    const a=block[i-1]??block[i],b=block[i+1]??block[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(i)s+=Math.hypot(x-block[i-1][0],y-block[i-1][1]);
    points.push({x,y,nx:(b[1]-a[1])/l,ny:-(b[0]-a[0])/l,s,wide});
   });
   const [from,to]=BLOCKS[n%4];
   brush.sweep(points,v=>(from+(to-from)*v/s)/WIDE,kerbSection3DV1(half,high,ROWS.kerb,ROWS.kerbSide),{half,high,rows:ROWS.kerbSide});
  });
  return [out()];
 }
 // The lit corner keeps its drawing on top: a slab, and a higher edge outside the light.
 const top=createRoadBorderBrush3DV1((x,y,z)=>[x-w/2,z,y-h/2]);
 const prism=(outline,high)=>{
  for(let i=1;i+1<outline.length;i++)for(const [x,y] of [outline[0],outline[i],outline[i+1]])top.put(x,y,high,x/w,y/h*HIGH,1);
  outline.forEach(([x,y],i)=>{
   const [bx,by]=outline[(i+1)%outline.length],l=Math.hypot(bx-x,by-y),t=light((by-y)/l,-(bx-x)/l)*1.12,u=l/WIDE;
   brush.quad([x,y,0,.02,across(ROWS.kerbSide,1),t],[bx,by,0,.02+u,across(ROWS.kerbSide,1),t],[bx,by,high,.02+u,across(ROWS.kerbSide,0),t],[x,y,high,.02,across(ROWS.kerbSide,0),t]);
  });
 };
 prism([[14,14],[380,14],[380,385],[14,385]],10);
 prism([[14,14],[306,14],[306,49],[14,49]],20);prism([[306,14],[380,14],[380,87],[350,87],[306,45]],20);prism([[354,87],[380,87],[380,385],[354,385]],20);
 return [out(),{position:top.position,uv:top.uv,tone:top.tone,picture:image}];
}
