// Water plants, validated by the author on 2026-12-25 (lot 19 of the 3D
// workshop): every leaf, stem and petal is a real surface that follows the
// drawing. Water lilies lie flat, with lotus flowers in volume.
import {T,useThree,painted,random} from './exploration-3d-japan-workshop-v1.js';
const SE=Math.sin(.6),CE=Math.cos(.6),U=1/200;
// Flat ones: [width, height, flowers [width, height, x, y]] of the drawing.
const FLAT={'09':[373,191,[[96,53,148,77],[101,65,267,124],[27,29,188,115],[0,0,97,112],[0,0,189,121]]],10:[357,168,[]],11:[377,173,[]]};
const LEAVES={'05':'eau_feuille_arum','06':'eau_feuille_epis','07':'eau_feuille_populage','09':'eau_nenuphars'};
/* dessin : [largeur, décalage de la planche, agrandissement, ligne d'eau] */
const P={
 '01':[371,0,2.10,665],'02':[308,800,2.4,765],'03':[356,0,2.19,700],'04':[346,800,2.25,705],
 '05':[372,0,2.10,545],'06':[353,800,2.21,575],'07':[295,0,2.4,495],'08':[403,800,1.94,530],
 12:[379,800,2.06,715],13:[365,0,2.14,640],14:[507,800,1.54,412]};

