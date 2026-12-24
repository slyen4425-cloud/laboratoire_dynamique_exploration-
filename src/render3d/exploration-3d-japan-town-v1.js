// The Japanese village, third part: shop, inn, bell tower and forge, then doors,
// screens and a platform. Models validated by the author on 2026-12-24 (lots 17
// and 18 of the 3D workshop, colours matched to the drawings). The fronts and
// the panels are the author's painting, straightened.
import {T,useThree,Chantier,toit,match,veins,lacquer} from './exploration-3d-japan-workshop-v1.js';
const BOIS=0x76553a,BOIS2=0x5a3f2c,PLATRE=0xe4dccb,PIERRE=0x8d8d86,FER=0x3f3f44,TUILES=[0x4a5a74,0x435270,0x52627c];
const G=Math.PI/2;
/* une façade peinte : plan posé sur le mur, tourné vers ry */
function facade(C,nom,w,h,x,y,z,ry){C.piece(nom,new T.PlaneGeometry(w,h),0xffffff,x,y,z,0,ry,0,false)}
/* un pignon à cinq côtés : mur jusqu'à h, pointe à p ; la peinture couvre le rectangle entier */
function pignon(C,nom,w,h,p,x,y,z,ry){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(0,p);s.lineTo(-w/2,h);s.lineTo(-w/2,0);
  const g=new T.ShapeGeometry(s),a=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<a.count;i++)uv.setXY(i,a.getX(i)/w+.5,a.getY(i)/p);
  C.piece(nom,g,0xffffff,x,y,z,0,ry,0,false)}
/* un pignon sans peinture disponible : plâtre et colombages */
function colombage(C,w,h,p,x,y,z,ry){C.dans(x,y,z,ry,()=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(0,p);s.lineTo(-w/2,h);s.lineTo(-w/2,0);
  C.piece('uni',new T.ShapeGeometry(s),PLATRE,0,0,0,0,0,0,false);
  C.boite('bois',BOIS2,w,.11,.06,0,h,.02);C.boite('bois',BOIS2,w,.11,.06,0,h*.5,.02);C.boite('bois',BOIS,w,h*.34,.04,0,h*.17,.01);
  for(const q of [-.5,-.17,.17,.5]){const hh=Math.abs(q)===.5?h:h+(p-h)*.62;C.boite('bois',BOIS2,.11,hh,.07,q*(w-.11),hh/2,.025)}})}
/* un pan de tuiles en trapèze (arêtiers) : demi-largeur a en haut, a+prof au bord */
function pan(C,a,prof,haut,bas){
  const dy=bas-haut,len=Math.hypot(prof,dy),inc=Math.atan2(-dy,prof),A=a+prof,n=Math.max(3,Math.round(2*A/.22)),pas=2*A/n,rangs=Math.max(2,Math.round(len/.2)),lr=len/rangs;
  const q=new T.BufferGeometry(),P=[-a,0,0,-A,dy,prof,A,dy,prof,-a,0,0,A,dy,prof,a,0,0];q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Array(12).fill(0),2));q.computeVertexNormals();
  C.piece('uni',q,0x2f3a4e,0,haut,0,0,0,0,false);
  for(let i=0;i<n;i++){const x=-A+(i+.5)*pas;
    for(let j=0;j<rangs;j++){const t=(j+.5)/rangs,z=prof*t;if(Math.abs(x)>a+z)continue;
      C.tuile(TUILES[(i*7+j*3)%3],pas*.42,pas*.25,lr*1.08,x,haut+dy*t+.045,z,G+inc)}
    C.rond(0x61708a,pas*.34,pas*.34,.05,x,bas+.035,prof+.02,G+inc,0,0,8,.012)}
  C.boite('bois',BOIS2,2*A,.08,.08,0,bas-.05,prof-.03);
}
function arete(C,p0,p1,r=.085){const a=new T.Vector3(...p0),b=new T.Vector3(...p1),d=b.clone().sub(a),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),'ZYX'),m=a.clone().add(b).multiplyScalar(.5);
  C.rond(0x586884,r,r,d.length(),m.x,m.y,m.z,e.x,e.y,e.z,9,.018);C.rond(0x6d7d98,r*1.45,r*1.45,.13,b.x,b.y+.02,b.z,e.x,e.y,e.z,9,.016)}
