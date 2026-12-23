// The seven 2.5D bridges in 3D, painted with their own drawings: the deck comes
// from the vertical drawing, the parapets and the arch from the horizontal one.
// Shapes by the author's 3D workshop, 2026-12-23. The deck is kept level: the
// hero walks on the flat deck of Exploration.
import {Forme,quad,rect,boudin,mix} from './exploration-3d-props-v1.js';
// Outlines read on the horizontal drawings, in pixels: parapet, deck, arch.
const COTES={stone_arch:{T:[[97,264],[150,250],[168,250],[169,240],[202,240],[203,250],[307,252],[309,240],[340,240],[341,255],[385,262],[420,267]],M:[[97,300],[154,289],[205,282],[256,275],[307,281],[358,289],[420,300]],B:[[97,361],[154,330],[205,310],[256,303],[307,310],[358,330],[420,360]],pil:[51,283,92,322],cap:[56,240,88,258],base:[56,338,102,374]},
 cobblestone:{T:[[97,268],[154,253],[205,244],[256,238],[307,242],[358,249],[420,260]],M:[[97,296],[154,284],[205,275],[256,271],[307,274],[358,282],[420,294]],B:[[97,353],[154,318],[205,303],[256,297],[307,303],[358,318],[420,353]],pil:[50,286,90,320],cap:[48,234,90,266],base:[52,340,100,374]},
 castle:{T:[[97,256],[112,256],[113,237],[144,237],[145,256],[191,256],[192,237],[226,237],[227,256],[283,256],[284,237],[318,237],[319,256],[364,256],[365,237],[398,237],[399,256],[420,256]],M:[[97,280],[154,280],[205,280],[256,280],[307,280],[358,280],[420,280]],B:[[97,352],[154,321],[205,306],[256,302],[307,306],[358,321],[420,352]],pil:[45,254,82,325],cap:[48,216,82,240],base:[55,341,98,372]},
 elegant:{T:[[97,273],[154,258],[205,251],[236,248],[237,243],[275,243],[276,248],[307,251],[358,258],[420,272]],M:[[97,328],[154,310],[205,305],[256,302],[307,305],[358,310],[420,328]],B:[[97,351],[154,328],[205,314],[256,310],[307,314],[358,328],[420,351]],pil:[56,263,88,320],cap:[50,246,94,262],base:[56,346,96,374]},
 wood_rustic:{M:[[97,288],[154,276],[205,274],[256,273],[307,274],[358,276],[420,289]],B:[[97,314],[154,305],[205,300],[256,299],[307,300],[358,305],[420,315]],base:[55,340,98,370]},
 old_wood:{M:[[97,286],[154,282],[205,280],[256,279],[307,280],[358,282],[420,286]],B:[[97,315],[154,310],[205,307],[256,306],[307,307],[358,310],[420,315]],base:[55,340,98,378]},
 earth_crossing:{M:[[97,284],[154,283],[205,282],[256,282],[307,282],[358,283],[420,284]],B:[[97,310],[154,308],[205,307],[256,307],[307,307],[358,308],[420,310]],base:[55,342,98,374]}};
