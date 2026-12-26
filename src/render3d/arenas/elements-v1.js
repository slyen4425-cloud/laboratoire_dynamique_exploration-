// Elemental arenas, validated by the author on 2026-12-26 (lot 21 of the 3D
// workshop). One recipe per arena.
// Kept as the workshop wrote it: 1 unit is 100 points of the drawing, and the
// pictures come from the drawing of each arena.
import {kit} from './kit-v1.js';
const E=.42;
export const LOT={
 arene_feu:{nom:'Arène du feu',E,tex:['bloc','mur','bord','roc','sol','porte','lave','ban']},
 arene_eau:{nom:'Arène de l\'eau',E,tex:['mur','bord','roc','sol','porte','eau','bassin','ecorce','ban','dome','or','feuille1']},
 arene_glace:{nom:'Arène de glace',E,tex:['bloc','mur','bord','roc','sol','porte','glace','neige','ban']},
 arene_nature:{nom:'Arène de la nature',E,tex:['mur','bord','roc','sol','porte','ecorce','ban','feuille1','feuille2']},
 arene_terre:{nom:'Arène de la terre',E,tex:['mur','bord','roc','sol','porte','ban','or','herbe','bloc']},
 arene_air:{nom:'Arène de l\'air',E,tex:['bloc','plume','mur','bord','roc','sol','porte','mousse','ban','dome','or','eau','aile','feuille1']},
 arene_foudre:{nom:'Arène de la foudre',E,tex:['bloc','mur','bord','roc','sol','porte','ban','or','bobine']},
 arene_lumiere:{nom:'Arène de la lumière',E,tex:['bloc','mur','bord','roc','sol','porte','ban','or','feuille1','cypres']},
 arene_arcane:{nom:'Arène des arcanes',E,tex:['bloc','mur','bord','roc','sol','porte','ban','ban2','dome','or']}};
/* les buissons verts viennent du dessin de la nature, partagés */
for(const k of ['arene_eau','arene_lumiere','arene_air'])LOT[k].tex=[...new Set(LOT[k].tex)];

const F={};
F.arene_feu=K=>{const {D,V,P,r,socle,courbe,boite,cylindre,rocher,ruban,arche,banniere,escalier,pied,feu,halo,tore,cone}=K,R=1.3,H=.95;
  socle(R,H,{porte:0,niches:[-70,-115,70,120],piliers:[-45,-92,95,150,-150]});
  /* la lave qui sort sous la porte et dans les niches */
  ruban([V(0,.62,R+.06),V(0,.3,R+.1),V(0,.04,R+.3),V(.02,.02,R+.75)],t=>.46+t*.6,'lave');
  for(const a of [-70,120]){const c=P(a*D,R+.14);ruban([V(c.x,.45,c.z),V(c.x*1.05,.03,c.z*1.05),V(c.x*1.3,.02,c.z*1.3)],.4,'lave')}
  escalier(36*D,H,R,.5);
  /* volcan au fond, coulées qui descendent */
  rocher(-.25,1.15,-1.15,1.15,1.6,.75,{ir:.5,det:2});rocher(-.3,2.3,-1.2,.55,.95,.5,{ir:.45});rocher(-1.15,.95,-.6,.6,1.15,.6);rocher(.65,.9,-1.2,.6,1.1,.55);rocher(-1.35,.45,.15,.42,.7,.45);
  cone(-.3,2.78,-1.2,.5,.68,'lave',{n:9,ru:3,t:1.05});K.halo(-.3,3.35,-1.2,.9,0xff6010,.6);
  ruban([V(-.3,3.05,-.88),V(-.18,2.55,-.62),V(-.34,2.0,-.45),V(-.2,1.55,-.4),V(-.28,1.0,-.62)],t=>.28+t*.34,'lave',{seg:30});
  ruban([V(-.16,2.4,-.64),V(.22,2.05,-.52),V(.3,1.6,-.5),V(.5,1.2,-.62)],.22,'lave');
  ruban([V(-.45,2.55,-.7),V(-.8,2.0,-.45),V(-.9,1.4,-.3),V(-1.1,1.0,-.1),V(-1.2,.5,.25)],.22,'lave',{cote:V(.6,0,.6)});
  ruban([V(-1.0,H+.02,.35),V(-1.3,H+.02,.55),V(-1.45,.5,.7),V(-1.6,.02,.85)],.2,'lave',{cote:V(.5,0,.8)});
  /* muraille et linteau à gauche, devant la roche */
  courbe(180*D,300*D,R-.05,H,.42,.2);courbe(180*D,300*D,R-.03,H+.42,.09,.28,'bord');
  for(const a of [210,246,285]){const c=P(a*D,R-.05);boite(c.x,H,c.z,.2,.78,.24,a*D);boite(c.x,H+.78,c.z,.28,.1,.32,a*D,'bord')}
  courbe(246*D,285*D,R-.05,H+.72,.12,.22,'bord');
  for(const a of [222,262])arche(a*D+Math.PI,-(R-.2),H,.34,.42,'porte',{t:.9});
  /* deux cheminées-tours à droite */
  for(const [a,h] of [[140,1.6],[102,1.15]]){const c=P(a*D,R-.02);
    boite(c.x,H,c.z,.42,h*.38,.42,a*D);boite(c.x,H+h*.38,c.z,.5,.08,.5,a*D,'bord');
    cylindre(c.x,H+h*.38,c.z,.17,.14,h*.55,'mur');cylindre(c.x,H+h*.93,c.z,.21,.21,.14,'bord');tore(c.x,H+h*1.07,c.z,.17,.035,'bord');feu(c.x,H+h*1.07,c.z,.36);
    arche(a*D,R+.2,H+.06,.18,.26,'porte',{t:.9})}
  courbe(62*D,100*D,R-.04,H,.26,.18);courbe(62*D,100*D,R-.04,H+.26,.07,.24,'bord');
  banniere(56*D,R+.3,.22,.46,1.02);banniere(20*D,.001,H+.12,.38,.82,'ban',{cx:-.92,cz:-.38});
  for(const a of [-30,-10,10,55,180,215,300]){const c=P(a*D,R*.98);halo(c.x,.12,c.z+.05,.34,0xff6a10,.4)}
  pied(R+.25,-160,200,{sauf:[[-12,16],[28,50]],s:.19});};

