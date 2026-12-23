// Village props in 3D, painted with the pixels of the game's own drawings: a
// shared toolbox (extruded pieces, lathe, ropes) and a few lines per object.
// Shapes by the author's 3D workshop, 2026-12-23. No picture of its own.
const SUN=[-.49,.74,.46];
export const mix=(a,b,t)=>a+(b-a)*t;
/* point (u,v) d'un quadrilatère du dessin [hg,hd,bd,bg], avec la perspective */
export const quad=([[x0,y0],[x1,y1],[x2,y2],[x3,y3]])=>{
  const dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
  const g=(sx*dy2-dx2*sy)/den,h=(dx1*sy-sx*dy1)/den,a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
  return(u,v)=>{const w=g*u+h*v+1;return[(a*u+b*v+x0)/w,(d*u+e*v+y0)/w]}};
export const rect=(x0,y0,x1,y1)=>quad([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);

export class Forme{
  constructor(img){this.W=img.width;this.H=img.height;this.p=[];this.u=[];this.c=[]}
  tri(P,U,teinte=1,interieur=null){
    const a=[0,1,2].map(i=>P[1][i]-P[0][i]),b=[0,1,2].map(i=>P[2][i]-P[0][i]);
    let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const l=Math.hypot(...n);if(l<1e-9)return;n=n.map(x=>x/l);
    if(interieur){const m=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i])/3-interieur[i]);if(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<0){n=n.map(x=>-x);P=[P[0],P[2],P[1]];U=[U[0],U[2],U[1]]}}
    const s=Math.min(1.1,.8+.34*Math.max(0,n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2])+.05*n[1])*teinte;
    for(let i=0;i<3;i++){this.p.push(...P[i]);this.u.push(U[i][0]/this.W,1-U[i][1]/this.H);this.c.push(s,s,s)}
  }
  quad(P,U,t,int){this.tri([P[0],P[2],P[1]],[U[0],U[2],U[1]],t,int);this.tri([P[0],P[3],P[2]],[U[0],U[3],U[2]],t,int)}
  /* surface paramétrée découpée en petits carreaux */
  nappe(nu,nv,pos,uv,t,int){for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[a/nu,b/nv]);this.quad(k.map(([u,v])=>pos(u,v)),k.map(([u,v])=>uv(u,v)),t,int)}}
  /* polygone extrudé : poly en (a,b), place(a,b,d) donne le point 3D, map(a,b) le pixel du dessin */
  prisme(poly,place,map,d0,d1,t=1){
    const n=poly.length,g=poly.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]),int=place(g[0],g[1],(d0+d1)/2);
    for(let i=0;i<n;i++){const A=poly[i],B=poly[(i+1)%n];
      this.tri([place(...g,d1),place(...A,d1),place(...B,d1)],[map(...g),map(...A),map(...B)],t,int);
      this.tri([place(...g,d0),place(...B,d0),place(...A,d0)],[map(...g),map(...B),map(...A)],t*.96,int);
      let nx=-(B[1]-A[1]),ny=B[0]-A[0];const ln=Math.hypot(nx,ny)||1;nx/=ln;ny/=ln;let e=(g[0]-A[0])*nx+(g[1]-A[1])*ny;const s=Math.sign(e)||1;e=Math.abs(e)*.7;
      const Ai=[A[0]+nx*s*e,A[1]+ny*s*e],Bi=[B[0]+nx*s*e,B[1]+ny*s*e];
      this.quad([place(...A,d1),place(...B,d1),place(...B,d0),place(...A,d0)],[map(...A),map(...B),map(...Bi),map(...Ai)],t*.94,int)}
  }
}