// Second and third tufts, turned behind the drawn one: [turn, size, z].
const RARE={'08':[[0,1,0]],12:[[0,1,0],[2.6,.7,-.12]],13:[[0,1,0],[2.6,.7,-.12]],14:[[0,1,0],[.45,.7,-.16]]};
function standing(k){
  const [W,off,K,base]=P[k],V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),v0=(base-20)/K;
  let g=[...`vegetation_${k}`].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);const r=()=>(g=(g*1664525+1013904223)>>>0)/4294967296,entre=(a,b)=>a+(b-a)*r();
  const pt=(X,Y,z=0)=>{const u=(X-off)/K,v=(Y-20)/K,h=Math.max(0,(v0+z*SE-v)/CE);return V((u-W/2)*U,h*U,z*U)};
  const px=n=>n/K*U,coul=c=>new T.Color().setStyle(c);
  const lots={fibre:[[],[],[],[]],img:[[],[],[],[]],uni:[[],[],[],[]]};
  const sommet=(L,p,c,u=0,v=0)=>{L[0].push(p.x,p.y,p.z);L[1].push(c.r,c.g,c.b);L[2].push(u,v);return L[0].length/3-1};
  const grille=(lot,n,m,f)=>{const L=lots[lot],o=L[0].length/3;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const s=f(i/n,j/m);sommet(L,s[0],s[1],s[2],s[3])}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*(m+1)+j,b=a+m+1;L[3].push(a,a+1,b,a+1,b+1,b)}};
  const vue=V(0,SE,CE);
  const courbe=p=>new T.CatmullRomCurve3(p,false,'centripetal');
  const cote=ta=>{const s=V().crossVectors(ta,vue);if(s.lengthSq()<1e-4)s.set(1,0,0);return s.normalize()};
  /* feuille étroite, pliée au milieu */
  function lame(p,l,c1,c2,o={}){const c=courbe(p),A=coul(c1),B=coul(c2),tour=o.tour??entre(-.5,.5);
    grille('fibre',o.n||12,2,(t,s)=>{const q=c.getPoint(t),ta=c.getTangent(t),S=cote(ta).applyAxisAngle(ta,tour+(o.vrille||0)*t*6.28),
        N=V().crossVectors(S,ta).normalize(),w=px(l)*(o.bout?Math.sin(Math.PI*(.12+.86*t))**.6:(1-t**2.4)*.9+.1),d=(s-.5)*2;
      return[q.addScaledVector(S,d*w/2).addScaledVector(N,(Math.abs(d)-.5)*w*.34),A.clone().lerp(B,t).multiplyScalar(d<0?.86:1.06),s,t]})}
  function tige(p,l,c1,c2=c1){const c=courbe(p),A=coul(c1),B=coul(c2),n=Math.max(6,p.length*3);
    grille('uni',n,l>10?6:4,(t,s)=>{const q=c.getPoint(t),ta=c.getTangent(t),X=cote(ta),Y=V().crossVectors(X,ta),a=s*6.2832,R=px(l)/2*(1-.45*t);
      return[q.addScaledVector(X,Math.cos(a)*R).addScaledVector(Y,Math.sin(a)*R),A.clone().lerp(B,t).multiplyScalar(.8+.3*Math.max(0,-Math.cos(a)))]})}
  /* grande feuille : ta feuille découpée dans le dessin, bombée et creusée */
  function large(b,t,l,o={}){const axe=t.clone().sub(b),S=cote(axe.clone().normalize()),N=V().crossVectors(S,axe).normalize();if(N.y<0)N.negate();
    const blanc=new T.Color(o.ton||1,o.ton||1,o.ton||1);
    grille('img',9,6,(q,s)=>{const d=(s-.5)*2,w=px(l)*Math.max(.02,Math.sin(Math.PI*Math.min(1,.1+q*.9))**.62)*(1-.18*q);
      const p=b.clone().addScaledVector(axe,q).addScaledVector(S,d*w/2).addScaledVector(N,(d*d*.24-.06)*w+Math.sin(q*3.14)*px(l)*.12+Math.sin(q*9+d*5)*px(l)*.015);
      return[p,blanc.clone().multiplyScalar(d<0?.9:1),s,q]})}
  /* feuille ronde de populage : disque entaillé, en coupe */
  function ronde(c,l,inc,az){const q=new T.Quaternion().setFromEuler(new T.Euler(inc,az,0,'YXZ')),blanc=new T.Color(1,1,1);
    grille('img',4,20,(t,s)=>{const a=.22+s*5.84,R=px(l)/2*t*(1+.05*Math.sin(a*11)*t);
      const p=V(Math.sin(a)*R,t*t*px(l)*.1,Math.cos(a)*R).applyQuaternion(q).add(c);return[p,blanc,.5+Math.sin(a)*t*.48,.5-Math.cos(a)*t*.48]})}
  /* pétale : petite surface creusée, dégradée de la base à la pointe */
  function petale(c,dir,haut,L,l,c1,c2,o={}){const A=coul(c1),B=coul(c2),S=V().crossVectors(dir,haut).normalize();
    grille('fibre',L>px(30)?6:3,L>px(30)?4:2,(t,s)=>{const d=(s-.5)*2,w=l*Math.max(.04,Math.sin(Math.PI*(.08+t*.9))**.7);
      const p=c.clone().addScaledVector(dir,L*t).addScaledVector(haut,(o.monte||0)*t*L-(o.tombe||0)*t*t*L+d*d*w*.32).addScaledVector(S,d*w/2+Math.sin(t*14+d*3)*l*(o.frise||0));
      return[p,A.clone().lerp(B,Math.min(1,t*1.5)),s,t]})}
  /* fleur ouverte : couronne de pétales + cœur */
  function fleur(c,R,n,c1,c2,coeur,o={}){const axe=(o.axe||V(0,1,.35)).clone().normalize(),X=V().crossVectors(axe,V(0,0,1)).normalize(),Z=V().crossVectors(X,axe),ph=r()*6;
    for(let i=0;i<n;i++){const a=ph+i/n*6.2832,dir=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z,Math.sin(a));petale(c,dir,axe,R,R*(o.l||.9),c1,c2,{monte:o.monte??.35,tombe:o.tombe||0})}
    boule(c.clone().addScaledVector(axe,R*.14),R*.24,coeur,.7)}
  function boule(c,R,col,ap=1,ry=1){const A=coul(col),fin=R>px(12);grille('uni',fin?6:2,fin?8:4,(t,s)=>{const a=s*6.2832,b=(t-.5)*3.1416;
      const n=V(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a));return[c.clone().add(V(n.x*R,n.y*R*ry*ap,n.z*R)),A.clone().multiplyScalar(.72+.36*Math.max(0,n.y*.8+n.z*.4))]})}

  const touffe=(n,rx,rz)=>Array.from({length:n},()=>V(entre(-rx,rx)*U,0,entre(-rz,rz)*U));
  /* brins de remplissage tout autour du pied */
  function brins(n,rayon,h1,h2,l,c1,c2,courbure=.5){for(let i=0;i<n;i++){const a=r()*6.2832,q=Math.sqrt(r()),b=V(Math.cos(a)*q*rayon*U,0,Math.sin(a)*q*rayon*.7*U),
        h=entre(h1,h2)*U,d=V(Math.cos(a),0,Math.sin(a)*.8).multiplyScalar(h*entre(.1,courbure));
      lame([b,b.clone().addScaledVector(d,.22).setY(h*.5),b.clone().addScaledVector(d,.6).setY(h*.88),b.clone().add(d).setY(h*entre(.72,1))],l*entre(.7,1.2),c1,c2,{n:6})}}
  /* feuilles retombantes relevées sur le dessin */
  const feuilles=(list,l,c1,c2,piedX)=>{for(const f of list){const z=entre(-24,30),p=f.map(([X,Y],i)=>pt(X,Y,z*(i+1)/f.length));
      const b=pt(piedX+(f[0][0]-piedX)*.35,(base-4),z*.2);lame([b,...p],l,c1,c2)}};

  const pied=V();
  if(k==='01'){
    feuilles([[[210,400],[120,320],[30,300]],[[190,420],[95,325],[40,390]],[[200,470],[110,400],[32,510]],[[230,420],[200,370],[130,375],[82,520]],
      [[300,430],[270,380],[200,370],[115,470]],[[250,330],[220,240],[162,165]],[[360,330],[380,190],[390,100]],[[410,430],[500,200],[662,138]],
      [[440,420],[560,200],[690,175],[752,230]],[[450,450],[570,300],[640,290],[697,405]],[[430,520],[550,400],[640,400],[715,455]],
      [[450,560],[560,500],[660,465],[755,580]],[[300,520],[350,372],[405,375],[445,520]],[[360,540],[470,440],[520,520]],[[300,330],[285,200],[300,130]],[[380,360],[420,280],[545,190]]],
      32,'#63761f','#bcc052',370);
    brins(60,62,60,165,15,'#4c5516','#93a038',.45);brins(26,70,25,60,8,'#8a6b2c','#c9ab5a',.9);
    for(const [X,Y,X2,Y2,l,z] of [[128,210,162,300,34,10],[210,130,255,235,38,-6],[312,75,343,196,40,4],[292,205,310,303,32,26],[445,98,422,230,42,12],[560,72,515,180,40,-10]]){
      const a=pt(X,Y,z),b=pt(X2,Y2,z),axe=a.clone().sub(b),len=axe.length(),R=px(l)/2,n=axe.clone().normalize(),A=coul('#8a4a1c');
      const X1=cote(n),Y1=V().crossVectors(X1,n);
      grille('uni',10,10,(t,s)=>{const an=s*6.2832,q=R*Math.min(1,Math.sin(Math.PI*(.04+t*.92))*1.9),d=X1.clone().multiplyScalar(Math.cos(an)).addScaledVector(Y1,Math.sin(an));
        return[b.clone().addScaledVector(n,len*t).addScaledVector(d,q),A.clone().multiplyScalar(.62+.55*Math.max(0,-d.x*.6+d.z*.5+d.y*.3)+.34*r()*r())]});
      tige([a,a.clone().addScaledVector(n,px(34))],6,'#9a6a2a');tige([pt(370+(X2-370)*.5,base-8,z*.3),pt((370+3*X2)/4,(base+2*Y2)/3,z*.7),b],7,'#6f6a22','#a07c30')}
  }
  if(k==='02'){
    const tetes=[[955,250],[1000,235],[1045,150],[1070,200],[1125,150],[1190,200],[1225,90],[1275,65],[1260,135],[1310,190],[1375,155],[1350,190],[1320,315],[1372,335],[1432,295],[1500,325],[915,365],[870,420],[1148,250],[1462,480]];
    for(const [X,Y] of tetes){const z=entre(-28,28),f=pt(X,Y,z),b=pt(1160+(X-1160)*.14+entre(-10,10),base-6,z*.2),m=b.clone().lerp(f,.55);m.x=b.x+(f.x-b.x)*.4;
      tige([b,m,f],4.6,'#5f7326','#8a9a3a');
      for(let i=0;i<16;i++)boule(f.clone().add(V(entre(-1,1),entre(-1,1.2),entre(-1,1)).multiplyScalar(px(22))),px(entre(5,7.5)),i%3?'#9a6a2c':'#b98a44')}
    brins(120,55,90,190,5.5,'#4a5c1c','#8fa044',.35);brins(36,62,25,65,5,'#9a7a30','#d2b462',.9);
    feuilles([[[1090,520],[960,420],[840,505]],[[1200,520],[1330,450],[1420,468]],[[1130,560],[1060,500],[980,540]]],9,'#5c6e22','#b9a24e',1160);
  }
  if(k==='03'){
    for(const [f,pn] of [[[[282,690],[262,450],[232,300]],[[232,300],[190,215],[110,190]]],[[[390,690],[372,420],[350,235]],[[350,235],[290,110],[165,92]]],
        [[[392,690],[385,400],[385,270]],[[385,270],[420,110],[535,65]]],[[[480,690],[505,420],[525,338]],[[525,338],[610,200],[745,180]]]]){
      const z=entre(-16,20),c=courbe(pn.map(p=>pt(p[0],p[1],z)));tige(f.map((p,i)=>pt(p[0],p[1],z*i/2)),7,'#8a7a30','#b89a58');tige(c.getPoints(6),4,'#b89a58','#d9bd82');
      for(let i=0;i<120;i++){const t=r()**.85,q=c.getPoint(t),ta=c.getTangent(t),d=V(entre(-1,1),entre(-1.1,.35),entre(-1,1)).normalize().multiplyScalar(.7).addScaledVector(ta,.8).normalize(),
          L=px(entre(30,62))*(1-.45*t),m=q.clone().addScaledVector(d,L*.55);
        lame([q,m,q.clone().addScaledVector(d,L).add(V(0,-L*.28,0))],7,i%3?'#b98e50':'#d8b676','#f1ddaa',{n:2})}}
    feuilles([[[240,420],[130,330],[30,410]],[[230,470],[120,390],[60,385]],[[260,520],[160,480],[90,550]],[[260,600],[190,590],[130,600]],[[360,440],[310,370],[200,450]],
      [[390,440],[420,365],[480,500]],[[440,420],[500,230],[625,145]],[[450,480],[600,340],[750,355]],[[480,520],[620,430],[742,495]],[[500,560],[600,520],[690,560]],[[300,380],[255,260],[240,215]],[[420,380],[455,260],[462,215]]],23,'#5c7222','#bab952',385);
    brins(60,60,60,170,12,'#4d5a18','#9aa23c',.45);brins(30,70,25,60,6,'#8d7030','#ccb061',.9);
  }
  if(k==='04'){
    feuilles([[[980,540],[900,440],[830,430]],[[1000,480],[950,420],[870,405]],[[1040,600],[960,520],[885,585]],[[1100,520],[1020,420],[1012,385]],
      [[1110,420],[1085,250],[1070,145]],[[1180,420],[1210,230],[1298,170]],[[1260,450],[1330,300],[1485,202]],[[1300,520],[1430,400],[1555,355]],
      [[1300,570],[1400,490],[1500,560]],[[1150,520],[1210,450],[1310,430]],[[1140,480],[1150,300],[1190,210]],[[1280,420],[1330,260],[1395,230]]],24,'#54782a','#aec24c',1150);
    brins(62,55,55,150,12,'#47601f','#94a63c',.4);brins(20,65,20,55,7,'#8a7a2e','#c3b25a',.8);
    for(const [X,Y,s,z] of [[1125,120,1,6],[1005,285,.86,22],[1272,295,.88,18]]){const c=pt(X,Y,z),R=px(100)*s;
      tige([pt(1150+(X-1150)*.25,base-8,z*.3),pt((1150+2*X)/3,(base+Y*2)/3,z*.7),c.clone().add(V(0,-R*.45,0))],7.5,'#5a7a28','#8aa23a');
      petale(c.clone().add(V(0,-R*.62,0)),V(0,1,0),V(0,0,1),R*.65,R*.34,'#5d7a2a','#8a9a40');
      for(let i=0;i<3;i++){const a=i*2.094+.02,d=V(Math.sin(a),0,Math.cos(a));
        petale(c,d,V(0,1,0),R*1.08,R*1.02,'#d9b02c','#6f4aa8',{monte:.3,tombe:.95,frise:.04});
        petale(c.clone().addScaledVector(d,R*.06),d.clone().multiplyScalar(.95),V(0,1,0),R*.4,R*.14,'#ffd83a','#e8b020',{monte:.45,tombe:.9});
        const b=a+1.047,e=V(Math.sin(b),0,Math.cos(b));petale(c,e.multiplyScalar(.34),V(0,1,0),R*1.12,R*.66,'#e6dcf0','#7d58b8',{monte:2.3,tombe:.5,frise:.05})}}
    const b=pt(1362,128,0);tige([pt(1290,base-8),pt(1345,330),b.clone().add(V(0,-px(70),0))],7,'#5a7a28','#8aa23a');
    boule(b,px(19),'#6a46a0',2.6);for(let i=0;i<3;i++){const a=i*2.094;petale(b.clone().add(V(0,-px(75),0)),V(Math.sin(a)*.22,1,Math.cos(a)*.22).normalize(),V(Math.sin(a),0,Math.cos(a)),px(95),px(26),'#8a8a34','#b0a048')}
  }
  if(k==='05'||k==='06'){
    const arum=k==='05';
    const L=arum?[[215,400,28,430,135,4],[300,280,178,150,110,-25],[400,215,475,48,120,-35],[420,300,712,235,110,-2],[455,330,750,415,115,16],[360,365,275,430,85,34],[290,470,150,520,70,18],[440,460,500,435,60,36],[330,340,215,215,95,-30]]
      :[[985,390,828,420,95,6],[1055,320,942,262,70,12],[1085,235,940,150,100,-18],[1325,270,1445,120,110,-14],[1400,265,1550,320,115,0],[1345,385,1508,470,100,22],[1300,370,1180,300,100,30],[1165,430,1220,385,75,38],[1080,440,960,515,70,16],[1200,300,1190,185,100,-34]];
    for(const [x1,y1,x2,y2,l,z] of L){const b=pt(x1,y1,z*.5),t=pt(x2,y2,z),m=pt(arum?330:1160,base-8,z*.2);large(b,t,l*.9*(372/W),{ton:z<-20?.86:1});
      tige([m.clone().add(V((b.x-m.x)*.3,0,0)),m.clone().lerp(b,.6),b],9,'#6a5a26','#8aa02e')}
    brins(48,48,30,arum?80:105,9,arum?'#5a3a22':'#55661f','#8a9a32',.35);brins(22,62,10,35,6,'#7a5226','#b49a50',1);
    if(arum)for(const [X,Y,z] of [[385,265,26],[478,190,8]]){const c=pt(X,Y+30,z),R=px(112),axe=V(0,1,.12).normalize();
      tige([pt(330+(X-330)*.3,base-10,z*.3),pt((330+2*X)/3,(base+Y*2)/3,z*.8),c.clone().add(V(0,-R*.3,0))],9,'#5a7a24','#94ac34');
      /* la spathe : un cornet blanc ouvert vers l'avant, qui finit en pointe derrière */
      grille('fibre',10,20,(t,s)=>{const a=-3.1416+s*6.2832,dos=(1+Math.cos(a-3.1416))/2,H=R*(.55+.85*dos**2.2),R2=R*(.07+.34*Math.sin(t*1.75)**.9+.1*t**4);
        const p=c.clone().add(V(Math.sin(a)*R2,t*H-R*.3,Math.cos(a)*R2*.8+t*t*R*.14*(1-dos)-t**6*R*.1*dos));return[p,coul('#f6f3e6').multiplyScalar(t<.22?.72:.92+.08*dos),s,t]});
      tige([c.clone().add(V(0,-R*.2,0)),c.clone().add(V(0,R*.62,R*.04))],15,'#e9a81c','#f4cf35');boule(c.clone().add(V(0,R*.62,R*.04)),px(4.5),'#f4cf35',2)}
    else for(const [X,Y,X2,Y2,z] of [[1125,85,1140,330,22],[1262,62,1250,265,-4]]){const a=pt(X,Y,z),b=pt(X2,Y2,z);tige([pt(1180,base-8,z*.3),pt(X2,Y2+120,z*.8),b,a],9,'#6a7a26','#a8a83c');
      for(let i=0;i<22;i++){const t=i/22,c=b.clone().lerp(a,t),an=i*2.4,R=px(19)*(1-.4*t),d=V(Math.sin(an),.18,Math.cos(an));
        fleur(c.clone().addScaledVector(d,px(19)*(1-.5*t)),R,5,'#e8e2c0','#fdfcf2','#e6b41e',{axe:d,l:.85})}
      boule(a,px(7),'#d9b93a',1.8)}
  }
  if(k==='07'){
    for(const [X,Y,l,z] of [[90,320,135,4],[200,240,130,-18],[95,430,140,14],[215,455,120,34],[360,400,200,44],[510,450,110,30],[610,390,150,12],[610,320,115,-14],[500,310,140,6],[360,280,125,20],[470,235,140,-26],[460,160,120,-38],[215,370,95,30],[300,190,110,-34],[180,290,90,20]]){
      const c=pt(X,Y,z);ronde(c,l*.95,entre(.05,.45),entre(-.5,.5)+(X-350)/500);tige([pt(350+(X-350)*.3,base-8,z*.3),pt(350+(X-350)*.6,(Y+base)/2,z*.7),c],7,'#4f5c1a','#7a8a2a')}
    brins(50,45,20,75,7,'#4a5416','#7d8c2a',.5);
    for(const [X,Y,R,z] of [[190,150,46,6],[298,195,49,26],[390,205,50,32],[252,315,57,48],[580,182,47,14],[420,70,46,-6],[330,95,36,-14]]){const c=pt(X,Y,z);
      tige([pt(350+(X-350)*.3,base-10,z*.2),pt(350+(X-350)*.7,(Y*2+base)/3,z*.7),c],6,'#6a7a22','#a0a830');fleur(c,px(R),5,'#e8960c','#ffd61e','#d9a012',{axe:V((X-350)/600,.75,.62),l:1.05,monte:.4})}
    for(const [X,Y,z] of [[288,135,10],[620,243,20]]){const c=pt(X,Y,z);tige([pt(350+(X-350)*.5,base-20,z*.3),c],5,'#6a7a22','#a0a830');boule(c,px(13),'#e3b514')}
  }
  if(k==='08'){
    const branches=[[[1190,530],[1150,440],[1090,370],[1050,290]],[[1205,520],[1190,420],[1215,330],[1180,230],[1100,160]],[[1215,515],[1250,420],[1290,330],[1270,230],[1215,120]],[[1230,520],[1290,440],[1345,375],[1430,300],[1470,250]],
      [[1195,480],[1180,380],[1090,300],[970,240]],[[1260,430],[1300,300],[1370,190],[1440,160]],[[1150,440],[1060,330],[950,330]],[[1290,400],[1400,330],[1500,300]]];
    const feuille=(p,d)=>{const L=px(entre(40,58));lame([p,p.clone().addScaledVector(d,L*.5),p.clone().addScaledVector(d,L).add(V(0,-L*.3,0))],entre(9,13),r()<.5?'#74862a':'#94a636',r()<.4?'#e4de7c':'#bcc652',{n:3,bout:true})};
    const rameau=(q,sens)=>{const d=V(sens.x+entre(-.35,.35),0,sens.z+entre(-.35,.35)).normalize(),L=px(entre(90,200)),B=Math.max(px(20),q.y-L*entre(.6,1.1));
      const p=[q,q.clone().addScaledVector(d,L*.3).add(V(0,px(18),0)),q.clone().addScaledVector(d,L*.55).setY((q.y+B)/2),q.clone().addScaledVector(d,L*.62).setY(B)];tige(p,3.5,'#6a5424','#8a8a30');
      const c=courbe(p);for(let i=0;i<17;i++){const t=(i+r())/17,s=c.getPoint(t),ta=c.getTangent(t);feuille(s,ta.multiplyScalar(.5).add(V(entre(-.7,.7),entre(-.9,.1),entre(-.7,.7))).normalize())}};
    branches.forEach((b,n)=>{const z=[0,-15,20,10,-40,-30,34,30][n],p=b.map((q,i)=>pt(q[0],q[1],z*i/(b.length-1)));tige(p,n<4?26:17,'#5a3c20','#8a6a36');
      const c=courbe(p);for(let i=0;i<9;i++){const t=.45+.55*(i+r()*.6)/9,q=c.getPoint(t),a=r()*6.2832;rameau(q,V(Math.cos(a)+q.x*1.6,0,Math.sin(a)*.8+q.z).normalize())}});
    brins(30,28,20,55,6,'#5a5a18','#9a9a34',.6);
  }
  if(k==='12'||k==='14'){
    const A=k==='12';
    const F=A?[[[1205,640],[1075,400],[1060,270],[945,190],[962,112]],[[1210,620],[1140,430],[1140,290],[1090,190],[1012,140]],[[1220,610],[1195,470],[1140,420],[1010,338],[882,392]],
        [[1190,640],[1100,520],[945,478],[860,525],[825,605]],[[1200,660],[1090,570],[1000,585],[935,655]],[[1225,610],[1225,420],[1160,250],[1138,130]],[[1240,600],[1280,380],[1230,230],[1145,140]],
        [[1245,560],[1275,330],[1350,190],[1300,75],[1215,48]],[[1215,570],[1215,500],[1290,370],[1215,300],[1150,225]],[[1275,600],[1325,420],[1420,290],[1412,215],[1478,132]],
        [[1270,620],[1310,450],[1420,380],[1500,300],[1552,258]],[[1260,640],[1330,580],[1415,540],[1398,475]],[[1215,620],[1130,500],[1060,430],[970,310]]]
      :[[[905,405],[845,300],[850,200],[910,150]],[[910,405],[870,300],[920,190],[1000,160],[1040,98]],[[915,405],[890,280],[960,210],[1040,150],[1100,80],[1180,75],[1262,45]],
        [[920,405],[930,270],[1010,230],[1080,190],[1130,110],[1205,100]],[[930,405],[950,290],[1060,250],[1170,190],[1260,130],[1340,95],[1470,122]],
        [[930,405],[990,300],[1090,280],[1180,210],[1290,185],[1360,150],[1435,155]],[[935,405],[1000,330],[1110,300],[1210,250],[1300,255],[1420,195],[1558,220]],
        [[935,405],[1010,360],[1120,345],[1180,310],[1280,330],[1352,280]],[[925,405],[975,380],[1070,360],[1160,355],[1230,322]],[[905,405],[860,340],[825,250],[830,190]]];
    F.forEach((f,i)=>{const z=entre(-30,30),c=courbe(f.map((q,j)=>pt(q[0],q[1],z*j/(f.length-1)))),n=28,ph=r()*6,amp=px(A?9:15),onde=A?2.2:3.2;
      const p=Array.from({length:n+1},(_,j)=>{const t=j/n,q=c.getPoint(t),S=cote(c.getTangent(t));return q.addScaledVector(S,Math.sin(t*onde*6.28+ph)*amp*Math.min(1,t*2))});
      lame(p,A?52:34,i%3?'#66741a':'#808a22',i%2?'#cfca40':'#b4b83a',{n:40,vrille:(i%2?.16:-.13),tour:entre(-.3,.3)})});
    if(A)brins(12,26,25,90,9,'#4c5214','#8a8a26',.5);else brins(10,18,20,60,8,'#4c5214','#8a8a26',.5);
  }
  if(k==='13'){
    const F=[[[300,635],[252,540],[185,400],[140,330],[70,235]],[[305,635],[232,480],[188,385],[186,290],[212,200],[240,75]],[[310,635],[330,520],[348,380],[345,210]],
      [[320,635],[368,540],[420,420],[462,300],[520,200],[610,105]],[[325,635],[420,545],[500,465],[580,370],[660,280],[745,210]],[[300,635],[225,560],[140,545],[50,490]],
      [[305,640],[250,500],[260,420],[295,345]],[[215,385],[180,240],[140,140]],[[430,400],[455,250],[458,145]]];
    const touffeA=(q,ta,R,col)=>{const X=cote(ta),Y=V().crossVectors(X,ta),ph=r()*6;
      for(let i=0;i<7;i++){const a=ph+i*.898,d=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a)).addScaledVector(ta,entre(.25,.8)).normalize(),f=q.clone().addScaledVector(d,R);
        lame([q,q.clone().lerp(f,.5),f],3.4,'#66761c',col,{n:2});
        for(const t of [.55])for(const s of [-1,1]){const o=q.clone().lerp(f,t),e=V().crossVectors(d,ta).normalize().multiplyScalar(s*.6).add(d).normalize();
          lame([o,o.clone().addScaledVector(e,R*.36)],2.4,'#8a9c2a',col,{n:1})}}};
    F.forEach((f,i)=>{for(let k2=0;k2<1;k2++){const z=k2?entre(-60,60):entre(-20,20),s=k2?.82:1;
        const p=f.map((q,j)=>pt(f[0][0]+(q[0]-f[0][0])*s,f[0][1]+(q[1]-f[0][1])*s,z*j/(f.length-1))),c=courbe(p),n=Math.max(4,Math.round(c.getLength()/px(42)));
        tige(p,7,'#9a7a1a','#a8962c');for(let j=1;j<=n;j++){const t=j/n;touffeA(c.getPoint(t),c.getTangent(t),px(62-28*t*t),t>.9?'#c4705e':'#bccb46')}}});
  }

  return {lots,rare:RARE[k]??[[0,1,0],[2.25,.74,-.05],[4.15,.68,-.02]]};
}
/* lotus en volume pour les nénuphars en fleurs */
function lotus(lot,R,bouton,[ox,oy,oz]){
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const petale=(a,incl,L,l,c1,c2,creux)=>{const d=V(Math.sin(a),0,Math.cos(a)),S=V(d.z,0,-d.x),A=new T.Color().setStyle(c1),B=new T.Color().setStyle(c2),o=lot[0].length/3;
    for(let i=0;i<=8;i++){const t=i/8,w=l*Math.max(.02,Math.sin(Math.PI*(.12+t*.86))**.8)*(1-.25*t),el=incl+creux*t*t,q=d.clone().multiplyScalar(Math.cos(el)*L*t).add(V(0,Math.sin(el)*L*t,0));
      for(let j=0;j<=4;j++){const s=j/2-1,p=q.clone().addScaledVector(S,s*w/2).add(V(0,s*s*w*.3,0));lot[0].push(p.x+ox,p.y+oy,p.z+oz);lot[2].push(0,0);
        const c=A.clone().lerp(B,Math.min(1,t*1.25)).multiplyScalar((.9+.12*Math.abs(s))*(j===2?1.08:1)*(.93+.07*Math.cos(a-.6)));lot[1].push(c.r,c.g,c.b)}
      if(i)for(let j=0;j<4;j++){const e=o+(i-1)*5+j,f=o+i*5+j;lot[3].push(e,e+1,f,e+1,f+1,f)}}};
  if(bouton){for(let i=0;i<6;i++)petale(i*1.047,1.0,R*2.2,R*.95,'#f6d3da','#d8567e',.7);for(let i=0;i<4;i++)petale(i*1.57+.5,.75,R*1.9,R*.8,'#5e7a26','#a8b04a',.75);return}
  for(const [n,incl,L,dec] of [[11,.12,1,0],[10,.42,.9,.3],[9,.72,.76,.1],[7,1.12,.5,.45]])for(let i=0;i<n;i++)petale(i/n*6.2832+dec,incl,R*L,R*.42*(L*.5+.5),'#fbe2e6','#e8739a',.32);
  /* étamines */
  for(let i=0;i<46;i++){const a=i*2.4,q=R*.3*Math.sqrt(i/46),c=new T.Color(0xf2b71c),b=lot[0].length/3;
    for(const [x,y] of [[-.05,.33],[.05,.33],[0,.67]]){lot[0].push(ox+Math.cos(a)*q*(1+y)+Math.cos(a+1.57)*R*x,oy+R*y,oz+Math.sin(a)*q*(1+y)+Math.sin(a+1.57)*R*x);lot[1].push(c.r,c.g,c.b);lot[2].push(0,0)}
    lot[3].push(b,b+1,b+2)}
}

