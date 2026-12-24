// The three snowy houses with straight roofs, validated by the author on
// 2026-12-24: walls flattened from their drawings, snow roofs in volume. One
// painting per house (1024 px); rectangles are in its pixels.
const SUN=[-.45,.8,.4];
export const lerp=(a,b,t)=>a+(b-a)*t,mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)];
export class Builder{
 constructor(THREE){this.T=THREE;this.position=[];this.uv=[];this.tone=[]}
 tri(a,b,c,ua,ub,uc,l=1,shadeBy=.22){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2];let n=[y*Z-z*Y,z*X-x*Z,x*Y-y*X];const d=Math.hypot(...n)||1;
  if(n[1]<0)n=n.map(v=>-v); // both sides show: lit as seen from above
  const e=l*(1-shadeBy+shadeBy*1.25*Math.max(0,(n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2])/d));
  for(const [q,v] of [[a,ua],[b,ub],[c,uc]]){this.position.push(...q);this.uv.push(v[0]/1024,1-v[1]/1024);this.tone.push(e,e,e)}}
 // A surface f(s,t), s and t from 0 to 1, painted with the rectangle r.
 sheet(f,ns,nt,r,l=1,shadeBy=.22){const [x,y,w,h]=r,U=(s,t)=>[x+1+s*(w-2),y+1+t*(h-2)];
  for(let i=0;i<ns;i++)for(let j=0;j<nt;j++){const s=i/ns,S=(i+1)/ns,t=j/nt,V=(j+1)/nt;
   this.tri(f(s,t),f(s,V),f(S,V),U(s,t),U(s,V),U(S,V),l,shadeBy);this.tri(f(s,t),f(S,V),f(S,t),U(s,t),U(S,V),U(S,t),l,shadeBy)}}
 quad(tl,tr,br,bl,r,l=1){this.sheet((s,t)=>mix(mix(tl,tr,s),mix(bl,br,s),t),1,1,r,l,.08)}
 // A roll along points, of radius rr(s), with rounded ends.
 roll(pts,rr,r,l=1,n=24){const T=this.T,C=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),F=C.computeFrenetFrames(n,false);
  this.sheet((s,t)=>{const i=Math.round(s*n),P=C.getPointAt(i/n),a=t*6.2832,R=rr(i/n)*Math.min(1,.35+Math.sqrt(Math.min(i,n-i)));
   return[P.x+R*(Math.cos(a)*F.normals[i].x+Math.sin(a)*F.binormals[i].x),P.y+R*(Math.cos(a)*F.normals[i].y+Math.sin(a)*F.binormals[i].y),P.z+R*(Math.cos(a)*F.normals[i].z+Math.sin(a)*F.binormals[i].z)]},n,8,r,l,.25)}
 ball(c,rx,ry,r,l=1){this.sheet((s,t)=>{const a=s*6.2832,b=t*3.1416;return[c[0]+rx*Math.sin(b)*Math.sin(a),c[1]+ry*Math.cos(b),c[2]+rx*Math.sin(b)*Math.cos(a)]},14,8,r,l,.2)}
 // Small icicles along an edge.
 icicles(edge,n,r,l=1.05){for(let i=0;i<n;i++){const s=(i+.5)/n,[x,y,z]=edge(s),h=.07+.11*Math.abs(Math.sin(i*2.7+n));
   this.sheet((u,t)=>{const a=u*6.2832,R=.028*(1-t);return[x+R*Math.cos(a),y-.03-t*h,z+R*Math.sin(a)]},5,1,r,l,.1)}}
}