F.arene_eau=K=>{const {D,V,P,r,boite,courbe,cylindre,dome,arche,banniere,rocher,ruban,disque,buisson,cone,tube,socle,plan,arbre,echelle,pose,halo,T}=K;
  /* grand bassin du sol et bassin surélevé à droite */
  const nappe=(x,y,z,R,n)=>{const g=new T.CircleGeometry(R,64);echelle(g,n,n);g.rotateX(-Math.PI/2).translate(x,y,z);return pose(g,'bassin',{plat:1.04,sansOmbre:true})};
  nappe(0,.02,0,1.95,3.4);
  const bord=(x,y,z,l)=>{for(let i=-2;i<=2;i++)halo(x+i*l*.22,y+(i%2?.02:0),z+(i%2?.03:0),l*.32,0xdff6ff,.6)};
  const cx=.42,cz=.42,R=.98,H=.62;
  socle(R,H,{cx,cz,niches:[-35,0,35,75,120],piliers:[-55,-17,17,55,95,150]});
  disque(R-.1,H+.015,'sol',{cx,cz});
  courbe(-180*D,180*D,R,H,.12,.14,'bord',{cx,cz,t:1.15});
  for(const a of [-62,20,95]){const c=P(a*D,R+.02,0,cx,cz);boite(c.x,H,c.z,.15,.26,.15,a*D);cone(c.x,H+.26,c.z,.11,.2,'dome',{n:8})}
  /* falaise et cascades à gauche */
  const rocs=[];const rocher_=(...v)=>rocs.push(K.rocher(...v));
  rocher_(-.85,.45,-.1,.62,.7,.62,{t:1.05});rocher_(-.95,1.0,-.6,.6,.85,.55);rocher_(-.35,.7,-.75,.6,.95,.55);rocher_(-1.35,.25,.35,.42,.45,.4);rocher_(1.25,.3,-.45,.45,.55,.4);
  const chute=(x,y0,z0,y1,z1,l)=>ruban([V(x,y0,z0-.22),V(x,y0+.01,z0),V(x,(y0+y1)/2,(z0+z1)/2+.06),V(x,y1,z1),V(x,y1,z1+.14)],l,'eau',{vit:.6,ru:1});
  chute(-.82,1.82,-.22,1.05,.02,.36);chute(-.42,1.82,-.28,1.05,-.08,.2);chute(-1.02,1.06,.4,.04,.62,.34);chute(-.6,1.06,.42,.04,.66,.26);chute(1.28,.62,.62,.03,.86,.3);
  nappe(-.82,1.06,.14,.42,1);
  bord(-.82,1.06,.02,.36);bord(-.42,1.06,-.08,.22);bord(-1.02,.08,.66,.34);bord(-.6,.08,.7,.26);bord(1.28,.07,.9,.3);
  /* rotonde à coupole */
  const X=-.62,Z=-.6,Y=1.82;
  cylindre(X,Y-.14,Z,.68,.66,.16,'bord',{n:20});cylindre(X,Y,Z,.3,.3,.72,'eau',{plat:.8});
  for(let i=0;i<8;i++){const a=i/8*6.283+.39,c=P(a,.52,0,X,Z);cylindre(c.x,Y,c.z,.055,.05,.56,'mur',{n:8,t:1.12});cylindre(c.x,Y,c.z,.085,.08,.07,'bord',{n:8});cylindre(c.x,Y+.52,c.z,.075,.085,.07,'or',{n:8});
    const q=P(a+.39,.49,0,X,Z),pts=[];for(let j=0;j<=8;j++){const b=j/8*Math.PI,v=P(a+.06+j/8*.66,.52,Y+.52+Math.sin(b)*.16,X,Z);pts.push(v)}tube(pts,.035,'bord',{t:1.15})}
  cylindre(X,Y+.68,Z,.58,.6,.14,'mur',{n:24,t:1.15});cylindre(X,Y+.82,Z,.65,.65,.06,'or',{n:24});
  for(let i=0;i<8;i++){const c=P(i/8*6.283,.6,0,X,Z);boite(c.x,Y+.84,c.z,.09,.14,.09,i/8*6.283);cone(c.x,Y+.98,c.z,.06,.14,'or',{n:6})}
  dome(X,Y+.87,Z,.54,.56);
  /* arches à l'arrière du bassin */
  const arc=(x0,x1,y,z,h)=>{for(const x of [x0,x1]){boite(x,y,z,.14,h,.16);boite(x,y+h,z,.2,.07,.22,0,'or')}
    const pts=[];for(let j=0;j<=10;j++){const b=j/10*Math.PI;pts.push(V((x0+x1)/2-Math.cos(b)*(x1-x0)/2,y+h+Math.sin(b)*.26,z))}tube(pts,.08,'bord',{n:6})};
  arc(.05,.75,H,-.5,.3);arc(.75,1.3,H,-.3,.72);cone(1.3,H+.8,-.3,.16,.32,'dome',{n:8});
  plan('porte',.6,.5,.4,H,-.54);
  banniere(2*D,R+.15,.05,.34,.66,'ban',{cx,cz,or:'or'});
  /* de vrais petits arbres, enracinés sur la roche */
  for(const [x,z,s] of [[-1.34,-.4,.42],[-1.12,-.82,.34],[.16,-.82,.4],[.95,-.55,.36],[1.45,-.28,.46],[1.55,.42,.3],[-1.55,.3,.36],[-1.32,.12,.26],[-1.12,.78,.26]])arbre(x,z,s,{sur:rocs});
  for(const [x,y,z,s] of [[-.62,1.12,.28,.17],[-1.2,.62,.5,.2],[-.3,.55,.55,.16]])buisson(x,y,z,s);
  for(const [x,z] of [[-1.55,.75],[-.9,.95],[-.15,1.25],[1.35,1.15],[1.65,.5]])rocher(x,.05,z,.16,.12,.16,{e:.7});};

