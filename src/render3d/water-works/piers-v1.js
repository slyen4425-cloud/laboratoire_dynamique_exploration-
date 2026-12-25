// Les sept pontons du lot 20. Nombres relevés sur chaque dessin (grille agrandie K fois).
import {atelier,U,C0} from './planks-v1.js';

/* pieux : [X, Ypied, Ytête, Ycollier, Ycordage] ; au fond (pied caché) : {d:[X, Yplancher, Ytête, Ycordage]} */
const PONTONS={
 ponton_01:{K:2.4,E:.40,c:[295,168],H:280,R:45,
  pieux:[{carre:[128,703,120,440]},[370,795,420,560,null],[790,735,405,490,615],[1085,690,308,425,575],[1370,628,218,365,512],{d:[700,322,215,315]},{d:[1185,238,200]}],
  plancher:[[[[345,522],[790,462],[1085,408],[1370,348],[1195,230],[700,316],[135,425]],[[370,520],[160,428]]]],
  bordure:[[[135,425],[700,316],[1195,230]]],cordes:[[[470,525],[752,462],600],[[848,470],[1058,398],528]],
  jambes:[[0,1],[1,2],[2,3],[3,4],[4,6]],
  potence:{p:0,hook:262},
  props:[['caisse',352,385,140,95,100,{filet:1}],['tonneau',500,366,150,240],['sac',625,372,112,120],['tonneau',1048,242,100,122],['caisse',1130,262,135,100,125,{filet:1,panier:1}]]},
 ponton_02:{K:2.4,E:.45,c:[270,165],H:280,R:45,
  pieux:[[125,697,285,425,600],[398,762,400,515,650],[672,628,null,null,500],[968,778,392,515,655],[1255,668,280,400,null],{d:[345,300,212,262]},{d:[530,215,100,210]}],
  plancher:[[[[125,420],[398,485],[672,372],[700,172],[530,208],[345,298]],[[125,420],[398,485]]],[[[672,372],[968,500],[1255,385],[890,208],[700,172]],[[968,500],[1255,385]]]],
  bordure:[[[125,420],[345,298],[530,208],[700,172],[890,208],[1255,385]]],cordes:[],jambes:[[0,1],[1,2],[2,3],[3,4]],
  props:[['caisse',650,205,100,80,85],['rouleau',625,265,78],['tonneau',790,258,148,95],['sac',915,212,90,85],['caisse',918,315,160,115,82,{ouverte:1,contenu:'poissons'}],
   ['pend',[1020,478],[1212,392],665],['bouee',1210,525,3,27],['bouee',1258,565,3,33]]},
 ponton_03:{K:2.2,E:.40,c:[353,194],H:232,R:38,
  pieux:[[112,662,368,455,585],[382,665,405,462,582],[608,640,368,455,null],[985,640,368,455,null],[1262,668,405,462,570],[1525,666,368,452,null],
   [648,845,625,728,null],[962,845,620,728,null],{d:[375,302,230,292]},{d:[615,300,225,292]},{d:[1012,302,228,292]},{d:[1490,312,235]}],
  plancher:[[[[112,440],[1525,440],[1490,300],[150,300]],[[800,440],[800,300]]]],
  rampe:{g:[[655,440,232],[648,718,130]],d:[[930,440,232],[968,718,130]],n:10},
  bordure:[[[150,300],[1490,300],[1525,440]]],cordes:[[[165,432],[345,432],512],[[425,465],[560,428],497],[[1070,440],[1228,455],520],[[1300,432],[1482,432],520]],
  jambes:[[0,1],[1,2],[3,4],[4,5]],
  potence:{d:[122,322,98],hook:226},
  props:[['tonneau',280,305,122,200],['rouleau',385,330,85],['caisse',1160,335,155,95,105],['caisse',1242,330,135,85,85,{sur:105,filet:1}],['caisse',1362,285,115,80,105],['nasse',1368,362,82,128]]},
 ponton_04:{K:2.4,E:.40,c:[247,175],H:250,R:43,
  pieux:[[122,815,440,590,null],[418,815,525,610,712],[697,820,488,605,null],[968,805,482,598,696],[1148,665,340,462,null],{d:[680,372,285,360]},{d:[945,365,280,352]}],
  plancher:[[[[122,562],[697,568],[968,560],[1092,522],[1135,468],[1118,425],[1052,382],[945,350],[700,345],[232,405],[150,480]],[[600,400],[765,540]]]],
  bordure:[[[150,480],[232,405],[700,345],[945,350],[1052,382],[1118,425],[1135,468],[1092,522],[968,560]]],
  cordes:[[[430,570],[660,572],680],[[745,578],[928,565],655]],jambes:[[0,1],[1,2],[2,3],[3,4]],
  potence:{d:[183,470,108],hook:336},
  props:[['caisse',345,420,165,95,92,{ouverte:1,contenu:'pierres'}],['tonneau',456,405,165,238],['tonneau',594,428,102,325],['rouleau',308,490,95],['sac',463,482,82,95]]},
 ponton_05:{K:2.4,E:.52,c:[320,221],H:300,R:43,
  pieux:[[125,800,345,495,702],[368,905,465,600,800],[675,1005,595,720,897],[858,1045,690,805,null],[1060,962,575,690,850],[1265,870,480,600,755],[1492,760,350,478,null],
   {d:[422,285,232,null]},{d:[728,172,80,165]},{d:[1030,258,165,252]},{d:[1262,345,262,338]}],
  plancher:[[[[125,500],[858,748],[1265,590],[590,258]],[[125,500],[858,748]]],[[[590,258],[1265,590],[1492,500],[728,183]],[[858,748],[1492,500]]]],
  bordure:[[[125,500],[728,183],[1492,500]]],cordes:[[[915,772],[1040,690],818],[[1325,595],[1452,495],628]],
  jambes:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]],
  props:[['caisse',318,405,140,115,112,{filet:1}],['caisse',488,385,100,90,70],['rouleau',450,440,75],['tonneau',570,312,150,135],['tonneau',686,345,115,228],['sac',815,345,135,135],['caisse',792,250,125,95,62],['couronne',512,718,62,[[125,500],[858,748]]]]},
 ponton_06:{K:2.4,E:.52,c:[167,181],H:295,R:42,
  pieux:[[120,813,385,525,700],[406,855,440,558,745],[585,645,290,390,555],[765,495,115,228,null],{d:[287,325,225,285]},{d:[467,200,75,195]}],
  plancher:[[[[120,515],[406,562],[765,212],[660,172],[467,198]],[[120,515],[406,562]]]],
  bordure:[[[120,515],[287,325],[467,198]],[[406,562],[765,212]]],cordes:[[[455,510],[555,390],560],[[640,368],[750,228],380]],
  jambes:[[0,1],[1,2],[2,3],[0,4]],
  props:[['caisse',545,232,110,90,62,{ouverte:1,contenu:'pierres'}],['caisse',612,192,88,80,85]]},
 ponton_07:{K:2.4,E:.50,c:[193,220],H:400,R:36,
  pieux:[{carre:[117,945,590,835,655]},{carre:[425,1040,665,930,760]},{carre:[628,915,440,500,795]},{carre:[890,795,295,440]},[808,680,null,null,600],
   [272,862,385,null,null],{d:[440,372,225]},{d:[585,335,228]}],
  plancher:[[[[335,432],[612,505],[885,420],[752,325],[520,338]],[[335,432],[612,505]]]],
  escalier:{g:[[105,848,112],[335,432,400]],d:[[400,945,112],[612,505,400]],n:7},
  rampes:[[0,5],[5,6],[1,2],[6,7],[2,3]],balustres:[2,3],
  potence:{d:[692,340,92],hook:578},jambes:[[2,3],[3,4]],cordes:[],bordure:[],
  props:[['caisse',642,372,135,85,72],['tonneau',772,358,135,215]]}
};

