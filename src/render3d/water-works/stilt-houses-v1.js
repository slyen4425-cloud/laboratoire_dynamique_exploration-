// Les quatre maisons sur pilotis du lot 20.
import {atelier} from './walls-v1.js';
/* petite lucarne posée sur le pan de toit du côté s */
function lucarne(A,o){const {V,quad,maille,barre}=A,{s,z,larg,Y,hm,hf}=o,pente=(hf-hm)/(larg/2),toitY=x=>Y+hf+.09-x*pente;
  const l=.34,xf=larg*.43,y0=toitY(xf)-.02,h=.27,y1=y0+h,yf=y1+.14,xi=(Y+hf+.09-y1)/pente,xr=(Y+hf+.09-yf)/pente,P=(x,y,dz)=>V(s*x,y,z+dz);
  quad([P(xf,y0,s*l/2),P(xf,y0,-s*l/2),P(xf,y1,-s*l/2),P(xf,y1,s*l/2)],'lucarne',{dehors:V(s,0,0),uv:[0,0,1,.74]});
  maille([s*xf,y1,z+s*l/2,s*xf,y1,z-s*l/2,s*xf,yf,z],[0,.74,1,.74,.5,1],'lucarne',{dehors:V(s,0,0)});
  for(const d of [1,-1]){maille([s*xf,y0,z+d*l/2,s*xf,y1,z+d*l/2,s*xi,y1,z+d*l/2],[0,0,0,1,1,1],'poutre',{dehors:V(0,0,d),l:.8});
    quad([P(xf+.06,y1-.04,d*(l/2+.06)),P(xi-.04,y1-.04,d*(l/2+.06)),P(xr-.04,yf+.02,0),P(xf+.06,yf+.02,0)],'toit',{dehors:V(0,1,d),uv:[0,0,.3,.35]});
    barre(P(xf+.05,y1-.04,d*(l/2+.05)),P(xf+.05,yf+.02,0),.03)}
  barre(P(xf+.06,yf+.03,0),P(xr,yf+.03,0),.045)}

/* garde-corps à croisillons entre deux points */
function rambarde(A,a,b,h=.22){const {V,barre}=A,n=Math.max(1,Math.round(a.distanceTo(b)/.28)),up=y=>V(0,y,0);
  for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);barre(p,p.clone().add(up(h+.02)),.045)}
  barre(a.clone().add(up(h)),b.clone().add(up(h)),.045);
  for(let i=0;i<n;i++){const p=a.clone().lerp(b,i/n),q=a.clone().lerp(b,(i+1)/n);barre(p.clone().add(up(.02)),q.clone().add(up(h-.02)),.022);barre(p.clone().add(up(h-.02)),q.clone().add(up(.02)),.022)}}

