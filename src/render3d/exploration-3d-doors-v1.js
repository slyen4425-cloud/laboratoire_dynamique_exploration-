// The three small houses with a roofed entrance, from their single drawing: the
// volume is set on the drawing (384 px, 100 px = 1 unit) and the paint projected
// from the angle of that drawing. Shapes by the author's 3D workshop, 2026-12-23.
import {Forme,rect} from './exploration-3d-props-v1.js';
import {ping} from './exploration-3d-bridges-v1.js';
/* Peinture projetée : chaque sommet reçoit le pixel du dessin vu sous son propre angle (yaw a, plongée p).
   Vu de cet angle, le modèle redonne exactement le dessin. */
function Vue(F,{u0,v0,a=0,p,s=100}){
  const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),mix=(x,y,t)=>x+(y-x)*t;
  const lerp=(A,B,t)=>A.map((x,i)=>mix(x,B[i],t));
  const V={ca,sa,cp,sp,mix,lerp,F};
  V.pr=([x,y,z])=>[u0+s*(x*ca+z*sa),v0-s*(x*sa*sp-z*ca*sp+y*cp)];
  V.onZ=(u,v,z)=>{const x=((u-u0)/s-z*sa)/ca;return[x,((v0-v)/s-x*sa*sp+z*ca*sp)/cp,z]};
  V.onY=(u,v,y)=>{const du=(u-u0)/s,w=((v0-v)/s-y*cp)/sp;return[du*ca+w*sa,y,du*sa-w*ca]};
  V.devant=(P,c)=>{const q=(P[0]-c[0])*sa+(P[2]-c[1])*ca;return q<0?[P[0]-2*q*sa,P[1],P[2]-2*q*ca]:P};
  /* surface quelconque ; uv = fonction du point 3D */
  V.surf=(nu,nv,pos,uv=V.pr,t=1,int)=>F.nappe(nu,nv,pos,(i,j)=>uv(pos(i,j)),t,int);
  V.quad=([A,B,C,D],uv,t,int,nu=4,nv=4)=>V.surf(nu,nv,(i,j)=>lerp(lerp(A,B,i),lerp(D,C,i),j),uv,t,int);
  /* boîte : devant et flanc gauche comme dessinés, les faces cachées reprennent les faces vues */
  V.bloc=(x0,x1,y0,y1,z0,z1,{uv=V.pr,flanc,dessus,t=1}={})=>{const c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2];
    const R=(r,i,j)=>[r[0]+(r[2]-r[0])*i,r[1]+(r[3]-r[1])*j];
    V.quad([[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1]],uv,t,c);
    V.quad([[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0]],P=>uv([P[0],P[1],z1]),t*.85,c);
    for(const x of [x0,x1]){const pos=(i,j)=>[x,mix(y1,y0,j),mix(z0,z1,i)];
      F.nappe(4,4,pos,(i,j)=>flanc?R(flanc,x===x0?i:1-i,j):uv([x0,pos(i,j)[1],pos(i,j)[2]]),t*(x===x0?1:.92),c)}
    const haut=(i,j)=>[mix(x0,x1,i),y1,mix(z0,z1,j)];
    F.nappe(4,4,haut,(i,j)=>dessus?R(dessus,i,j):uv(haut(i,j)),t,c)};
  /* solide de révolution (tonneau, bouton) : profil [[y,r],…] */
  V.tour=(x,z,prof,uv=V.pr,t=1,n=20)=>{for(let k=0;k+1<prof.length;k++){const [y0,r0]=prof[k],[y1,r1]=prof[k+1];
    V.surf(n,1,(i,j)=>{const g=i*6.2832,r=mix(r0,r1,j);return[x+Math.sin(g)*r,mix(y0,y1,j),z+Math.cos(g)*r]},P=>uv(V.devant(P,[x,z])),t,[x,(y0+y1)/2,z])}};
  /* volume arrondi (buisson) */
  V.boule=(c,[rx,ry,rz],uv=V.pr,bosse=.1,t=1)=>V.surf(18,12,(i,j)=>{const g=i*6.2832,h=(j-.5)*3.1416,k=1+bosse*Math.sin(5*g)*Math.cos(4*h);
    return[c[0]+Math.sin(g)*Math.cos(h)*rx*k,c[1]+Math.sin(h)*ry*k,c[2]+Math.cos(g)*Math.cos(h)*rz*k]},P=>uv(V.devant(P,[c[0],c[2]])),t,c);
  return V}