F.arene_glace=K=>{const {D,V,P,r,socle,courbe,boite,cylindre,cone,rocher,cristal,arche,banniere,escalier,plan,halo}=K,R=1.3,H=.95;
  const bleu={couleurs:[0xffffff,0xbfe4ff,0x6fa8e8],nom:'glace'};
  const C=(x,y,z,h,l,rz=0,rx=0)=>cristal(x,y,z,h,l,rz,rx,bleu);
  const neige=(x,y,z,sx,sz)=>rocher(x,y,z,sx,.07,sz,{nom:'neige',ir:.3,t:1.04,det:1});
  socle(R,H,{niches:[-60,0],piliers:[-92,-30,75,130,-140],nom:'roc'});
  courbe(-180*D,180*D,R+.06,H+.02,.05,.3,'neige',{pas:.3});
  /* stalactites sous la margelle */
  for(let a=-175;a<180;a+=9){if(a>24&&a<50)continue;const c=P(a*D,R+.17);const l=.16+r()*.38;cristal(c.x,H-.03,c.z,l,.035+r()*.025,Math.PI,0,bleu)}
  escalier(36*D,H,R,.52,'bord',{limon:'mur'});
  /* grands pics au fond */
  C(-.05,H,-1.35,2.6,.36,.16);C(.45,H-.2,-1.3,1.85,.28,-.14);C(-.6,H-.2,-1.25,2.0,.28,.24);C(.95,H-.2,-.95,1.55,.22,-.28);C(-1.1,H-.2,-.85,1.55,.24,.34);C(-1.35,.3,-.25,1.3,.2,.4);C(1.4,.25,-.35,1.3,.2,-.42);C(.2,H,-1.6,1.9,.28,-.05,-.2);C(-.9,H,-1.45,1.3,.2,.3,-.2);
  rocher(0,.9,-1.25,1.0,.95,.6,{det:2});
  /* portail et tourelles */
  for(const s of [-1,1]){boite(s*.46,H,-.62,.22,1.0,.28,0,'mur',{t:1.12});boite(s*.46,H+1.0,-.62,.3,.09,.36,0,'bord');cone(s*.46,H+1.09,-.62,.13,.3,'glace',{n:6});
    boite(s*.86,H,-.5,.42,.52,.34,-s*.25);boite(s*.86,H+.52,-.5,.5,.09,.42,-s*.25,'bord');neige(s*.86,H+.64,-.5,.3,.25);arche(-s*.25,.001,H+.06,.2,.34,'porte',{cx:s*.86,cz:-.31})}
  plan('porte',.8,1.15,0,H,-.66,0,{t:1.1});
  for(const s of [-1,1]){const l=boite(0,0,0,.66,.15,.26,0,'bord',{t:1.1});l.position.set(s*.23,H+1.19,-.62);l.rotation.z=-s*.68;
    const n=boite(0,0,0,.66,.06,.3,0,'neige',{plat:1.02});n.position.set(s*.25,H+1.28,-.62);n.rotation.z=-s*.68}
  halo(0,H+.3,-.5,.5,0x60d0ff,.9);
  for(const a of [-75,75,-38,55]){const c=P(a*D,R-.04);boite(c.x,H,c.z,.16,.3,.16,a*D);neige(c.x,H+.33,c.z,.13,.13);cone(c.x,H+.36,c.z,.08,.22,'glace',{n:6})}
  banniere(-14*D,R+.24,.12,.46,1.0);
  /* cristaux et neige au pied */
  for(let a=-170;a<185;a+=14){if(a>16&&a<58)continue;const c=P((a+r()*6)*D,R+.3+r()*.14),h=.28+r()*.45;C(c.x,0,c.z,h,h*.17,(r()-.5)*.5,(r()-.5)*.5);
    if(r()<.7)neige(c.x*1.04,.04,c.z*1.04,.2,.18)}
  for(const a of [-100,-135,100,125]){const c=P(a*D,R+.18);C(c.x,.1,c.z,1.0,.14,c.x<0?.2:-.2)}
  for(const [x,y,z] of [[-.9,H+.05,.75],[1.05,H+.05,-.1],[-1.2,H+.05,0],[.3,H+.05,-.95]])neige(x,y,z,.24,.2);};

F.arene_nature=K=>{const {D,V,P,r,socle,courbe,boite,tube,rocher,buisson,banniere,escalier,plan,pied,halo}=K,R=1.28,H=.82;
  socle(R,H,{niches:[-20,-62],piliers:[60,110],marge:'bord'});
  escalier(36*D,H,R,.5,'mur',{limon:'bord'});
  const br=(pts,a,b)=>tube(pts.map(p=>V(...p)),a,'ecorce',{n:8,fin:b/a,seg:18,rv:2,ru:undefined});
  /* tronc creux au fond, fait de grosses racines tordues */
  br([[-1.05,.0,-.35],[-.8,.9,-.8],[-.62,1.6,-.92],[-.75,2.25,-.9]],.34,.2);br([[.55,.0,-1.15],[.3,.9,-1.05],[.22,1.6,-.95],[.55,2.3,-.95]],.3,.17);
  br([[-.6,.3,-1.2],[-.25,1.2,-1.15],[-.3,1.9,-1.05],[0,2.45,-1]],.3,.18);br([[-.95,.6,-.7],[-.4,1.75,-.8],[.15,1.9,-.82],[.5,1.6,-.95]],.17,.12);
  br([[-1.35,.0,.1],[-1.05,.7,-.35],[-1.0,1.4,-.7],[-.45,1.85,-.85]],.19,.1);
  br([[-.7,2.05,-.9],[-1.25,2.4,-.75],[-1.6,2.45,-.5]],.14,.06);br([[.3,2.0,-.95],[.95,2.25,-.75],[1.4,2.3,-.45],[1.55,2.15,-.2]],.14,.05);br([[0,2.3,-1],[.15,2.8,-.9],[.35,3.0,-.8]],.16,.08);br([[-.6,2.2,-.9],[-.75,2.75,-.85]],.14,.07);
  plan('porte',.72,.95,-.28,H-.02,-.88);
  /* grosses racines qui enlacent le socle */
  for(const [a,d,y] of [[-100,.55,1.25],[-72,.75,1.0],[-45,.8,.9],[-8,.62,.7],[14,.4,.5],[-135,.6,1.3],[105,.45,1.0],[150,.55,1.2]]){
    const p0=P(a*D,R-.02,y),p1=P((a+7)*D,R+.2,y*.6),p2=P((a-4)*D,R+d*.55,.14),p3=P((a+9)*D,R+d,.02);br([p0.toArray(),p1.toArray(),p2.toArray(),p3.toArray()],.14,.035)}
  br([P(-95*D,R+.1,.45).toArray(),P(-55*D,R+.19,.62).toArray(),P(-20*D,R+.17,.3).toArray(),P(10*D,R+.2,.5).toArray()],.09,.05);
  /* barrière de bois */
  for(let a=58;a<=130;a+=18){const c=P(a*D,R-.04);boite(c.x,H,c.z,.09,.34,.09,a*D,'bord')}
  for(const y of [.14,.28])br([58,82,106,130].map(a=>P(a*D,R-.04,H+y).toArray()),.028,.028);
  banniere(352*D,.001,H+.55,.34,.72,'ban',{cx:-.78,cz:-.52});banniere(8*D,.001,H+.72,.28,.6,'ban',{cx:.95,cz:-.55});
  /* la couronne de feuilles */
  const F2=['feuille1','feuille2'];
  for(const [x,y,z,s] of [[-1.5,2.55,-.55,.8],[-.95,2.9,-.8,.95],[-.3,3.2,-.9,1.0],[.45,3.15,-.85,.95],[1.05,2.75,-.7,.9],[1.55,2.35,-.35,.72],[-.55,2.65,-.55,.8],[.35,2.6,-.55,.75],[-1.2,2.3,-.5,.55],[.1,3.45,-.9,.7],[-.2,2.85,-1.35,.95],[.7,2.7,-1.25,.8],[-1.0,2.6,-1.25,.8]])buisson(x,y,z,s*.8,F2,{n:16});
  for(let a=-160;a<190;a+=17){if(a>24&&a<48)continue;const c=P(a*D,R+.3+r()*.3);buisson(c.x,.1,c.z,.26+r()*.18,F2,{n:6})}
  for(const [x,y,z] of [[-1.2,.95,.25],[1.1,.92,-.4],[-.6,1.75,-.7],[.55,1.35,-.8],[-.95,1.3,-.45]])buisson(x,y,z,.24,F2,{n:6});
  halo(0,H+.04,0,.5,0xe0ff80,.5);pied(R+.3,-150,190,{sauf:[[-50,50]],s:.13,pas:24});};

