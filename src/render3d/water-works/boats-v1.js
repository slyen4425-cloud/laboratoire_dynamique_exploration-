// Les quatre bateaux du lot 20 : coque à clins tendue entre la proue et la poupe du dessin.
import {atelier,U,C0} from './planks-v1.js';

const B={
 navigation_01:{K:2.4,E:.50,c:[262,184],proue:[125,590,270],poupe:[1225,300,262],larg:330,creux:45,
  clins:[0x8a5a34,0x5f7280,0x6b8592,0x9c6a3c],fond:0x6a4326},
 navigation_02:{K:2.0,E:.36,c:[320,236],proue:[95,580,300],poupe:[1225,545,275],larg:265,creux:40,
  clins:[0x8b6a4a,0xc9bda3,0xd3c8ae,0xa8483a],fond:0x6a4326},
 navigation_03:{K:1.9,E:.36,c:[297,318],proue:[95,900,250],poupe:[1135,665,215],larg:235,creux:35,
  clins:[0x80532f,0x9a6a3c,0x4f6b4a,0xab7a44],fond:0x6a4326},
 navigation_04:{K:1.8,E:.36,c:[347,289],proue:[90,600,330],poupe:[1225,385,450],larg:250,creux:110,
  clins:[0x6b5846,0x66747a,0x93534a,0x86603e],fond:0x3a2617,epave:true}
};