function auberge(A){const {V,quad,maille,boite,barre,carte,plancher,pilotis,pignon,toit,tonneau,anneau}=A;
  const larg=1.3,long=1.85,H=.86,hm=.74,hf=1.34,x0=-larg/2,x1=larg/2,z0=-long/2,z1=long/2,Y=H;
  plancher(x0-.72,x1+.3,z0-.08,z1+.2,Y);
  pilotis(x0-.72,x1+.3,z0-.08,z1+.2,Y,{nz:4});
  pignon(larg,z1,1,Y,hm,hf,'pignon');pignon(larg,z0,-1,Y,hm,hf,'pignon');
  for(const x of [x0,x1])quad([V(x,Y,x<0?z0:z1),V(x,Y,x<0?z1:z0),V(x,Y+hm,x<0?z1:z0),V(x,Y+hm,x<0?z0:z1)],'long',{dehors:V(x<0?-1:1,0,0)});
  for(const x of [x0,x1]){barre(V(x,Y+hm*.36,z0),V(x,Y+hm*.36,z1),.038);barre(V(x,Y+.03,z0),V(x,Y+hm*.36,-long/6),.032);barre(V(x,Y+.03,z1),V(x,Y+hm*.36,long/6),.032)}
  for(const x of [x0,x1]){for(const z of [z0,-long/6,long/6,z1])barre(V(x,Y,z),V(x,Y+hm,z),z===z0||z===z1?.075:.05);for(const y of [.03,hm])barre(V(x,Y+y,z0),V(x,Y+y,z1),.055)}
  toit({larg,z0,z1,Y,hm,hf,ov:.17,av:.13});
  lucarne(A,{s:-1,z:.12,larg,Y,hm,hf});
  /* cheminée au fond */
  boite(-.42,-.18,Y+hf-.4,Y+hf+.36,z0+.12,z0+.36,'chemin');boite(-.45,-.15,Y+hf+.36,Y+hf+.42,z0+.09,z0+.39,'chemin',{uv:[0,.9,1,1]});
  /* banne rayée et table sur la terrasse */
  const ya=Y+hm-.14,b0=V(x0-.46,ya-.17,-.02),b1=V(x0-.46,ya-.17,z0+.12),a0=V(x0-.01,ya+.06,-.02),a1=V(x0-.01,ya+.06,z0+.12);
  quad([b1,b0,a0,a1],'banne',{dehors:V(-.4,1,0)});quad([V(b1.x,b1.y-.06,b1.z),V(b0.x,b0.y-.06,b0.z),b0,b1],'banne',{dehors:V(-1,0,0),uv:[0,0,1,.18]});
  for(const p of [b0,b1])barre(V(p.x+.02,p.y,p.z),V(x0,p.y-.2,p.z),.022);
  boite(x0-.5,x0-.14,Y+.2,Y+.24,-.6,-.2,'plancher');for(const [x,z] of [[x0-.47,-.57],[x0-.17,-.57],[x0-.47,-.23],[x0-.17,-.23]])barre(V(x,Y,z),V(x,Y+.2,z),.03);
  carte('plante',x0-.3,Y,.38,.2,-.6);carte('plante',x0-.45,Y,z0+.12,.2,-.6);
  rambarde(A,V(x0-.7,Y,z0-.06),V(x0-.7,Y,z1+.18));rambarde(A,V(x0-.7,Y,z0-.06),V(x0,Y,z0-.06));rambarde(A,V(x0-.7,Y,z1+.18),V(-.34,Y,z1+.18));
  rambarde(A,V(x1+.28,Y,z1+.18),V(x1+.28,Y,z0-.06));
  /* pièce du bas, sous la maison */
  const bx0=-.42,bx1=x1-.04,bz=z1-.08,by=.12;
  quad([V(bx0,by,bz),V(bx1,by,bz),V(bx1,Y-.06,bz),V(bx0,Y-.06,bz)],'bas',{dehors:V(0,0,1)});
  for(const [x,s] of [[bx0,-1],[bx1,1]])quad([V(x,by,0),V(x,by,bz),V(x,Y-.06,bz),V(x,Y-.06,0)],'bas',{dehors:V(s,0,0),uv:[.3,0,.75,1]});
  quad([V(bx0,by,0),V(bx1,by,0),V(bx1,Y-.06,0),V(bx0,Y-.06,0)],'bas',{dehors:V(0,0,-1),uv:[.3,0,.75,1]});
  for(const x of [bx0,(bx0+bx1)/2,bx1])barre(V(x,by,bz),V(x,Y-.06,bz),.05);
  /* ponton du bas, tonneaux et escalier */
  const L=.34,lz=z1+.78;plancher(-.34,.42,z1-.06,lz,L);pilotis(-.34,.42,z1+.1,lz,L,{haut:(x,z)=>z>lz-.1?.2:0});
  tonneau(-.2,L,z1+.24,.12,.27);tonneau(.08,L,z1+.12,.11,.25);
  const e0=V(.3,L,z1+.38),e1=V(x1+.22,Y,z1+.22),n=8;
  for(let i=1;i<=n;i++){const p=e0.clone().lerp(e1,i/n);boite(p.x-.085,p.x+.02,p.y-.03,p.y+.012,p.z-.14,p.z+.14,'plancher',{uv:[0,0,.3,1]})}
  for(const d of [-.15,.15]){const a=e0.clone().add(V(0,0,d)),b=e1.clone().add(V(0,0,d));barre(a,b,.04);if(d>0)rambarde(A,a,b,.2)}
  plancher(x1-.02,x1+.3,z1,z1+.38,Y-.004);
  /* lanterne et lierre */
  barre(V(x1+.02,Y+hm+.02,z1+.1),V(x1+.2,Y+hm+.02,z1+.1),.025);carte('lanterne',x1+.19,Y+hm-.21,z1+.1,.21,0,1.1);
  carte('lierre',x0+.04,Y-.55,z1+.06,1.12,0);carte('lierre2',x0-.2,Y+hm-.34,z0+.2,.55,-1.57)}