F.arene_terre=K=>{const {D,V,P,r,boite,courbe,cylindre,disque,arche,banniere,feu,buisson,plan,escalier,T,pose,triplan}=K;
  /* colonne de roche : huit pans à peine irréguliers, sommet plat plus clair et herbu */
  const colonne=(x,z,y0,h,rx,rz,o={})=>{const n_=Math.max(1,Math.round(h/.62));let y=y0;
    for(let k=0;k<n_;k++){const hh=h/n_*(1+(k<n_-1?.16*Math.sin(x*9+k*4+z):0)),haut=k===n_-1?y0+h-y:hh,f=1-k*.055;
      let g=new T.CylinderGeometry(.86,1,1,5+((k+Math.round(x*7))&1),1);g=g.toNonIndexed();const p=g.attributes.position;
      for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),n=Math.sin(Math.round(a*53)*12.9+Math.round(b*53)*78.2+Math.round(c*53)*37.7+x*7+z*3+k*5)*43758.5,q=1+(n-Math.floor(n)-.5)*.48;
        p.setXYZ(i,a*q*rx*f,(b+.5)*haut+((n-Math.floor(n))-.5)*.09*(b>0?1:.3),c*q*rz*f)}
      g.rotateY((o.ry??x*3+z)+k*.5).translate(x+Math.sin(k*7+x)*.05,y,z+Math.cos(k*5+z)*.05);triplan(g,1.25);const m=pose(g,'roc',{t:(o.t??1.02)*(1+.07*Math.sin(k*3+x*5))});
      const N=m.geometry.attributes.normal,C=m.geometry.attributes.color,P_=m.geometry.attributes.position;
      for(let i=0;i<N.count;i++){const dessus=N.getY(i)>.75,pied=P_.getY(i)<y+haut*.3;const l=dessus?1.3:pied?.72:1.06;C.setXYZ(i,C.getX(i)*l,C.getY(i)*l,C.getZ(i)*(dessus?1.14:l))}
      y+=haut}
    if(o.herbe)buisson(x,y0+h+.04,z,Math.max(rx,rz)*1.15,['herbe'],{n:9})};
  const caillou=(x,z,s)=>colonne(x,z,0,s*1.1,s,s*.85,{ry:x*5});
  const relief=m=>{const N=m.geometry.attributes.normal,C=m.geometry.attributes.color;for(let i=0;i<N.count;i++){const l=N.getY(i)>.8?1.2:N.getZ(i)>.8?1:.76;C.setXYZ(i,C.getX(i)*l,C.getY(i)*l,C.getZ(i)*l)}return m};
  const merlon=(x,y,z,s,o)=>relief(boite(x,y,z,s,.17,s,0,'bloc',{...o,plein:true}));
  const bloc=(x,y,z,w,h,d,o={})=>{relief(boite(x,y,z,w,h,d,0,'mur',o));relief(boite(x,y+h,z,w+.08,.09,d+.08,0,'bord',{t:1.06}))};
  const creneaux=(x0,x1,y,z,s=.17)=>{for(let x=x0;x<=x1+.01;x+=(x1-x0)/Math.max(1,Math.round((x1-x0)/(s*1.75))))merlon(x,y,z,s,{t:1.08})};
  const cotes=(x,y,z0,z1,s=.17)=>{for(let z=z0;z<=z1;z+=s*1.75)merlon(x,y,z,s,{t:1.04})};
  /* la montagne derrière : des colonnes serrées, de plus en plus hautes vers le fond */
  colonne(.95,-1.15,0,3.35,.55,.5,{herbe:1});colonne(.5,-1.4,0,3.0,.48,.42);colonne(1.42,-.82,0,2.55,.36,.4,{herbe:1});colonne(1.5,-.28,0,1.75,.34,.38,{herbe:1});
  colonne(.02,-1.55,0,2.35,.55,.4);colonne(-.55,-1.48,0,1.95,.5,.4,{herbe:1});colonne(-1.05,-1.2,0,1.5,.42,.42);colonne(1.25,.3,0,1.05,.3,.34,{herbe:1});
  colonne(1.55,.72,0,.55,.24,.26);colonne(-1.45,.42,0,.85,.3,.34,{herbe:1});colonne(-1.52,-.3,0,1.25,.32,.36);colonne(-1.3,-.78,0,1.3,.36,.38,{herbe:1});
  colonne(.55,-1.0,1.6,1.2,.3,.3);colonne(1.12,-.72,1.4,1.55,.26,.28,{herbe:1});
  /* premier niveau : porte dorée et terrasse */
  bloc(0,0,.1,2.5,.86,1.5);
  creneaux(-1.18,-.42,.95,.8);creneaux(.62,1.18,.95,.8);cotes(-1.2,.95,-.5,.62);cotes(1.2,.95,-.5,.62);
  disque(.78,.962,'sol',{cz:.14,cx:.05});
  plan('porte',.56,.72,.02,.0,.865);
  for(const s of [-1,1]){boite(.02+s*.34,0,.9,.13,.62,.14,0,'or');boite(.02+s*.34,.62,.9,.19,.08,.2,0,'or')}
  boite(.02,.7,.9,.86,.14,.14,0,'or');creneaux(-.3,.34,.95,.88,.14);
  escalier(0,.34,.88,.55,'bord',{cx:.02,prof:.16});
  for(const s of [-1,1]){bloc(.02+s*.62,0,1.25,.28,.36,.28);cylindre(.02+s*.62,.45,1.25,.1,.15,.11,'bord');feu(.02+s*.62,.56,1.25,.3)}
  bloc(1.2,0,.9,.34,.62,.34);cylindre(1.2,.71,.9,.12,.18,.12,'bord');feu(1.2,.83,.9,.38);
  for(const x of [-.85,.85])plan('porte',.24,.38,x,.34,.862,0,{t:.85});
  /* deuxième niveau */
  bloc(-.28,.95,-.5,1.85,.7,.75);creneaux(-1.12,.56,1.74,-.18);cotes(-1.15,1.74,-.8,-.3);
  for(const x of [-.95,-.62,-.29,.04,.37])plan('porte',.24,.46,x,1.0,-.12,0,{t:.95});
  for(const x of [-1.12,-.79,-.46,-.13,.2,.53])relief(boite(x,.95,-.1,.09,.6,.11,0,'bloc',{plein:true}));
  /* troisième niveau : le donjon */
  bloc(-.12,1.74,-.72,1.15,.66,.6);creneaux(-.62,.38,2.49,-.47,.15);cotes(-.64,2.49,-.95,-.55,.15);
  for(const x of [-.48,-.12,.24])plan('porte',.24,.46,x,1.8,-.415,0,{t:.95});
  for(const x of [-.66,-.3,.06,.42])relief(boite(x,1.74,-.4,.1,.56,.11,0,'bloc',{plein:true}));
  banniere(0,0,.42,.42,1.05,'ban',{cx:-1.0,cz:.9,or:'or'});
  for(const [x,y,z,s] of [[-1.05,.05,.98,.34],[-1.4,.1,.85,.3],[1.45,.15,.9,.3],[.95,.05,1.2,.26],[-.65,.98,.2,.18],[.66,1.72,-.3,.2]])buisson(x,y,z,s,['herbe'],{n:10});
  for(const [x,z,s] of [[-1.35,.95,.24],[-.98,1.18,.17],[1.6,.42,.22],[1.05,1.28,.13],[-1.68,.05,.24]])caillou(x,z,s);};