/* toit à quatre pans autour d'un rectangle 2a × 2b */
function croupe(C,a,b,prof,haut,bas){
  for(const [ry,l,d] of [[0,a,b],[Math.PI,a,b],[G,b,a],[-G,b,a]])C.dans(Math.sin(ry)*d,0,Math.cos(ry)*d,ry,()=>pan(C,l,prof,haut,bas));
  for(const s of [-1,1])for(const t of [-1,1])arete(C,[s*a,haut+.08,t*b],[s*(a+prof),bas+.08,t*(b+prof)]);
}
function lampion(C,x,y,z){C.rond(FER,.012,.012,.2,x,y+.34,z,0,0,0,6,0);
  const prof=[];for(let i=0;i<=10;i++){const t=i/10;prof.push(new T.Vector2(.11+.06*Math.sin(t*Math.PI),-.2+.4*t))}
  C.piece('uni',new T.LatheGeometry(prof,16),0xf6dfa6,x,y,z,0,0,0,false);C.piece('contour',new T.LatheGeometry(prof.map(v=>new T.Vector2(v.x+.014,v.y)),16),0,x,y,z);
  for(let i=-3;i<=3;i++)C.rond(0xc9a467,.112+.06*Math.cos(i*.45),.112+.06*Math.cos(i*.45),.008,x,y+i*.052,z,0,0,0,16,0);
  for(const s of [-1,1])C.rond(0x33282a,.11,.11,.06,x,y+s*.22,z,0,0,0,12)}
function poteau(C,x,z,y0,y1,e=.14,pied=true){C.boite('bois',BOIS,e,y1-y0,e,x,(y0+y1)/2,z);if(pied)C.boite('uni',PIERRE,e+.09,.14,e+.09,x,y0+.05,z)}
/* terrasse en planches sur pilotis */
function terrasse(C,x0,x1,z0,z1,y,selonX){const L=selonX?x1-x0:z1-z0,n=Math.round(L/.28);
  for(let i=0;i<n;i++){const u=(selonX?x0:z0)+(i+.5)*L/n,c=[0x8d6a48,0x846140,0x96714d][(i*5)%3];
    if(selonX)C.boite('bois',c,L/n-.012,.09,z1-z0,u,y,(z0+z1)/2,0,0,0,.016);else C.boite('bois',c,x1-x0,.09,L/n-.012,(x0+x1)/2,y,u,0,0,0,.016)}}