function moulin(A){const {V,quad,maille,boite,barre,carte,plancher,pilotis,pignon,toit,tonneau,anneau,rond,g,mat}=A;
  const larg=1.46,long=1.45,y0=.32,hm=.96,hf=1.6,x0=-larg/2,x1=larg/2,z0=-long/2,z1=long/2,Y=y0;
  pilotis(x0+.06,x1-.06,z0+.06,z1-.06,y0+.04,{R:.065});
  for(const [z,s] of [[z1,1],[z0,-1]])pignon(larg,z,s,Y,hm,hf,'pignon');
  for(const [x,s] of [[x1,1],[x0,-1]])quad([V(x,Y,s>0?z1:z0),V(x,Y,s>0?z0:z1),V(x,Y+hm,s>0?z0:z1),V(x,Y+hm,s>0?z1:z0)],'cote',{dehors:V(s,0,0)});
  /* colombages et chaînes d'angle */
  for(const z of [z1,z0]){barre(V(x0,Y+hm-.05,z),V(x1,Y+hm-.05,z),.075);for(const x of [-.28,.3])barre(V(x,Y+hm-.05,z),V(x,Y+hf-Math.abs(x)*(hf-hm)/(larg/2)-.03,z),.06)}
  for(const x of [x0,x1])for(const z of [z0,z1])for(let i=0;i<7;i++){const d=i%2?.07:.05;boite(x-d,x+d,Y+i*hm/7,Y+(i+1)*hm/7-.008,z-d,z+d,'pierre2',{uv:[.1*i,.1,.1*i+.3,.4]})}
  for(const x of [x0,x1])barre(V(x,Y,z0),V(x,Y,z1),.09);for(const z of [z0,z1])barre(V(x0,Y,z),V(x1,Y,z),.09);
  toit({larg,z0,z1,Y,hm,hf,ov:.17,av:.14,faite:'pierre2'});
  lucarne(A,{s:1,z:-.12,larg,Y,hm,hf});
  boite(-.5,-.2,Y+hm,Y+hf+.3,z0+.1,z0+.4,'chemin');boite(-.54,-.16,Y+hf+.3,Y+hf+.38,z0+.06,z0+.44,'pierre2',{uv:[0,0,.5,.2]});boite(-.42,-.28,Y+hf+.38,Y+hf+.46,z0+.18,z0+.32,'poutre',{uv:[0,0,.2,1]});
  /* la roue à aubes, devant le pignon : deux jantes, huit rayons, des aubes entre les jantes */
  const C=V(-.08,.8,z1+.24),R=.66,P=(a,r,dz=0)=>V(C.x+Math.cos(a)*r,C.y+Math.sin(a)*r,C.z+dz),N=14;
  /* jantes d'un seul tenant : couronne avant, couronne arrière et chant, le fil du bois suit le cercle */
  const M=40;for(const [dz,ep] of [[.1,.05],[-.1,.04]])for(let i=0;i<M;i++){const a=i/M*6.2832,b=(i+1)/M*6.2832,t=k2=>1-Math.abs((k2/10)%2-1),uv=[.1+.5*t(i),.3,.1+.5*t(i+1),.7],Ri=R-.11;
    quad([P(a,R,dz+ep/2),P(b,R,dz+ep/2),P(b,Ri,dz+ep/2),P(a,Ri,dz+ep/2)],'poutre',{dehors:V(0,0,1),uv,l:1});
    quad([P(a,R,dz-ep/2),P(b,R,dz-ep/2),P(b,Ri,dz-ep/2),P(a,Ri,dz-ep/2)],'poutre',{dehors:V(0,0,-1),uv,l:.6});
    for(const [r,s2] of [[R,1],[Ri,-1]])quad([P(a,r,dz-ep/2),P(b,r,dz-ep/2),P(b,r,dz+ep/2),P(a,r,dz+ep/2)],'poutre',{dehors:V(Math.cos(a)*s2,Math.sin(a)*s2,0),uv,l:.7})}
  for(let i=0;i<8;i++){const a=i/8*6.2832+.2;barre(P(a,.09,.1),P(a,R-.08,.1),.075);}
  for(let i=0;i<N;i++){const a=(i+.5)/N*6.2832,u=V(-Math.sin(a),Math.cos(a),0);
    quad([P(a,R-.04,-.13),P(a,R-.04,.13),P(a,R+.11,.13),P(a,R+.11,-.13)],'poutre',{dehors:u,uv:[0,.1,.5,.9],l:.95})}
  barre(P(0,0,-.24),P(0,0,.3),.12);
  for(const dz of [.09,-.09]){const m=new THREE_.Mesh(new THREE_.TorusGeometry(.085,.022,8,20),mat('poutre',.55,{teinte:0x9aa0a8}));m.position.set(C.x,C.y,C.z+dz+.035);g.add(m)}
  for(const x of [C.x-.5,C.x+.3]){boite(x-.055,x+.055,-.12,C.y+.05,C.z+.2,C.z+.31,'pieu');boite(x-.07,x+.07,C.y-.07,C.y+.07,C.z+.185,C.z+.325,'poutre',{uv:[0,0,.25,1]})}
  barre(V(C.x-.56,C.y,C.z+.255),V(C.x+.36,C.y,C.z+.255),.085);barre(V(C.x-.5,.16,C.z+.255),V(C.x+.3,.16,C.z+.255),.06);
  /* terrasse couverte sur le côté */
  const D=.66,px=x1+.82;plancher(x1,px,z0-.04,z1-.14,D);pilotis(x1+.06,px,z0-.04,z1-.14,D,{haut:(x)=>x>px-.1?.2:0,nx:2,nz:3});
  const ha=Y+hm+.02,hb=Y+hm-.24,a0=V(x1,ha,z1-.3),a1=V(x1,ha,z0-.1),b0=V(px+.08,hb,z1-.3),b1=V(px+.08,hb,z0-.1);
  quad([b0,b1,a1,a0],'auvent',{dehors:V(.3,1,0)});quad([b0,b1,a1,a0].map(p=>V(p.x,p.y-.04,p.z)),'auvent',{dehors:V(0,-1,0),l:.5});barre(b0,b1,.06);barre(a0,b0,.045);barre(a1,b1,.045);
  for(const z of [b0.z-.03,b1.z+.04]){barre(V(px,D,z),V(px,hb-.02,z),.075);barre(V(px,hb-.22,z),V(px-.2,hb-.02,z),.035)}
  tonneau(x1+.5,D,z0+.22,.16,.34);tonneau(x1+.18,D,z0+.14,.13,.28);carte('sac',x1+.2,D,.12,.27,1.3);carte('sac',x1+.22,D,-.1,.27,1.5);
  carte('lanterne',px+.09,hb-.26,z1-.3,.23,.6,1.1);
  carte('lierre',x1+.09,.42,z1+.03,.82,.75);carte('lierre2',x0+.06,.75,z1+.05,.6,0)}