F.arene_air=K=>{const {T,D,V,P,r,socle,courbe,boite,cylindre,cone,tube,rocher,dome,banniere,buisson,plan,ruban,disque,pose,racine,anims}=K,R=1.15,H=1.55;
  /* île flottante */
  disque(R,H-.02,'sol');
  courbe(-180*D,180*D,R,H-.26,.28,.24,'mur');courbe(-180*D,180*D,R+.03,H-.05,.1,.32,'bloc',{t:1.12,plein:true,pas:.24});courbe(-180*D,180*D,R+.02,H-.32,.08,.28,'bloc',{plein:true,pas:.24});
  const pic=(x,y,z,h,l)=>{const g=new T.ConeGeometry(l,h,8,4);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i);if(Math.abs(b-h/2)<1e-3)continue;const s=Math.sin(Math.round(a*71)*12.9+Math.round(b*71)*7.8+Math.round(c*71)*3.7+x*9)*43758.5,q=.7+.6*(s-Math.floor(s));p.setXYZ(i,a*q,b,c*q)}
    g.rotateX(Math.PI);g.translate(x,y-h/2,z);const n=g.toNonIndexed(),u=n.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.max(1,l*4),u.getY(i)*h*.9);pose(n,'roc',{t:1.2})};
  pic(0,H-.28,0,1.55,R*.98);pic(-.6,H-.3,.45,.95,.45);pic(.65,H-.3,.35,1.05,.42);pic(.2,H-.3,-.6,1.2,.5);pic(-.55,H-.3,-.45,.85,.4);
  const touffe=(x,y,z,s)=>{rocher(x,y,z,s*.62,s*.22,s*.62,{nom:'mousse',ir:.4,t:1.1});buisson(x,y+s*.22,z,s,['feuille1'],{n:9})};
  for(let a=-160;a<190;a+=31){const c=P(a*D,R+.04);touffe(c.x,H-.34,c.z,.34+r()*.14)}
  /* petites îles */
  for(const [x,y,z,s] of [[-1.62,1.05,.25,.3],[1.6,.55,.55,.24],[-1.05,.35,.85,.17]]){pic(x,y,z,s*2.4,s);rocher(x,y,z,s,s*.2,s,{nom:'mousse'});buisson(x,y+s*.3,z,s*.9,['feuille1'],{n:7})}
  /* cascades dans le vide */
  ruban([V(1.0,H,.55),V(1.2,H-.05,.72),V(1.25,H-.7,.76),V(1.27,.35,.77)],t=>.24-t*.08,'eau',{vit:.7});
  ruban([V(-.55,H-.3,1.02),V(-.58,H-.5,1.14),V(-.6,.55,1.16)],.14,'eau',{vit:.7});
  /* tourelles, arcade et grande tour */
  const tour=(x,z,h,l)=>{boite(x,H,z,l,h*.55,l,0);boite(x,H+h*.55,z,l+.12,.08,l+.12,0,'or');
    for(const sx of [-1,1])for(const sz of [-1,1])boite(x+sx*l*.36,H+h*.55,z+sz*l*.36,.07,h*.34,.07,0,'bord');boite(x,H+h*.55,z,l*.45,h*.34,l*.45,0,'mur');
    boite(x,H+h*.89,z,l+.14,.09,l+.14,0,'or');cone(x,H+h*.98,z,l*.82,h*.34,'dome',{n:8});cone(x,H+h*1.3,z,.035,.16,'or',{n:5});plan('porte',l*.55,h*.34,x,H+.02,z+l/2+.012)};
  tour(-.88,-.28,1.3,.34);tour(.95,-.08,1.0,.34);
  for(const x of [-.55,-.15,.25]){cylindre(x,H,-.82,.055,.05,.46,'mur',{n:8,t:1.15});cylindre(x,H+.44,-.82,.085,.085,.07,'or',{n:8})}
  for(const x of [-.75,-.35,.05]){const pts=[];for(let j=0;j<=8;j++){const b=j/8*Math.PI;pts.push(V(x+.2-Math.cos(b)*.2,H+.5+Math.sin(b)*.17,-.82))}tube(pts,.05,'bord',{t:1.15})}
  boite(-.25,H+.68,-.82,1.05,.08,.16,0,'bord',{t:1.1});
  boite(.58,H,-.72,.42,1.5,.34,0);for(const s of [-1,1])boite(.58+s*.23,H,-.56,.08,1.5,.08,0,'bord');boite(.58,H+1.5,-.72,.58,.1,.48,0,'or');
  cone(.58,H+1.6,-.72,.2,.26,'or',{n:8});cylindre(.58,H+1.82,-.72,.035,.035,.2,'or',{n:6});
  plan('ban',.3,.66,.58,H+.82,-.52);plan('porte',.28,.5,.58,H+.02,-.54);
  const helice=new T.Group();{const avant=racine.children.length;for(let i=0;i<4;i++){const a=i*Math.PI/2;boite(Math.sin(a)*.3,-.02,Math.cos(a)*.3,.12,.035,.56,a,'or',{t:1.2});boite(Math.sin(a)*.34,.015,Math.cos(a)*.34,.05,.02,.34,a,'dome',{t:1.2})}
    cylindre(0,-.06,0,.07,.07,.12,'or',{n:8});racine.children.slice(avant).forEach(m=>helice.add(m))}
  helice.position.set(.58,H+2.04,-.72);racine.add(helice);anims.push(t=>helice.rotation.y=t*.9);
  /* chaînes dorées */
  for(const [a,b] of [[[-.88,H+.98,-.28],[.4,H+1.2,-.7]]])tube([V(...a),V((a[0]+b[0])/2,Math.min(a[1],b[1])-.22,(a[2]+b[2])/2),V(...b)],.014,'or',{n:4,seg:20});
  /* les deux grandes ailes : des plumes en volume, étagées sur un bras courbé qui part vers l'arrière */
  const plume=(L,l,e)=>{const g=new T.SphereGeometry(1,8,10),p=g.attributes.position,u=g.attributes.uv;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=(y+1)/2,f=v>.6?1-Math.pow((v-.6)/.4,2)*.45:1;
      u.setXY(i,.5+x*.48,v);p.setXYZ(i,x*l*f,v*L,z*e*(1-v*.55))}
    return g};
  for(const s of [1,-1]){const aile=new T.Group(),avant=racine.children.length;
    /* bras : de l'épaule vers le haut, puis la pointe revient un peu */
    const bras=new T.CatmullRomCurve3([V(0,0,0),V(.28,.34,-.24),V(.45,.8,-.55),V(.48,1.22,-.86),V(.38,1.55,-1.02)]);
    const pose_=(L,l,e,u,ang,dz,t)=>{const q=bras.getPoint(u),g=plume(L,l,e);g.rotateZ(-ang);g.rotateY(.18);g.translate(q.x,q.y,q.z+dz);if(s>0){g.scale(-1,1,1)}pose(g,'plume',{t,sansOmbre:false})};
    for(let i=0;i<13;i++){const u=i/12;pose_(.78-.3*Math.abs(u-.62),.09,.07,u,2.75-2.55*Math.pow(u,1.15),-.06-i*.008,1.02)}   /* grandes rémiges */
    for(let i=0;i<12;i++){const u=i/11*.94;pose_(.46-.14*u,.09,.09,u,2.6-2.2*u,.08,1.08)}                              /* moyennes */
    for(let i=0;i<13;i++){const u=i/12*.9;pose_(.25-.07*u,.075,.1,u,2.4-1.9*u,.17,1.14)}                                  /* petites */
    const pts=[];for(let i=0;i<=10;i++){const q=bras.getPoint(i/10);pts.push(V(s>0?-q.x:q.x,q.y,q.z+.06))}tube(pts,.11,'plume',{n:8,seg:20,fin:.3,t:1.12});
    racine.children.slice(avant).forEach(m=>aile.add(m));
    aile.position.set(-s*.92,H+.3,-.55);aile.rotation.y=s*.3;aile.scale.setScalar(.86);racine.add(aile);anims.push(t=>aile.rotation.z=s*.07*Math.sin(t*1.3))}
  /* marches devant à gauche, bannière */
  for(let i=0;i<5;i++){const c=P(-34*D,R+.1+i*.13);boite(c.x,H-.12-i*.09,c.z,.46,.09,.15,-34*D,'bloc',{t:1.12,plein:true});if(i%2==0)boite(c.x,H-.11-i*.09,c.z,.2,.09,.155,-34*D,'eau',{plat:1.05})}
  banniere(14*D,R+.22,H-.95,.46,.98,'ban',{or:'or'});
  for(const a of [-58,48,-12]){const c=P(a*D,R);boite(c.x,H,c.z,.12,.24,.12,a*D);cone(c.x,H+.24,c.z,.09,.18,'dome',{n:6})}};