function boutique(C){
  const a=2.25,b=1.9,y0=.42,H=2.1,y=y0+H;
  C.boite('uni',0x4a3a2c,2*a-.04,H,2*b-.04,0,y0+H/2,0,0,0,0,0);
  facade(C,'b_front',2*a,H,0,y0+H/2,b,0);facade(C,'b_front',2*a,H,0,y0+H/2,-b,Math.PI);
  pignon(C,'b_gable',2*b,H,3.3,-a,y0,0,-G);colombage(C,2*b,H,3.3,a,y0,0,G);
  facade(C,'b_shop',2*b-.5,1.55,-a-.03,y0+.78,0,-G);
  for(const s of [-1,1])for(const t of [-1,1])poteau(C,s*a,t*b,.1,y);
  C.boite('bois',BOIS2,2*a+.1,.14,2*b+.1,0,y0,0);
  /* terrasses devant et sur le côté de l'échoppe */
  terrasse(C,-a,a+.35,b,b+.8,y0,true);terrasse(C,-a-1.05,-a,-b,b+.1,y0,false);
  C.boite('bois',BOIS2,2*a+.4,.13,.1,.18,y0-.07,b+.78);C.boite('bois',BOIS2,.1,.13,2*b+.1,-a-1.03,y0-.07,.05);
  for(const x of [-a+.2,-.5,1.0,a+.25])poteau(C,x,b+.7,0,y0-.06,.13);
  for(const z of [-b+.12,0,b])poteau(C,-a-.95,z,0,y0-.06,.13);
  /* auvent de planches et ses rideaux */
  for(const z of [-b+.1,b-.05])poteau(C,-a-.92,z,y0,y0+1.82,.11,false);
  const inc=.34,l=1.2;C.dans(-a-.54,y0+2.02,0,0,()=>{C.boite('bois',BOIS2,l,.05,2*b+.3,0,0,0,0,0,inc,.02);
    for(let i=0,n=15;i<n;i++)C.boite('bois',[0x8a6644,0x7d5b3c,0x94704c][i%3],l+.06,.04,(2*b+.3)/n-.014,0,.04,-b-.15+(i+.5)*(2*b+.3)/n,0,0,inc,.014)});
  for(let i=0;i<7;i++)C.boite('uni',0xe9e3d2,.02,.42,.44,-a-.93,y0+1.6,-b+.42+i*.5,0,0,0,.014);
  C.boite('bois',BOIS2,.05,.05,2*b,-a-.92,y0+1.83,0);
  lampion(C,-1.82,y0+H*.62,b+.13);lampion(C,a+.3,y-.35,b+.25);
  toit(C,2*a+.8,2.22,y+1.45,y+.1);
  return C;
}
function auberge(C){
  const a=2.35,b=2.3,y0=.12,H=1.9,y=y0+H,c=1.8,d=1.75,y2=y+.62,H2=1.05,h=y2+H2;
  C.boite('uni',0x4a3a2c,2*a-.04,H,2*b-.04,0,y0+H/2,0,0,0,0,0);
  facade(C,'a_r',2*a,H,0,y0+H/2,b,0);facade(C,'a_l',2*b,H,-a,y0+H/2,0,-G);
  facade(C,'a_r',2*a,H,0,y0+H/2,-b,Math.PI);facade(C,'a_l',2*b,H,a,y0+H/2,0,G);
  for(const s of [-1,1])for(const t of [-1,1])poteau(C,s*a,t*b,0,y);
  C.boite('uni',PIERRE,2*a+.04,.12,2*b+.04,0,.06,0);
  croupe(C,c,d,a-c+.36,y2+.12,y+.1);
  C.boite('uni',0x4a3a2c,2*c-.04,H2+.5,2*d-.04,0,y2+H2/2-.25,0,0,0,0,0);
  for(const [ry,z] of [[0,d],[Math.PI,-d]])facade(C,'a_ur',2*c,H2,0,y2+H2/2,z,ry);
  pignon(C,'a_gable',2*d,H2,2.1,-c,y2,0,-G);pignon(C,'a_gable',2*d,H2,2.1,c,y2,0,G);
  for(const s of [-1,1])for(const t of [-1,1])poteau(C,s*c,t*d,y2,h,.12,false);
  /* petit auvent de la fenêtre du pignon */
  C.dans(-c-.2,y2+.86,0,0,()=>{for(let i=0;i<8;i++)C.boite('bois',[0x8a6644,0x7d5b3c][i%2],.44,.05,.24,0,0,-.87+i*.25,0,0,.45,.016)});
  toit(C,2*c+.75,d+.38,h+1.22,h+.04);
  /* la lucarne sur le pan avant */
  C.dans(.55,h+.55,1.1,0,()=>{colombage(C,1.1,.12,.55,0,0,.34,0);C.dans(0,0,-.2,G,()=>toit(C,1.25,.72,.68,.14,[false,true]))});
  lampion(C,-a-.3,y-.45,-b);lampion(C,-a+.43,y0+H*.68,b+.13);lampion(C,a+.2,y-.4,b+.2);
  C.boite('bois',0x8d6a48,.06,.5,.26,-a-.06,y-.62,b-1.05);
  return C;
}
function cloche(C){
  const s0=2.05,s1=1.85,h0=.95,yd=2.35,a=1.55,hp=yd+2.15;
  /* socle de pierres, peint avec le dessin */
  for(let k=0;k<4;k++)C.dans(0,0,0,k*G,()=>{const g=new T.PlaneGeometry(1,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const haut=p.getY(i)>0,w=haut?s1:s0;p.setXYZ(i,p.getX(i)*2*w,haut?h0:0,w)}
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.02+uv.getX(i)*.96,.14+uv.getY(i)*.84);C.piece('socle',g,0xffffff,0,0,0,0,0,0,false);
    for(const s of [-1,1])C.boite('uni',0x6f6e69,.07,Math.hypot(h0,s0-s1),.07,s*(s0+s1)/2,h0/2,(s0+s1)/2,-Math.atan2(s0-s1,h0),0,s*Math.atan2(s0-s1,h0),0)});
  C.boite('uni',PIERRE,2*s1,.06,2*s1,0,h0-.02,0);
  /* pilotis et croisillons */
  for(let k=0;k<4;k++)C.dans(0,0,0,k*G,()=>{for(const x of [-a,-a/3,a/3,a])C.boite('bois',BOIS,.13,yd-h0,.13,x,(h0+yd)/2,a,0,0,0);
    for(const y of [h0+.35,h0+.95])C.boite('bois',BOIS2,2*a,.1,.08,0,y,a)});
  terrasse(C,-a-.2,a+.2,-a-.2,a+.2,yd,false);
  for(let k=0;k<4;k++)C.dans(0,0,0,k*G,()=>C.boite('bois',BOIS2,2*a+.52,.17,.14,0,yd-.06,a+.2));
  /* garde-corps, ouvert côté escalier (-x) */
  for(let k=0;k<4;k++)C.dans(0,0,0,k*G,()=>{const g=a+.14,troncons=k===3?[[-g,-.55],[.55,g]]:[[-g,g]];
    for(const [u,v] of troncons){for(const y of [yd+.3,yd+.6])C.boite('bois',BOIS,v-u,.07,.07,(u+v)/2,y,g);
      for(let x=u+.45;x<v-.1;x+=.45)C.boite('bois',BOIS2,.06,.56,.06,x,yd+.32,g);
      for(const x of [u,v]){C.boite('bois',BOIS,.11,.8,.11,x,yd+.42,g);C.rond(FER,.07,.075,.1,x,yd+.87,g,0,0,0,9);C.rond(FER,.01,.065,.08,x,yd+.96,g,0,0,0,9)}}});
  /* escalier */
  const bas=-s0-.75,haut=-a-.2;for(let i=0;i<8;i++){const t=(i+.6)/8.4;C.boite('bois',0x8d6a48,.26,.07,.86,bas+(haut-bas)*t,yd*t,0,0,0,0,.018)}
  for(const s of [-1,1])C.boite('bois',BOIS2,Math.hypot(haut-bas,yd),.16,.08,(bas+haut)/2,yd/2,s*.47,0,0,Math.atan2(yd,haut-bas));
  for(const s of [-1,1])for(const t of [-1,1])C.boite('bois',BOIS,.19,hp-yd,.19,s*1.12,(yd+hp)/2,t*1.12);
  for(let k=0;k<4;k++)C.dans(0,0,0,k*G,()=>{C.boite('bois',BOIS2,2.5,.16,.14,0,hp-.2,1.12);C.boite('bois',BOIS,2.7,.14,.12,0,hp+.02,1.12);
    for(let i=0;i<9;i++)C.boite('bois',BOIS2,.08,.09,.26,-1.2+i*.3,hp+.1,1.24)});
  /* toit : quatre pans puis un petit toit à pignons tourné vers l'avant */
  croupe(C,.8,.8,1.35,hp+.78,hp+.02);
  C.dans(0,0,0,G,()=>{colombage(C,1.55,.05,.68,.8,hp+.76,0,G);colombage(C,1.55,.05,.68,-.8,hp+.76,0,-G);C.dans(0,0,0,0,()=>toit(C,1.9,.96,hp+1.62,hp+.72))});
  /* la cloche de bronze et le lampion */
  const prof=[[.001,.24],[.12,.22],[.17,.12],[.18,-.08],[.22,-.2],[.24,-.24]].map(q=>new T.Vector2(q[0]*1.15,q[1]*1.2)).reverse();
  C.rond(FER,.012,.012,.34,-1.98,hp-.2,-1.98,0,0,0,6,0);
  C.piece('uni',new T.LatheGeometry(prof,18),0x517a60,-1.98,hp-.59,-1.98);C.piece('contour',new T.LatheGeometry(prof.map(v=>new T.Vector2(v.x*1.08,v.y*1.05)),18),0,-1.98,hp-.59,-1.98);
  for(const y of [-.17,.04])C.rond(0x3c6350,.268-y*.26,.268-y*.26,.025,-1.98,hp-.59+y,-1.98,0,0,0,18,0);
  lampion(C,1.98,hp-.48,1.98);
  return C;
}
function sac(C,x,z){const p=[[0,0],[.2,.01],[.25,.14],[.21,.32],[.16,.4],[.19,.45]].map(q=>new T.Vector2(...q));
  C.piece('uni',new T.LatheGeometry(p,14),0xb29a6e,x,0,z);C.piece('contour',new T.LatheGeometry(p.map(v=>new T.Vector2(v.x*1.07,v.y*1.02)),14),0,x,0,z);
  C.rond(0x2b2a2c,.16,.16,.03,x,.42,z,0,0,0,12,0);for(let i=0;i<7;i++)C.boite('uni',i%2?0x333236:0x454349,.08,.06,.08,x+Math.sin(i*2.4)*.09,.45,z+Math.cos(i*2.4)*.09,i,i,0,.012)}