export const ping=t=>{const k=((t%2)+2)%2;return k<1?k:2-k};
export const R=([x0,y0,x1,y1])=>rect(x0,y0,x1,y1);
/* bloc à 8 coins : a = dessus [arrière g, arrière d, avant d, avant g], b = dessous ; texture répétée à l'échelle */
function bloc(F,a,b,m,t=1,ech=.8){
  const c=[0,1,2].map(i=>[...a,...b].reduce((s,p)=>s+p[i]/8,0));
  const face=(p,k)=>{const L=(i,j)=>Math.hypot(...p[i].map((x,q)=>x-p[j][q])),nu=Math.max(1,Math.round(L(0,1)/ech)),nv=Math.max(1,Math.round(L(0,3)/ech));
    F.nappe(nu,nv,(u,v)=>p[0].map((x,q)=>mix(mix(x,p[1][q],u),mix(p[3][q],p[2][q],u),v)),(u,v)=>m(ping(u*nu),ping(v*nv)),t*k,c)};
  face([a[0],a[1],a[2],a[3]],1.04);face([a[3],a[2],b[2],b[3]],.96);face([a[1],a[0],b[0],b[1]],.9);face([a[2],a[1],b[1],b[2]],.86);face([a[0],a[3],b[3],b[0]],.86);
}
export const barre=(F,x0,x1,z0,z1,bas0,haut0,bas1,haut1,m,t,ech)=>bloc(F,[[x0,haut0,z0],[x1,haut0,z0],[x1,haut1,z1],[x0,haut1,z1]],[[x0,bas0,z0],[x1,bas0,z0],[x1,bas1,z1],[x0,bas1,z1]],m,t,ech);
export const boite=(F,x,z,y0,y1,w,d,m,t,ech)=>barre(F,x-w/2,x+w/2,z-d/2,z+d/2,y0,y1,y0,y1,m,t,ech);
export function pointe(F,x,z,y,w,h,m,t=1){const s=w/2,P=[[x-s,y,z-s],[x+s,y,z-s],[x+s,y,z+s],[x-s,y,z+s]],S=[x,y+h,z];
  for(let i=0;i<4;i++)F.tri([P[i],P[(i+1)%4],S],[m(.05,.95),m(.95,.95),m(.5,.05)],t*1.04,[x,y,z])}
/* poteau rond à pans */
export function rondin(F,x,z,y0,y1,r,m,dessus,t=1){const n=9;
  F.nappe(n,2,(u,v)=>{const a=u*6.2832;return[x+Math.sin(a)*r,mix(y1,y0,v),z+Math.cos(a)*r]},(u,v)=>m(ping(u*4),v),t,[x,(y0+y1)/2,z]);
  F.nappe(n,3,(u,v)=>{const a=u*6.2832;return[x+Math.sin(a)*r*v,y1+.07*(1-v*v),z+Math.cos(a)*r*v]},(u,v)=>{const a=u*6.2832;return dessus(.5+Math.sin(a)*v*.48,.5+Math.cos(a)*v*.48)},t*1.05,[x,y0,z])}