function coque(THREE,k,tex){
  const s=B[k],A=atelier(THREE,s,tex,k),{W,px,hs,V,r}=A;
  const bout=([X,Y,H])=>{const h=hs(H),p=W(X,Y,h);return{x:p.x,z:p.z,h:h*U}};
  const a=bout(s.proue),b=bout(s.poupe),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux,Bm=px(s.larg),ry=Math.atan2(-uz,ux),cr=hs(s.creux)*U;
  const P=(t,l,y)=>V(a.x+ux*t*L+nx*l*Bm,y,a.z+uz*t*L+nz*l*Bm);
  const lisse=x=>x*x*(3-2*x);
  const larg=t=>(t=Math.min(1,Math.max(0,t)))<.5?.1+.9*Math.pow(Math.sin(t/.5*Math.PI/2),.75):.45+.55*Math.pow(Math.cos((t-.5)/.5*Math.PI/2),.7);
  const g=t=>a.h+(b.h-a.h)*t-cr*Math.sin(Math.PI*t);
  const q=t=>g(t)*(.42*Math.pow(Math.max(0,1-t/.22),2)+.36*Math.pow(Math.max(0,(t-.72)/.28),2));
  /* point de la coque : u=0 à la quille, 1 au plat-bord ; c = côté ; e = écart vers l'intérieur */
  const S=(t,u,c,e=0)=>{u=Math.max(0,u);const w=larg(t)*Math.pow(u,.27),y=q(t)+(g(t)-q(t))*Math.pow(u,1.08);return P(t,c*Math.max(0,w-e/Bm),y+e*.5*(1-u))};
  const face=(pts,col,dir,uv,t)=>{const plein=[[0,0],[1,0],[1,1],[0,1]];
    if(typeof col==='string')A.face(col,pts,uv??plein,dir,t?{teinte:t}:{});
    else{const[nom,teinte]=A.matiere(col);A.face(nom,pts,uv??plein,dir,{teinte})}};
  const teinte=(c,k)=>new THREE.Color(c).multiplyScalar(k).getHex();
  const N=s.clins.length,M=22;
  const trou=(i,j,c)=>s.epave&&((c>0&&i>=9&&i<=13&&j>=1)||(c>0&&i>=13&&i<=14&&j===3)||(c>0&&i>=7&&i<=8&&j===1)||(c<0&&i>=10&&i<=15&&j>=2));
  for(const c of [-1,1]){const dehors=V(nx*c,0,nz*c);
    for(let j=0;j<N;j++){const u0=j/N,u1=(j+1)/N;let ton=1;
      for(let i=0;i<M;i++){const t0=i/M,t1=(i+1)/M;if(i%4===(j*3)%4)ton=.9+r()*.2;
        if(trou(i,j,c))continue;
        const o=(t,u,e)=>{const p=S(t,u,c);p.x+=nx*c*e;p.z+=nz*c*e;return p};
        const uv=[[t0*.8,0],[t1*.8,0],[t1*.8,1],[t0*.8,1]];
        face([o(t0,u0,.022),o(t1,u0,.022),o(t1,u1,0),o(t0,u1,0)],'clin'+j,dehors,uv);
        face([S(t0,u0,c,.05),S(t1,u0,c,.05),S(t1,u1,c,.05),S(t0,u1,c,.05)],'clin3',dehors.clone().negate(),uv,[.92,.86,.8])}
      /* joint sombre entre deux clins */
      let seg=[];const flush=()=>{if(seg.length>1)A.tube(0x2e1d12,seg,.008,4,seg.length*2);seg=[]};
      for(let i=0;i<=M;i++){if(trou(Math.min(i,M-1),j,c)){flush();continue}const p=S(i/M,u0||.02,c);p.x+=nx*c*.024;p.z+=nz*c*.024;seg.push(p)}flush();
    }
    /* plat-bord et membrures */
    for(let i=0;i<M;i++){if(s.epave&&((c>0&&i>=8&&i<=15)||(c<0&&i>=9&&i<=16)))continue;
      A.poutre(C0.pont[(i>>1)%5],S(i/M,1,c,.015).add(V(0,.018,0)),S((i+1)/M,1,c,.015).add(V(0,.018,0)),.07,.11,.006)}
    for(let i=2;i<M;i+=2)for(let j=0;j<4;j++){const t=i/M,p=S(t,.25+j*.1875,c,.085),m=S(t,.25+(j+1)*.1875,c,.085);
      A.poutre(C0.bois,p,m,.05,.06,.004)}}
  /* tableau arrière, quille et étrave */
  for(let j=0;j<N;j++)face([S(1,j/N,-1),S(1,j/N,1),S(1,(j+1)/N,1),S(1,(j+1)/N,-1)],'clin'+j,V(ux,0,uz),[[0,0],[.3,0],[.3,1],[0,1]]);
  for(let i=0;i<M;i++)A.poutre(C0.bois2,P(i/M,0,q(i/M)+.01),P((i+1)/M,0,q((i+1)/M)+.01),.07,.08,.006);
  const etrave=[P(.1,0,q(.1)),P(.015,0,q(0)*1.05),P(-.012,0,g(0)*.72),P(-.02,0,g(0)+.1)];
  for(let i=0;i<3;i++)A.poutre(i<2?C0.bois:C0.pont[1],etrave[i],etrave[i+1],.11,.11);
  A.poutre(C0.pont[0],P(.995,0,q(1)),P(1.01,0,g(1)+.08),.1,.1);
  /* plancher et bancs */
  const demi=(t,u)=>larg(t)*Math.pow(u,.27),yu=(t,u)=>q(t)+(g(t)-q(t))*Math.pow(u,1.08);
  const pont=(t0,t1,y,planches=true)=>{const u=t=>Math.pow(Math.max(.02,Math.min(1,(y-q(t))/Math.max(.05,g(t)-q(t)))),1/1.08),pts=[],n=10;
    for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n;pts.push(P(t,demi(t,u(t))-.06,y))}for(let i=n;i>=0;i--){const t=t0+(t1-t0)*i/n;pts.push(P(t,-(demi(t,u(t))-.06),y))}
    A.platelage(pts,V(ux,0,uz),y,{larg:.13})};
  const banc=(t,u,w=.17)=>{const y=yu(t,u),l=Math.max(.12,demi(t,u)-.04);for(const d of [-.5,.5]){const c=V(ux*d*w*.5,0,uz*d*w*.5);A.poutre(C0.pont[d>0?1:3],P(t,-l,y).add(c),P(t,l,y).add(c),.05,w*.49)}};
  return{A,P,S,cr,g,q,yu,demi,larg,pont,banc,ry,L,Bm,ux,uz,nx,nz,face,teinte,a,b}}