const fibres=()=>painted('fibres',64,256,x=>{const r=random(19);x.fillStyle='#fafafa';x.fillRect(0,0,64,256);
  for(let i=0;i<22;i++){x.fillStyle=`rgba(${i%2?'255,255,255':'70,70,70'},${.1+.2*r()})`;x.fillRect(r()*64,r()*90,1+r()*2.5,100+r()*170)}
  x.fillStyle='#ffffff';x.fillRect(30,0,3,256);x.fillStyle='rgba(60,60,40,.5)';x.fillRect(0,0,4,256);x.fillRect(60,0,4,256)});
// Triangles with their baked light, once per tuft.
function lit(kind,[position,colour,uv,index],tufts){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setIndex(index);g.computeVertexNormals();
 const n=g.attributes.normal,out={position:[],uv:[],tone:[]},bright=kind==='fibre'?1.2:1,warm=kind==='img'?.9:1;
 const light=colour.map((v,i)=>{const j=i/3|0,d=Math.abs(n.getX(j)*-.44+n.getY(j)*.782+n.getZ(j)*.44);
  return v*(kind==='img'?.74+.3*d:kind==='uni'?1:.76+.34*d)*bright*(i%3===1?1:warm);});
 for(const [turn,size,z] of tufts){const c=Math.cos(turn)*size,s=Math.sin(turn)*size;
  for(const i of index){const x=position[i*3],w=position[i*3+2];
   out.position.push(x*c+w*s,position[i*3+1]*size,w*c-x*s+z);out.uv.push(uv[i*2],uv[i*2+1]);out.tone.push(light[i*3],light[i*3+1],light[i*3+2]);}}
 return out;
}
export const EXPLORATION_WATER_PLANTS_3D_V1=Object.freeze([...Object.keys(P),...Object.keys(FLAT)].sort());
export function explorationWaterPlant3DV1(assetId){
 const name=/(?:^|\.)02_vegetation_aquatique\.vegetation_(\d\d)$/.exec(String(assetId??''))?.[1];
 return EXPLORATION_WATER_PLANTS_3D_V1.includes(name)?{name,turn:0,flat:!!FLAT[name],drawn:(FLAT[name]??P[name])[0]*U}:null;
}
export const explorationWaterPlantPictures3DV1=name=>LEAVES[name]?[LEAVES[name]]:[];
// drawing: the picture of the map, enough for the leaves without flowers.
export function buildExplorationWaterPlant3DV1(name,[picture],_filled,THREE,drawing){
 useThree(THREE);
 if(FLAT[name]){
  const [w,h,flowers]=FLAT[name],W=w*U/2,H=h*U/SE,petals=[[],[],[],[]],y=.06;
  for(const [fw,fh,u,v] of flowers){const bud=fw<40;
   lotus(petals,(fw?fw*(bud?.36:.56):13)*U,bud,[(u-w/2)*U,fw?(bud?fh*U*.5:.09):.08,(v-h)*U/SE-(bud?0:fh*U*.25)]);}
  const corners=[[-W,-H,0,1],[-W,0,0,0],[W,0,1,0],[-W,-H,0,1],[W,0,1,0],[W,-H,1,1]];
  const pads={position:corners.flatMap(([x,z])=>[x,y,z]),uv:corners.flatMap(c=>c.slice(2)),tone:new Array(18).fill(1),picture:picture??drawing,soft:true};
  return flowers.length?[pads,{...lit('uni',petals,[[0,1,0]]),soft:true}]:[pads];
 }
 const {lots,rare}=standing(name);
 return Object.entries(lots).filter(([,lot])=>lot[0].length).map(([kind,lot])=>({...lit(kind,lot,rare),picture:kind==='fibre'?fibres():kind==='img'?picture:null,soft:true,bends:true}));
}