function socle(A,s,THREE){
  const {W,px,hs,V}=A,H=s.H,h=hs(H),yH=h*U,R=px(s.R);
  const yaw=(a,b)=>{const p=W(a[0],a[1],h),q=W(b[0],b[1],h);return Math.atan2(-(q.z-p.z),q.x-p.x)};
  const pl=s.plancher[0][0],base=yaw(pl[0],pl[1]);
  const pieux=s.pieux.map(d=>{
    let p,top,col=null,cord=null,o={ry:base};
    if(d.d){const [X,Yd,Yt,Yc]=d.d;p=W(X,Yd,h);p.y=0;top=(h+hs(Yd-Yt))*U;if(Yc!=null)cord=(h+hs(Yd-Yc))*U-.04;o.mousse=true;col=yH-.09}
    else{const c=Array.isArray(d)?d:d.carre,[X,Yf,Yt,Yc,Yw]=c;p=W(X,Yf,0);p.y=0;o.carre=!Array.isArray(d);top=Yt!=null?hs(Yf-Yt)*U:yH-.05;
      if(Yc!=null)col=hs(Yf-Yc)*U;if(Yw!=null)cord=hs(Yf-Yw)*U-.04;if(Yt==null)o.tete=false}
    return{p,top,col,cord,o}});
  pieux.forEach((q,i)=>{if(s.potence&&s.potence.p===i)q.top=yH+.05;
    A.pilotis(q.p,s.pieux[i].carre?R*.86:R,q.top,{...q.o,collier:q.col,corde:q.cord,hm:yH*.34})});
  for(const [P,dir] of s.plancher){const a=W(dir[0][0],dir[0][1],h),b=W(dir[1][0],dir[1][1],h);A.platelage(P.map(q=>W(q[0],q[1],h)),b.sub(a),yH)}
  for(const L of s.bordure||[])A.bordure(L.map(q=>W(q[0],q[1],h)),yH+.022);
  for(const [a,b] of s.jambes||[])A.contrefiches(pieux[a].p,pieux[b].p,yH);
  for(const [a,b,bas] of s.cordes||[]){const p=W(a[0],a[1],h),q=W(b[0],b[1],h),fl=hs(bas-(a[1]+b[1])/2)*U;p.y-=.03;q.y-=.03;p.z+=.04;q.z+=.04;A.guirlande(p,q,fl,.027)}
  if(s.rampe){const {g,d,n}=s.rampe,L=g.map(q=>W(q[0],q[1],hs(q[2]))),Rr=d.map(q=>W(q[0],q[1],hs(q[2])));
    for(let i=0;i<n;i++){const t=(i+.5)/n,a=L[0].clone().lerp(L[1],t),b=Rr[0].clone().lerp(Rr[1],t),lg=L[0].distanceTo(L[1])/n;A.poutre(C0.pont[(i*3)%5],a,b,.045,lg-.012,.006)}
    for(const S of [L,Rr]){A.poutre(C0.bois2,S[0].clone().add(V(0,-.09,0)),S[1].clone().add(V(0,-.09,0)),.12,.08);A.bordure(S,(S[0].y+S[1].y)/2+.03)}}
  if(s.escalier){const {g,d,n}=s.escalier,L=g.map(q=>W(q[0],q[1],hs(q[2]))),Rr=d.map(q=>W(q[0],q[1],hs(q[2])));
    const run=Math.hypot(L[1].x-L[0].x,L[1].z-L[0].z)/n,monte=(L[1].y-L[0].y)/n,av=L[1].clone().sub(L[0]);av.y=0;av.normalize();
    for(let i=0;i<n;i++){const t=i/n,a=L[0].clone().lerp(L[1],t),b=Rr[0].clone().lerp(Rr[1],t),m=av.clone().multiplyScalar(run*.5);
      A.poutre(C0.pont[(i*2)%5],a.clone().add(m),b.clone().add(m),.055,run*1.18,.008);
      const k=av.clone().multiplyScalar(run*.1).add(V(0,-monte*.5,0));A.poutre(C0.bois2,a.clone().add(k),b.clone().add(k),monte*.8,.03,.005)}
    for(const S of [L,Rr]){const x=S===L?.0:.0;A.poutre(C0.bois,S[0].clone().add(V(x,-.13,0)),S[1].clone().add(V(x,-.11,0)),.17,.06)}}
  for(const [a,b] of s.rampes||[]){const P=pieux[a],Q=pieux[b];A.poutre(C0.pont[2],V(P.p.x,P.top-.11,P.p.z),V(Q.p.x,Q.top-.11,Q.p.z),.075,.07);
    const m=P.p.clone().lerp(Q.p,.5);A.poutre(C0.bois,V(m.x,(P.top+Q.top)/2-.5,m.z),V(m.x,(P.top+Q.top)/2-.11,m.z),.06,.06)}
  if(s.balustres){const P=pieux[s.balustres[0]],Q=pieux[s.balustres[1]];for(let i=1;i<6;i++){const m=P.p.clone().lerp(Q.p,i/6),top=P.top+(Q.top-P.top)*i/6-.13;A.poutre(C0.bois,V(m.x,yH-.02,m.z),V(m.x,top,m.z),.055,.055)}}
  if(s.potence){const o=s.potence;let p,top;
    if(o.p!=null){const c=s.pieux[o.p].carre;p=pieux[o.p].p;top=hs(c[1]-c[2])*U}else{const [X,Yd,Yt]=o.d;p=W(X,Yd,h);p.y=0;top=(h+hs(Yd-Yt))*U;A.pilotis(p,R*.95,yH,{ry:base,hm:yH*.34})}
    A.potence(p,px(30),yH,top,V(((o.hook-40)/s.K-s.c[0])*U,0,p.z+.03))}
  for(const q of s.props){const [type]=q;
    if(type==='tonneau'){const [,X,Y,w,Yt]=q,p=W(X,Y,h);A.tonneau(p,px(w/2),hs(Y-Yt)*U)}
    else if(type==='caisse'){const [,X,Y,w,d,hh,o={}]=q,p=W(X,Y,h);if(o.sur)p.y+=hs(o.sur)*U;const ww=px(w),dd=px(d),he=hs(hh)*U,P=A.caisse(p,ww,he,dd,base,o);
      if(o.filet)A.filetCaisse(P,ww,he,dd);
      if(o.panier){const c=P(ww*.18,he+.02,0);A.cyl(0x8a5a2e,c.clone().add(V(0,.03,0)),px(42),px(34),.07,14);for(let i=0;i<14;i++)A.boule([0xb5702e,0x9a5a22,0xc98a3e][i%3],c.clone().add(V((A.r()-.5)*px(60),.08+A.r()*.04,(A.r()-.5)*px(60))),px(10),px(10),px(10),.004,7)}}
    else if(type==='sac'){const [,X,Y,w,hh]=q;A.sac(W(X,Y,h),px(w/2),hs(hh)*U)}
    else if(type==='rouleau'){const [,X,Y,w]=q;A.rouleau(W(X,Y,h),px(w)*.95)}
    else if(type==='nasse'){const [,X,Y,w,hh]=q;A.nasse(W(X,Y,h),px(w),hs(hh)*U)}
    else if(type==='couronne'){const [,X,Y,w,[a,b]]=q,p=W(a[0],a[1],h),e=W(b[0],b[1],h),x=((X-40)/s.K-s.c[0])*U,t=(x-p.x)/(e.x-p.x),z=p.z+(e.z-p.z)*t,ry=yaw(a,b);
      const nz=Math.cos(ry),nx=Math.sin(ry),zz=z+.1*nz,y=((zz/U)*Math.sin(s.E)+s.c[1]-(Y-30)/s.K)/Math.cos(s.E)*U,c=V(x+.1*nx,y,zz);A.couronne(c,px(w),ry);
      A.corde([V(c.x,c.y+px(w),c.z),V(c.x-nx*.05,yH+.01,c.z-nz*.05)],.018)}
    else if(type==='pend'){const [,a,b,bas]=q,p=W(a[0],a[1],h),e=W(b[0],b[1],h),fl=hs(bas-(a[1]+b[1])/2)*U;p.z+=.05;e.z+=.05;
      A.corde([p,p.clone().lerp(e,.5).add(V(0,-.06,.03)),e],.02);
      A.filet((u,t)=>p.clone().lerp(e,u).add(V(0,-.02-fl*Math.pow(Math.sin(Math.PI*(.06+.88*u)),.7)*t,.04*Math.sin(Math.PI*u)*Math.sin(Math.PI*t))),9,6,.006)}
    else if(type==='bouee'){const [,X,Y,i,w]=q,p=pieux[4].p,z=p.z+R+px(w),y=((z/U)*Math.sin(s.E)+s.c[1]-(Y-30)/s.K)/Math.cos(s.E)*U,c=V(((X-40)/s.K-s.c[0])*U,y,z);
      A.bouee(c,px(w));A.corde([V(c.x,y+px(w)*1.9,z),V(p.x+R*.6,yH+.05,p.z+R*.9)],.012)}}
  return{pieux,h,yH,base}}

export function buildLot(THREE,k,tex){const s=PONTONS[k],A=atelier(THREE,s,tex,k);socle(A,s,THREE);const g=A.fin();return g}