F.arene_foudre=K=>{const {T,D,V,P,r,socle,courbe,boite,cylindre,cone,tore,tube,rocher,arche,banniere,escalier,pied,halo,buisson,plan,racine,anims}=K,R=1.22,H=.95;
  socle(R,H,{porte:-20*D,niches:[-70,65,115],piliers:[-50,10,62,100,150,-110,-150]});
  escalier(36*D,H,R,.52);
  courbe(64*D,300*D,R-.05,H,.36,.18);courbe(64*D,300*D,R-.03,H+.36,.07,.26,'bord');
  for(const a of [78,112,248,285]){const c=P(a*D,R-.05);boite(c.x,H,c.z,.16,.56,.22,a*D);boite(c.x,H+.56,c.z,.22,.08,.28,a*D,'bord')}
  /* tour centrale évasée */
  const Z=-.92;
  for(const sx of [-1,1])for(const sz of [-1,1]){tube([V(sx*.62,H,Z+sz*.34),V(sx*.34,H+.9,Z+sz*.2),V(sx*.24,H+1.75,Z+sz*.14)],.085,'mur',{n:6,seg:10,rv:1})}
  boite(0,H,Z-.1,.5,1.75,.24);plan('porte',.54,.78,0,H,Z+.26);
  for(const [y,w] of [[H+.86,.9],[H+1.3,.66],[H+1.74,.68]]){boite(0,y,Z,w,.11,w*.62,0,'bord');boite(0,y+.11,Z,w*.8,.04,w*.5,0,'or')}
  cylindre(0,H+1.85,Z,.22,.17,.32,'mur');tore(0,H+2.19,Z,.2,.045,'or');cylindre(0,H+2.17,Z,.12,.24,.18,'or',{n:12});
  for(const s of [-1,1])tube([V(s*.16,H+2.3,Z),V(s*.38,H+2.45,Z),V(s*.3,H+2.72,Z)],.045,'or',{fin:.15,n:6,seg:12});
  const O=V(0,H+2.64,Z);halo(O.x,O.y,O.z,1.0,0xb040ff,.95);halo(O.x,O.y,O.z+.05,.46,0xf0c0ff,1);
  const sphere=new T.SphereGeometry(.17,16,10);sphere.translate(O.x,O.y,O.z);K.pose(sphere,'bobine',{plat:1.45});
  plan('ban',.36,.92,0,H+.9,Z+.44);
  /* bobines sur leurs colonnes */
  const bouts=[];
  for(const [x,z,h] of [[-1.08,-.55,1.25],[.55,-1.05,1.38],[1.12,-.2,.62]]){boite(x,0,z,.34,H,.34,0);boite(x,H,z,.42,.09,.42,0,'bord');cylindre(x,H+.09,z,.13,.11,h*.55,'mur');cylindre(x,H+.09+h*.55,z,.18,.18,.07,'or');
    const y=H+.16+h*.55;cylindre(x,y,z,.11,.11,.46,'bobine',{plat:1.15,vh:.46});for(let i=0;i<5;i++)tore(x,y+.05+i*.09,z,.14,.035,'bobine',{plat:1.25});
    cylindre(x,y+.46,z,.17,.17,.06,'or');cone(x,y+.52,z,.1,.18,'or',{n:8});bouts.push(V(x,y+.72,z));halo(x,y+.72,z,.3,0xc060ff,.8)}
  tube([V(-1.08,H+.7,-.55),V(-.3,H+.95,Z)],.045,'or',{n:6,seg:2});tube([V(.55,H+.75,-1.05),V(.2,H+.9,Z)],.045,'or',{n:6,seg:2});
  /* éclairs : ils changent de forme en permanence */
  const couche=(c,o)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9*12*3),3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false}));m.frustumCulled=false;racine.add(m);return m};
  const eclairs=bouts.map(b=>({b,l:[[couche(0x9a30f0,.4),.075],[couche(0xd878ff,.85),.034],[couche(0xffffff,1),.012]]}));
  let der=-1;anims.push(t=>{const pas=Math.floor(t*9);if(pas===der)return;der=pas;eclairs.forEach((e,i)=>{let s=pas*31+i*977+5;const h=()=>(s=(s*16807)%2147483647)/2147483647;
    const base=[];for(let j=0;j<=9;j++){const u=j/9,p=O.clone().lerp(e.b,u);p.y+=Math.sin(u*Math.PI)*.34;if(j&&j<9){p.x+=(h()-.5)*.19;p.y+=(h()-.5)*.19;p.z+=(h()-.5)*.1}base.push(p)}
    for(const [m,w] of e.l){const a=m.geometry.attributes.position;let n=0;for(let j=0;j<9;j++){const p=base[j],q=base[j+1],d=q.clone().sub(p).normalize();
        for(const s_ of [V(-d.y,d.x,0),V(0,-d.z,d.y)]){const o=s_.normalize().multiplyScalar(w/2);for(const v of [p.clone().add(o),p.clone().sub(o),q.clone().sub(o),p.clone().add(o),q.clone().sub(o),q.clone().add(o)])a.setXYZ(n++,v.x,v.y,v.z)}}
      a.needsUpdate=true}})});anims[anims.length-1](0);
  banniere(-2*D,R+.24,.1,.48,1.0);
  for(const a of [-52,20,56]){const c=P(a*D,R-.02);boite(c.x,H,c.z,.14,.24,.14,a*D);cone(c.x,H+.24,c.z,.08,.14,'or',{n:6})}
  halo(0,H+.05,.1,.55,0xe090ff,.6);pied(R+.28,-170,190,{sauf:[[24,50],[-36,-4]]});};