function pagoda(THREE){
 const B=new Builder(THREE),W=2.6,L=3.4,H=1.42,w=W/2,l=L/2;
 const FRONT=[0,0,512,256],BACK=[512,0,512,256],SIDE=[0,256,512,256],GABLE=[512,256,256,256],LANTERN=[792,268,80,66],
  SNOW=[24,578,400,310],SMOOTH=[80,640,260,200],WOOD=[194,80,52,160];
 B.quad([-w,H,l],[w,H,l],[w,0,l],[-w,0,l],FRONT);
 B.quad([w,H,-l],[-w,H,-l],[-w,0,-l],[w,0,-l],BACK);
 B.quad([w,H,l],[w,H,-l],[w,0,-l],[w,0,l],SIDE);
 B.quad([-w,H,-l],[-w,H,l],[-w,0,l],[-w,0,-l],SIDE,.9);
 // Roof: eaves with raised corners, foot of the gables, ridge.
 const a=w+.42,b=l+.4,He=1.38,raise=.44,gw=w*.66,gl=l*.8,Hg=2.02,Hr=2.95;
 const corner=s=>raise*Math.pow(Math.abs(s),3.2),ridge=s=>Hr+.18*Math.pow(Math.abs(s),3);
 const slope=(E,G,t)=>[lerp(E[0],G[0],t),lerp(E[1],G[1],Math.pow(t,1.35)),lerp(E[2],G[2],t)];
 const bulge=(s,t,n)=>.03*Math.abs(Math.sin(s*n*3.1416))*(1-t*.4)+.075*Math.pow(Math.abs(Math.sin(t*5*3.1416)),.5)*(.35+.65*t);
 const slopes=[];
 for(const k of [-1,1]){ // front and back
  slopes.push({n:13,low:s=>[s*a*k,He+corner(s),b*k*(1+.05*Math.pow(Math.abs(s),3))],high:s=>[s*gw*k,Hg,gl*k],corner});
  // Long sides, from the eaves to the ridge through the foot of the gables.
  slopes.push({n:16,low:s=>[a*k*(1+.05*Math.pow(Math.abs(s),3)),He+corner(s),-s*b*k],high:s=>[gw*k,Hg,-s*gl*k],crest:s=>[0,ridge(s),-s*gl*k]});
 }
 for(const v of slopes){const P=(x,t)=>{const s=x*2-1,u=1-t; // t: 0 at the top, 1 at the edge
   if(v.crest){const q=u<.5?slope(v.low(s),v.high(s),u*2):mix(v.high(s),v.crest(s),u*2-1);return[q[0],q[1]+bulge(x,u,v.n)+.05,q[2]]}
   const q=slope(v.low(s),v.high(s),u);return[q[0],q[1]+bulge(x,u,v.n)+.05,q[2]]};
  B.sheet(P,52,14,SNOW,1.02,.2);
  const edge=s=>v.low(s*2-1),wave=s=>.07*Math.pow(Math.abs(Math.sin(s*v.n*3.1416)),.6);
  // Scalloped snow, edge beam, underside.
  B.sheet((s,t)=>{const q=edge(s),top=P(s,1);return t<.5?[top[0],lerp(top[1],q[1]-.03,t*2),top[2]]:[q[0],q[1]-.03-wave(s)*(t*2-1),q[2]]},52,2,SMOOTH,.98,.1);
  B.sheet((s,t)=>{const q=edge(s);return[q[0]*.975,q[1]-.02-t*.27,q[2]*.975]},30,1,WOOD,1.05,.1);
  B.icicles(edge,v.n*2,SMOOTH);
  B.sheet((s,t)=>{const q=edge(s),x=(s*2-1),m=Math.max(Math.abs(q[0])/a,Math.abs(q[2])/b)||1,
    inner=[Math.max(-w,Math.min(w,q[0]*.8)),H,Math.max(-l,Math.min(l,q[2]*.8))];return mix([q[0]*.975,q[1]-.29,q[2]*.975],inner,t)},30,2,WOOD,.55,.05);
 }
 for(const k of [-1,1]){ // painted gables, verges and ridge
  const z=k*(gl-.07),apex=[0,Hr-.02,z];
  B.tri([-gw*k,Hg-.06,z],[gw*k,Hg-.06,z],apex,[GABLE[0]+2,GABLE[1]+254],[GABLE[0]+254,GABLE[1]+254],[GABLE[0]+128,GABLE[1]+2],1,.05);
  for(const c of [-1,1]){const g=[c*gw,Hg+.04,k*gl],summit=[0,ridge(1)+.02,k*gl],tip=[c*a*1.03,He+raise+.09,k*b*1.03];
   B.roll([summit,mix(summit,g,.5),g],()=>.14,SMOOTH,1.02,14);
   B.roll([[summit[0],summit[1]-.21,k*(gl+.06)],[c*gw*.55,lerp(Hg,Hr,.45)-.2,k*(gl+.06)],[g[0]*.98,g[1]-.14,k*(gl+.06)]],()=>.095,WOOD,1.15,12);
   B.roll([g,...[.34,.67].map(t=>{const q=slope(tip,g,1-t);return[q[0],q[1]+.1,q[2]]}),tip,[tip[0]*1.05,tip[1]+.17,tip[2]*1.05]],s=>.135-.05*Math.max(0,s-.75)*4,SMOOTH,1.02,26);
  }
 }
 B.roll([-1,-.5,0,.5,1].map(s=>[0,ridge(s)+.07,s*(gl+.06)]),()=>.17,SMOOTH,1.04,22);
 B.roll([-1,-.5,0,.5,1].map(s=>[0,ridge(s)-.19,s*(gl+.02)]),()=>.13,WOOD,1.15,16);
 for(const k of [-1,1])B.ball([0,ridge(1)+.13,k*(gl+.06)],.22,.2,SMOOTH,1.04);
 // Lanterns.
 for(const [x,y,z] of [[-a+.02,1.08,b-.08],[w*.74,.93,l+.22]]){B.roll([[x,y+.18,z],[x,y+.5,z]],()=>.018,WOOD,.9,4);
  B.ball([x,y,z],.17,.19,LANTERN,1.15);for(const d of [.19,-.19])B.ball([x,y+d,z],.09,.04,WOOD,1)}
 // Snow at the foot.
 const around=s=>{const q=((s%1)+1)%1*4,i=Math.floor(q),f=q-i,c=[[-w,l],[w,l],[w,-l],[-w,-l]],p=c[i],n=c[(i+1)%4];return[lerp(p[0],n[0],f),lerp(p[1],n[1],f)]};
 B.sheet((s,t)=>{const [x,z]=around(s),e=1+t*(.07+.03*Math.sin(s*131)+.015*Math.sin(s*47));return[x*e,.09*(1-t*t)+.004,z*e]},160,3,SMOOTH,1.03,.15);
 return B;
}