/* ---------- caisses : une boîte et ses poutres en saillie ---------- */
const rc=(u0,v0,u1,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
/* les quatre côtés : u de gauche à droite, v de haut en bas, d vers l'extérieur */
const cotes=(w,h,d,y0=0)=>[
  (u,v,e)=>[(u-.5)*w,y0+(1-v)*h,d/2+e],(u,v,e)=>[w/2+e,y0+(1-v)*h,(.5-u)*d],
  (u,v,e)=>[(.5-u)*w,y0+(1-v)*h,-d/2-e],(u,v,e)=>[-w/2-e,y0+(1-v)*h,(u-.5)*d]];
function caisse(F,{w,h,d,devant,cote=devant,dessus,y0=0,bord=.15,haut=.17,ouverte=false,leve=0,bas=haut,dedans=devant,fond=devant}){
  cotes(w,h,d,y0).forEach((pl,i)=>{const m=i%2?cote:devant,int=[0,y0+h/2,0],S=.07;
    F.nappe(4,4,(u,v)=>pl(u,v,-.04),(u,v)=>m(mix(.04,.96,u),mix(.04,.96,v)),.93,int);
    F.prisme(rc(0,0,bord,1),pl,m,-.1,S);F.prisme(rc(1-bord,0,1,1),pl,m,-.1,S);
    F.prisme(rc(bord,0,1-bord,haut),pl,m,-.1,S*.6);F.prisme(rc(bord,1-bas,1-bord,1),pl,m,-.1,S*.6);
    if(ouverte){F.nappe(3,3,(u,v)=>pl(u,v,-.16),dedans,.85);
      for(const a of [0,1-bord])F.prisme(rc(a,-leve,a+bord,0),pl,m,-.2,S)}
    else if(leve)for(const a of [0,1-bord])F.prisme(rc(a,-leve,a+bord,.02),pl,dessus,-.25,S+.03,1.05);
  });
  for(const sx of [-1,1])for(const sz of [-1,1])F.prisme(rc(0,0,1,1),(u,v,e)=>[sx*(w/2-.03+(u-.5)*.2),y0+(1-v)*h,sz*(d/2-.03)+e],(u,v)=>devant(.02+u*bord*.7,mix(.04,.96,v)),-.1,.1,.97);
  const top=(u,v,e)=>[(u-.5)*w,y0+h+e,(v-.5)*d];
  if(ouverte)F.nappe(4,4,(u,v)=>top(u,v,-h*.9),fond,.75);
  else{F.nappe(4,4,(u,v)=>top(u,v,0),dessus,1,[0,y0+h/2,0]);
    for(const [a,b,c,e] of [[0,0,bord*.8,1],[1-bord*.8,0,1,1],[bord*.8,0,1-bord*.8,.14],[bord*.8,.86,1-bord*.8,1]])F.prisme(rc(a,b,c,e),top,dessus,-.05,.06)}
}

/* ---------- tonneaux, sac, panier : tour du potier à partir de la silhouette ---------- */
function silhouette(img){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
  return y=>{y=Math.max(0,Math.min(c.height-1,Math.round(y)));let a=-1,b=-1;for(let i=0;i<c.width;i++)if(d[(y*c.width+i)*4+3]>128){if(a<0)a=i;b=i}return a<0?[0,0]:[(b-a)/2,(a+b)/2]}}
/* l'arrière reprend la peinture de face en aller-retour, pour ne pas étirer les bords */
const plie=a=>{const t=Math.abs(a),M=1.22;return t<=M?a:Math.sign(a)*M*(Math.PI-t)/(Math.PI-M)};
function tour(F,img,{haut,bas,k,n=28,rangs=22,z=1,cx=null,froisse=0,col=0,marge=.015,toit=k}){
  const sil=silhouette(img),lig=[];for(let j=0;j<=rangs;j++){const y=mix(haut,bas,j/rangs),[r,c]=sil(y);lig.push({y,r:Math.min(r,sil(y+2)[0]||r),c:cx??c})}
  const at=v=>{const q=v*rangs,j=Math.min(rangs-1,Math.floor(q)),t=q-j,A=lig[j],B=lig[j+1];return{y:mix(A.y,B.y,t),r:mix(A.r,B.r,t),c:mix(A.c,B.c,t)}};
  const onde=(a,y)=>froisse&&y<col?1+froisse*Math.sin(a*6)*Math.min(1,(col-y)/40):1;
  F.nappe(n,rangs,(u,v)=>{const a=(u-.5)*Math.PI*2,L=at(v),r=L.r*onde(a,L.y)/100;return[Math.sin(a)*r,(bas-L.y)/100,Math.cos(a)*r*z]},
    (u,v)=>{const a=plie((u-.5)*Math.PI*2),L=at(v),r=L.r*(1-marge);const kk=mix(toit,k,Math.min(1,v*5));return[L.c+r*Math.sin(a),L.y+kk*r*Math.cos(a)]});
  return{h:(bas-haut)/100,r:lig[0].r/100}
}
function disque(F,y,r,e,n=28,bombe=0,t=1.04,demi=false){const [cx,cy,rx,ry]=e,anneaux=4;
  F.nappe(n,anneaux,(u,v)=>{const a=(u-.5)*Math.PI*2,q=v;return[Math.sin(a)*r*q,y+bombe*(1-q*q),Math.cos(a)*r*q]},(u,v)=>{const a=(u-.5)*Math.PI*2;return[cx+Math.sin(a)*rx*v*.96,cy+(demi?Math.abs(Math.cos(a)):Math.cos(a))*ry*v*.96]},t,[0,y-1,0])}
/* un boudin le long d'un arc (cordes, anses, ferrures) */
export function boudin(F,pt,ep,m,n=32,s=7,t=1){
  F.nappe(n,s,(u,v)=>{const p=pt(u),q=pt(Math.min(1,u+.01)),o=pt(Math.max(0,u-.01)),d=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],l=Math.hypot(...d)||1,T=d.map(x=>x/l);
    let N=Math.abs(T[1])<.9?[0,1,0]:[1,0,0];const k=N[0]*T[0]+N[1]*T[1]+N[2]*T[2];N=N.map((x,i)=>x-k*T[i]);const ln=Math.hypot(...N);N=N.map(x=>x/ln);
    const B=[T[1]*N[2]-T[2]*N[1],T[2]*N[0]-T[0]*N[2],T[0]*N[1]-T[1]*N[0]],a=v*Math.PI*2;return p.map((x,i)=>x+(N[i]*Math.cos(a)+B[i]*Math.sin(a))*ep)},(u,v)=>m(u*4%1,v),t)
}
function boule(F,c,r,m,ry=r,t=1){F.nappe(14,9,(u,v)=>{const a=(u-.5)*Math.PI*2,b=(v-.5)*Math.PI;return[c[0]+Math.cos(b)*Math.sin(a)*r,c[1]-Math.sin(b)*ry,c[2]+Math.cos(b)*Math.cos(a)*r]},(u,v)=>m(Math.abs(((u*2)%2)-1),v),t,c)}