F.arene_lumiere=K=>{const {T,D,V,P,r,socle,courbe,boite,cylindre,cone,tore,rocher,arche,banniere,escalier,buisson,plan,halo,pied,racine,anims,pose}=K,R=1.2,H=.9,Z=-.85;
  socle(R,H,{porte:-6*D,niches:[-60,70,115],piliers:[-40,62,100,150,-100,-145]});
  escalier(36*D,H,R,.54);
  const fleche=(x,y,z,l,h)=>{boite(x,y,z,l,.08,l,0,'or');cone(x,y+.08,z,l*.62,h,'or',{n:6})};
  /* la chapelle */
  boite(0,H,Z,1.1,1.15,.4);
  for(const x of [-.55,-.28,.28,.55]){boite(x,H,Z+.22,.11,Math.abs(x)<.4?1.42:1.05,.11,0,'bord',{t:1.08});fleche(x,H+(Math.abs(x)<.4?1.42:1.05),Z+.22,.15,.32)}
  plan('porte',.68,1.06,0,H,Z+.29);
  for(const s of [-1,1]){plan('porte',.19,.62,s*.415,H+.22,Z+.212);
    const l=boite(0,0,0,.44,.08,.12,0,'or');l.position.set(s*.15,H+1.02,Z+.25);l.rotation.z=-s*.85;
    const g=boite(0,0,0,.72,.11,.42,0,'bord');g.position.set(s*.22,H+1.4,Z);g.rotation.z=-s*.95}
  { const s=new T.Shape();s.moveTo(-.4,0);s.lineTo(.4,0);s.lineTo(0,.56);const g=new T.ShapeGeometry(s);g.translate(0,H+1.14,Z+.2);pose(g,'mur',{t:1.1}) }
  plan('porte',.2,.34,0,H+1.18,Z+.215);
  cylindre(0,H+1.55,Z,.19,.16,.3,'mur',{n:8});cone(0,H+1.85,Z,.22,.75,'or',{n:8});
  /* soleil d'or */
  const soleil=new T.Group();{const avant=racine.children.length,T_=(R_,e)=>{const g=new T.TorusGeometry(R_,e,6,36);pose(g,'or',{plat:1.15})};T_(.42,.035);T_(.3,.02);
    for(let i=0;i<12;i++){const a=i/12*6.283,L=i%3?.2:.34,g=new T.ConeGeometry(.045,L,4);g.translate(0,.45+L/2,0);g.rotateZ(a);pose(g,'or',{plat:i%2?1.2:1.05})}
    for(let i=0;i<8;i++){const a=i/8*6.283,g=new T.ConeGeometry(.05,i%2?.18:.3,4);g.translate(0,(i%2?.09:.15),0);g.rotateZ(a);pose(g,'or',{plat:1.3})}
    racine.children.slice(avant).forEach(m=>soleil.add(m))}
  soleil.position.set(0,H+2.55,Z-.02);racine.add(soleil);anims.push(t=>soleil.rotation.z=t*.15);halo(0,H+2.55,Z-.1,1.3,0xffd860,.45);
  /* ailes basses et clochetons */
  for(const s of [-1,1]){boite(s*.82,H,Z+.2,.42,.78,.34,-s*.4);boite(s*.82,H+.78,Z+.2,.5,.08,.42,-s*.4,'bord');fleche(s*1.0,H+.86,Z+.14,.17,.34);fleche(s*.66,H+.86,Z+.32,.13,.24);
    boite(s*1.02,0,Z+.36,.2,H,.2,0)}
  {const a=-52*D,c=P(a,R+.3);boite(c.x,0,c.z,.6,1.5,.2,a);boite(c.x,1.5,c.z,.68,.1,.28,a,'bloc',{plein:true});banniere(a,R+.43,.18,.52,1.26,'ban',{or:'or'})}
  banniere(24*D,.001,H+.04,.26,.7,'ban',{cx:.99,cz:-.28,or:'or'});
  for(const a of [-28,18,58]){const c=P(a*D,R-.01);boite(c.x,H,c.z,.14,.22,.14,a*D);fleche(c.x,H+.22,c.z,.13,.26)}
  halo(0,H+.05,.1,.7,0xffe070,.65);
  /* cyprès et buissons */
  const cypres=(x,z,h)=>{for(let i=0;i<4;i++){const u=i/4,l=h*.17*(1-u*.55);cone(x,.04+u*h*.72,z,l,h*.4*(1-u*.2),'cypres',{n:9,ry:i*1.3,ru:2,rv:1,teinte:0xd8f0c8})}};
  cypres(-1.5,.35,1.25);cypres(-1.55,-.3,.95);cypres(1.5,.1,1.15);cypres(1.35,-.55,1.3);cypres(.55,1.42,.62);cypres(-.45,1.45,.5);
  for(let a=-165;a<190;a+=21){if(a>24&&a<50)continue;const c=P(a*D,R+.34);buisson(c.x,.1,c.z,.3,['feuille1'],{n:6})}
  pied(R+.3,-160,190,{sauf:[[24,50],[-22,10]],pas:22,s:.15});};