function tent(THREE){
 const B=new Builder(THREE),w=1.3,l=1.45,He=1.2,Hr=2.55;
 const FRONT=[0,0,512,256],BACK=[512,0,512,256],SIDE=[0,256,512,256],GABLE=[512,256,256,256],BACK_GABLE=[768,256,256,256],
  SMOOTH=[80,640,260,200],CLOTH=[540,548,440,320],WOOD=[6,902,116,116],RED=[132,900,56,56];
 const belly=(u,v)=>.11*Math.sin(v*3.1416)+.035*Math.sin(u*3.1416*9)*v; // folds of the cloth
 // Front and back, slightly domed; cloth sides.
 for(const [k,r] of [[1,FRONT],[-1,BACK]])B.sheet((s,t)=>{const u=s*2-1;return[k*u*w*(1+.06*t),He*(1-t),k*(l+.12*Math.cos(u*1.5708))]},12,3,r,1,.06);
 for(const k of [-1,1])B.sheet((s,t)=>[k*(w+belly(s,t)+.08*t),He*(1-t),k*l-2*k*l*s],36,6,SIDE,k>0?1:.93,.12);
 // Roof: sagging ridge, edges rising at the four corners.
 const a=w+.36,b=l+.3,crest=s=>Hr-.2*(1-s*s),edge=s=>He-.02+.2*Math.pow(Math.abs(s),2.5);
 const roof=(k,s,t)=>[k*a*Math.pow(t,.95),lerp(crest(s),edge(s),Math.pow(t,.82))+.03*Math.sin(s*14)*Math.sin(t*3.1416),s*b]; // t: 0 ridge, 1 edge
 for(const k of [-1,1]){
  B.sheet((x,t)=>roof(k,x*2-1,t),28,10,CLOTH,k>0?1.03:.95,.2);
  const e=s=>roof(k,s*2-1,1);
  B.roll([0,.17,.33,.5,.67,.83,1].map(s=>{const q=e(s);return[q[0]*1.01,q[1]+.07,q[2]]}),s=>.11*(1+.16*Math.sin(s*44)),SMOOTH,1.04,40);
  B.roll([0,.25,.5,.75,1].map(s=>{const q=e(s);return[q[0]*.985,q[1]-.05,q[2]]}),()=>.07,WOOD,1.15,20);
  B.icicles(e,13,SMOOTH);
 }
 B.roll([-1,-.5,0,.5,1].map(s=>[0,crest(s)+.07,s*b]),s=>.13*(1+.12*Math.sin(s*38)),SMOOTH,1.05,34);
 for(const k of [-1,1]){
  const z=k*(l+.07),r=k>0?GABLE:BACK_GABLE;
  // The gable follows the underside of the roof exactly.
  const under=x=>lerp(crest(k),edge(k),Math.pow(Math.pow(Math.abs(x)/a,1/.95),.82))-.01,
   paint=(x,y)=>[r[0]+Math.max(2,Math.min(254,128+k*x/(a*.82)*126)),r[1]+Math.max(2,Math.min(254,2+(Hr-y)/(Hr-He)*252))];
  for(let i=0;i<24;i++){const x0=(i/12-1)*a*.9,x1=((i+1)/12-1)*a*.9,P=[[x0,He-.04],[x1,He-.04],[x1,Math.max(He,under(x1))],[x0,Math.max(He,under(x0))]];
   for(const [m,n,o] of [[0,1,2],[0,2,3]])B.tri(...[m,n,o].map(q=>[P[q][0],P[q][1],z]),...[m,n,o].map(q=>paint(...P[q])),1,.05)}
  // Crossed rafters, their snow, corner posts.
  for(const c of [-1,1]){const low=roof(c,k,1),high=[-c*.27,Hr+.43,k*(b+.03)],middle=roof(c,k,.5);
   const P=[[low[0],low[1],k*(b+.02)],[middle[0],middle[1]+.02,k*(b+.02)],[0,crest(1)+.04,k*(b+.02+c*.02)],high];
   B.roll(P,()=>.11,WOOD,1.15,18);
   B.roll(P.slice(0,3).map(q=>[q[0],q[1]+.11,q[2]-k*.02]),s=>.085*(1+.2*Math.sin(s*25)),SMOOTH,1.05,18);
   B.ball(high,.15,.14,WOOD,1.1);B.ball([high[0],high[1]+.09,high[2]],.16,.11,SMOOTH,1.07);
   const co=[low[0]*1.03,low[1]+.02,k*(b+.02)];B.ball(co,.16,.15,WOOD,1.1);B.ball([co[0],co[1]+.11,co[2]],.17,.12,SMOOTH,1.07);
   B.roll([[co[0]*.96,co[1],co[2]-k*.1],[c*(w+.22),.02,k*(l+.14)]],()=>.065,WOOD,1,8);
   for(const d of [-.09,.14]){const x=co[0]+c*d;B.quad([co[0]-.04,co[1]-.05,co[2]+k*.09],[co[0]+.05,co[1]-.05,co[2]+k*.09],[x+c*.3+.05,.12,co[2]+k*.2],[x+c*.3-.04,.12,co[2]+k*.2],RED,1.05)}
  }
 }
 // Snowy awning above the door.
 const awning=s=>[lerp(-w*.78,w*.78,s),He+.08-.22*Math.pow(Math.abs(s*2-1),2),l+.42];
 B.sheet((s,t)=>{const q=awning(s);return[q[0],lerp(He+.28-.2*Math.pow(Math.abs(s*2-1),2),q[1],t)+.03*Math.abs(Math.sin(s*22)),lerp(l+.1,q[2],t)]},24,4,SMOOTH,1.05,.2);
 B.roll([0,.25,.5,.75,1].map(awning),s=>.09*(1+.2*Math.sin(s*31)),SMOOTH,1.04,28);
 B.roll([0,.5,1].map(s=>{const q=awning(s);return[q[0],q[1]-.09,q[2]-.03]}),()=>.06,WOOD,1.15,12);
 B.icicles(awning,11,SMOOTH);
 for(const s of [0,1]){const q=awning(s);B.ball([q[0],q[1]-.03,q[2]],.11,.11,WOOD,1.1);B.ball([q[0],q[1]+.07,q[2]],.12,.08,SMOOTH,1.07)}
 // Snow at the foot.
 const around=s=>{const q=((s%1)+1)%1*4,i=Math.floor(q),f=q-i,c=[[-w,l],[w,l],[w,-l],[-w,-l]],p=c[i],n=c[(i+1)%4];return[lerp(p[0],n[0],f),lerp(p[1],n[1],f)]};
 B.sheet((s,t)=>{const [x,z]=around(s),e=1.04+t*(.14+.05*Math.sin(s*101)+.03*Math.sin(s*47));return[x*e,.1*(1-t*t)+.004,z*e]},140,3,SMOOTH,1.03,.15);
 return B;
}