function forge(C){
  const a=2.3,b=2.1,y0=.14,H=2.55,y=y0+H;
  C.boite('uni',0x4a3a2c,2*a-.04,H,2*b-.04,0,y0+H/2,0,0,0,0,0);
  pignon(C,'f_gable',2*b,H,4.38,-a,y0,0,-G);colombage(C,2*b,H,4.38,a,y0,0,G);
  for(const [ry,z] of [[0,b],[Math.PI,-b]])C.dans(0,y0,z,ry,()=>{C.piece('uni',new T.PlaneGeometry(2*a,H),PLATRE,0,H/2,.001,0,0,0,false);
    C.boite('bois',BOIS,2*a,H*.36,.04,0,H*.18,.01);for(const h of [.36,.68,.99])C.boite('bois',BOIS2,2*a,.11,.07,0,H*h,.03);
    for(let i=0;i<=4;i++)C.boite('bois',BOIS2,.11,H,.09,-a+i*a/2,H/2,.035);for(let i=0;i<24;i++)C.boite('uni',0x54392a,.02,H*.34,.01,-a+.1+i*(2*a-.2)/23,H*.18,.033,0,0,0,0)});
  for(const s of [-1,1])for(const t of [-1,1])poteau(C,s*a,t*b,0,y);
  C.boite('uni',PIERRE,2*a+.06,.14,2*b+.06,0,.07,0);
  toit(C,2*a+.75,b+.38,y+1.87,y+.02);
  /* cheminée de pierre sur le pan avant */
  C.boite('uni',0x9b968a,.4,.95,.4,1.2,y+1.35,.9);C.boite('uni',0x56524c,.5,.09,.5,1.2,y+1.86,.9);
  for(const s of [-1,1])for(const t of [-1,1])C.boite('uni',FER,.05,.16,.05,1.2+s*.17,y+1.98,.9+t*.17);
  for(const s of [-1,1])C.boite('uni',0x3d424e,.62,.05,.36,1.2,y+2.13,.9+s*.14,s*.5);
  /* appentis de planches sur le côté, avec la forge */
  const z1=b+2.15,h0=y-.18,h1=2.36,inc=Math.atan2(h0-h1,z1-b),l=Math.hypot(z1-b,h0-h1)+.2;
  for(let i=0;i<17;i++){const w=(2*a+.3)/17;C.boite('bois',[0x8a6644,0x7d5b3c,0x94704c][i%3],w-.014,.07,l,-a-.1+(i+.5)*w,(h0+h1)/2,(b+z1)/2,inc,0,0,.016)}
  for(const x of [-a,a])poteau(C,x,z1-.12,0,h1-.04,.15);C.boite('bois',BOIS2,2*a+.3,.14,.12,0,h1-.1,z1-.12);
  /* le four et sa gueule rouge */
  C.dans(.6,0,b+1.0,0,()=>{C.boite('uni',0x77746e,1.15,.7,.85,0,.35,0);C.boite('uni',0x86837c,.95,.45,.75,0,.92,0);C.rond(0x8f8b82,.475,.475,.74,0,1.13,0,G,0,0,18,.02);
    C.rond(0x2a1c18,.3,.3,.04,0,1.04,.37,G,0,0,18,0);C.rond(0xf29a3a,.24,.24,.05,0,1.02,.375,G,0,0,18,0);C.boite('uni',0x2a1c18,.64,.3,.06,0,.82,.37,0,0,0,0);
    for(let i=0;i<9;i++)C.boite('uni',i%3?0xffc04a:0xe4572a,.09,.07,.04,-.2+(i%5)*.1,.93+(i%2)*.04,.4,0,0,i,0);C.boite('uni',0x55524d,1.2,.08,.2,0,.7,.44)});
  /* enclume sur son billot */
  C.dans(.65,0,b+2.05,0,()=>{C.boite('bois',0x7d5b3c,.55,.3,.4,0,.15,0);C.boite('uni',FER,.3,.16,.24,0,.38,0);C.boite('uni',FER,.16,.14,.18,0,.52,0);C.boite('uni',0x55555c,.62,.13,.26,0,.65,0);
    C.rond(0x55555c,.02,.09,.3,-.44,.66,0,0,0,G,9,.014)});
  C.rond(0x76563a,.22,.24,.46,-.3,.23,b+1.4,0,0,0,14,.018);
  /* bac à charbon, sacs, outils */
  C.dans(-1.3,0,b+1.4,0,()=>{for(const s of [-1,1]){C.boite('bois',0x7d5b3c,.9,.34,.07,0,.17,s*.32);C.boite('bois',0x76563a,.07,.34,.64,s*.45,.17,0)}
    C.boite('uni',0x2b2a2c,.84,.2,.58,0,.14,0);for(let i=0;i<26;i++)C.boite('uni',i%2?0x333236:0x48464c,.13,.09,.13,-.34+(i*.41)%.68,.27,-.22+(i*.29)%.44,i,i*2,i,.014)});
  sac(C,-a+.22,b+.6);sac(C,-a+.25,b+1.18);
  for(let i=0;i<3;i++)C.boite('uni',FER,.05,.95,.05,-1.6+i*.24,.75,b+.1,-.1,0,.22);
  C.dans(a-.45,0,z1-.55,0,()=>{for(const x of [-.4,.4])C.boite('bois',BOIS,.09,.9,.09,x,.45,0);for(const y of [.3,.75])C.boite('bois',BOIS2,.9,.07,.07,0,y,0);
    for(let i=0;i<4;i++){C.boite('uni',FER,.035,.85,.035,-.27+i*.18,.62,.07,.04);C.boite('uni',FER,.08,.1,.05,-.27+i*.18,1.04,.085)}});
  for(let i=0;i<3;i++)C.boite('bois',0x8a6644,.07,1.7,.2,-a-.28-i*.05,.8,-b+.45+i*.22,0,0,-.22);
  return C;
}
const B=(r,v,b)=>[[350,36,.25,1,r,v,b]];
/* la peinture redressée, sur les deux faces */
function panneau(C,n,w,h,y,e=.05){for(const s of [1,-1])C.piece(n,new T.PlaneGeometry(w,h),0xffffff,0,y+h/2,s*e,0,s>0?0:Math.PI,0,false)}
/* montants, linteau qui dépasse et traverse basse */
function cadre(C,c,c2,w,h,y0,{mp=.17,ep=.19,haut=.22,deb=.17,bas=.12,debBas=.04,pied=0}={}){
  for(const s of [-1,1])C.boite('laque',c,mp,h+pied,ep,s*(w+mp)/2,y0+(h-pied)/2,0);
  C.boite('bois',c,w+2*mp+2*deb,haut,ep+.08,0,y0+h+haut/2,0);
  C.boite('bois',c2,w+2*mp+2*debBas,bas,ep+.02,0,y0-bas/2,0)}