export const anneau=(F,x,z,y,r,ep,m)=>boudin(F,u=>[x+Math.sin(u*6.2832)*r,y,z+Math.cos(u*6.2832)*r],ep,m,24,6);
const LONG=5.6,LARGE=2.6,ECH=(LONG-.1)/328; /* unités par pixel du dessin de profil */
/* hauteur d'un contour [[x,y],...] à la colonne x */
const courbe=c=>x=>{let i=0;while(i<c.length-2&&x>c[i+1][0])i++;const [x0,y0]=c[i],[x1,y1]=c[i+1];return mix(y0,y1,Math.max(0,Math.min(1,(x-x0)/(x1-x0||1))))};
function pont(F,p,G,c){
  const {platelage,bois,haut=.95,ep=.3}=p,L=LONG,w=LARGE/2,y=()=>haut,N=16,zi=i=>-L/2+L*i/N;
  const deck=quad(platelage),pierre=p.pierre&&R(p.pierre),bw=p.poutre&&R(p.poutre);
  const M=courbe(c.M),B=courbe(c.B),T=c.T&&courbe(c.T),px=z=>256+z/(L/2-.05)*164;
  /* l'arche suit exactement le contour dessiné */
  const dessous=z=>Math.max(0,y(z)-(B(px(z))-M(px(z)))*ECH);
  /* les deux côtés : une tranche découpée dans le dessin de profil (garde-corps, flanc, arche) */
  const cols=[...new Set([...Array.from({length:42},(_,i)=>92+i*8),420,...c.M.map(q=>q[0]),...c.B.map(q=>q[0]),...(c.T||[]).map(q=>q[0])])].filter(x=>x>=92&&x<=420).sort((a,b)=>a-b);
  for(const sx of [-1,1])for(let i=0;i+1<cols.length;i++){
    const [A,Z]=[cols[i],cols[i+1]].map(x=>{const z=-sx*(x-256)/164*(L/2-.05),m=M(x),yt=T?y(z)+(m-T(x))*ECH:y(z)+.02;return{x,z,m,b:B(x),t:T?T(x):m,yt,ym:y(z),yb:dessous(z)}});
    const xo=sx*(w+.17),xi=sx*(w-.07),in0=[0,A.ym-.1,(A.z+Z.z)/2],
      face=(x,h0,h1,p0,p1,t)=>G.quad([[x,A[h0],A.z],[x,Z[h0],Z.z],[x,Z[h1],Z.z],[x,A[h1],A.z]],[[A.x,A[p0]],[Z.x,Z[p0]],[Z.x,Z[p1]],[A.x,A[p1]]],t,[x-sx*(x===xo?.5:-.5),A.ym,A.z]);
    if(T){face(xo,'yt','ym','t','m',1.06);face(xi,'yt','ym','t','m',.9);
      G.quad([[xi,A.yt,A.z],[xi,Z.yt,Z.z],[xo,Z.yt,Z.z],[xo,A.yt,A.z]],[[A.x,A.t+9],[Z.x,Z.t+9],[Z.x,Z.t+2],[A.x,A.t+2]],1.12,in0)}
    face(xo,'ym','yb','m','b',.98);
    G.quad([[sx*(w-.12),A.yb,A.z],[sx*(w-.12),Z.yb,Z.z],[xo,Z.yb,Z.z],[xo,A.yb,A.z]],[[A.x,A.b-9],[Z.x,Z.b-9],[Z.x,Z.b-2],[A.x,A.b-2]],.62,[0,9,(A.z+Z.z)/2]);
  }
  /* le tablier reprend tout le sol dessiné */
  F.nappe(8,N,(u,v)=>[(u-.5)*LARGE,y(mix(-L/2,L/2,v)),mix(-L/2,L/2,v)],(u,v)=>deck(u,v),1.02,[0,-9,0]);
  const flanc=bois?bw:pierre;
  for(let i=0;i<N;i++){const a=zi(i),b=zi(i+1);
    F.quad([[-w,dessous(a),a],[w,dessous(a),a],[w,dessous(b),b],[-w,dessous(b),b]],[flanc(0,0),flanc(1,0),flanc(1,1),flanc(0,1)],.5,[0,9,0])}
  for(const s of [-1,1])F.quad([[-w,y(L/2),s*L/2],[w,y(L/2),s*L/2],[w,dessous(s*L/2),s*L/2],[-w,dessous(s*L/2),s*L/2]],[flanc(0,0),flanc(1,0),flanc(1,1),flanc(0,1)],.86,[0,0,0]);
  /* jambes de force en bois */
  if(bois)for(const sx of [-1,1])for(const s of [-1,1])boudin(F,u=>[sx*(w-.12),mix(.15,y(s*L*.18)-ep,u),s*mix(L*.4,L*.16,u)],.11,(u,v)=>bw(u,v),6,6,.8);
  /* garde-corps ouverts des ponts en bois */
  const xr=w+.06;
  if(p.lisses)for(const sx of [-1,1]){const zs=[-1.2,1.2];
    for(const z of zs)if(p.lisses.pierre)boite(F,sx*xr,z,y(z)-.05,y(z)+.72,.3,.3,pierre,1,.6);
      else rondin(F,sx*xr,z,y(z)-.1,y(z)+.78,.16,R(p.fut),R(p.tete));
    for(const h of p.lisses.h)boudin(F,u=>{const z=mix(-L/2,L/2,u),t=((u*3)%1);return[sx*xr,y(z)+h-(p.lisses.corde?.1*Math.sin(t*3.1416):0),z]},p.lisses.ep,R(p.lisses.tex),42,p.lisses.corde?7:4)}
  /* piliers d'entrée et rochers */
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*xr,z=sz*(L/2-.05),base=y(z),soc=R(c.base);
    if(p.pilier==='pierre'){const m=R(c.pil),top=base+.98;
      boite(G,x,z,base-.45,top,.52,.52,m,1,3);
      boite(G,x,z,top,top+.17,.68,.68,R(c.cap),1.04,3);
      if(p.or){const o=R(p.or);rondin(F,x,z,top+.17,top+.33,.17,o,o);pointe(F,x,z,top+.39,.3,.34,o)}
      else pointe(G,x,z,top+.17,.68,.3,R(c.cap))}
    else{const m=R(p.fut);rondin(F,x,z,.45,base+1.0,.27,m,R(p.tete));
      for(const h of [.14,.26])anneau(F,x,z,base+h,.29,.07,R(p.corde));anneau(F,x,z,base+.78,.29,.06,R(p.corde))}
    /* socle en deux assises de pierres */
    boite(G,x+sx*.08,z+sz*.06,0,base-.42,.82,.82,soc,.98,3);boite(G,x+sx*.2,z+sz*.14,0,(base-.42)*.55,.9,.9,soc,1.06,3)}
}