function hangar(A){const {V,quad,boite,barre,carte,dome,plancher,pilotis,pignon,toit,tonneau,anneau,rond}=A;
  const larg=1.5,long=1.36,H=.74,hm=.76,hf=1.34,x0=-larg/2,x1=larg/2,z0=-long/2,z1=long/2,Y=H,PX1=x1+.72,PZ1=z1+.88;
  plancher(x0-.12,PX1,z0-.1,PZ1,Y);
  pilotis(x0-.12,PX1,z0-.1,PZ1,Y,{haut:(x,z)=>z>PZ1-.1||x>PX1-.1||x<x0-.05?.22:0,nx:5,nz:4});
  pignon(larg,z1,1,Y,hm,hf,'pignon');pignon(larg,z0,-1,Y,hm,hf,'long',{teinte:0xe8e0d8});
  for(const [x,s] of [[x0,-1],[x1,1]])quad([V(x,Y,s<0?z0:z1),V(x,Y,s<0?z1:z0),V(x,Y+hm,s<0?z1:z0),V(x,Y+hm,s<0?z0:z1)],'long',{dehors:V(s,0,0)});
  for(const x of [x0,x1])for(const z of [z0,z1])barre(V(x,Y,z),V(x,Y+hm,z),.085);
  toit({larg,z0,z1,Y,hm,hf,ov:.18,av:.14});
  /* devant la porte : nasse, jarre, petites caisses */
  dome('casier',-.5,Y,z1+.24,.19,.33);
  boite(-.3,-.1,Y,Y+.18,z1+.2,z1+.38,'caisse');carte('jarre',-.2,Y+.18,z1+.29,.2,-.6);boite(-.2,0,Y,Y+.15,z1+.42,z1+.6,'caisse');
  tonneau(.62,Y,z1+.16,.16,.36);boite(.82,.98,Y,Y+.2,z1+.04,z1+.2,'caisse');
  /* potence et sa charge */
  const G=V(x1+.56,Y,z1+.02);boite(G.x-.15,G.x+.15,Y,Y+.1,G.z-.15,G.z+.15,'caisse');boite(G.x-.11,G.x+.11,Y+.1,Y+.3,G.z-.11,G.z+.11,'caisse');
  barre(V(G.x,Y+.3,G.z),V(G.x,Y+1.05,G.z),.1);boite(G.x-.07,G.x+.07,Y+1.05,Y+1.09,G.z-.07,G.z+.07,'poutre',{uv:[0,0,.2,1]});
  const bout=V(G.x+.5,Y+1.14,G.z+.3),pied=V(G.x,Y+.92,G.z);barre(pied,bout,.07);barre(V(G.x,Y+.6,G.z),pied.clone().lerp(bout,.55),.05);
  for(const d of [-.035,.035]){const m=new THREE_.Mesh(new THREE_.TorusGeometry(.065,.025,8,18),A.mat('poutre',.85,{teinte:0xd8bd90}));m.position.set(bout.x,bout.y,bout.z+d);m.rotation.y=-.5;A.g.add(m)}
  const c=V(bout.x+.06,Y+.34,bout.z),haut=V(c.x,Y+.82,c.z);barre(V(c.x,bout.y,c.z),haut,.018);
  for(const [a,b] of [[-.13,.09],[.13,.09],[.13,-.09],[-.13,-.09]])barre(haut,V(c.x+a,c.y+.16,c.z+b),.014);
  boite(c.x-.15,c.x+.15,c.y-.04,c.y+.17,c.z-.11,c.z+.11,'caisse');carte('colis',c.x,c.y-.07,c.z+.115,.27,0,1);
  /* cordage lové et lanterne */
  const rx=PX1-.3,rz=PZ1-.3;quad([V(rx-.17,Y+.012,rz+.17),V(rx+.17,Y+.012,rz+.17),V(rx+.17,Y+.012,rz-.17),V(rx-.17,Y+.012,rz-.17)],'rouleau',{alpha:true,dehors:V(0,1,0),l:1});
  barre(V(x1,Y+.62,z1+.02),V(x1+.08,Y+.62,z1+.1),.02);carte('lanterne',x1+.08,Y+.39,z1+.1,.22,-.6,1.1)}