function anneau(C,x,y,z){C.piece('uni',new T.TorusGeometry(.1,.022,8,20),0x2c2c30,x,y-.09,z);C.piece('contour',new T.TorusGeometry(.1,.032,8,20),0,x,y-.09,z);C.boite('uni',FER,.11,.14,.04,x,y+.03,z-Math.sign(z)*.015)}
const SCREENS={
  cloison(C){const W=2.55,H=2.05,y=.36,c=0x9c6a42;panneau(C,'cloison',W,H,y);cadre(C,c,0x8a5a37,W,H,y,{haut:.18,deb:.06,bas:.13,debBas:0});
    for(const s of [-1,1]){const x=s*(W+.17)/2;C.boite('bois',c,.17,.3,.19,x,.2,0);C.boite('bois',0x8a5a37,.24,.15,.95,x,.075,0);C.boite('bois',c,.2,.1,.5,x,.2,0)}},
  shoji(C){const W=2.55,H=2.1,y=.16,c=0xa97249;panneau(C,'shoji',W,H,y);cadre(C,c,0x94603c,W,H,y,{haut:.2,deb:.2,bas:.16,debBas:0})},
  fusuma(C){const W=2.5,H=2.1,y=.16,c=0x4a2f25;panneau(C,'fusuma',W,H,y);cadre(C,c,0x3b251d,W,H,y,{haut:.2,deb:.12,bas:.16,debBas:0})},
  porte(C){const W=2.15,H=2.25,y=.06,c=0x5b3e2e;panneau(C,'porte',W,H,y,.07);cadre(C,c,0x49321f,W,H,y,{mp:.27,ep:.32,haut:.34,deb:.16,bas:.06,debBas:-.27});
    /* ferrures, clous et anneaux en relief, là où le dessin les peint */
    for(const f of [1,-1]){for(const s of [-1,1]){for(const h of [.48,1.78]){
          C.boite('uni',FER,.44,.17,.03,s*(W/2-.22),y+h,f*.085,0,0,0,.016);C.boite('uni',FER,.15,.15,.028,s*(W/2-.45),y+h,f*.085,0,0,Math.PI/4,.016);
          for(let i=0;i<3;i++)C.rond(0x55555c,.022,.03,.02,s*(W/2-.1-i*.15),y+h,f*.108,Math.PI/2,0,0,8,0)}}
      for(const s of [-1,1])anneau(C,s*.22,y+1.15,f*.11)}},
  claire(C){const W=2.45,H=2.05,y=.36,c=0x6f4a32;panneau(C,'claire',W,H,y);cadre(C,c,c,W,H,y,{haut:.2,deb:.15,bas:.17,debBas:.17,pied:.36})},
  lune(C){const W=2.3,H=2.3,y=.36,c=0x634333;panneau(C,'lune',W,H,y);
    for(const s of [-1,1])C.boite('laque',c,.19,H+.82,.2,s*(W+.19)/2,(H+.82)/2,0);
    for(const h of [y-.09,y+H+.09])C.boite('bois',c,W+.9,.18,.17,0,h,0);
    for(const f of [1,-1]){C.piece('bois',new T.TorusGeometry(1.065,.078,8,64),0x6d4a37,0,y+H/2-.02,f*.075);C.piece('contour',new T.TorusGeometry(1.065,.092,8,64),0,0,y+H/2-.02,f*.075)}},
  paravent(C){const w=1.02,H=2.3,a=.8,c=0x3f2c28,or=0xb99555;let x=0,z=0;const P=[];
    for(let i=0;i<4;i++){const r=i%2?0:a,x1=x+w*Math.cos(r),z1=z-w*Math.sin(r);P.push([(x+x1)/2,(z+z1)/2,r]);x=x1;z=z1}
    P.forEach(([px,pz,r],i)=>C.dans(px-x/2,0,pz-z/2,r,()=>{panneau(C,'p'+i,w-.02,H,.04,.03);C.boite('uni',c,w-.04,H-.04,.04,0,.04+H/2,0,0,0,0,0);
      for(const y of [.04,.04+H])C.boite('bois',c,w,.06,.09,0,y,0,0,0,0,.016);
      for(const s of [-1,1]){C.boite('bois',c,.045,H,.085,s*(w/2-.015),.04+H/2,0,0,0,0,.014);
        if((i===0&&s<0)||(i===3&&s>0))for(const y of [.09,H-.01])C.boite('uni',or,.075,.14,.1,s*(w/2-.025),y,0,0,0,0,.012)}}))},
  estrade(C){const W=2.7,D=1.55,H=.78,n=11,bois=[0x8b6344,0x815a3d,0x93694a];
    for(let i=0;i<n;i++)C.boite('bois',bois[(i*5)%3],W/n-.01,.11,D,-W/2+(i+.5)*W/n,H,0,0,0,0,.016);
    for(const s of [-1,1]){C.boite('bois',0x6d4a32,W-.08,.17,.09,0,H-.13,s*(D/2-.09));C.boite('bois',0x6d4a32,.09,.17,D-.2,s*(W/2-.09),H-.13,0);
      for(const t of [-1,1])C.boite('bois',0x7a553a,.19,H-.06,.19,s*(W/2-.17),(H-.06)/2,t*(D/2-.17))}
    const z0=D/2,pas=.36,X=.82;
    for(let i=1;i<3;i++)C.boite('bois',bois[i],2*X-.1,.09,.36,0,H-i*H/3,z0+i*pas-.17,0,0,0,.018);
    for(const s of [-1,1]){const L=Math.hypot(3*pas-.1,H),a=Math.atan2(H,3*pas-.1);C.boite('bois',0x76512f,.14,.25,L+.06,s*X,H/2,z0+(3*pas-.1)/2-.05,a,0,0,.026)}},
};
// turn: how far the drawing shows the object turned.
const ROOFS=[[195,260,.14,1,.85,.93,.9],[10,36,.36,1,.9,.95,1.08]];
const building=(build,...pictures)=>({building:true,build,turn:.78,pictures,hues:ROOFS});
const screen=(plan,hues,turn=.72,pictures=[plan])=>({build:SCREENS[plan],turn,pictures,hues});
const TOWN={
 shop:building(boutique,'b_front','b_shop','b_gable'),inn:building(auberge,'a_l','a_r','a_ur','a_gable'),
 bell_tower:building(cloche,'socle'),forge:building(forge,'f_porte','f_gable'),
 screen_stand:screen('cloison',B(1,1.01,1.1)),screen_paper:screen('shoji',B(1,1.01,1.06)),screen_painted:screen('fusuma',B(1.17,1.36,1.55)),
 door_iron:screen('porte',B(1.18,1.32,1.42)),screen_lattice:screen('claire',B(1.26,1.37,1.4)),moon_window:screen('lune',B(1.19,1.3,1.33)),
 folding_screen:screen('paravent',null,.1,['p0','p1','p2','p3']),platform:screen('estrade',B(1.06,1.13,1.27),.7,[])
};
export const EXPLORATION_JAPAN_TOWN_3D_V1=Object.freeze(Object.keys(TOWN));
export function explorationJapanTown3DV1(assetId){
 const [,kind,name]=/(?:^|\.)(building\.japan\.|decor\.japan_)([a-z_]+)_2p5d\.front\.01$/.exec(String(assetId??''))??[];
 return Object.hasOwn(TOWN,name??'')&&!!TOWN[name].building===kind.startsWith('building')?{name,turn:TOWN[name].turn}:null;
}
export const explorationJapanTownPictures3DV1=name=>TOWN[name].pictures.map(p=>'buildings/japon_'+p);
export function buildExplorationJapanTown3DV1(name,pictures,_filled,THREE){
 useThree(THREE);const C=new Chantier(),model=TOWN[name];model.build(C);
 const parts=C.parts({bois:veins(),laque:C.lots.laque&&lacquer(),...Object.fromEntries(model.pictures.map((p,i)=>[p,pictures[i]]))});
 if(model.hues)match(parts,model.hues);
 return parts;
}
