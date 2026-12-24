// The Japanese village, second part: bridge, pier, walls, gates, torii, lanterns,
// well and bamboo fence. Models validated by the author on 2026-12-24 (lots 15
// and 16 of the 3D workshop, colours matched to the drawings). Wood, stone and
// lacquer are painted here; only the wall, the doors and two letters are pictures.
import {T,useThree,Chantier,toit,match,random,painted,veins,stone,lacquer,BOIS,BOIS2,PIERRE} from './exploration-3d-japan-workshop-v1.js';
/* un mur : la peinture du dessin sur ses deux faces, sur un socle de pierre, coiffé de tuiles */
function mur(C,x,z,ry,L,bouts,H=1.35){
  C.dans(x,0,z,ry,()=>{const n=Math.max(1,Math.round(L/(H*1.6))),l=L/n;
    for(let i=0;i<n;i++)for(const s of [1,-1]){const g=new T.PlaneGeometry(l,H),uv=g.attributes.uv;if(i%2)for(let k=0;k<uv.count;k++)uv.setX(k,1-uv.getX(k));
      C.piece('mur',g,0xffffff,-L/2+(i+.5)*l,.14+H/2,s*.15,0,s>0?0:Math.PI,0,false)}
    for(const s of [1,-1]){C.boite('uni',0xded8ca,.06,H*.62,.3,s*(L/2-.03),.14+H*.69,0);C.boite('bois',BOIS,.08,H*.38,.32,s*(L/2-.04),.14+H*.19,0);
      C.boite('bois',BOIS2,.1,.07,.34,s*(L/2-.05),.14+H*.39,0)}
    for(let i=0,k=Math.max(2,Math.round(L/.8));i<k;i++)C.boite('uni',i%2?PIERRE:0x8f8d84,L/k,.15,.38,-L/2+(i+.5)*L/k,.075,0);
    C.boite('bois',BOIS2,L+.02,.09,.36,0,.14+H+.02,0);
    toit(C,L+(bouts?.02:.14),.36,.14+H+.3,.14+H+.04,bouts)});
}
function vantaux(C,w,h,y){
  for(const s of [1,-1])C.piece('porte',new T.PlaneGeometry(w,h),0xffffff,0,y+h/2,s*.045,0,s>0?0:Math.PI,0,false);
  C.boite('bois',BOIS2,w,h,.06,0,y+h/2,0,0,0,0,0);
}
function portail(C,ferme,l=1.5,appui=ferme){
  const H=2.05,x=l/2+.1;
  for(const s of [-1,1]){
    for(const z of ferme?[0]:[-.36,.36]){C.boite('bois',BOIS,.2,H,.2,s*x,.14+H/2,z);C.boite('uni',PIERRE,.3,.16,.3,s*x,.08,z)}
    if(appui){const dx=.55,dh=1.3;C.boite('bois',BOIS2,.12,Math.hypot(dx,dh),.12,s*(x+.08+dx/2),.1+dh/2,0,0,0,s*Math.atan2(dx,dh));C.boite('bois',BOIS2,dx-.1,.09,.09,s*(x+dx/2),.36,0)}
    else if(!ferme){for(const y of [.42,1.15,1.86])C.boite('bois',BOIS2,.1,.1,.72,s*x,y,0);C.boite('bois',BOIS2,.1,.1,.72,s*x,H-.02,0)}
    /* potence sous le toit */
    C.boite('bois',BOIS,.14,.14,1.15,s*x,H+.1,0);C.boite('bois',BOIS2,.16,.34,.16,s*x,H+.34,0);
  }
  C.boite('bois',BOIS,l+.62,.16,.2,0,H+.02,0);C.boite('bois',BOIS2,l+.5,.12,.14,0,H+.42,0);
  for(const c of [-1,1]){C.boite('bois',BOIS2,l+.7,.1,.1,0,H+.19,c*.52);for(let i=0;i<7;i++)C.rond(0x9a6a40,.045,.045,.16,-l/2-.2+i*(l+.4)/6,H+.25,c*.72,Math.PI/2,0,0,8,.01)}
  if(ferme){vantaux(C,l,1.74,.16);C.boite('bois',BOIS2,l,.12,.14,0,1.96,0);C.boite('uni',PIERRE,l,.14,.26,0,.07,0)}
  toit(C,l+.78,.82,H+.82,H+.26);
}
function arc(C){
  const L=1.95,W=.82,Y=x=>.3+.78*(1-(x/L)*(x/L)),rouge=0xc9573b,rouge2=0xa94430,N=26,bois=[0xd06a46,0xc4603f,0xd6734e];
  for(let i=0;i<N;i++){const a=-L+i*2*L/N,b=a+2*L/N,x=(a+b)/2,p=Math.atan2(Y(b)-Y(a),b-a);
    C.boite('bois',bois[(i*5)%3],Math.hypot(b-a,Y(b)-Y(a))-.008,.08,W*2,x,(Y(a)+Y(b))/2,0,0,0,p,.014);
    for(const s of [-1,1])C.barre(rouge2,[a,Y(a)-.14],[b,Y(b)-.14],.22,.14,s*(W+.02),.022)}
  for(const s of [-1,1]){const z=s*(W-.02);
    for(let i=0;i<14;i++){const a=-L+i*2*L/14,b=a+2*L/14;for(const [h,e] of [[.66,.1],[.44,.06],[.15,.06]])C.barre(e>.08?rouge:rouge2,[a,Y(a)+h],[b,Y(b)+h],e,e,z,.02)}
    for(let i=1;i<8;i++){const x=-L+i*2*L/8;C.boite('bois',rouge,.075,.66,.075,x,Y(x)+.33,z);C.rond(0x2b2a30,.04,.04,.03,x,Y(x)-.13,s*(W+.1),Math.PI/2,0,0,8,0)}
    for(const x of [-L,L]){C.boite('bois',rouge,.17,1.02,.17,x,Y(x)+.35,z);
      C.rond(0x2b2a30,.105,.115,.09,x,Y(x)+.9,z);C.rond(0x34333a,.05,.085,.05,x,Y(x)+.97,z);C.rond(0x2b2a30,.105,.06,.09,x,Y(x)+1.04,z);C.rond(0x34333a,.008,.1,.11,x,Y(x)+1.14,z)}
    for(const x of [-.95,.95]){C.boite('bois',rouge,.17,Y(x)-.1,.17,x,(Y(x)-.1)/2,s*(W-.12));C.boite('bois',rouge2,.3,.1,.22,x,Y(x)-.2,s*(W-.12))}
  }
  for(const x of [-.95,.95])C.boite('bois',rouge2,.13,.13,W*2,x,Y(x)-.16,0);
  for(const s of [-1,1])for(let i=0;i<2;i++){const x=s*(L+.12+i*.22),y=.27-i*.12;C.boite('bois',0xc8613e,.24,.1,W*1.86,x,y,0);C.boite('bois',rouge2,.2,y,W*1.7,x,y/2,0,0,0,0,.02)}
}
function ponton(C){
  const L=2.05,W=.82,y=.66,N=24,brun=[0xa9784a,0x9c6d42,0xb28152],rouge=0xbd503a,pied=0x7d5231;
  for(let i=0;i<N;i++){const x=-L+(i+.5)*2*L/N;C.boite('bois',brun[(i*5)%3],2*L/N-.01,.09,W*2.02,x,y,0,0,0,0,.014)}
  for(const s of [-1,1]){const z=s*W;
    C.boite('bois',pied,L*2+.04,.17,.14,0,y-.11,z);
    for(const h of [.56,.4,.17])C.boite('bois',rouge,L*2,h>.5?.09:.055,h>.5?.09:.055,0,y+h,z*.97,0,0,0,.018);
    for(let i=0;i<15;i++)if(i%5)C.boite('bois',rouge,.055,.52,.055,-L+i*2*L/15+.1,y+.28,z*.97,0,0,0,.018);
    for(let i=0;i<4;i++){const x=-L+i*2*L/3,bout=i===0||i===3,h=bout?.86:.7;C.boite('bois',pied,.15,h,.15,x,y+h/2-.05,z*.97);C.boite('uni',0x3a3a42,.19,.09,.19,x,y+h,z*.97);
      C.boite('bois',pied,.15,y-.1,.15,x,(y-.1)/2,z*.9)}
  }
  for(let i=0;i<4;i++)C.boite('bois',pied,.12,.12,W*2,-L+i*2*L/3,y-.14,0);
}
function corde(C,pts,r,couleur){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
  C.piece('uni',new T.TubeGeometry(c,60,r,8,false),couleur,0,0,0);C.piece('contour',new T.TubeGeometry(c,60,r+.012,8,false),0,0,0,0);
  /* les torons : de petits anneaux penchés le long de la corde */
  for(let i=1,n=Math.round(c.getLength()/(r*1.5));i<n;i++){const p=c.getPointAt(i/n),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),c.getTangentAt(i/n)),g=new T.TorusGeometry(r*1.02,r*.13,4,10);
    g.rotateY(.55);g.applyQuaternion(q);C.piece('uni',g,0x9b8250,p.x,p.y,p.z)}}