const PLANS={
 navigation_01(H){const{A,P,S,g,yu,banc,pont,ry,ux,uz,nx,nz}=H,{V}=A;
  pont(.12,.9,yu(.5,.34));for(const t of [.2,.55,.8])banc(t,.74,.27);
  A.tonneau(P(.33,.12,yu(.33,.36)),.19,.4);
  A.sac(P(.66,-.24,yu(.6,.36)),.2,.5,0xd2b47c);
  A.rouleau(P(.8,-.1,yu(.8,.74)+.03),.23);
  for(const [t,c] of [[.36,-1],[.72,1],[.9,1],[.22,-1]]){const p=S(t,1,c);A.bloc(C0.fer,V(p.x,p.y+.07,p.z),.1,.05,.14,ry,'uni');A.boule(C0.fer,V(p.x,p.y+.12,p.z),.03)}
  for(const d of [0,.09]){const m=P(.33+d,-.15,yu(.3,.62)),n2=P(.47+d,1.12,g(.47)+.05),f=P(.56+d,1.62,.05);
    A.poutre(0xb8834c,m,n2,.045,.045);A.poutre(0xb8834c,n2,n2.clone().lerp(f,.45),.05,.05);
    const c=n2.clone().lerp(f,.72),dir=f.clone().sub(n2).normalize();A.poutre(C0.pont[2],c.clone().addScaledVector(dir,-.22),c.clone().addScaledVector(dir,.3),.03,.17);A.poutre(C0.bois,c.clone().addScaledVector(dir,-.22),c.clone().addScaledVector(dir,.28),.045,.028)}
  const top=g(1)+.62,pied=P(.95,0,g(.95)-.3);A.bloc(C0.bois,V(pied.x,(top+pied.y)/2,pied.z),.11,top-pied.y,.11,ry);A.bloc(C0.bout,V(pied.x,top+.02,pied.z),.14,.05,.14,ry);
  const cro=V(pied.x-ux*.19,top-.08,pied.z-uz*.19);A.poutre(C0.fer,V(pied.x,top-.08,pied.z),cro,.025,.025,0);A.lanterne(cro,1.15);
  const a0=P(.03,.06,g(0)+.06),p0=S(.07,1,1);A.corde([a0,p0.clone().add(V(nx*.08,.03,nz*.08)),p0.clone().add(V(nx*.12,-.3,nz*.12)),p0.clone().add(V(nx*.1+ux*.1,-.1,nz*.1+uz*.1)),p0.clone().add(V(ux*.16,.05,uz*.16))],.022)},

 navigation_02(H){const{A,P,S,g,yu,pont,ry,ux,uz,nx,nz,Bm,teinte,face}=H,{V,r}=A;
  const y=yu(.5,.72);pont(.07,.95,y);
  /* cabine */
  const t0=.19,t1=.5,l=.66,hc=.98,mur=(tt,ll,yy,w,h,d,c,t=.006)=>A.bloc(c,P(tt,ll,y+yy),w,h,d,ry,'bois',t),lon=(t1-t0)*H.L,lar=l*2*Bm,tc=(t0+t1)/2;
  for(const c of [-1,1])face([P(c>0?t0:t1,c*l,y),P(c>0?t1:t0,c*l,y),P(c>0?t1:t0,c*l,y+hc),P(c>0?t0:t1,c*l,y+hc)],'porte',V(nx*c,0,nz*c));
  for(const [tt,sg] of [[t0,-1],[t1,1]])face([P(tt,-l*sg*-1,y),P(tt,l*sg*-1,y),P(tt,l*sg*-1,y+hc),P(tt,-l*sg*-1,y+hc)],'fenetre',V(ux*sg,0,uz*sg));
  for(const c of [-1,1])for(const tt of [t0,t1])mur(tt,c*l,hc/2,.07,hc,.07,0x8a5a34);
  /* toit de bardeaux à deux pentes */
  const faite=y+hc+.3,bord=y+hc+.02,d=l+.14;
  for(const c of [-1,1])for(let j=0;j<4;j++){const u0=j/4,u1=(j+1)/4+.05;
    H.face([P(t0-.04,c*d*u0,faite+(bord-faite)*u0),P(t1+.04,c*d*u0,faite+(bord-faite)*u0),P(t1+.04,c*d*Math.min(1.05,u1),faite+(bord-faite)*u1+.035),P(t0-.04,c*d*Math.min(1.05,u1),faite+(bord-faite)*u1+.035)],'toit',V(0,1,0),[[0,1-u0],[1,1-u0],[1,1-u1],[0,1-u1]])}
  for(const tt of [t0,t1]){H.face([P(tt,-l,y+hc),P(tt,l,y+hc),P(tt,0,faite-.03),P(tt,0,faite-.03)],'fenetre',V(ux*(tt===t0?-1:1),0,uz*(tt===t0?-1:1)),[[0,.8],[1,.8],[.5,1],[.5,1]])}
  A.poutre(0x8a4a34,P(t0-.045,0,faite+.02),P(t1+.045,0,faite+.02),.08,.09);
  const ch=P(.435,.14,faite+.1);A.cyl(0x66686c,ch,.075,.08,.3,12);A.cyl(0x8b8f94,V(ch.x,ch.y+.18,ch.z),.11,.11,.07,12);A.cyl(0x222222,V(ch.x,ch.y+.22,ch.z),.06,.06,.012,12,'uni',0);
  /* mât et cordages */
  const m=P(.33,0,faite),mt=faite+.78;A.cyl(C0.bois,V(m.x,faite+.36,m.z),.065,.07,.78,10,'bois');A.boule(C0.bout,V(m.x,mt+.04,m.z),.085,.07,.085,.006);A.anneaux(V(m.x,mt-.28,m.z),.07,5,.018);
  for(const c of [-.06,.06]){A.corde([V(m.x,mt-.2,m.z),P(.02,c,g(.02)+.08)],.012)}
  /* grue et son filet de prises */
  const gp=P(.79,0,y),gh=g(.8)+1.0;A.bloc(C0.bois,V(gp.x,(gh+y)/2,gp.z),.13,gh-y,.13,ry);A.bloc(C0.bout,V(gp.x,gh+.03,gp.z),.16,.08,.16,ry);A.anneaux(V(gp.x,y+.3,gp.z),.08,4,.018);
  const bx=P(1.04,0,gh+.3);A.poutre(C0.bois,V(gp.x,gh-.1,gp.z),bx,.09,.09);A.poutre(C0.bois2,V(gp.x,gh-.62,gp.z),P(.99,0,gh+.19),.07,.07);
  A.pose('uni',new THREE_.TorusGeometry(.075,.025,8,16).rotateY(ry).translate(bx.x,bx.y,bx.z),0x8a5a34);
  const sac=V(bx.x,gh-.42,bx.z);A.corde([bx.clone().add(V(0,-.08,0)),V(sac.x,sac.y+.36,sac.z)],.018);
  for(let i=0;i<22;i++)A.boule([0x9a7a56,0xb04a34,0x8a8a3a,0xc7a066][i%4],V(sac.x+(r()-.5)*.3,sac.y+(r()-.5)*.2,sac.z+(r()-.5)*.3),.07,.065,.07,.004,7);
  A.resille((u,t)=>{const an=u*6.2832,ra=.27*Math.sin(Math.PI*(.06+t*.82));return V(sac.x+Math.cos(an)*ra,sac.y+.34-t*.6,sac.z+Math.sin(an)*ra)},10,5,.007);
  A.corde([V(gp.x,gh-.05,gp.z),P(.6,-.5,y+.12)],.012);
  /* chargement, bouées et filet */
  A.tonneau(P(.56,-.3,y),.18,.4);A.nasse(P(.575,.35,y),.24,.36);A.caisse(P(.69,.3,y),.27,.22,.24,ry);
  A.caisse(P(.13,.15,y),.22,.2,.22,ry+.3);A.caisse(P(.11,-.25,y),.18,.16,.2,ry);
  for(const [t,dy,R] of [[.19,.3,.1],[.25,.4,.11]]){const p=S(t,1,1),b=V(p.x+nx*.1,p.y-dy,p.z+nz*.1);A.bouee(b,R);A.corde([V(p.x,p.y+.05,p.z),V(b.x,b.y+R*1.9,b.z)],.015)}
  A.resille((u,t)=>{const tt=.6+u*.24,p=S(tt,1,1),pro=.08+.03*Math.sin(u*7);return V(p.x+nx*pro,p.y+.06-t*(.42+.16*Math.sin(Math.PI*u)),p.z+nz*pro)},9,7,.008);
  for(const t of [.6,.84]){const p=S(t,1,1);A.cyl(0xb9a27a,V(p.x+nx*.12,p.y-.28,p.z+nz*.12),.03,.075,.16,8)}
  for(const t of [.42,.5]){const p=S(t,1,1);A.anneaux(V(p.x,p.y-.02,p.z),.06,2,.018)}},

 navigation_03(H){const{A,P,S,g,yu,pont,ry,ux,uz,nx,nz,Bm,face}=H,{V,r}=A;
  const y=yu(.5,.62);pont(.08,.93,y);
  const m=P(.53,-.05,y),haut=m.y+2.55;
  A.cyl(C0.bois,V(m.x,(haut+y)/2,m.z),.062,.085,haut-y,12,'bois');A.boule(C0.bout,V(m.x,haut+.05,m.z),.095,.085,.095,.006);A.bloc(C0.bois2,V(m.x,y+.16,m.z),.22,.3,.22,ry);
  for(const h of [.62,1.02,1.62,2.08,2.38])A.anneaux(V(m.x,y+h,m.z),.075,3,.018);
  const prou=P(.015,0,g(0)+.14),pied=V(m.x-ux*.08,y+.62,m.z-uz*.08);A.poutre(C0.pont[1],prou,pied,.07,.07);
  /* voile rapiécée : triangle tendu entre le mât et la bôme */
  const h0=V(m.x-ux*.1,y+2.25,m.z-uz*.1),c0=prou.clone().lerp(pied,.04).add(V(0,.09,0)),d0=pied.clone().add(V(0,.11,0));
  const T=(u,v)=>{const bas=c0.clone().lerp(d0,u),p=bas.lerp(h0.clone(),v),k=Math.sin(Math.PI*Math.min(1,u))*Math.sin(Math.PI*v)*.2*(1-v*.4);p.x+=nx*k;p.z+=nz*k;return p};
  const n=8;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[T(i/n,j/n),T((i+1)/n,j/n),T((i+1)/n,(j+1)/n),T(i/n,(j+1)/n)],uv=[[i/n,j/n],[(i+1)/n,j/n],[(i+1)/n,(j+1)/n],[i/n,(j+1)/n]];
    face(q,'voile',V(nx,0,nz),uv);face(q.map(p=>V(p.x-nx*.012,p.y,p.z-nz*.012)),'voile',V(-nx,0,-nz),uv)}
  for(let i=0;i<8;i++){const p=(t,h)=>V(m.x+ux*(.06+t*.7)+nx*Math.sin(t*9)*.05,haut-.38+h*.36,m.z+uz*(.06+t*.7)+nz*Math.sin(t*9)*.05),t0=i/8,t1=(i+1)/8;
    face([p(t0,0),p(t1,0),p(t1,1),p(t0,1)],'fanion',V(nx,0,nz),[[t0,0],[t1,0],[t1,1],[t0,1]])}
  for(const c of [-.04,.04]){A.corde([V(m.x+ux*.07,y+2.1,m.z+uz*.07),P(.93,c*3,g(.93)+.06)],.012)}
  const bras=V(m.x+ux*.24,y+1.45,m.z+uz*.24);A.poutre(C0.fer,V(m.x,y+1.45,m.z),bras,.028,.028,0);A.lanterne(bras,1.25);
  /* chargement */
  const cf=P(.69,-.12,y);A.bloc(0x8a5232,V(cf.x,cf.y+.14,cf.z),.46,.28,.3,ry);
  A.pose('bois',new THREE_.CylinderGeometry(.15,.15,.46,16,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(ry).translate(cf.x,cf.y+.28,cf.z),0x9a5e36);
  for(const d of [-.17,0,.17]){A.pose('uni',new THREE_.TorusGeometry(.155,.014,5,16,Math.PI).rotateY(ry+Math.PI/2).translate(cf.x+ux*d,cf.y+.28,cf.z+uz*d),C0.fer);A.bloc(C0.fer,V(cf.x+ux*d+nx*.155,cf.y+.14,cf.z+uz*d+nz*.155),.025,.28,.012,ry,'uni',0)}
  A.boule(0xc9a24a,V(cf.x+nx*.17,cf.y+.24,cf.z+nz*.17),.035,.045,.02,.005);
  A.tonneau(P(.82,-.05,y),.2,.46);A.rouleau(P(.78,.45,y),.17);
  for(const [t,l,dy] of [[.34,.3,.12],[.36,-.18,.12]]){const p=P(t,l,y+dy);A.pose('uni',new THREE_.CylinderGeometry(.13,.13,.46,14).rotateZ(Math.PI/2).rotateY(ry+.12).translate(p.x,p.y,p.z),0xcfae74);
    for(const e of [-.23,.23])A.boule(0xc09c62,V(p.x+ux*e,p.y,p.z+uz*e),.07,.13,.13,.006);
    for(const e of [-.11,.11])A.pose('uni',new THREE_.TorusGeometry(.133,.013,5,18).rotateY(ry+.12+Math.PI/2).translate(p.x+ux*e,p.y,p.z+uz*e),0x6a5038)}
  A.bloc(C0.bois,P(.19,0,y+.2),.09,.42,.09,ry);
  /* volute dorée, couples et cordage de flanc */
  for(const c of [-1,1]){const q=(t,u)=>{const p=S(t,u,c);p.x+=nx*c*.04;p.z+=nz*c*.04;return p};
    for(let i=0;i<6;i++){const t0=.07+i*.037,t1=t0+.037,u=c>0?[i/6,(i+1)/6]:[1-i/6,1-(i+1)/6];face([q(t0,.55),q(t1,.55),q(t1,.73),q(t0,.73)],'volute',V(nx*c,0,nz*c),[[u[0],0],[u[1],0],[u[1],1],[u[0],1]])}
    for(const t of [.42,.73])A.tube(C0.bois,[q(t,.3),q(t,.65),q(t,1)],.028,6,12);
    A.corde([q(.72,1),q(.76,.66),q(.81,.64),q(.84,1)],.02)}
  A.anneaux(V(prou.x+ux*.04,g(0)-.05,prou.z+uz*.04),.09,3,.022)},

 navigation_04(H){const{A,P,S,g,q,yu,pont,ry,ux,uz,nx,nz,face,teinte}=H,{V,r}=A;
  const y=yu(.45,.56);pont(.14,.44,y);pont(.66,.96,yu(.8,.78));
  A.platelage([P(.43,-.75,y),P(.66,-.75,y),P(.6,.2,y),P(.43,.2,y)],V(ux,0,uz),y);
  /* bordés cassés et pieux de travers */
  const eclat=(a,b,h=.11,d=.04,c=0x8a6240)=>{A.poutre(c,a,b,h,d);const dir=b.clone().sub(a).normalize();for(const e of [-.3,.28])A.poutre(c,b,b.clone().addScaledVector(dir,.07+r()*.08).add(V(0,e*h,0)),h*.32,d,.004)};
  const o=(t,u,c=1,e=.03)=>{const p=S(t,u,c);p.x+=nx*c*e;p.z+=nz*c*e;return p};
  eclat(o(.4,.82),o(.53,.72));eclat(o(.4,.6),o(.5,.55),.1,.04,0x93534a);eclat(o(.4,.34),o(.55,.2),.11,.04,0x66747a);
  eclat(o(.66,.62),o(.57,.5),.1,.04,0x86603e);eclat(o(.68,.34),o(.55,.34),.09);
  eclat(o(.55,.05,1,.08),o(.5,.88,1,.1),.13,.07);eclat(o(.7,.08,1,.1),o(.64,.9,1,.04),.12,.07);eclat(o(.62,.1),o(.65,.6),.09,.06);
  /* membrures à nu et garde-corps */
  for(const [t,c,h] of [[.32,1,.32],[.4,1,.45],[.3,-1,.5],[.42,-1,.3],[.52,-1,.55],[.6,-1,.75]]){const p=S(t,1,c);A.poutre(C0.bois,p,V(p.x+ux*.04,p.y+h,p.z+uz*.04),.08,.08);if(h>.4)A.poutre(C0.pont[1],V(p.x-ux*.16,p.y+h*.86,p.z-uz*.16),V(p.x+ux*.22,p.y+h,p.z+uz*.22),.06,.07)}
  for(const c of [-1,1]){const pts=[];for(let t=.72;t<=1.001;t+=.047){const p=S(t,1,c);A.poutre(C0.bois,p,V(p.x,p.y+.3,p.z),.055,.055);pts.push(V(p.x,p.y+.33,p.z))}
    for(let i=0;i+1<pts.length;i++)A.poutre(C0.pont[i%5],pts[i],pts[i+1],.07,.08)}
  A.poutre(C0.pont[2],V(S(1,1,-1).x,g(1)+.33,S(1,1,-1).z),V(S(1,1,1).x,g(1)+.33,S(1,1,1).z),.07,.08);
  for(const t of [.8,.86,.92]){const p=o(t,.72);A.bloc(0x2a1a10,p,.11,.19,.03,ry+.05,'uni',.014);A.bloc(C0.bois,p,.015,.19,.045,ry,'uni',0)}
  /* mât brisé penché, vergue et voile déchirée */
  const m0=P(.29,-.05,y),m1=P(.5,-.1,y+2.5);A.poutre(C0.bois,m0,m1,.17,.17);
  for(let i=0;i<4;i++){const d=V((r()-.5)*.1,.06+r()*.12,(r()-.5)*.1);A.poutre(C0.pont[i],m1,m1.clone().add(d),.05,.05,.004)}
  const sur=t=>m0.clone().lerp(m1,t),av=V(nx*.11,0,nz*.11);
  for(const t of [.42,.82])A.anneaux(sur(t).add(V(0,-.05,0)),.105,4,.022);
  const v0=sur(.76).add(V(-ux*.82,-.3,-uz*.82)).add(av),v1=sur(.88).add(V(ux*.82,.22,uz*.82)).add(av);A.poutre(C0.bois,v0,v1,.085,.085);
  {const h0=sur(.79),N2=8;for(let i=0;i<N2;i++){const u0=i/N2,u1=(i+1)/N2,p=(u,w)=>{const q=h0.clone().lerp(v1,u*.99),k=Math.sin(u*3.14)*.07+.02;return V(q.x+nx*k*(1-w),q.y-1.5*(1-w)+.02,q.z+nz*k*(1-w))};
    face([p(u0,0),p(u1,0),p(u1,1),p(u0,1)],'voile',V(nx,0,nz),[[u0,0],[u1,0],[u1,1],[u0,1]])}}
  for(const [t,l] of [[.06,-.1],[.11,.2]]){A.corde([sur(.78).add(V(-ux*.45,-.02,-uz*.45)),sur(.45).add(V(-ux*.3,-.2,-uz*.3)),P(t,l,g(t)+.05)],.014)}
  /* lierre et coquillages */
  const lierre=(nom,p,h)=>{for(const a of [ry+.25,ry-1.1])A.carte(nom,p.x,p.y-h*.75,p.z,h,a)};
  const colle=(nom,t,u,c,h)=>A.carte(nom,...((p)=>[p.x,p.y-h*.8,p.z])(o(t,u,c,.09)),h,ry);
  lierre('lierre',o(.07,1.02,1,.06),.42);colle('lierre2',.14,1,1,.75);colle('lierre3',.34,.55,1,.72);colle('lierre4',.75,1.06,1,.6);colle('lierre2',.3,1,-1,.6);
  lierre('lierre',o(.3,1.02),.3);lierre('lierre4',P(.7,-.6,yu(.8,.8)+.12),.34);lierre('lierre',P(.9,.1,yu(.9,.8)+.12),.34);
  for(const [t,u,n] of [[.08,.2,14],[.3,.14,12],[.82,.22,16],[.5,.06,8]])for(const c of [-1,1])for(let i=0;i<n;i++){const p=o(t+(r()-.5)*.05,u+(r()-.5)*.14,c,.035),s=.022+r()*.03;A.boule([0xc9bfa6,0xb5a88c,0xd8cfba,0xa88a74][i%4],p,s,s*.8,s,.003,6)}}
};
let THREE_;
export function buildLot(THREE,k,tex){THREE_=THREE;const H=coque(THREE,k,tex);PLANS[k](H);const g=H.A.fin(),{x,z}=g.children[0].position,{a,b}=H;
  // L'intérieur d'une coque entière reste au sec quand le bateau s'enfonce.
  if(!B[k].epave)g.userData.hull=[a.x+x,a.z+z,b.x+x,b.z+z,a.h,b.h,H.cr,H.Bm];return g}