function cabane(A){const {V,quad,maille,boite,barre,rond,anneau,carte,dome,nappe,tonneau,r,g,mat}=A;
  /* dimensions : largeur du pignon, longueur, hauteurs du plancher, des murs et du faîte */
  const larg=1.0,long=1.36,H=.66,hm=.72,hf=1.28,x0=-larg/2,x1=larg/2,z0=-long/2,z1=long/2,Y=H;
  /* plancher d'un seul rectangle, en lames */
  const PX0=x0-.14,PX1=1.62,PZ0=z0-.12,PZ1=z1+.16,n=Math.round((PX1-PX0)/.34);
  for(let i=0;i<n;i++){const a=PX0+(PX1-PX0)*i/n,b=PX0+(PX1-PX0)*(i+1)/n;
    quad([V(a,Y,PZ1),V(b,Y,PZ1),V(b,Y,PZ0),V(a,Y,PZ0)],'auvent',{dehors:V(0,1,0),l:1,teinte:0xe6d8c4,uv:i%2?[0,0,.5,1]:[.5,0,1,1]})}
  for(const [a,b] of [[V(PX0,0,PZ1),V(PX1,0,PZ1)],[V(PX1,0,PZ1),V(PX1,0,PZ0)],[V(PX1,0,PZ0),V(PX0,0,PZ0)],[V(PX0,0,PZ0),V(PX0,0,PZ1)]])barre(a.setY(Y-.055),b.setY(Y-.055),.1);
  /* pieux en rangées régulières, cordages et jambes de force */
  const xs=[PX0+.02,x0+.34,x1,1.06,PX1-.02],zs=[PZ0+.02,0,PZ1-.02];
  xs.forEach((x,i)=>zs.forEach((z,j)=>{const bord=i===0||i===4||j!==1,haut=bord&&!(j===0&&i<3)&&!(i===0&&j===2)?Y+.2:Y-.06;
    rond(x,z,.052,-.12,haut,'pieu');if(haut>Y){anneau(x,haut-.05,z,.052);anneau(x,haut-.075,z,.052);boite(x-.068,x+.068,Y-.1,Y+.02,z-.068,z+.068,'poutre',{uv:[0,0,.2,1]})}anneau(x,.2,z,.052);anneau(x,.225,z,.052)}));
  for(const z of [zs[0],zs[2]])for(let i=0;i<4;i++){const a=xs[i],b=xs[i+1];barre(V(a,i%2?.52:.14,z),V(b,i%2?.14:.52,z),.04)}
  for(const x of [xs[0],xs[4]])for(let j=0;j<2;j++)barre(V(x,j?.52:.14,zs[j]),V(x,j?.14:.52,zs[j+1]),.04);

  /* murs : pignons devant et derrière, longs pans à droite et à gauche */
  for(const [z,s] of [[z1,1],[z0,-1]]){const p=(x,y)=>V(x*s,Y+y,z);
    quad([p(x0,0),p(x1,0),p(x1,hm),p(x0,hm)],'pignon',{dehors:V(0,0,s)});
    maille([x0*s,Y+hm,z,x1*s,Y+hm,z,0,Y+hf,z],[0,.82,1,.82,.5,1],'pignon',{dehors:V(0,0,s)})}
  quad([V(x1,Y,z1),V(x1,Y,0),V(x1,Y+hm,0),V(x1,Y+hm,z1)],'cote',{dehors:V(1,0,0)});
  quad([V(x1,Y,0),V(x1,Y,z0),V(x1,Y+hm,z0),V(x1,Y+hm,0)],'porte',{dehors:V(1,0,0),uv:[0,0,1,1]});
  quad([V(x0,Y,z0),V(x0,Y,0),V(x0,Y+hm,0),V(x0,Y+hm,z0)],'cote',{dehors:V(-1,0,0)});
  quad([V(x0,Y,0),V(x0,Y,z1),V(x0,Y+hm,z1),V(x0,Y+hm,0)],'cote',{dehors:V(-1,0,0),uv:[1,0,0,1]});
  for(const x of [x0,x1])for(const z of [z0,z1])barre(V(x,Y,z),V(x,Y+hm,z),.075);
  for(const x of [x0,x1])barre(V(x,Y+hm,z0),V(x,Y+hm,z1),.065);

  /* toit de chaume : deux pans épais, avec une frange de paille au bord */
  const ov=.16,av=.12,bx=x1+.12,by=Y+hm-.05,fy=Y+hf+.05,ep=.085;
  for(const s of [1,-1]){const faite=z=>V(0,fy+ep,z),bord=z=>V(s*bx,by+ep,z),za=z1+av,zb=z0-av,d=V(s*(fy-by),bx,0).normalize();
    quad([bord(s>0?za:zb),bord(s>0?zb:za),faite(s>0?zb:za),faite(s>0?za:zb)],'chaume',{dehors:d,uv:[0,0,1,.93]});
    quad([V(s*bx,by,za),V(s*bx,by,zb),V(0,fy,zb),V(0,fy,za)],'chaume',{dehors:V(0,-1,0),l:.45});
    for(const z of [za,zb])quad([V(s*bx,by,z),V(s*bx,by+ep,z),V(0,fy+ep,z),V(0,fy,z)],'chaume',{dehors:V(0,0,z>0?1:-1),uv:[0,0,.12,1],l:.82});
    quad([V(s*bx,by,za),V(s*bx,by,zb),V(s*bx,by+ep,zb),V(s*bx,by+ep,za)],'chaume',{dehors:V(s,0,0),uv:[0,0,1,.14],l:.8});
    /* brins qui pendent */
    for(let i=0;i<150;i++){const z=zb+(za-zb)*(i+r())/150,w=.012+r()*.012,l=.05+r()*.09,u=r()*.95,top=V(s*(bx-.03),by+ep+.012,z),bas=V(s*(bx+l*.55),by+ep-l*.75,z+(r()-.5)*.03);
      maille([top.x,top.y,top.z-w,top.x,top.y,top.z+w,bas.x,bas.y,bas.z],[u,.3,u+.04,.3,u+.02,.02],'chaume',{dehors:d,l:.85+r()*.25})}
    for(const z of [za,zb])barre(V(s*bx,by+.02,z),V(0,fy+.02,z),.05)}
  /* faîtière : le rondin ligaturé */
  barre(V(0,fy+ep+.04,z0-av-.09),V(0,fy+ep+.04,z1+av+.09),.1);
  for(let i=0;i<6;i++){const z=z0-.02+i*(long+.04)/5;for(const d of [-.012,.012]){const m=new THREE_.Mesh(new THREE_.TorusGeometry(.072,.012,6,18),mat('poutre',.75,{teinte:0xd8bd90}));m.position.set(0,fy+ep+.04,z+d);g.add(m)}
    for(const s of [1,-1])barre(V(s*.02,fy+ep+.08,z),V(s*.19,fy+ep-.1,z),.018)}
  /* cheminée de pierre contre le pignon */
  const cx=.0,cz=z1+.1,cw=.23;
  boite(cx-cw/2,cx+cw/2,Y+hm*.9,Y+hf+.42,cz-cw/2,cz+cw/2,'chemin');
  boite(cx-cw/2-.03,cx+cw/2+.03,Y+hf+.42,Y+hf+.48,cz-cw/2-.03,cz+cw/2+.03,'chemin',{uv:[0,.9,1,1]});
  boite(cx-.06,cx+.06,Y+hf+.48,Y+hf+.55,cz-.06,cz+.06,'poutre',{uv:[0,0,.2,1]});
  boite(cx-cw/2-.05,cx+cw/2+.05,Y+hm*.87,Y+hm*.93,z1,cz+cw/2+.03,'poutre',{uv:[0,0,.4,1]});

  /* auvent de planches devant la porte */
  const a0=V(x1+.02,Y+hm+.07,.06),a1=V(x1+.02,Y+hm+.07,z0-.08),b0=V(x1+.5,Y+hm-.07,.06),b1=V(x1+.5,Y+hm-.07,z0-.08);
  quad([b0,b1,a1,a0],'auvent',{dehors:V(.4,1,0)});quad([V(b0.x,b0.y-.035,b0.z),V(b1.x,b1.y-.035,b1.z),V(a1.x,a1.y-.035,a1.z),V(a0.x,a0.y-.035,a0.z)],'auvent',{dehors:V(0,-1,0),l:.5});
  barre(b0,b1,.055);barre(a0,b0,.04);barre(a1,b1,.04);
  for(const z of [b0.z-.02,b1.z+.02]){barre(V(b0.x-.02,Y,z),V(b0.x-.02,b0.y-.03,z),.07);barre(V(b0.x-.02,b0.y-.2,z),V(b0.x-.18,b0.y+.02,z),.035)}

  dome('casier',x1+.19,Y,.2,.17,.3);
  /* tonneau et petite caisse sous l'auvent */
  rond(x1+.16,-.2,.115,Y,Y+.29,'tonneau');for(const y of [.05,.24])anneau(x1+.16,Y+y,-.2,.115);
  boite(x1+.07,x1+.25,Y+.29,Y+.4,-.29,-.11,'caisse2');
  /* grande caisse de poissons */
  boite(.95,1.36,Y,Y+.25,.06,.4,{devant:'caisse',derriere:'caisse',droite:'caisse2',gauche:'caisse2'});
  quad([V(.97,Y+.21,.38),V(1.34,Y+.21,.38),V(1.34,Y+.21,.08),V(.97,Y+.21,.08)],'poissons',{dehors:V(0,1,0),l:1.05,uv:[.08,.08,.92,.92]});
  /* séchoir : deux perches, une traverse, les poissons pendus */
  const s0=V(PX1-.6,Y,PZ0+.45),s1=V(PX1-.04,Y,PZ0+.14),t0=V(s0.x,Y+.86,s0.z),t1=V(s1.x,Y+.82,s1.z);
  barre(s0,t0,.05);barre(s1,t1,.05);barre(t0.clone().lerp(t1,-.14).add(V(0,-.07,0)),t0.clone().lerp(t1,1.14).add(V(0,-.07,0)),.05);
  const angle=Math.atan2(-(t1.z-t0.z),t1.x-t0.x);
  [.42,.6,.78].forEach(u=>{const p=t0.clone().lerp(t1,u);barre(V(p.x,p.y-.08,p.z),V(p.x,p.y-.17,p.z),.008);carte('poisson',p.x+.012,p.y-.5,p.z,.34,angle)});
  /* filets : la peinture du filet posée sur une nappe qui pend */
  nappe('filet',V(.98,Y+.02,PZ1+.03),V(PX1-.04,Y+.02,PZ1+.03),.42,V(0,0,.05));
  nappe('filet',t0.clone().lerp(t1,.02).add(V(0,-.09,0)),t0.clone().lerp(t1,.4).add(V(0,-.09,0)),.4,V(.02,0,0));
  /* flotteurs, lanterne et cordage, découpés dans le dessin */
  carte('flotteur',x0-.02,Y+.44,z1+.07,.17,.45);carte('flotteur',x0+.06,Y+.3,z1+.07,.13,.45);carte('flotteur',x1+.02,Y+.34,z1+.07,.17,.45);carte('flotteur',x1+.04,Y+.17,z1+.08,.15,.45);
  carte('lanterne',x1+.33,Y+hm-.33,-.04,.22,.7,1.1);barre(V(x1+.33,Y+hm-.11,-.04),V(x1+.33,Y+hm,-.04),.008);
  carte('corde',x1-.12,Y-.16,PZ1+.07,.42,.45);
  /* échelle */
  for(const x of [.62,.84])barre(V(x,-.1,PZ1+.2),V(x,Y+.16,PZ1+.02),.035);
  for(let i=1;i<6;i++){const t=i/6,y=-.1+t*(Y+.1),z=PZ1+.2-.18*(y+.1)/(Y+.26);barre(V(.62,y,z),V(.84,y,z),.028)}}

let THREE_;
export function buildLot(THREE,k,tex){THREE_=THREE;const A=atelier(THREE,k,tex);
  ({batiment_01:cabane,batiment_02:auberge,batiment_03:moulin,batiment_04:hangar})[k](A);
  return A.fin({batiment_01:-.45,batiment_02:.62,batiment_03:-.62,batiment_04:.6}[k])}