function pompon(C,x,y,z,s=1){C.rond(0x8c7448,.025*s,.025*s,.1*s,x,y-.05*s,z,0,0,0,6,.008);C.rond(0xd9c08a,.045*s,.05*s,.07*s,x,y-.13*s,z,0,0,0,9,.01);C.rond(0xcfb47c,.05*s,.1*s,.24*s,x,y-.28*s,z,0,0,0,11,.012);
  for(let i=0;i<9;i++){const a=i/9*6.283;C.boite('uni',0x8c7448,.008*s,.22*s,.008*s,x+Math.sin(a)*.078*s,y-.29*s,z+Math.cos(a)*.078*s,-Math.cos(a)*.2,0,Math.sin(a)*.2,0)}}
function torii(C){
  const rouge=0xd0503a,rouge2=0xb23c2a,noir=0x35323a;
  for(const s of [-1,1]){const x=s*1.08;
    C.rond(rouge,.15,.175,2.75,x*.985,1.5,0,0,0,s*.022,18,.018,'laque');
    C.rond(noir,.215,.225,.55,s*1.095,.275,0,0,0,0,18,.02,'laque');C.rond(0x55505a,.228,.228,.05,s*1.095,.55,0,0,0,0,18,.012);C.rond(0x55505a,.238,.238,.05,s*1.095,.03,0,0,0,0,18,.012)}
  /* les deux linteaux courbes : le noir dessus, le rouge dessous */
  const courbe=(x,y)=>y+.3*Math.pow(Math.abs(x)/2.05,2.6);
  for(let i=0,n=18;i<n;i++){const a=-2.05+i*4.1/n,b=a+4.1/n;
    C.barre(noir,[a,courbe(a,3.14)],[b,courbe(b,3.14)],.2,.4,0,.0);C.barre(0x4a4650,[a,courbe(a,3.265)],[b,courbe(b,3.265)],.05,.46,0,.0);
    if(Math.abs((a+b)/2)<1.85)C.barre(rouge,[a,courbe(a,2.95)],[b,courbe(b,2.95)],.19,.3,0,.0);
    for(const z of [-.2,.2])C.barre(0x17151a,[a,courbe(a,3.04)],[b,courbe(b,3.04)],.022,.022,z,0);
    for(const z of [-.23,.23])C.barre(0x17151a,[a,courbe(a,3.29)],[b,courbe(b,3.29)],.022,.022,z,0)}
  for(const s of [-1,1]){C.boite('bois',noir,.07,.24,.47,s*2.06,courbe(2.05,3.16),0,0,0,s*.33);C.boite('bois',rouge2,.06,.2,.3,s*1.86,courbe(1.85,2.95),0,0,0,s*.3)}
  C.boite('bois',rouge,3.25,.22,.16,0,2.28,0);for(const s of [-1,1])for(const c of [-1,1])C.boite('bois',rouge2,.14,.13,.08,s*1.08+c*.22,2.45,0,0,0,c*.12);
  /* la plaque dorée */
  C.boite('bois',rouge2,.14,.5,.14,0,2.63,0);C.boite('bois',0xc59a45,.46,.6,.07,0,2.62,.16,-.1);C.boite('bois',0x6f5128,.34,.48,.03,0,2.62,.205,-.1);
  for(const s of [-1,1])for(const t of [-1,1])C.rond(0xe0bb62,.035,.035,.03,s*.2,2.62+t*.27,.21+t*-.027,Math.PI/2,0,0,8,.008);
  const P=x=>[x,1.78+.46*Math.pow(x/1.08,2),.2];
  corde(C,[-1.12,-.75,-.4,0,.4,.75,1.12].map(P),.055,0xcdb37a);
  for(const x of [-.55,0,.55])pompon(C,x,P(x)[1]-.03,.21,1.25);
}
function lanterne(C){
  const p=0xb4b6ac,p2=0x9fa198,bloc=(c,w,h,y,d=w)=>C.boite('pierre',c,w,h,d,0,y,0,0,0,0,.03);
  const tronc=(c,rh,rb,h,y)=>C.rond(c,rh*1.414,rb*1.414,h,0,y,0,0,Math.PI/4,0,4,.022,'pierre');
  for(const s of [-1,1])for(const t of [-1,1])C.boite('pierre',(s*t>0)?p:p2,.72,.3,.72,s*.362,.15,t*.362);
  bloc(p,1.08,.24,.42);bloc(p2,.86,.14,.61);
  tronc(p,.25,.39,.34,.85);tronc(p2,.21,.25,.24,1.14);tronc(p,.34,.21,.3,1.41);
  bloc(p2,.82,.13,1.62);bloc(p,.98,.15,1.76);
  bloc(0x8f9188,.66,.52,2.09);
  for(let k=0;k<4;k++)C.dans(0,2.09,0,k*Math.PI/2,()=>{C.boite('uni',0x3d352c,.44,.38,.02,0,0,.335,0,0,0,0);C.piece('uni',new T.PlaneGeometry(.38,.32),0xffcf6e,0,0,.347,0,0,0,false);
    C.boite('pierre',p2,.035,.34,.03,0,0,.355,0,0,0,.012);C.boite('pierre',p2,.4,.035,.03,0,0,.355,0,0,0,.012);
    for(const s of [-1,1]){C.boite('pierre',p,.07,.44,.05,s*.225,0,.345,0,0,0,.014);C.boite('pierre',p,.52,.06,.05,0,s*.2,.345,0,0,0,.014)}});
  bloc(p,.84,.1,2.4);
  /* le toit de pierre : quatre pans creux aux coins relevés */
  const N=12,haut=(u,v)=>{const m=Math.max(Math.abs(u),Math.abs(v)),co=Math.pow(Math.abs(u*v),3);return 2.56+.46*Math.pow(1-m,1.35)+.16*co},pos=[];
  const P=(u,v,y)=>[u*.74,y,v*.74],q=(a,b,c,d)=>pos.push(...a,...b,...c,...a,...c,...d);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const u=-1+2*i/N,v=-1+2*j/N,U=u+2/N,V=v+2/N;
    q(P(u,v,haut(u,v)),P(u,V,haut(u,V)),P(U,V,haut(U,V)),P(U,v,haut(U,v)))}
  for(let i=0;i<N;i++){const u=-1+2*i/N,U=u+2/N;for(const [A,B] of [[[u,1],[U,1]],[[U,-1],[u,-1]],[[1,U],[1,u]],[[-1,u],[-1,U]]]){const a=haut(...A),b=haut(...B);
    q(P(A[0],A[1],a-.17),P(B[0],B[1],b-.17),P(B[0],B[1],b),P(A[0],A[1],a));q(P(0,0,2.45),P(B[0],B[1],b-.17),P(A[0],A[1],a-.17),P(0,0,2.45))}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const uv=[];for(let i=0;i<pos.length;i+=9){const v=j=>new T.Vector3(pos[i+j],pos[i+j+1],pos[i+j+2]),n=v(3).sub(v(0)).cross(v(6).sub(v(0))),plat=Math.abs(n.y)>.35*n.length();
    for(let j=0;j<9;j+=3){const x=pos[i+j],y=pos[i+j+1],z=pos[i+j+2];if(plat)uv.push(x*.7+.5,z*.7+.5);else uv.push((Math.abs(n.x)>Math.abs(n.z)?z:x)*.7+.5,(y-2.3)*.7)}}g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  C.piece('pierre',g,0xaaaca2,0,0,0);
  for(let i=0;i<N*2;i++){const u=-1+i/N,U=u+1/N;for(const [A,B] of [[[u,1],[U,1]],[[u,-1],[U,-1]],[[1,u],[1,U]],[[-1,u],[-1,U]]]){const a=new T.Vector3(...P(A[0],A[1],haut(...A))),b=new T.Vector3(...P(B[0],B[1],haut(...B)));
    for(const dy of [0,-.17]){const l=new T.CylinderGeometry(.014,.014,a.distanceTo(b)+.01,5);l.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()));C.piece('uni',l,0x3a3c36,(a.x+b.x)/2,(a.y+b.y)/2+dy,(a.z+b.z)/2,0,0,0,false)}}}
  bloc(p2,.34,.16,2.98);bloc(p,.26,.08,3.1);
  const prof=[[0,0],[.11,0],[.1,.04],[.17,.08],[.21,.16],[.2,.25],[.14,.32],[.06,.36],[0,.37]].map(q=>new T.Vector2(...q));
  C.piece('pierre',new T.LatheGeometry(prof,20),p,0,3.14,0);C.piece('contour',new T.LatheGeometry(prof.map(v=>new T.Vector2(v.x*1.09,v.y*1.05-.008)),20),0,0,3.14,0);
}
function enseigne(C,letters){
  const bois=0x7a5537,bois2=0x5e4029,fonce=0x2e2622;
  C.rond(bois,.165,.175,3.5,.72,1.75,0,0,Math.PI/4,0,4,.02,'laque');C.boite('bois',bois2,.28,.06,.28,.72,3.52,0);
  C.boite('bois',bois,1.45,.13,.14,.03,2.92,0);C.boite('bois',bois2,.11,.7,.11,.42,2.66,0,0,0,.78);
  /* le petit toit de planches */
  for(const s of [-1,1]){C.dans(-.12,0,0,0,()=>{const a=s*.55,y=3.12,z=s*.27;
    C.boite('bois',0x6b4a30,1.22,.05,.66,0,y,z,a);for(let i=0;i<6;i++)C.boite('bois',[0x8a6443,0x7d5a3b,0x946c49][i%3],.19,.04,.7,-.505+i*.202,y+.045,z,a,0,0,.016);
    C.boite('bois',bois2,1.3,.07,.08,0,y-.17,s*.56,a)})}
  C.boite('bois',bois2,1.3,.09,.11,-.12,3.34,0);
  const x=-.4;
  corde(C,[[x-.2,2.42,0],[x-.17,2.72,0],[x,2.84,0],[x+.17,2.72,0],[x+.2,2.42,0]],.018,0x3a302a);
  const prof=[];for(let i=0;i<=20;i++){const t=i/20,y=-.62+1.24*t;prof.push(new T.Vector2(.27+.17*Math.pow(Math.sin(t*Math.PI),.6),y))}
  const papier=painted('paper',1024,512,g=>{const d=g.createRadialGradient(512,330,30,512,300,430);d.addColorStop(0,'#fff0b4');d.addColorStop(.35,'#f7cf8c');d.addColorStop(1,'#c4955f');g.fillStyle=d;g.fillRect(0,0,1024,512);
    for(let y=12;y<512;y+=25){g.fillStyle='rgba(120,85,45,.38)';g.fillRect(0,y,1024,3);g.fillStyle='rgba(255,250,225,.55)';g.fillRect(0,y+3,1024,3)}
    /* les deux caractères du dessin, devant et derrière */
    g.globalCompositeOperation='multiply';for(const cx of [512,0,1024])g.drawImage(letters,cx-84,66,168,372)});
  const geo=new T.LatheGeometry(prof,40,-Math.PI);C.piece('papier',geo,0xffffff,x,1.86,0,0,0,0,false);C.piece('contour',new T.LatheGeometry(prof.map(v=>new T.Vector2(v.x+.016,v.y)),40),0,x,1.86,0);
  for(const [y,r] of [[2.52,.29],[1.2,.29]]){C.rond(fonce,r,r,.13,x,y,0,0,0,0,24,.016);C.rond(0x6a4a2c,r+.012,r+.012,.025,x,y+(y>2?-.04:.04),0,0,0,0,24,0)}
  C.rond(0xffc765,.22,.22,.02,x,2.592,0,0,0,0,20,0);
  pompon(C,x,1.14,0,1.5);
  return papier;
}
function seau(C,x,y,z,anse){
  C.rond(0x8a5c36,.2,.16,.36,x,y,z,0,0,0,14,.016);C.rond(0x2b3a40,.172,.172,.012,x,y+.178,z,0,0,0,14,0);
  for(let i=0;i<14;i++){const a=i/14*6.283;C.boite('uni',0x5a3a22,.012,.34,.012,x+Math.sin(a)*.183,y,z+Math.cos(a)*.183,0,a,0,0)}
  for(const d of [-.1,.11])C.rond(0x34302e,.188+d*.2,.186+d*.2,.035,x,y+d,z,0,0,0,14,.008);
  if(anse)corde(C,[[x-.18,y+.17,z],[x-.12,y+.36,z],[x,y+.42,z],[x+.12,y+.36,z],[x+.18,y+.17,z]],.02,0xb59a66);
  else for(const s of [-1,1])C.boite('bois',0x7a4f2e,.05,.14,.08,x+s*.19,y+.22,z);
}
function puits(C){
  const r=random(9),R=.98,tons=[0xa3a69c,0x8e9288,0x98988c,0xb0b0a4];
  {const g=new T.CylinderGeometry(R-.12,R-.12,1.02,28,1,true);g.scale(-1,1,1);C.piece('pierre',g,0x55584e,0,.51,0,0,0,0,false)}
  for(let rang=0;rang<3;rang++){const n=14,y=.17+rang*.34;
    for(let i=0;i<n;i++){const a=(i+rang*.5+(r()-.5)*.14)/n*6.283;C.dans(Math.sin(a)*R,y,Math.cos(a)*R,a,()=>{
      const w=6.283*R/n*(.94+r()*.06),h=.33*(.9+r()*.12),g=new T.BoxGeometry(w,h,.34,3,3,3),P=g.attributes.position,v=new T.Vector3(),e=new T.Vector3(w/2,h/2,.17),n3=[];
      for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k);const c=v.clone().clamp(e.clone().multiplyScalar(-1).addScalar(.07),e.clone().addScalar(-.07));v.sub(c);if(v.lengthSq()>0)v.normalize().multiplyScalar(.07);v.add(c);P.setXYZ(k,v.x,v.y,v.z)}
      g.computeVertexNormals();C.piece('pierre',g,tons[(i+rang*2)%4],0,0,0);const o=g.clone();o.scale(1+.026/w,1+.026/h,1.07);C.piece('contour',o,0,0,0,0)})}}
  C.rond(0x1c2b2c,R-.13,R-.13,.02,0,.42,0,0,0,0,28,0);C.rond(0x2f4a4c,R-.4,R-.4,.022,0,.425,0,0,0,0,24,0);
  for(const s of [-1,1]){C.rond(0x7b5232,.12,.125,3.1,s*1.12,1.55,0,0,Math.PI/4,0,4,.02,'laque');C.boite('bois',0x5e3f27,.12,.55,.12,s*.93,2.82,0,0,0,s*.75)}
  C.rond(0x86592f,.11,.11,2.05,0,1.96,0,0,0,Math.PI/2,16,.018);
  for(let i=0;i<7;i++){const g=new T.TorusGeometry(.125,.028,7,18);C.piece('uni',g,0xc4a56c,-.16+i*.053,1.96,0,0,Math.PI/2);C.piece('contour',new T.TorusGeometry(.125,.037,7,18),0,-.16+i*.053,1.96,0,0,Math.PI/2)}
  corde(C,[[.06,1.86,.11],[.06,1.62,.11],[.06,1.45,.11]],.022,0xc4a56c);
  /* la manivelle */
  C.rond(0x3d3a38,.035,.035,.26,1.3,1.96,0,0,0,Math.PI/2);C.boite('uni',0x3d3a38,.05,.3,.05,1.42,1.83,0);C.rond(0x86592f,.045,.045,.22,1.52,1.7,0,0,0,Math.PI/2);
  seau(C,.06,1.02,.11,true);seau(C,-.82,1.18,.62,false);
  C.boite('bois',0x6f4a2d,2.5,.14,.16,0,3.08,0);
  toit(C,2.5,.8,3.66,3.12);
}
function cloture(C){
  const r=random(23),W=1.72,H=2.3;
  for(let i=0,n=26;i<n;i++){const x=-W+.14+i*(2*W-.28)/(n-1),h=H-.14+(r()-.5)*.03,jaune=[0xb5b552,0xa9ad4a,0xbdbb5c][i%3],vert=[0x76893a,0x6b8034,0x7f9140][i%3];
    C.rond(jaune,.062,.062,h*.46,x,h*.77,0,0,0,0,9,.012);C.rond(vert,.064,.064,h*.54,x,h*.27,0,0,0,0,9,.012);
    for(const y of [.22,.66,1.14,1.64])C.rond(0x55662a,.071,.071,.022,x,y+r()*.14,0,0,0,0,9,0);
    C.rond(0xd8cf86,.045,.045,.012,x,h+.006,0,0,0,0,9,0)}
  for(const s of [-1,1]){C.rond(0x8a5c36,.125,.135,H+.12,s*W,(H+.12)/2,0,0,0,0,14,.018);C.rond(0xb98a58,.11,.11,.02,s*W,H+.13,0,0,0,0,14,.008);C.rond(0x5e3f27,.075,.075,.022,s*W,H+.132,0,0,0,0,14,0)}
  for(const y of [2.03,1.27,.5])for(const s of [-1,1]){const z=s*.125;
    C.rond(0xa8ad4c,.068,.068,2*W+.3,0,y,z,0,0,Math.PI/2,10,.014);
    for(const x of [-1.2,-.3,.7,1.45])C.rond(0x5f7030,.077,.077,.025,x+y*.12,y,z,0,0,Math.PI/2,10,0);
    for(const c of [-1,1])C.rond(0xdcd08c,.048,.048,.014,c*(W+.155),y,z,0,0,Math.PI/2,10,0);
    for(const x of [-W,-.62,.62,W]){const xx=Math.abs(x)===W?x*.93:x;for(const a of [-.7,.7])C.boite('uni',0x4a3120,.035,.21,.03,xx,y,z+s*.07,0,0,a,.012);
      for(const a of [-.5,.5])C.boite('uni',0x4a3120,.022,.13,.022,xx+a*.09,y+.13,z+s*.06,0,0,-a,.008)}}
}
const GRIS=[0,360,0,.22],ROUGE=[350,22,.5,1],BRUN=[10,36,.36,1];
const HUES={torii:[[...ROUGE,.93,1.07,1.1],[28,55,.25,.8,.81,.78,.84]],stone_lantern:[[...GRIS,.885,.875,.85]],
  sushi_lantern:[[...BRUN,1.1,1.2,1.34]],well:[[...BRUN,.9,1.02,1.26],[200,280,.12,1,.89,.86,.81],[...GRIS,.81,.8,.78]],
  fence:[[45,100,.3,1,.92,.92,1.09],[...BRUN,.95,1.07,1.35]]};