const FLANC=[0,384,192,544];
function porte(F,d){
  const V=Vue(F,{u0:d.u0,v0:d.v0,p:.698}),{pr,onZ,onY,mix,lerp}=V;
  const propre=P=>{const [u,v]=pr(P);return[u+384,v]};
  const cote=rect(...FLANC),{zf,zb,zw}=d;
  /* toit : bord avant et bord arrière relevés sur le dessin */
  const ligne=(pts,z)=>pts.map(([u,v])=>onZ(u,v,z));
  const sur=(L,t)=>{const n=L.length-1,i=Math.min(n-1,Math.floor(t*n));return lerp(L[i],L[i+1],t*n-i)};
  const pans=d.toit.map(([av,ar])=>[ligne(av,zf),ligne(ar,zb)]);
  for(const [A,B] of pans){
    V.surf(16,8,(i,j)=>lerp(sur(A,i),sur(B,i),j),pr,1.03,[0,0,0]);
    /* rive du pignon : la poutre dessinée juste sous les tuiles */
    V.surf(16,1,(i,j)=>{const P=sur(A,i),[u,v]=pr(P);return onZ(u,v+j*13,zf-.03)},pr,1,[0,0,0]);
    /* épaisseur du bord bas */
    const E=A.length-1;V.surf(8,1,(i,j)=>{const P=lerp(A[E],B[B.length-1],i);return[P[0],P[1]-j*.1,P[2]]},
      P=>{const [u,v]=pr([P[0],P[1],zf]);return[u+(P[0]<0?8:-8),v-6+8*Math.abs(Math.sin(P[2]*9))]},.7,[0,1,0]);
  }
  /* murs : ils montent jusqu'au toit, quelle que soit sa pente à cet endroit */
  const [G,D]=pans.map(p=>p[0]),[Gb,Db]=pans.map(p=>p[1]);
  const bord=(L,x)=>{for(let i=0;i+1<L.length;i++){const a=L[i],b=L[i+1];if((x-a[0])*(x-b[0])<=0)return mix(a[1],b[1],(x-a[0])/((b[0]-a[0])||1))}
    return(Math.abs(x-L[0][0])<Math.abs(x-L[L.length-1][0])?L[0]:L[L.length-1])[1]};
  const xl=(d.mur[0]-d.u0)/100,xr=(d.mur[1]-d.u0)/100,xm=G[0][0];
  const toit=(x,z)=>mix(bord(x<xm?G:D,x),bord(x<xm?Gb:Db,x),(zf-z)/(zf-zb))-.015;
  const zd=zb+.12,flanc=(k,y)=>cote(k,Math.max(0,Math.min(1,1-y/1.9)));
  const pan=(x0,z0,x1,z1,haut,t,n=16)=>{for(let k=0;k<n;k++){const P=i=>[mix(x0,x1,(k+i)/n),mix(z0,z1,(k+i)/n)];
    F.nappe(1,6,(i,j)=>{const [x,z]=P(i);return[x,haut(x,z)*(1-j),z]},(i,j)=>{const [x,z]=P(i);return flanc((k+i)/n,haut(x,z)*(1-j))},t,[0,.5,0])}};
  V.surf(24,12,(i,j)=>{const x=mix(xl,xr,i);return[x,mix(toit(x,zw),0,j),zw]},propre,1,[0,.5,0]);
  pan(xl,zd,xr,zd,toit,.85,24);pan(xl,zw,xl,zd,toit,.92,8);pan(xr,zd,xr,zw,toit,.92,8);
  /* faîtière et ses bouts */
  const A=onZ(...d.faite[0],zf+.05),B=onZ(...d.faite[1],zb-.02),r=d.r;
  V.surf(14,10,(i,j)=>{const g=i*6.2832,P=lerp(A,B,j);return[P[0]+Math.sin(g)*r,P[1]+Math.cos(g)*r,P[2]]},pr,1.02,[0,A[1]-.2,0]);
  const bout=([u,v],z,ru,t)=>{const C=onZ(u,v,z),k=ru/100;
    F.nappe(18,2,(i,j)=>{const g=i*6.2832;return[C[0]+Math.sin(g)*k*j,C[1]+Math.cos(g)*k*j,z]},(i,j)=>{const g=i*6.2832;return[u+Math.sin(g)*ru*j,v-Math.cos(g)*ru*j]},t,[C[0],C[1],z-t])};
  bout(d.faite[0],zf+.07,d.ru,1.02);
  F.nappe(18,2,(i,j)=>{const g=i*6.2832;return[B[0]+Math.sin(g)*r*1.15*j,B[1]+Math.cos(g)*r*1.15*j,zb-.04]},(i,j)=>{const g=i*6.2832,[u,v]=d.faite[0];return[u+Math.sin(g)*d.ru*j,v-Math.cos(g)*d.ru*j]},.9,[0,B[1],0]);
  for(const [u,v,ru] of d.abouts)bout([u,v],zf+.02,ru,1);
  /* perron : dalles posées sur leur contour dessiné */
  for(const [y,pts] of d.marches)F.prisme(pts,(u,v,h)=>onY(u,v,h),(u,v)=>[u+384,v],0,y,1.02);
  /* tonneaux */
  for(const [u,vt,vb,ru] of d.tonneaux){const r=ru/100,z=(vb-d.v0)/(100*V.sp)-r,h=((d.v0-vt)/100+z*V.sp)/V.cp,x=(u-d.u0)/100;
    V.tour(x,z,[[0,r*.86],[h*.2,r*.98],[h*.5,r*1.06],[h*.8,r*.98],[h,r*.88],[h,0]])}
  /* caisses */
  for(const [u0,u1,vh,vf,vb] of d.caisses){const z1=(vb-d.v0)/(100*V.sp),h=((d.v0-vf)/100+z1*V.sp)/V.cp,z0=((vh-d.v0)/100+h*V.cp)/V.sp,x0=(u0-d.u0)/100,x1=(u1-d.u0)/100;
    V.bloc(x0,x1,0,h,z0,z1,{flanc:[u0,vf,u1,vb]})}
  /* poteaux et piliers d'angle */
  for(const [u,ru,vc,vb,z,fut,tete] of d.poteaux){const x=(u-d.u0)/100,k=ru/100,yt=onZ(u,vc,z)[1],yc=onZ(u,vb,z)[1];
    V.bloc(x-k*.8,x+k*.8,0,yc,z-.18,z,{uv:P=>rect(...fut)(ping((P[0]-x)/(1.6*k)+.5),ping((yc-P[1])/.9)),flanc:fut});
    V.bloc(x-k,x+k,yc,yt,z-.23,z+.03,{uv:P=>rect(...tete)((P[0]-x)/(2*k)+.5,Math.max(0,Math.min(1,(yt-P[1])/(yt-yc)))),flanc:tete,dessus:tete})}
  /* buissons */
  for(const [u,v,ru,rv,z,src] of d.buissons){const C=onZ(u,v,z),ry=rv/100/V.cp*.92;
    V.boule([C[0],Math.max(C[1],ry*.8),z],[ru/100,ry,ru/100*.75],src?P=>{const [a,b]=pr(P);return[src[0]+(a-u)/ru*src[2],src[1]+(b-v)/rv*src[3]]}:pr,.09)}
  /* ailes de l'auberge : murs fermés sous leur propre toit */
  for(const a of d.ailes||[]){const L=a.lignes.map(([z,p])=>ligne(p,z));
    for(let k=0;k+1<L.length;k++)V.surf(8,4,(i,j)=>lerp(lerp(L[k][0],L[k][1],i),lerp(L[k+1][0],L[k+1][1],i),j),pr,1.02,[0,0,0]);
    const ext=Math.abs(L[0][0][0])>Math.abs(L[0][1][0])?0:1,xe=L[L.length-1][ext][0]*.95,xin=ext?xr:xl;
    const za=Math.min(zw-.02,L[L.length-1][0][2]-.08),zc=L[0][0][2]+.05;
    const sous=(x,z)=>{const ys=L.map(([A,B])=>{const t=Math.max(0,Math.min(1,(x-A[0])/(B[0]-A[0])));return[mix(A[2],B[2],t),mix(A[1],B[1],t)]});
      for(let k=0;k+1<ys.length;k++)if(z<=ys[k+1][0]||k+2===ys.length){const t=Math.max(0,Math.min(1,(z-ys[k][0])/(ys[k+1][0]-ys[k][0])));return mix(ys[k][1],ys[k+1][1],t)-.015}};
    pan(xin,za,xe,za,sous,1);pan(xe,za,xe,zc,sous,.9);pan(xe,zc,xin,zc,sous,.8)}
  if(d.banniere){const [u0,v0,u1,v1]=d.banniere,z=zw-.05;V.quad([onZ(u0,v0,z),onZ(u1,v0,z),onZ(u1,v1,z),onZ(u0,v1,z)],pr,1,[0,0,-3])}
}
const PORTES={
  stone_redroof:{u0:188,v0:242,zf:.9,zb:-.9,zw:.74,mur:[103,273],
    toit:[[[[188,156],[158,172],[125,191],[92,207],[54,215]],[[188,44],[160,57],[128,73],[94,89],[57,96]]],
          [[[188,156],[218,172],[251,191],[285,207],[325,215]],[[188,44],[216,57],[249,73],[284,89],[320,96]]]],
    faite:[[188,156],[188,42]],r:.12,ru:13.5,abouts:[[91,218,10],[288,218,10]],
    marches:[[.2,[[150,276],[228,276],[232,311],[146,311]]],[.1,[[133,304],[245,304],[247,322],[218,343],[190,347],[161,344],[131,322]]]],
    tonneaux:[[101,284,324,16.5],[274,284,325,16.5]],caisses:[[295,328,269,290,318]],
    poteaux:[[45,13,90,122,-.62,[35,125,55,170],[33,90,57,120]],[334,13,90,122,-.62,[322,125,346,170],[321,90,347,120]]],
    buissons:[[58,268,36,38,.8],[326,262,34,36,.8]]},
  tavern_golden:{u0:183,v0:220,zf:.8,zb:-.6,zw:.62,mur:[102,264],
    toit:[[[[183,155],[163,174],[140,189],[116,204],[95,214]],[[183,73],[167,86],[150,95],[130,101],[112,108]]],
          [[[183,155],[203,174],[226,189],[250,204],[273,214]],[[183,73],[199,86],[216,95],[236,101],[255,108]]]],
    faite:[[183,150],[183,72]],r:.11,ru:13.5,abouts:[],
    marches:[[.2,[[155,254],[212,254],[216,274],[150,274]]],[.13,[[143,270],[224,270],[229,289],[139,289]]],[.06,[[138,284],[230,284],[232,296],[204,314],[164,314],[136,296]]]],
    tonneaux:[[110,260,297,15],[254,260,297,15]],caisses:[[274,301,263,276,292]],
    ailes:[{lignes:[[-.45,[[46,100],[140,106]]],[0,[[36,118],[128,134]]],[.68,[[22,197],[112,202]]]]},
           {lignes:[[-.45,[[226,108],[322,98]]],[0,[[242,134],[332,118]]],[.68,[[256,204],[346,195]]]]}],
    poteaux:[[48,12,87,108,-.45,[75,160,87,195],[36,86,60,108]],[321,12,87,108,-.45,[283,160,295,195],[310,86,334,108]]],
    banniere:[328,177,366,255],
    buissons:[[68,262,31,22,.66],[298,262,29,20,.66]]},
  wood:{u0:191,v0:242,zf:.9,zb:-.9,zw:.74,mur:[104,280],
    toit:[[[[191,168],[160,187],[128,203],[96,216],[63,226]],[[191,42],[163,55],[138,68],[112,76],[87,84]]],
          [[[191,168],[222,187],[254,203],[287,216],[321,226]],[[191,42],[219,55],[245,68],[272,76],[297,84]]]],
    faite:[[191,165],[191,40]],r:.13,ru:15,abouts:[[110,219,9],[274,219,9]],
    marches:[[.2,[[153,276],[229,276],[232,316],[150,316]]],[.1,[[146,312],[236,312],[236,338],[218,352],[196,357],[170,356],[149,345]]]],
    tonneaux:[[103,285,330,18]],caisses:[[277,312,272,292,316]],
    poteaux:[[76,13,74,110,-.6,[69,113,80,142],[63,74,89,110]],[306,13,73,108,-.6,[302,113,313,142],[293,73,320,108]]],
    buissons:[[66,170,27,25,-0.35,[316,262,22,22]],[66,208,27,25,-0.05,[316,262,22,22]],[316,170,27,25,-0.35,[316,262,22,22]],[316,208,27,25,-0.05,[316,262,22,22]],[90,262,20,34,.55],[318,262,28,30,.8]]}};
export function explorationDoor3DV1(assetId){
 const name=/(?:^|\.)door\.fantasy\.([a-z_]+)\.01$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(PORTES,name??'')?name:null;
}
export const explorationDoorPictures3DV1=name=>[`doors/door_fantasy_${name}_01`,`doors/door_fantasy_${name}_3d_walls_01`];
// One sheet: the drawing, the same without barrels and crates, the side wall.
function sheet(front,walls){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 const g=canvas.getContext('2d');g.drawImage(front,0,0);g.drawImage(front,384,0);
 g.clearRect(464,248,256,96);g.drawImage(walls,192,0,256,96,464,248,256,96);
 g.drawImage(walls,0,0,192,160,0,384,192,160);return canvas;
}
export function buildExplorationDoor3DV1(name,[front,walls],_filled,compose=sheet){
 const picture=compose(front,walls),F=new Forme(picture);porte(F,PORTES[name]);
 return [{picture,position:F.p,uv:F.u,tone:F.c}];
}