F.arene_arcane=K=>{const {T,D,V,P,r,socle,courbe,boite,cylindre,cone,tore,dome,tube,cristal,arche,banniere,escalier,pied,halo,buisson,racine,anims,pose}=K,R=1.22,H=1.0;
  socle(R,H,{porte:4*D,niches:[-75,-110,75,120],piliers:[-25,34,62,100,150,-95,-140]});
  escalier(40*D,H,R,.54);
  courbe(100*D,260*D,R-.06,H,.42,.18);courbe(100*D,260*D,R-.04,H+.42,.07,.26,'bord');
  for(const a of [118,142])arche(a*D+Math.PI,-(R-.2),H,.24,.36,'porte');
  /* tourelle d'entrée à toit bleu */
  cylindre(0,0,R+.14,.22,.22,.62,'mur',{n:8});cylindre(0,.62,R+.14,.27,.27,.07,'or',{n:8});cone(0,.69,R+.14,.3,.36,'dome',{n:8});cone(0,1.03,R+.14,.04,.14,'or',{n:5});arche(0,R+.362,0,.24,.44);
  /* rotonde à coupole, à gauche */
  const X=-.72,Z=-.55;
  cylindre(X,H,Z,.48,.48,.56,'mur',{n:10});cylindre(X,H+.56,Z,.55,.55,.08,'or',{n:20});dome(X,H+.64,Z,.5,.34);
  for(const a of [-60,-22,18,56])arche(a*D,.485,H+.1,.2,.34,'porte',{cx:X,cz:Z});
  /* haute tour pointue */
  cylindre(-1.18,H,-.85,.21,.19,1.35,'mur',{n:10});cylindre(-1.18,H+1.35,-.85,.25,.25,.09,'or',{n:10});cone(-1.18,H+1.44,-.85,.29,.66,'dome',{n:10});cone(-1.18,H+2.06,-.85,.04,.22,'or',{n:5});
  for(const [y,a] of [[H+.95,-12],[H+.45,30]])arche(a*D,.215,y,.14,.3,'porte',{cx:-1.18,cz:-.85});
  /* lunette sur la tourelle de droite */
  const X2=.98,Z2=-.42;
  cylindre(X2,H,Z2,.3,.28,.86,'mur',{n:10});cylindre(X2,H+.86,Z2,.37,.37,.09,'or',{n:16});tore(X2,H+1.13,Z2,.34,.022,'or');
  for(let i=0;i<8;i++){const c=P(i/8*6.283,.34,0,X2,Z2);boite(c.x,H+.95,c.z,.035,.18,.035,0,'or')}
  for(const a of [-30,25])arche(a*D,.3,H+.2,.18,.36,'porte',{cx:X2,cz:Z2});
  cylindre(X2,H+.95,Z2,.05,.04,.26,'or',{n:8});tube([V(X2-.16,H+1.2,Z2+.1),V(X2+.22,H+1.45,Z2-.08)],.085,'or',{n:10,seg:2,fin:.65});
  /* tour centrale, grand cristal et anneaux */
  const Y=H+1.2;
  cylindre(0,H,-.95,.34,.26,1.2,'mur',{n:10});cylindre(0,Y,-.95,.36,.42,.14,'or',{n:12});cylindre(0,Y+.14,-.95,.4,.4,.08,'bord',{n:12});
  for(const a of [-25,25])arche(a*D,.31,H+.55,.14,.34,'porte',{cx:0,cz:-.95});
  const c1=cristal(0,Y+.24,-.95,1.05,.32,0,0,{n:7});cristal(-.2,Y+.3,-.88,.55,.12,.3);cristal(.2,Y+.3,-.9,.62,.12,-.3);
  halo(0,Y+.8,-.95,1.35,0xc050ff,.55);
  const anneaux=[[.1,.25],[1.25,.4],[-1.0,-.5]].map(([rx,rz])=>{const g=new T.Group(),avant=racine.children.length;tore(0,0,0,.58,.028,'or',{n:40,plat:1.15});racine.children.slice(avant).forEach(m=>g.add(m));g.position.set(0,Y+.78,-.95);g.rotation.set(rx,0,rz);racine.add(g);return g});
  anims.push(t=>anneaux.forEach((g,i)=>g.rotation.y=t*(.35+i*.15)*(i%2?-1:1)));
  /* cristal suspendu */
  const bas=cristal(0,H+.62,-.55,.38,.12);const haut=cristal(0,H+.62,-.55,.3,.12,Math.PI);halo(0,H+.62,-.5,.55,0xd060ff,.8);
  banniere(-24*D,R+.24,.06,.48,1.02,'ban',{or:'or'});banniere(68*D,R+.22,.3,.34,.88,'ban2',{or:'or'});
  for(const a of [-52,20,62]){const c=P(a*D,R-.02);boite(c.x,H,c.z,.13,.2,.13,a*D);cone(c.x,H+.2,c.z,.08,.18,'or',{n:6})}
  halo(0,H+.05,.15,.65,0xf090ff,.65);pied(R+.28,-170,190,{sauf:[[26,56],[-14,18]]});};

export function buildLot(T,k,tex){const K=kit(T,k,tex);F[k](K);return K.fin()}