// turn: how far the drawing shows the object turned. A bridge has its deck along
// z, at `deck`, for a length of `length`; `arch` is the rise of its middle.
const lengthwise=build=>C=>C.dans(0,0,0,Math.PI/2,()=>build(C));
const WORKS={
 arch:{build:lengthwise(arc),bridge:{length:3.9,deck:.34}},
 pier:{build:lengthwise(ponton),bridge:{length:4.1,deck:.705}},
 wall:{build:C=>mur(C,0,0,0,3.2),turn:.72,pictures:['mur']},
 wall_corner:{build:C=>{mur(C,-1.045,0,0,2.25,[true,false]);mur(C,.08,-1.125,Math.PI/2,2.25,[false,true]);C.boite('bois',BOIS,.36,1.4,.36,.08,.84,0);C.boite('uni',PIERRE,.44,.16,.44,.08,.08,0);
    C.rond(0x555b69,.15,.17,.2,.08,1.88,0,0,0,0,12)},turn:-3.93,pictures:['mur']},
 gate:{build:C=>portail(C,true,1.3),turn:.62,pictures:['porte']},
 gate_open:{build:C=>portail(C,false,1.25),turn:.62},
 gate_wall:{build:C=>{portail(C,true,1.35,false);mur(C,-1.82,0,0,1.85);mur(C,1.82,0,0,1.85)},turn:.75,pictures:['mur','porte']},
 torii:{build:torii,turn:.72},
 stone_lantern:{build:lanterne,turn:-.78},
 sushi_lantern:{build:enseigne,turn:.45,pictures:['kanji']},
 well:{build:puits,turn:.7},
 fence:{build:cloture,turn:-.7}
};
export const EXPLORATION_JAPAN_WORKS_3D_V1=Object.freeze(Object.keys(WORKS));
export function explorationJapanWork3DV1(assetId){
 const name=/(?:^|\.)(?:bridge|decor)\.japan_([a-z_]+?)(?:_2p5d)?\.[a-z_]+\.01$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(WORKS,name??'')?{name,turn:WORKS[name].turn??0,bridge:WORKS[name].bridge??null}:null;
}
export const explorationJapanWorkPictures3DV1=name=>(WORKS[name].pictures??[]).map(p=>'decor/japon_'+p);
export function buildExplorationJapanWork3DV1(name,pictures,_filled,THREE){
 useThree(THREE);const C=new Chantier(),work=WORKS[name],own=Object.fromEntries((work.pictures??[]).map((p,i)=>[p,pictures[i]]));
 const paper=work.build(C,own.kanji);
 const parts=C.parts({bois:veins(),pierre:C.lots.pierre&&stone(),laque:C.lots.laque&&lacquer(),papier:paper,...own});
 if(HUES[name])match(parts,HUES[name]);
 return parts;
}