/* ---------- clôtures : pièces découpées dans le dessin vu de face ---------- */
function facade(F,cx,sol){const pl=(x,y,z)=>[(x-cx)/100,(sol-y)/100,z/100],id=(x,y)=>[x,y];
  const P={bloc:(x0,y0,x1,y1,d,t=1)=>F.prisme(rc(x0,y0,x1,y1),pl,id,-d/2,d/2,t),
    poly:(pts,d,t=1,z=0)=>F.prisme(pts,pl,id,z-d/2,z+d/2,t),
    pointe:(x0,x1,yb,ys,d)=>{const m=(x0+x1)/2,S=pl(m,ys,0),c=[[x0,d/2],[x1,d/2],[x1,-d/2],[x0,-d/2]];
      for(let i=0;i<4;i++){const A=c[i],B=c[(i+1)%4];F.tri([pl(A[0],yb,A[1]),pl(B[0],yb,B[1]),S],[[x0+3,yb-2],[x1-3,yb-2],[m,ys+4]],1.02,pl(m,yb,0))}}};
  return P}

const DECOR={
  barrel_wood:{fab:(F,img)=>{const t=tour(F,img,{haut:88,bas:470,k:.27,toit:.46});disque(F,t.h,t.r,[196,69,128,48])}},
  barrel_banded:{fab:(F,img)=>{const t=tour(F,img,{haut:60,bas:340,k:.3,toit:.44});disque(F,t.h,t.r,[152,57,103,41])}},
  barrel_small:{fab:(F,img)=>{const t=tour(F,img,{haut:100,bas:470,k:.26,toit:.44});disque(F,t.h,t.r,[208,74,148,56],28,0,1.04,true);
    const m=rect(192,52,232,88);boudin(F,u=>[Math.sin(u*6.283)*.19,t.h+.1,Math.cos(u*6.283)*.19-.05],.13,m);disque(F,t.h+.23,.3,[211,55,28,13],16)}},
  barrel_rope:{fab:(F,img)=>{const t=tour(F,img,{haut:66,bas:480,k:.2,toit:.33,rangs:32});disque(F,t.h,t.r,[197,60,130,36],28,0,1.04,true);
    boudin(F,u=>[-.55*Math.cos(u*Math.PI),t.h+.42*Math.sin(u*Math.PI),0],.09,rect(178,9,214,18),16)}},
  barrel_cloth:{fab:(F,img)=>{const t=tour(F,img,{haut:72,bas:340,k:.3,toit:.52,n:36,rangs:26});disque(F,t.h,t.r,[177,70,118,58],36,.2)}},
  sack:{fab:(F,img)=>{tour(F,img,{haut:24,bas:352,k:.09,n:42,rangs:34,z:.78,froisse:.16,col:100});
    disque(F,.02,1.2,[170,330,80,20],20,0,.6);disque(F,2.82,.5,[182,60,50,14],24,0,.45)}},
  apple_basket:{fab:(F,img)=>{tour(F,img,{haut:192,bas:322,k:.28,rangs:14});
    const osier=rect(90,198,240,224),anse=rect(118,16,200,36),pomme=rect(194,142,240,180),feuille=rect(132,152,180,194);
    boudin(F,u=>{const a=u*6.283;return[Math.sin(a)*1.45,1.34,Math.cos(a)*1.45]},.15,osier,44);
    disque(F,1.2,1.4,[160,235,100,26],28,0,.55);
    for(const [x,y,z,r] of [[-.62,1.62,.45,.55],[.5,1.6,.55,.6],[-.15,1.95,-.3,.58],[.72,1.55,-.45,.52],[-.75,1.5,-.55,.5],[.05,1.5,.85,.45]])F.nappe(14,9,(u,v)=>{const a=(u-.5)*Math.PI*2,b=(v-.5)*Math.PI;return[x+Math.cos(b)*Math.sin(a)*r,y-Math.sin(b)*r*.95,z+Math.cos(b)*Math.cos(a)*r]},(u,v)=>{const a=(u-.5)*Math.PI*2,b=(v-.5)*Math.PI;return[218+Math.cos(b)*Math.sin(a)*40,158+Math.sin(b)*36]},.86,[x,y,z]);
    boudin(F,u=>{const a=u*Math.PI;return[-1.38*Math.cos(a),1.3+1.85*Math.pow(Math.sin(a),.75),0]},.13,anse,30);
    for(const [x,y,z,dx] of [[-.05,1.85,1.15,.62],[.25,2.45,-.1,-.55]])F.quad([[x-dx*.6,y+.15,z],[x,y+.38,z+.05],[x+dx*.6,y-.1,z],[x,y-.2,z+.1]],[[134,154],[170,158],[178,192],[140,180]],1.05)}},
  crate_moss:{plein:1,fab:F=>caisse(F,{w:4.1,h:3.55,d:3.6,devant:quad([[14,146],[423,146],[421,502],[15,502]]),dessus:quad([[44,9],[397,9],[423,146],[14,146]]),bord:.14,haut:.18,bas:.14})},
  crate_braced:{plein:1,fab:F=>caisse(F,{w:2.6,h:2.55,d:2.6,devant:quad([[9,73],[180,136],[180,377],[9,299]]),cote:quad([[180,136],[357,73],[357,300],[180,377]]),dessus:quad([[186,6],[357,73],[180,136],[9,73]]),bord:.21,haut:.21,bas:.18})},
  crate_open:{plein:1,fab:F=>caisse(F,{w:4.9,h:2.62,d:3.6,devant:quad([[11,196],[501,196],[499,455],[13,455]]),dedans:quad([[108,66],[402,66],[402,160],[108,160]]),fond:quad([[112,162],[400,162],[415,194],[100,194]]),bord:.14,haut:.23,bas:.22,ouverte:true,leve:.13})},
  crate_reinforced:{plein:1,fab:F=>{const devant=quad([[11,124],[438,124],[437,428],[13,428]]),dessus=quad([[97,20],[502,20],[438,124],[11,124]]);
    caisse(F,{w:4.25,h:3.05,d:3.3,y0:.36,devant,dessus,bord:.13,haut:.19,bas:.22,leve:.06});
    for(const x of [-1.72,1.72])for(const z of [-1.3,1.3])F.prisme(rc(0,0,1,1),(u,v,e)=>[x+(u-.5)*.72,(1-v)*.38,z+e],rect(20,428,100,464),-.3,.3)}},
  chest_iron:{fab:F=>{
    /* bois propre pris entre les ferrures ; toute la ferronnerie est en vrai relief, donc rien n'est peint deux fois */
    const W=2.65,H=1.5,D=1.95,L=1.02,w=W/2,d=D/2,y0=.06;
    const ping=t=>{const k=((t%2)+2)%2;return k<1?k:2-k};
    const bois=quad([[114,34],[254,54],[224,136],[70,108]]),fer=quad([[178,154],[220,161],[220,188],[178,181]]),
      planches=(nu,nv)=>(u,v)=>bois(ping(u*nu),ping(v*nv)),
      sombre=(u,v)=>quad([[176,198],[221,206],[221,264],[176,256]])(ping(u*3),ping(v*1)),metal=(nu=1,nv=1)=>(u,v)=>fer(mix(.04,.96,ping(u*nu)),mix(.06,.94,ping(v*nv)));
    /* corps */
    const int=[0,H/2,0];
    F.nappe(6,6,(u,v)=>[(u-.5)*W,y0+(1-v)*H,d],sombre,.9,int);
    F.nappe(6,6,(u,v)=>[(.5-u)*W,y0+(1-v)*H,-d],sombre,.8,int);
    for(const sx of [-1,1])F.nappe(5,6,(u,v)=>[sx*w,y0+(1-v)*H,(.5-u)*D*sx],sombre,.7,int);
    F.nappe(2,2,(u,v)=>[(u-.5)*W,y0,(v-.5)*D],planches(1,1),.5,int);
    F.prisme(rc(-.09,.3,.09,.95),(u,v,e)=>[u,y0+(1-v)*H,d+e],(u,v)=>bois(.45+u,v),0,.035,.45);
    /* couvercle bombé et ses deux joues */
    const arc=(a,plus)=>[y0+H+Math.sin(a)*(L+plus),Math.cos(a)*(d+plus)];
    F.nappe(8,20,(u,v)=>{const [y,z]=arc(v*Math.PI,0);return[(u-.5)*W,y,z]},(u,v)=>bois(u,ping(1-v*2.4)),.68,[0,y0+H,0]);
    for(const sx of [-1,1])F.nappe(18,4,(u,v)=>{const [y,z]=arc(u*Math.PI,0);return[sx*w,y0+H+(y-y0-H)*v,z*v]},(u,v)=>{const a=u*Math.PI;return bois(.5+Math.cos(a)*v*.45,.95-Math.sin(a)*v*.9)},.36,[0,y0+H,0]);
    /* une barre de fer : boîte texturée avec le métal du dessin */
    const boite=(x0,x1,ya,yb,z0,z1,t=.66)=>{const c=[(x0+x1)/2,(ya+yb)/2,(z0+z1)/2],lx=x1-x0,ly=yb-ya,lz=z1-z0,n=l=>Math.max(1,Math.round(l/.45)),
      f=(pos,a,b)=>F.nappe(n(a),1,pos,(u,v)=>metal(n(a),1)(u,v),t,c);
      for(const z of [z0,z1])lx>=ly?f((u,v)=>[x0+u*lx,yb-v*ly,z],lx):f((u,v)=>[x0+v*lx,yb-u*ly,z],ly);
      for(const x of [x0,x1])lz>=ly?f((u,v)=>[x,yb-v*ly,z0+u*lz],lz):f((u,v)=>[x,yb-u*ly,z0+v*lz],ly);
      for(const y of [ya,yb])lx>=lz?f((u,v)=>[x0+u*lx,y,z0+v*lz],lx):f((u,v)=>[x0+v*lx,y,z0+u*lz],lz)};
    const P=.33,E=.08,haut=y0+H;
    for(const [ya,yb] of [[y0,y0+.27],[haut-.27,haut+.02]]){
      for(const s of [-1,1]){boite(-w+P,w-P,ya,yb,s*d-.04,s*d+.04);boite(s*w-.04,s*w+.04,ya,yb,-d+P,d-P,.76)}}
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const bx=(a,b,ya,yb,e,t)=>boite(Math.min(sx*a,sx*b),Math.max(sx*a,sx*b),ya,yb,Math.min(sz*(d-P),sz*(d+e)),Math.max(sz*(d-P),sz*(d+e)),t);
      bx(w-P,w+E*.7,y0+.3,haut-.3,E*.7,.8);
      bx(w-P-.02,w+E,y0-.02,y0+.32,E,.92);bx(w-P-.02,w+E,haut-.32,haut+.04,E,.92)}
    /* arceaux du couvercle */
    for(const sx of [-1,1]){const x0=sx*(w-P),x1=sx*(w+E*.7),a=Math.min(x0,x1),b=Math.max(x0,x1),ep=.075,c=[(a+b)/2,y0+H,0];
      F.nappe(2,24,(u,v)=>{const [y,z]=arc(v*Math.PI,ep);return[a+u*(b-a),y,z]},(u,v)=>metal(1,5)(u,v),.92,c);
      for(const x of [a,b])F.nappe(24,1,(u,v)=>{const [y,z]=arc(u*Math.PI,ep*(1-v)-.12*v);return[x,y,z]},(u,v)=>metal(5,1)(u,v),.72,[x===a?b:a,y0+H,0])}
    /* rivets */
    const rivet=(c,n)=>F.nappe(10,6,(u,v)=>{const a=(u-.5)*Math.PI*2,b=(v-.5)*Math.PI,r=.085,q=[Math.cos(b)*Math.cos(a)*r,Math.sin(b)*r,Math.cos(b)*Math.sin(a)*r];return c.map((x,i)=>x+q[i]*(n[i]?.6:1))},
      (u,v)=>[27+Math.cos(u*6.283)*8*Math.sin(v*Math.PI),152+Math.sin(u*6.283)*8*Math.sin(v*Math.PI)],.84,c.map((x,i)=>x-n[i]*.1));
    for(const sx of [-1,1])for(const sz of [-1,1])for(const y of [y0+.15,haut-.14]){rivet([sx*(w-.13),y,sz*(d+E)],[0,0,sz]);rivet([sx*(w+E),y,sz*(d-.14)],[sx,0,0])}
    /* serrure : sa forme relevée sur le dessin, redressée */
    const contour=[[109,157],[112,142],[124,132],[143,128],[160,135],[172,150],[174,158],[171,203],[160,210],[118,202],[109,192]];
    F.prisme(contour,(x,y,e)=>[(x-141)*.0105,haut-.12-(y-168-(x-141)*.17)*.0105,d+e],(x,y)=>[x,y],.02,.15,1.04)}},
  hay_bale:{fab:F=>{const w=3.3,h=2.2,d=2.3,face=rect(120,56,240,226),
      bruit=(x,y,z)=>.012*Math.sin(x*11+y*7)*Math.sin(z*9+x*5)+.008*Math.sin(y*19+z*13);
    const bloc=(x,y,z)=>{const p=5,n=Math.pow(Math.abs(x)**p+Math.abs(y)**p+Math.abs(z)**p,1/p)||1,q=[x/n*w/2,y/n*h/2,z/n*d/2],b=1+bruit(...q);return[q[0]*b,h/2+q[1]*b,q[2]*b]};
    /* la paille vient d'entre les deux cordes (répétée en miroir), les cordes sont ajoutées en volume : plus de raccord */
    const ping=t=>{const k=t%2;return k<1?k:2-k};
    const paille=(nu,nv)=>(u,v)=>face(ping(u*nu),ping(v*nv));
    const F6=[[(u,v)=>[u,-v,1],paille(2,1)],[(u,v)=>[-u,-v,-1],paille(2,1)],[(u,v)=>[1,-v,-u],paille(1,1)],[(u,v)=>[-1,-v,u],paille(1,1)],[(u,v)=>[u,1,v],(u,v)=>face(ping(u*2),(.5-Math.abs(v-.5))*.8)],[(u,v)=>[u,-1,-v],paille(2,1)]];
    for(const [pt,m] of F6)F.nappe(18,14,(u,v)=>bloc(...pt(u*2-1,v*2-1)),m,1,[0,h/2,0]);
    const corde=quad([[247,74],[263,74],[262,232],[247,232]]);
    for(const x of [-.64,.64])boudin(F,u=>{const a=u*6.283,c=Math.cos(a),s=Math.sin(a),n=Math.pow(Math.abs(c)**5+Math.abs(s)**5,1/5);return[x,h/2+s/n*(h/2+.05),c/n*(d/2+.05)]},.085,(u,v)=>corde(v,u),56);
    let g=7;const r=()=>(g=(g*16807)%2147483647)/2147483647;
    for(let i=0;i<110;i++){const [pt,m]=F6[Math.floor(r()*4)],u=r()*1.9-.95,v=r()*1.9-.95,p=bloc(...pt(u,v)),o=p.map((x,j)=>x-[0,h/2,0][j]),s=.12+r()*.14,U=m((u+1)/2,(v+1)/2);
      F.tri([[p[0],p[1]+.06,p[2]],[p[0],p[1]-.06,p[2]],[p[0]+o[0]*.1+(o[0]<0?-s:s),p[1]+(r()-.5)*.2,p[2]+o[2]*.12]],[U,[U[0]+8,U[1]+8],[U[0]+16,U[1]]],1.08)}}},
  farm_front:{fab:F=>{const f=facade(F,257,158);
    for(const x of [30,257,484]){f.bloc(x-22,20,x+22,156,44);f.pointe(x-22,x+22,20,5,44);for(const y of [52,117])f.bloc(x-25,y,x+25,y+18,52,1.04)}
    for(const [a,b] of [[52,235],[279,462]]){f.bloc(a,40,b,68,22);f.bloc(a,108,b,136,22)}
    f.poly([[58,110],[132,66],[160,66],[84,110]],14);f.poly([[456,110],[382,66],[354,66],[430,110]],14)}},
  ornate_front:{fab:F=>{const f=facade(F,258,315);
    for(const [a,b,c,e,i,j] of [[4,111,13,113,26,96],[398,506,398,500,412,484]]){
      f.bloc(a,272,b,314,100);f.bloc(c+4,236,e-4,272,86);f.bloc(i,126,j,238,66);f.bloc(c+6,101,e-6,127,84);f.bloc(i+2,78,j-2,103,66);f.bloc(c,48,e,80,96);f.pointe(c,e,48,6,96)}
    f.bloc(96,82,412,128,34);f.bloc(96,207,412,242,30);
    for(let z=-9;z<=9;z+=3)f.poly(rc(96,126,412,212),.1,Math.abs(z)===9?1:.72,z);
    for(const x of [200,295])f.bloc(x,78,x+22,128,40,1.03)}},
  rustic_gate:{fab:F=>{const f=facade(F,256,330);
    for(const x of [20,420]){const b=x<200?6:404;f.poly([[b+12,274],[b+90,272],[b+104,296],[b+96,328],[b+4,328],[b,300]],104);
      f.bloc(x+4,52,x+72,276,68);f.bloc(x,28,x+76,54,80);f.pointe(x,x+76,28,6,80);for(const y of [84,249])f.bloc(x-1,y,x+77,y+27,78,1.04)}
    f.bloc(92,110,420,234,18,.95);f.bloc(92,70,420,118,36);f.bloc(92,230,420,274,36);
    f.poly([[94,212],[174,124],[200,134],[108,232]],34);f.poly([[418,212],[338,124],[312,134],[404,232]],34);
    for(const x of [185,305])f.bloc(x,58,x+24,118,46,1.04)}},
};
const names=new Set(Object.keys(DECOR));
export function explorationProp3DV1(assetId){
 const name=/(?:^|\.)decor\.genesis\.([a-z_]+)\.01$/.exec(String(assetId??''))?.[1];
 return names.has(name)?name:null;
}
// Pieces that overhang the drawing take its nearest colour.
export function filled(image){
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
 const g=canvas.getContext('2d');g.drawImage(image,0,0);g.globalCompositeOperation='destination-over';
 for(const r of [2,5,10,18,30,48])for(let a=0;a<8;a++)g.drawImage(image,Math.round(Math.cos(a*Math.PI/4)*r),Math.round(Math.sin(a*Math.PI/4)*r));
 return canvas;
}
// {picture, position, uv, tone}: 100 px of the drawing = 1 model unit.
export function buildExplorationProp3DV1(name,image){
 const spec=DECOR[name],picture=spec.plein?filled(image):image,shape=new Forme(picture);
 spec.fab(shape,picture);
 return {picture,position:shape.p,uv:shape.u,tone:shape.c};
}