const PONTS={
  stone_arch:{platelage:[[192,84],[318,84],[338,392],[178,392]],pierre:[140,165,170,215],fut:[110,364,160,412],tete:[118,312,156,330],pilier:'pierre'},
  cobblestone:{platelage:[[184,82],[328,82],[340,384],[170,384]],pierre:[136,170,166,225],fut:[110,348,162,385],tete:[110,292,165,332],pilier:'pierre'},
  castle:{platelage:[[189,112],[317,112],[340,388],[174,388]],pierre:[139,153,178,173],fut:[108,438,170,466],tete:[112,312,162,346],pilier:'pierre'},
  elegant:{platelage:[[182,113],[323,113],[336,430],[172,430]],pierre:[110,300,165,320],fut:[104,300,128,372],tete:[108,300,165,320],or:[126,266,146,284],pilier:'pierre',poutre:[182,230,322,262],lisses:{pierre:1,h:[.2,.68],ep:.11,tex:[108,300,165,320]}},
  wood_rustic:{bois:1,platelage:[[176,86],[326,86],[343,405],[166,405]],poutre:[186,385,322,408],fut:[113,338,153,388],tete:[120,303,152,319],corde:[112,393,160,408],pilier:'bois',lisses:{h:[.62],ep:.11,tex:[135,230,150,290]}},
  old_wood:{bois:1,platelage:[[179,92],[333,92],[343,405],[167,405]],poutre:[186,385,322,408],fut:[114,338,148,376],tete:[122,304,155,322],corde:[112,383,164,402],pilier:'bois',lisses:{h:[.66],ep:.065,corde:1,tex:[112,383,164,402]}},
  earth_crossing:{bois:1,platelage:[[189,72],[317,72],[343,445],[174,445]],poutre:[112,340,148,378],fut:[112,338,150,378],tete:[118,303,150,320],corde:[110,396,160,411],pilier:'bois',lisses:{h:[.58],ep:.1,tex:[134,200,148,250]}},
};
export function explorationBridge3DV1(assetId){
 const name=/(?:^|\.)bridge\.([a-z_]+)_2p5d\.(?:horizontal|vertical|diagonal|oblique)[a-z_]*\.01$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(PONTS,name??'')?name:null;
}
export const explorationBridgePictures3DV1=name=>['vertical','horizontal'].map(view=>`bridges/bridge_${name}_2p5d_${view}_01`);
// The horizontal drawing without its far side: only the pieces used by the model.
function profile(image,{T,M,B,pil,cap,base}){
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
 const g=canvas.getContext('2d'),outline=[...(T??M),...[...B].reverse()];
 g.beginPath();outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
 for(const r of [pil,cap,base])if(r)g.rect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
 g.clip();g.drawImage(image,0,0);return canvas;
}
export const EXPLORATION_BRIDGE_SIZE_3D_V1=Object.freeze({length:LONG,width:LARGE,deck:.95});
// Parts: [{picture, position, uv, tone}], length along z, deck at height .95.
export function buildExplorationBridge3DV1(name,[vertical,horizontal],filled){
 const top=filled(vertical),side=profile(horizontal,COTES[name]),F=new Forme(top),G=new Forme(side);
 pont(F,PONTS[name],G,COTES[name]);
 return [[F,top],[G,side]].filter(([f])=>f.p.length).map(([f,picture])=>({picture,position:f.p,uv:f.u,tone:f.c}));
}