function watchtower(THREE){
 const B=new Builder(THREE),R=.86,HT=2.65;
 const STONE=[0,0,1024,256],CONE=[0,256,448,332],DOOR=[448,256,288,240],WALL=[736,256,288,224],END=[0,600,256,224],GABLE=[256,600,256,256],CHIMNEY=[512,600,128,128],
  SMOOTH=[690,690,250,140],WOOD=[514,740,92,120];
 // The tower: stone all around, a banner front and back.
 B.sheet((s,t)=>{const a=(s-.5)*6.2832,r=R*(1+.07*t);return[r*Math.sin(a),HT*(1-t),r*Math.cos(a)]},56,4,STONE,1,.2);
 // Conical roof: the drawn roof mirrored all around, without a seam.
 const coneRoof=(cx,cz,y0,y1,r1,N)=>{const [x0,yy,w,h]=CONE,L=.7;
  const P=(a,t)=>{const c=Math.cos(a*N),e=t*t*t,r=r1*Math.pow(t,.86)*(1+.04*c*e)+.03,y=lerp(y1,y0,Math.pow(t,1.12))-.08*c*e+.035*Math.sin(t*4*3.1416)*(1-e);return[cx+r*Math.sin(a),y,cz+r*Math.cos(a)]};
  const U=(a,t)=>{const k=Math.floor((a+L)/(2*L)),d=a+L-k*2*L,q=(k&1?L-d:d-L);return[x0+(106+102*Math.pow(t,.86)*Math.sin(q))/224*w,yy+(8+126*Math.pow(t,1.1)+20*t*(Math.cos(q)-1))/166*h]};
  for(let i=0;i<72;i++)for(let j=0;j<12;j++){const a=i/72*6.2832-3.1416,b=(i+1)/72*6.2832-3.1416,t=j/12,v=(j+1)/12;
   for(const T of [[[a,t],[a,v],[b,v]],[[a,t],[b,v],[b,t]]])B.tri(...T.map(q=>P(...q)),...T.map(q=>U(...q)),1.02,.2)}
  B.sheet((s,t)=>{const a=s*6.2832,r=r1*(1-.2*t);return[cx+r*Math.sin(a),y0-.02-.1*t-.08*Math.cos(a*N),cz+r*Math.cos(a)]},72,1,WOOD,.85,.1)};
 coneRoof(0,0,HT-.08,4.12,1.12,20);B.ball([0,4.13,0],.13,.11,SMOOTH,1.08);
 // The two wings: timbered walls, two-sided roof.
 const zA=.62,zB=-.78,zc=(zA+zB)/2,H=1.12,Hf=1.98,xf=1.85,d=(zA-zB)/2+.24;
 for(const k of [-1,1]){
  B.quad([k*.5,H,zA],[k*xf,H,zA],[k*xf,0,zA],[k*.5,0,zA],WALL);
  B.quad([k*xf,H,zB],[k*.5,H,zB],[k*.5,0,zB],[k*xf,0,zB],WALL,.92);
  B.quad([k*xf,H,zA],[k*xf,H,zB],[k*xf,0,zB],[k*xf,0,zA],END);
  B.tri([k*xf,H-.02,zA],[k*xf,H-.02,zB],[k*xf,Hf-.06,zc],[GABLE[0]+2,GABLE[1]+254],[GABLE[0]+254,GABLE[1]+254],[GABLE[0]+128,GABLE[1]+2],1,.05);
  const X=xf+.24;
  for(const c of [-1,1]){
   const P=(s,t)=>[k*lerp(.3,X,s),lerp(Hf,H-.02,Math.pow(t,.9))+.06*Math.sin(t*3.1416)+.05*Math.pow(Math.abs(Math.sin(t*4*3.1416)),.5)*t+.02*Math.abs(Math.sin(s*30)),zc+c*d*t];
   B.sheet(P,20,12,SMOOTH,1.02,.22);
   const edge=s=>[k*lerp(.3,X,s),H-.02,zc+c*d];
   B.sheet((s,t)=>{const q=edge(s),high=P(s,1);return t<.5?[q[0],lerp(high[1],q[1]-.03,t*2),q[2]+c*.02]:[q[0],q[1]-.03-.08*Math.pow(Math.abs(Math.sin(s*22)),.6)*(t*2-1),q[2]]},30,2,SMOOTH,.98,.1);
   B.sheet((s,t)=>{const q=edge(s);return[q[0],q[1]-.03-.17*t,q[2]-c*.05]},12,1,WOOD,1.05,.1);
   B.sheet((s,t)=>{const q=edge(s);return[q[0],lerp(q[1]-.2,H,t),lerp(q[2]-c*.05,c>0?zA:zB,t)]},12,1,WOOD,.55,.05);
   B.icicles(edge,9,SMOOTH);
   const verge=[[k*X,Hf,zc],[k*X,(Hf+H)/2+.02,zc+c*d*.52],[k*X,H-.02,zc+c*d]];
   B.roll(verge,()=>.1,SMOOTH,1.04,14);B.roll(verge.map(q=>[q[0]-k*.03,q[1]-.15,q[2]-c*.02]),()=>.075,WOOD,1.12,12);
  }
  B.roll([[k*.35,Hf+.03,zc],[k*(1.2),Hf-.01,zc],[k*X,Hf+.05,zc]],s=>.13*(1+.1*Math.sin(s*20)),SMOOTH,1.05,20);
 }
 // Chimney on the left wing.
 {const cx=-1.36,cz=zc-.08,y1=2.5,
  // Square stack with rounded corners.
  around=(a,r)=>{const c=Math.cos(a),n=Math.sin(a),m=Math.pow(Math.pow(Math.abs(c),4)+Math.pow(Math.abs(n),4),-.25);return[cx+r*m*n,cz+r*m*c]};
  B.sheet((s,t)=>{const [x,z]=around(s*6.2832,.23+.02*(1-t));return[x,lerp(y1,1.4,t),z]},32,3,[40,4,150,190],1,.28);
  B.sheet((s,t)=>{const [x,z]=around(s*6.2832,.29-.04*t);return[x,y1+.04-.13*t-.05*Math.pow(Math.abs(Math.sin(s*31.416)),.7)*t,z]},60,2,WOOD,1,.2);
  // Cushion of snow.
  B.sheet((s,t)=>{const a=s*6.2832,f=Math.abs(Math.sin(a*5)),[x,z]=around(a,.36*Math.pow(Math.sin(t*1.5708),.55)*(1+.04*f*t*t*t));
   return[x,y1+.02+.3*Math.pow(Math.max(0,Math.cos(t*1.5708)),.7)-.07*f*t*t*t*t,z]},60,10,SMOOTH,1.05,.26)}
 // Porch: the drawn door and its small roof.
 const zp=R+.42,w=.54,hp=.9;
 B.quad([-w,hp,zp],[w,hp,zp],[w,0,zp],[-w,0,zp],DOOR);
 for(const k of [-1,1])B.quad([k*w,hp,zp],[k*w,hp,R*.6],[k*w,0,R*.6],[k*w,0,zp],CHIMNEY,.9);
 B.tri([-w,hp-.02,zp],[w,hp-.02,zp],[0,1.36,zp],[GABLE[0]+40,GABLE[1]+240],[GABLE[0]+216,GABLE[1]+240],[GABLE[0]+128,GABLE[1]+90],.95,.05);
 for(const k of [-1,1]){const side=(s,t)=>[k*(w+.2)*t,lerp(1.45,hp-.04,t)+.09*Math.sin(t*3.1416)+.02*Math.abs(Math.sin(s*14)),lerp(R*.55,zp+.22,s)];
  B.sheet(side,10,8,SMOOTH,1.04,.22);
  B.roll([0,.33,.66,1].map(t=>side(1,t)),()=>.1,SMOOTH,1.05,16);B.roll([0,.33,.66,1].map(t=>{const q=side(1,t);return[q[0],q[1]-.13,q[2]-.04]}),()=>.06,WOOD,1.12,12);
  B.roll([0,.5,1].map(s=>side(s,1)),()=>.08,SMOOTH,1.02,10);B.icicles(s=>side(s,1),5,SMOOTH)}
 B.roll([[0,1.49,R*.55],[0,1.46,zp+.24]],()=>.12,SMOOTH,1.05,8);
 // Snow at the foot of the tower, wings and porch.
 const footSnow=(f,n)=>B.sheet((s,t)=>{const [x,z,nx,nz]=f(s),e=t*(.2+.07*Math.sin(s*n)+.03*Math.sin(s*n*2.3));return[x+nx*e,.11*(1-t*t)+.004,z+nz*e]},64,3,SMOOTH,1.03,.15);
 footSnow(s=>{const a=s*6.2832,r=R*1.05;return[r*Math.sin(a),r*Math.cos(a),Math.sin(a),Math.cos(a)]},61);
 for(const k of [-1,1]){footSnow(s=>[k*lerp(.7,xf,s),zA,0,1],37);footSnow(s=>[k*lerp(.7,xf,s),zB,0,-1],41);footSnow(s=>[k*xf,lerp(zB-.1,zA+.1,s),k,0],31)}
 footSnow(s=>[lerp(-w-.02,w+.02,s),zp,0,.7],29);for(const k of [-1,1])footSnow(s=>[k*w,lerp(R*.8,zp,s),k*.7,0],23);
 return B;
}

// drawn: width of the whole square drawing, in model units. front, side, back:
// how far each drawing shows the house turned.
const HOUSES={
 east_pagoda:{build:pagoda,drawn:6.2,front:-.5,side:-1,back:Math.PI-.55},
 nordic_tent:{build:tent,drawn:5.3,front:-.12,side:-.95,back:Math.PI},
 watchtower:{build:watchtower,drawn:5.4,front:-.12,side:1.05,back:Math.PI}
};
export const EXPLORATION_SNOW_HOUSES_3D_V1=Object.freeze(Object.keys(HOUSES));
export function explorationSnowHouse3DV1(assetId){
 const [,name,view]=/(?:^|\.)building\.house\.snow_([a-z_]+)_2p5d\.(front|side|back)\.01$/.exec(String(assetId??''))??[];
 return Object.hasOwn(HOUSES,name??'')?{name,turn:HOUSES[name][view],drawn:HOUSES[name].drawn}:null;
}
export const explorationSnowHousePictures3DV1=name=>[`buildings/maison_${name}`];
export function buildExplorationSnowHouse3DV1(name,[picture],_filled,THREE){
 const {position,uv,tone}=HOUSES[name].build(THREE);return [{picture,position,uv,tone}];
}
