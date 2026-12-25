// Six ruines du lot 20. La vue de face porte le dessin ; la pierre, la mousse et les
// plantes sont répétées ou découpées ailleurs. La statue (03) garde son image.
const U=1/200,C0={};
const NETS=['ruine_01','ruine_02','ruine_07'];   // formes propres habillées de faces peintes, sans projection
const FACES=['@br1','@br2','@br3','@br4','@br5','@bt1','@bt2','@bt3','@bpalme','@cannelure','@moulure','@acanthe'];

const R={
 ruine_01:{K:2.0,xc:400,sol:828,E:.24,nom:'Colonne brisée'},ruine_02:{K:2.2,xc:385,sol:1105,E:.2,nom:'Colonne corinthienne'},
 ruine_04:{K:2.0,xc:540,sol:890,E:.22,nom:'Arche brisée'},
 ruine_05:{K:2.4,xc:560,sol:575,E:.26,nom:'Autel'},ruine_06:{K:2.0,xc:585,sol:672,E:.2,nom:'Mur à arcades'},
 ruine_07:{K:2.0,xc:575,sol:745,E:.42,nom:'Escalier de pierre',c:[279,198]}
};
const TAILLES=[[452,414],[314,507],[435,544],[500,454],[431,244],[542,343],[538,382]];
const PLANTES=['@rlierre1','@rlierre2','@rlierre3','@rbuisson','@rfleur1','@rfleur2','@rherbe1','@rherbe2'];
function atelierRuine(THREE,k,tex){
  const s=R[k],T=THREE,lots=new Map(),racine=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z);
  let n=13;const r=()=>(n=(n*16807)%2147483647)/2147483647;
  const [W0,H0]=TAILLES[+k.slice(-2)-1],SE=Math.sin(s.E),CE=Math.cos(s.E),biais=k==='ruine_07',[u0,v0]=s.c||[0,0];
  const vue=biais?V(0,SE,CE):V(0,0,1),soleil=V(-.3,.75,.6).normalize();
  /* point du modèle -> point du dessin (0..1) */
  const uvDessin=biais?p=>[(p.x/U+u0)/W0,1-(p.z/U*SE-p.y/U*CE+v0)/H0]
    :p=>[(s.xc+p.x/U*s.K-40)/(W0*s.K),1-(s.sol-p.y/U*s.K-30)/(H0*s.K)];   // les relevés ont une marge de 40 x 30
  const lot=nom=>{let L=lots.get(nom);if(!L)lots.set(nom,L={p:[],u:[],c:[]});return L};
  const met=(nom,p,u,l)=>{const L=lot(nom);L.p.push(p.x,p.y,p.z);L.u.push(u[0],u[1]);L.c.push(l,l,l)};
  /* chaque triangle reçoit la peinture s'il est vu comme sur le dessin, sinon la pierre répétée */
  function peint(g,o={}){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,d=[r(),r()],a=V(),b=V(),c=V();
    if(o.rond){const {x:cx,z:cz}=o.rond,A0=1.1,q=V();   // fût : la peinture de face fait tout le tour, sans s'étirer sur les flancs
      for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const R2=Math.hypot(q.x-cx,q.z-cz),an=Math.atan2(q.x-cx,q.z-cz),m=Math.abs(an),an2=m<=A0?an:Math.sign(an)*A0*(Math.PI-m)/(Math.PI-A0);
        met('face',q,uvDessin(V(cx+R2*Math.sin(an2),q.y,q.z)),m<=A0?1:.9)}return}
    for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
      const m=b.clone().sub(a).cross(c.clone().sub(a));if(m.lengthSq()<1e-14)continue;m.normalize();const f=m.dot(vue),seuil=o.seuil??(biais?.58:.4);
      if(o.tout||f>seuil||(!biais&&f<-seuil))for(const q of [a,b,c])met('face',q,uvDessin(q),f>0?1:.88);
      else{const ax=Math.abs(m.x),ay=Math.abs(m.y),az=Math.abs(m.z),nom=m.y>.6?'@rdessus':'@rpierre',l=.86+.3*Math.max(0,m.dot(soleil));
        for(const q of [a,b,c]){const [u,w]=ay>=ax&&ay>=az?[q.x,q.z]:ax>=az?[q.z,q.y]:[q.x,q.y];met(nom,q,[d[0]+u*.7,d[1]+w*.7],l)}}}}
  /* face peinte : une par côté de bloc ; les rochers et formes rondes reçoivent la même pierre à plat */
  function net(g,o={}){const groupes=g.groups.slice();g=g.index?g.toNonIndexed():g;g.computeVertexNormals();
    const p=g.attributes.position,uv=g.attributes.uv,no=g.attributes.normal,a=V(),d=[r(),r()],choix=[0,1,2,3,4,5].map(i=>i===2?'@bt'+(1+(r()*3|0)):'@br'+(1+(r()*5|0)));
    const forme=groupes.length===6?'bloc':'ronde';
    const coins=groupes.map(q=>{const c={};for(let i=q.start;i<q.start+q.count;i++){const u0=uv.getX(i),v=uv.getY(i);if((u0<.01||u0>.99)&&(v<.01||v>.99))c[Math.round(u0)+''+Math.round(v)]=V().fromBufferAttribute(p,i)}
      if(!c['00']||!c['10']||!c['01'])return[1,1,false];let l=c['00'].distanceTo(c['10']),h=c['00'].distanceTo(c['01']);const debout=h>l*1.25&&l<.3;if(debout)[l,h]=[h,l];return[Math.max(1,Math.round(l/.42)),Math.max(1,Math.round(h/.27)),debout]});
    for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);const m=V(no.getX(i),no.getY(i),no.getZ(i));let nom,u;
      const gi=groupes.findIndex(q=>i>=q.start&&i<q.start+q.count);
      if(o.mat){nom=o.mat;u=[uv.getX(i)*(o.su??1),uv.getY(i)*(o.sv??1)];if(o.cap&&gi>0){nom='@bt1';u=[uv.getX(i),uv.getY(i)]}}
      else if(forme==='bloc'){const [nu,nv,debout]=coins[gi],x=uv.getX(i),y=uv.getY(i);nom=o.dalle&&gi===2?'@bt1':choix[gi];u=debout?[y*nu,x*nv]:[x*nu+(nv>1?.5*(Math.round(y*nv)%2):0),y*nv]}
      else{const t=i-i%3,n3=V(no.getX(t),no.getY(t),no.getZ(t)),ax=Math.abs(n3.x),ay=Math.abs(n3.y),az=Math.abs(n3.z);nom=ay>=ax&&ay>=az?'@bt2':'@br2';
        const [q,w]=ay>=ax&&ay>=az?[a.x,a.z]:ax>=az?[a.z,a.y]:[a.x,a.y];u=[d[0]+q*1.6,d[1]+w*1.6]}
      met(nom,a,u,(.8+.28*Math.max(0,m.dot(soleil)))*(o.ombre??1)*(k==='ruine_07'&&m.y>.7?1.08:1))}}
  /* plante découpée dans le dessin : un panneau, pied au point donné ou centré */
  function carte(nom,c,h,o={}){const im=tex(k+'_'+nom).image,w=h*(im&&im.width?im.width/im.height:1)*(r()<.5?-1:1),ry=o.ry??(r()-.5)*.7,rz=o.rz??(r()-.5)*.4,y0=o.pied?0:-h/2;
    const q=[[-w/2,y0],[w/2,y0],[w/2,y0+h],[-w/2,y0+h]].map(([x,y])=>V(x,y,0).applyAxisAngle(V(0,0,1),rz).applyAxisAngle(V(0,1,0),ry).add(c));
    const uv=[[0,0],[1,0],[1,1],[0,1]];for(const i of [0,1,2,0,2,3])met(nom,q[i],uv[i],.98)}
  const W=(X,Y,h=0)=>V(((X-40)/s.K-u0)*U,h*U,((Y-30)/s.K-v0+h*CE)/SE*U),hs=v=>v/s.K/CE;
  function fin(){for(const [nom,L] of lots){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.u,2));g.setAttribute('color',new T.Float32BufferAttribute(L.c,3));
      const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex(k+'_'+nom),vertexColors:true,side:T.DoubleSide,alphaTest:PLANTES.includes(nom)?.45:0}));m.castShadow=true;racine.add(m)}
    const b=new T.Box3().setFromObject(racine),c=b.getCenter(V(0,0,0)),g=new T.Group();racine.position.set(-c.x,0,-c.z);g.add(racine);return g}
  /* mêmes appels que les formes : la couleur n'est plus utilisée, la peinture vient du dessin */
  const tube=(col,pts,rad,cotes=5,segs=20)=>NETS.includes(k)||peint(new T.TubeGeometry(new T.CatmullRomCurve3(pts),segs,rad,cotes),{seuil:-.1});
  const boule=(col,p,rx,ry=rx,rz=rx,sx,seg=8)=>NETS.includes(k)||peint(new T.SphereGeometry(1,Math.max(6,seg),5).scale(rx,ry,rz).translate(p.x,p.y,p.z),{seuil:0});
  const cyl=(col,p,r1,r2,h,sg=14)=>peint(new T.CylinderGeometry(r1,r2,h,sg).translate(p.x,p.y,p.z),{seuil:.2});
  const pose=(nom,g)=>peint(g,{tout:true});
  return{r,V,W,hs,net,peint,carte,tube,boule,cyl,pose,fin}
}
export function buildLot(THREE,k,tex){
  const s=R[k],A=atelierRuine(THREE,k,tex),{V,r}=A,px=v=>v/s.K*U;
  const P=(X,Y,z=0)=>V((X-s.xc)/s.K*U,(s.sol-Y)/s.K*U,z);
  const H=new THREE.Color(),teinte=(c,f)=>H.set(c).multiplyScalar(f).getHex();
  const CLAIR=0xffffff,TON=[0xffffff,0xf1ece2,0xfff6e6,0xe6e4dc,0xf6eedb];
  const ton=()=>TON[(r()*TON.length)|0];
  const NET=NETS.includes(k),pierre=(g,col,trait,ombre,o)=>NET?A.net(g,o||{}):A.peint(g,o||{});
  const bosse=(g,amp,graine)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=n=>{const v=Math.sin(Math.round(x*97)*12.9+Math.round(y*97)*78.2+Math.round(z*97)*37.7+n+graine)*43758.5;return (v-Math.floor(v)-.5)*2};
      p.setXYZ(i,x+h(1)*amp,y+h(2)*amp,z+h(3)*amp)}return g};
  /* bloc taillé : arêtes adoucies et ébréchées */
  function bloc(c,w,h,d,o={}){
    const g=new THREE.BoxGeometry(w,h,d,4,3,3),p=g.attributes.position,ch=Math.min(o.ch??.035,w*.2,h*.25,d*.25);
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ex=Math.abs(Math.abs(x)-w/2)<1e-4,ey=Math.abs(Math.abs(y)-h/2)<1e-4,ez=Math.abs(Math.abs(z)-d/2)<1e-4;
      if((ex?1:0)+(ey?1:0)+(ez?1:0)>=2){if(ex)x-=Math.sign(x)*ch*.6;if(ey)y-=Math.sign(y)*ch*.6;if(ez)z-=Math.sign(z)*ch*.6}p.setXYZ(i,x,y,z)}
    bosse(g,NET?.003:o.usure??Math.min(.014,h*.08),r()*99);g.rotateZ(o.rz||0).rotateY(o.ry||0).rotateX(o.rx||0).translate(c.x,c.y,c.z);pierre(g,o.col??ton(),o.trait??.007,true,{ombre:o.ombre,dalle:o.ombre>1})}
  /* bloc relevé sur le dessin : coin haut gauche et coin bas droit */
  const B=(X0,Y0,X1,Y1,z,d,o={})=>bloc(P((X0+X1)/2,(Y0+Y1)/2,z),px(X1-X0)-.008,px(Y1-Y0)-.008,d,o);
  function caillou(X,Y,w,h,z,o={}){const g=new THREE.IcosahedronGeometry(1,1);bosse(g,.17,r()*99);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<-.55)p.setY(i,-.55);
    g.scale(px(w)/2,px(h)/1.5,px(o.d??w*.75)/2).rotateY(r()*3).rotateZ(o.rz||0);const c=P(X,Y,z);g.translate(c.x,c.y,c.z);pierre(g,ton(),.007);if(r()<.7)mousse(c.clone().add(V(0,px(h)*.45,0)),px(w)*.28,9)}
  /* gardés vides : leurs appels tirent encore des nombres, qui placent la suite */
  const mousse=()=>{},coulure=()=>{},fissure=()=>{};
  const LIERRE=['@rlierre1','@rlierre2','@rlierre3'];
  const feuille=()=>{};
  function lierre(pts,n=10,e=.09,taille=24){const cv=new THREE.CatmullRomCurve3(pts.map(p=>P(...p))),L=cv.getLength(),h=px(taille)*3.1,m=Math.max(2,Math.round(L/(h*.5)));
    for(let i=0;i<m;i++){const c=cv.getPoint((i+.5)/m);c.z+=.045+r()*.05;A.carte(LIERRE[(r()*3)|0],c,h*(.85+r()*.3))}}
  const fleurs=(X,Y,n,haut,z,larg=50)=>{for(let i=0;i<Math.max(1,Math.round(n/5));i++)A.carte('@rfleur1',P(X+(r()-.5)*larg*.45,Y,z+(r()-.5)*.1),px(haut)*(.9+r()*.3),{pied:true,rz:(r()-.5)*.2})};
  const herbe=(X,Y,n,haut,z,larg=60)=>{for(let i=0;i<Math.max(1,Math.round(n/18));i++)A.carte(r()<.5?'@rherbe1':'@rherbe2',P(X+(r()-.5)*larg*.45,Y+6,z+(r()-.5)*.1),px(haut)*(.8+r()*.4),{pied:true,rz:(r()-.5)*.2})};
  const buisson=(X,Y,n,w,h,z,taille=20)=>{const hc=Math.min(px(h),px(taille)*3.2);for(let i=0;i<Math.max(2,Math.round(n/14));i++)A.carte(i%2?'@rbuisson':LIERRE[(r()*3)|0],P(X+(r()-.5)*w*.6,Y+(r()-.5)*h*.5,z+(r()-.5)*.1),hc*(.8+r()*.4))};
  /* fût cannelé entre deux hauteurs ; dessus(x,z) donne la cassure */
  function fut(c,R,h,o={}){const n=o.cannelures??16,g=new THREE.CylinderGeometry(R*(o.haut??.94),R,h,n*8,o.ny??8,false),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),rr=Math.hypot(x,z);if(rr<1e-4){if(y>0&&o.dessus)p.setY(i,y+o.dessus(0,0));continue}
      const a=Math.atan2(z,x),bord=Math.abs(y)>h/2-(o.plein??.04)?0:1,cr=Math.max(0,Math.cos(a*n)),f=1-.11*Math.sqrt(cr)*bord*(rr>R*.5?1:0);
      p.setX(i,x*f);p.setZ(i,z*f);if(y>h/2-1e-4&&o.dessus)p.setY(i,y+o.dessus(x*f,z*f)*(rr/R>.2?1:1))}
    if(NET){const q=g.attributes.position,uv=g.attributes.uv,rep=n/2;
      for(let i=0;i<q.count;i++){const th=Math.atan2(q.getX(i),q.getZ(i));if(i<(n*8+1)*((o.ny??8)+1)){const j=i%(n*8+1),t0=j/(n*8)*2*Math.PI;uv.setXY(i,(t0-Math.PI/2)/(2*Math.PI)*rep,(q.getY(i)+c.y)/.75)}}}
    else bosse(g,.006,r()*9);if(o.rz)g.rotateZ(o.rz);if(o.rx)g.rotateX(o.rx);if(o.ry)g.rotateY(o.ry);g.translate(c.x,c.y,c.z);pierre(g,o.col??ton(),.007,true,NET?{mat:'@cannelure',cap:true}:o.rz?{seuil:.12}:{rond:{x:c.x,z:c.z}})}
  const anneau=(c,R,e,col=CLAIR)=>pierre(bosse(new THREE.TorusGeometry(R,e,10,40),.004,r()*9).rotateX(Math.PI/2).translate(c.x,c.y,c.z),col,.007,true,{mat:'@moulure',su:3});
  const disque=(c,r1,r2,h,col=CLAIR,n=32)=>pierre(new THREE.CylinderGeometry(r1,r2,h,n).translate(c.x,c.y,c.z),col,.007,true,{mat:'@moulure',su:3,cap:true});
  /* feuille d'acanthe courbée, pour les chapiteaux */
  function acanthe(c,w,h,a,col=CLAIR){const g=new THREE.PlaneGeometry(w,h,8,8),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const u=p.getX(i)/w*2,v=p.getY(i)/h+.5,l=(1-Math.pow(v,3)*.75)*(1+.13*Math.abs(Math.sin(v*13)));p.setX(i,u*w/2*l);p.setZ(i,Math.pow(v,3)*h*.42+(1-u*u)*w*.12-(Math.abs(u)<.1?0:.012*Math.abs(Math.sin(v*11+Math.abs(u)*6))*3))}
    g.translate(0,h/2,0).rotateY(a).translate(c.x,c.y,c.z);pierre(g,col,0,true,{mat:'@acanthe'});const q=g.clone(),idx=q.index.array;for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}pierre(q,teinte(col,.8),0,true,{mat:'@acanthe'});
    for(const d of [-.22,0,.22]){const pt=v=>V(d*w*(1-v*.5),v*h,Math.pow(v,3)*h*.42+(1-4*d*d)*w*.12+.008).applyAxisAngle(V(0,1,0),a).add(c);A.tube(0x9c8a68,[pt(.05),pt(.4),pt(.7),pt(.93)],.006,4,8)}}
  const palmette=(c,w,h,z=.012)=>{for(let i=-3;i<=3;i++){const a=i*.36,l=h*(1-Math.abs(i)*.08),g=new THREE.SphereGeometry(1,8,6).scale(w*.07,l*.45,.022).translate(0,l*.45,0).rotateZ(-a).translate(c.x,c.y,c.z+z);pierre(g,0xfff4dc,.005)}
    pierre(new THREE.SphereGeometry(w*.13,10,8).scale(1,.7,.4).translate(c.x,c.y,c.z+z),0xfff4dc,.005)};
  const rosace=(c,R,z=.015)=>{pierre(new THREE.TorusGeometry(R,R*.11,8,32).translate(c.x,c.y,c.z+z),0xfff4dc,.005);for(let i=0;i<12;i++){const a=i/12*6.2832;pierre(new THREE.SphereGeometry(1,8,6).scale(R*.14,R*.4,R*.12).translate(0,R*.48,0).rotateZ(a).translate(c.x,c.y,c.z+z),0xfff4dc,.004)}
    pierre(new THREE.SphereGeometry(R*.24,12,8).scale(1,1,.6).translate(c.x,c.y,c.z+z+.01),0xe8d49a,.004)};

  const PLANS={
   ruine_01(){
    /* socle, moulures, fût cassé en deux tronçons */
    const c=(Y,z=0)=>P(590,Y,z);B(475,690,715,770,0,.62);disque(c(668),px(146),px(150),px(46));anneau(c(668),px(132),px(20));disque(c(628),px(128),px(132),px(30));anneau(c(610),px(112),px(17));
    fut(c((595+345)/2),px(123),px(250),{haut:.98,dessus:(x,z)=>x*-.32+(r()-.5)*.02});
    fut(P(568,215),px(121),px(250),{haut:.97,dessus:(x,z)=>x*.68+Math.sin(z*30)*.025+px(10),rz:-.015});
    
    /* tambour couché et gravats */
    const g=P(332,676,.36);fut(g,px(96),px(270),{rz:Math.PI/2-.0,cannelures:14,plein:.02,rx:0,ry:-.38});
    for(let i=0;i<3;i++)mousse(P(300+i*50,590-i*18,.42),px(30),8);
    caillou(340,540,190,120,-.1,{rz:.5});caillou(345,668,230,200,-.14);caillou(455,780,200,110,.56);caillou(755,750,210,150,.3);caillou(238,806,100,55,.55);caillou(712,815,90,46,.58);caillou(140,770,80,70,.2);
    lierre([[690,310],[668,380],[700,430],[640,470],[665,525],[630,575],[690,615]],13,.11,30);buisson(690,520,40,90,230,px(115),26);lierre([[710,300],[735,350],[730,420]],10,.08,28);
    fleurs(805,790,13,230,-.1,110);herbe(150,810,60,70,.25,130);buisson(160,790,26,130,60,.3);buisson(875,775,40,110,110,.05,26);herbe(620,775,50,75,.5,90);herbe(330,815,40,50,.6,140);herbe(830,800,30,70,.2,100)},

   ruine_02(){
    const c=(Y,z=0)=>P(398,Y,z);B(195,988,598,1098,0,.95);disque(c(975),px(150),px(158),px(34));anneau(c(972),px(143),px(20));disque(c(940),px(126),px(132),px(40));anneau(c(910),px(124),px(16));disque(c(893),px(122),px(122),px(18));
    fut(c((885+338)/2),px(108),px(548),{haut:.92,cannelures:18,plein:.07});
    disque(c(322),px(112),px(105),px(30));anneau(c(322),px(108),px(13));
    /* corbeille, deux rangs d'acanthes, volutes et tailloir */
    disque(c(222),px(132),px(98),px(175),0xece4d0);
    for(let i=0;i<8;i++){const a=i*.7854;acanthe(P(398+Math.sin(a)*100,308,Math.cos(a)*px(100)),px(86),px(112),a)}
    for(let i=0;i<8;i++){const a=i*.7854+.3927;acanthe(P(398+Math.sin(a)*104,290,Math.cos(a)*px(104)),px(80),px(150),a,0xf4ecd8)}
    for(let i=0;i<4;i++){const a=i*1.5708+.7854,d=px(168),cc=V(c(0).x+Math.sin(a)*d,P(0,178).y,Math.cos(a)*d),q=[];
      for(let j=0;j<=40;j++){const t=j/40,an=1.9-t*11,rr=px(46)*(1-t*.8);q.push(cc.clone().add(V(Math.sin(a)*Math.cos(an)*rr,Math.sin(an)*rr,Math.cos(a)*Math.cos(an)*rr)))}
      const cv=new THREE.CatmullRomCurve3(q);pierre(new THREE.TubeGeometry(cv,48,px(12),8),0xfff6e2,.006,true,{mat:'@moulure',su:2});
      A.tube(0xd8ccae,[V(c(0).x+Math.sin(a)*px(80),P(0,235).y,Math.cos(a)*px(80)),V(c(0).x+Math.sin(a)*px(125),P(0,150).y,Math.cos(a)*px(125)),q[0]],px(12),6,12)}
    for(let i=0;i<4;i++){const a=i*1.5708,p=c(150).clone().add(V(Math.sin(a)*px(130),0,Math.cos(a)*px(130)));const q=[];for(let j=0;j<=26;j++){const t=j/26,an=t*10,rr=px(27)*(1-t*.8);q.push(p.clone().add(V(Math.cos(a)*Math.cos(an)*rr,Math.sin(an)*rr,-Math.sin(a)*Math.cos(an)*rr)))}pierre(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),30,px(9),6),0xfff6e2,.005,true,{mat:'@moulure',su:2})}
    bloc(c(117),px(322),px(30),px(300));bloc(c(84),px(390),px(48),px(340),{usure:.012});
    for(let i=0;i<50;i++)mousse(P(398+(r()-.5)*360,62,(r()-.5)*px(300)),.05,3);
    
    lierre([[262,335],[300,375],[330,420],[392,440],[430,480],[470,500],[500,540],[466,600],[470,650],[505,680],[498,740]],7,.07,30);lierre([[315,335],[268,400],[292,465]],9,.07,28);lierre([[505,700],[510,790],[498,850]],4,.04,22);
    caillou(555,1070,150,75,px(220));caillou(115,1085,100,45,px(200));caillou(660,1070,80,55,.1);fleurs(205,1000,8,110,px(160),90);buisson(180,1045,40,100,70,px(230),22);herbe(300,1095,50,55,.52,170);herbe(640,1050,30,80,.05,80);herbe(470,1095,35,50,.54,150)},

   ruine_04(){
    const zf=.0;
    /* piliers : assises, fût carré, colonnette, chapiteaux sculptés */
    for(const g of [true,false]){const X0=g?232:690,X1=g?372:890;
      if(g){B(232,505,372,700,-.04,.4);B(268,505,362,690,.14,.14,{col:0xfff6e4});B(136,365,245,470,-.02,.46);B(160,460,240,548,-.08,.4);B(178,548,235,668,-.1,.34);B(158,668,250,760,-.06,.4);B(150,755,255,850,-.06,.44)}
      else{B(692,510,890,760,-.08,.42);for(const [X,z,R2] of [[716,.14,24],[786,.18,42],[862,.14,24]]){disque(P(X,630,z),px(R2),px(R2),px(255));anneau(P(X,752,z),px(R2+5),px(8));anneau(P(X,508,z),px(R2+3),px(7))}
        B(682,752,892,775,.02,.56);B(662,772,905,810,.0,.6);B(648,806,912,862,0,.64)}
      const xc=g?318:790,w=g?150:170;
      B(xc-w/2-8,388,xc+w/2+8,418,0,.6);B(xc-w/2+2,418,xc+w/2-2,436,0,.54);B(xc-w/2+10,436,xc+w/2-10,492,-.03,.46,{col:0xe8e0cc});
      for(let i=-2;i<=2;i++)acanthe(P(xc+i*w*.19,494,.2),px(w*.22),px(56),i*.12,0xfff4de);
      B(xc-w/2+8,492,xc+w/2-8,512,0,.52)}
    B(170,852,268,892,.12,.4);
    /* arc : claveaux autour du centre */
    const cx=548,cy=392;const clav=(a0,a1,r0,r1,o={})=>{const am=(a0+a1)/2,rm=(r0+r1)/2,X=cx-Math.cos(am)*rm*(o.ex??1),Y=cy-Math.sin(am)*rm,c=P(X,Y,o.z??0);
      bloc(c,px(rm*(a1-a0))*.99,px(r1-r0),o.d??.42,{rz:(Math.PI/2-am)+(o.tor??0),col:o.col,ch:.025});
      bloc(c.clone().add(V(-Math.cos(am)*px(r1-r0)*.12,Math.sin(am)*px(r1-r0)*.12,.02)),px(rm*(a1-a0))*.96,px((r1-r0)*.2),(o.d??.42)+.03,{rz:(Math.PI/2-am)+(o.tor??0),col:0xfff6e6,ch:.012,usure:.004,trait:.004})};
    const n=11;for(let i=0;i<n;i++){const a0=i/n*Math.PI,a1=(i+1)/n*Math.PI;clav(a0+.006,a1-.006,228,i<2?318:(i>7?322:306),{z:(r()-.5)*.03})}
    B(622,62,738,128,-.02,.36,{rz:-.3});B(755,185,862,285,-.06,.44,{rz:-.14});B(830,285,880,390,-.08,.4);B(862,320,936,420,-.1,.36);B(236,300,330,388,-.04,.42,{rz:.35});
    
    /* lierre sur la gauche de l'arc et à droite */
    lierre([[250,300],[232,240],[270,180],[330,130],[390,110],[450,80],[545,66]],17,.11,27);lierre([[250,180],[215,260],[218,330]],12,.08,26);buisson(350,130,70,220,90,.26,28);buisson(260,230,45,110,120,.26,26);lierre([[420,140],[445,230],[438,330]],4,.04,20);
    lierre([[850,330],[900,380],[870,440],[890,520],[862,560],[888,640]],11,.08,26);buisson(875,420,40,90,160,.26,24);lierre([[260,380],[250,460],[262,520],[245,590]],6,.05,22);
    /* blocs tombés, gravats, fleurs */
    B(182,718,395,830,.34,.36,{rz:.5});B(370,665,465,785,-.12,.34,{rz:-.12});B(390,790,505,850,.04,.4);caillou(165,872,130,70,.42);caillou(495,858,170,65,.3,{rz:-.2});caillou(835,845,170,85,.4,{rz:.35});caillou(912,868,110,50,.5);caillou(640,835,90,60,.0);
    fleurs(125,840,10,170,.2,100);fleurs(925,830,11,190,.1,100);buisson(360,880,46,150,60,.5,26);herbe(110,880,50,70,.3,110);herbe(290,870,50,80,.45,170);herbe(950,860,40,80,.25,110);herbe(740,860,40,55,.35,110);herbe(210,700,30,60,.2,60);herbe(280,395,30,55,.24,80)},

   ruine_05(){
    /* marches, corps mouluré, pilastres et table */
    B(285,490,700,570,.0,1.0);B(695,500,858,570,.04,.9);B(302,455,845,495,0,.86);B(322,430,826,458,0,.78);
    B(410,275,790,445,-.04,.66);for(const [a,b] of [[322,415],[760,835]]){B(a,290,b,440,0,.74);B(a+18,305,b-18,425,.375,.03,{col:0xece4d2,usure:.004,ch:.012})}
    B(455,295,645,440,.29,.04,{col:0xf2ead8,ch:.012,usure:.004});for(const [a,b,c,d] of [[455,295,645,308],[455,428,645,441],[455,295,468,441],[632,295,645,441]])B(a,b,c,d,.32,.04,{col:0xfff6e6,ch:.01,usure:.003});
    rosace(P(547,368,.32),px(56));
    B(312,268,848,296,0,.82);B(258,210,862,270,0,.9,{ch:.06,usure:.02});
    for(let i=0;i<9;i++)caillou(295+i*68,250,70,40,.43,{d:40});
    /* étoffe pourpre brodée : dessus puis retombée sur la face */
    const zf=.47,yT=P(0,208).y;const nappe=(pts,col,z)=>{const sh=new THREE.Shape(pts.map(([X,Y])=>{const p=P(X,Y);return new THREE.Vector2(p.x,p.y)}));A.pose('uni',new THREE.ShapeGeometry(sh).translate(0,0,z),col,false)};
    const top=[[505,-.4],[610,-.4],[758,.47],[600,.47]];const d3=top.map(([X,z],i)=>V((X-s.xc)/s.K*U,yT+.006+i*.0004,z));{const pos=[];for(const i of [0,1,2,0,2,3]){const v=d3[i];pos.push(v.x,v.y,v.z)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){const a=g.attributes.position.array;for(let t=0;t<a.length;t+=9)for(let c=0;c<3;c++){const q=a[t+3+c];a[t+3+c]=a[t+6+c];a[t+6+c]=q}g.computeVertexNormals()}A.pose('uni',g,0x8a3c3a)}
    for(const i of [0,1])A.tube(0xc99a4a,[d3[i===0?0:1],d3[i===0?3:2]].map(v=>v.clone().add(V(0,.008,0))),.012,5,4);
    nappe([[598,207],[758,207],[757,375],[735,365],[722,495],[708,440],[692,455],[675,420],[652,430],[640,385],[612,395]],0x8a3c3a,zf);
    const fil=(pts,e=.008,col=0xcf9e4e)=>A.tube(col,pts.map(([X,Y])=>P(X,Y,zf+.008)),e,4,pts.length*4);
    for(const q of [[[602,212],[616,388]],[[636,215],[642,380]],[[754,212],[752,365]],[[724,215],[726,470]],[[642,378],[675,415],[708,432],[720,485],[735,360],[755,372]]])fil(q,.01);
    for(let y=225;y<375;y+=22){fil([[606,y],[622,y+10],[610,y+20]],.005);fil([[730,y],[748,y+10],[734,y+20]],.005)}
    for(const [X,Y,w] of [[682,262,24],[682,318,30],[688,372,20]])fil([[X,Y-w],[X+w*.6,Y],[X,Y+w],[X-w*.6,Y],[X,Y-w]],.006,0xb8784a);
    /* coupe de bronze */
    const cp=P(465,205,.05),prof=[[.001,0],[42,0],[40,10],[16,18],[12,40],[20,48],[16,56],[44,66],[66,92],[70,112],[62,116],[58,108],[.001,104]].map(([a,b])=>new THREE.Vector2(px(a),px(b)));
    A.pose('uni',new THREE.LatheGeometry(prof,28).translate(cp.x,cp.y,cp.z),0xa97f34);for(const [h,R2] of [[108,70],[86,60],[4,42]])A.pose('uni',new THREE.TorusGeometry(px(R2),px(4),6,28).rotateX(Math.PI/2).translate(cp.x,cp.y+px(h),cp.z),0xd2a94e);
    for(let i=0;i<14;i++){const a=i/14*6.28;A.boule(0xd2a94e,V(cp.x+Math.cos(a)*px(62),cp.y+px(90),cp.z+Math.sin(a)*px(62)),px(8),px(12),px(8),0,6)}
    A.boule(0x5a4018,V(cp.x,cp.y+px(106),cp.z),px(52),px(14),px(52),0,12);for(let i=0;i<14;i++)A.boule(0xb98c36,V(cp.x+(r()-.5)*px(80),cp.y+px(118),cp.z+(r()-.5)*px(80)),px(10),px(9),px(10),0,6);
    /* cierges */
    for(const [X,Y0,Y1,R2,z] of [[688,78,200,30,.1],[746,135,206,27,.22]]){const a=P(X,Y1,z),b=P(X,Y0,z),h=b.y-a.y;A.cyl(0xe8d5a0,V(a.x,a.y+h/2,a.z),px(R2)*.94,px(R2),h,16);
      A.cyl(0xf4e6bc,V(a.x,b.y,a.z),px(R2)*.98,px(R2)*.92,.012,16,'uni',0);for(let i=0;i<12;i++){const an=r()*6.28,l=px(12+r()*40);A.boule(0xf0dfae,V(a.x+Math.cos(an)*px(R2)*.95,b.y-l/2,a.z+Math.sin(an)*px(R2)*.95),px(5),l/1.6,px(5),0,6)}
      for(let i=0;i<10;i++){const an=r()*6.28;A.boule(0xf0dfae,V(a.x+Math.cos(an)*px(R2)*1.2,a.y+px(4),a.z+Math.sin(an)*px(R2)*1.2),px(11),px(6),px(11),0,6)}
      A.tube(0x2a1c10,[V(a.x,b.y,a.z),V(a.x+.004,b.y+px(14),a.z)],px(3),4,3);const f=new THREE.SphereGeometry(1,10,8).scale(px(7),px(16),px(7)).translate(a.x,b.y+px(26),a.z);A.pose('uni',f,0xffb33a,false);A.boule(0xfff0a8,V(a.x,b.y+px(22),a.z+px(5)),px(4),px(8),px(4),0,6)}
    /* mousse, lierre, gravats, fleurs */
    
    lierre([[420,195],[355,190],[300,215],[285,275],[305,330],[298,392]],9,.05,22);buisson(335,200,50,140,80,.42,22);
    B(195,395,285,540,.25,.34,{rz:-.22});caillou(340,550,260,90,.55);caillou(835,565,145,55,.6);caillou(990,515,90,55,.1);
    fleurs(880,500,11,170,.05,100);buisson(910,510,50,140,100,.3,24);herbe(170,545,60,70,.3,160);herbe(360,490,40,55,.5,140);herbe(720,500,30,50,.5,130);herbe(930,550,40,55,.35,130);herbe(500,570,30,35,.56,200)},

   ruine_06(){
    const pz=0,d=.34;
    /* mur plein sous l'appui, en assises */
    const rang=(Y0,Y1,X0,X1,z=0,dd=d)=>{let X=X0;while(X<X1-12){let w=55+r()*45;if(X1-X-w<40)w=X1-X;B(X,Y0,X+w,Y1,z+(r()-.5)*.02,dd);X+=w}};
    rang(522,578,295,700);rang(578,625,295,455);rang(578,625,572,710);rang(625,668,290,455);rang(625,668,572,720);
    B(455,525,572,632,.0,d);B(462,532,566,626,.18,.02,{col:0xf2ead8,ch:.01,usure:.003});rosace(P(514,578,.19),px(40));B(455,630,575,668,0,d);
    B(292,494,725,524,.02,.46);B(318,483,718,496,.02,.4);
    /* pilier gauche ébréché */
    for(const [Y0,Y1,a,b] of [[540,668,135,295],[458,540,170,296],[405,458,192,292],[345,405,205,294],[262,345,218,296],[188,262,196,296],[130,188,200,294]])B(a,Y0,b,Y1,(r()-.5)*.04,.42,{usure:.025,ch:.05,rz:(r()-.5)*.03});
    B(175,78,290,135,0,.5,{ch:.05});B(196,135,296,188,0,.44);caillou(345,75,120,50,0);caillou(450,78,100,46,-.04);
    /* assises en escalier à droite */
    rang(505,572,720,1022,0,.36);rang(440,505,790,1028,0,.34);rang(388,440,795,942,-.02,.3);rang(325,388,755,925,-.02,.3);rang(268,325,748,868,-.03,.3);rang(440,572,710,790,0,.34);rang(572,630,720,1040,.0,.38);rang(325,440,700,760,-.02,.3);
    /* pan de mur percé de trois arcs brisés */
    const base=P(0,496).y,haut=P(0,196).y,x=X=>P(X,0).x,y=Y=>P(0,Y).y;
    const sh=new THREE.Shape();sh.moveTo(x(296),base);sh.lineTo(x(722),base);sh.lineTo(x(722),haut);sh.lineTo(x(296),haut);sh.lineTo(x(296),base);
    for(const [a,b] of [[340,448],[470,576],[598,696]]){const m=(a+b)/2,h=new THREE.Path(),pied=318,som=(b-a)<100?232:226;h.moveTo(x(a+12),y(490));h.lineTo(x(a+12),y(pied));h.quadraticCurveTo(x(a+14),y(som+28),x(m),y(som+12));h.quadraticCurveTo(x(b-14),y(som+28),x(b-12),y(pied));h.lineTo(x(b-12),y(490));h.lineTo(x(a+12),y(490));sh.holes.push(h);
      for(const [off,e,col] of [[0,12,0xfff6e2],[20,8,0xf4ecd8]]){for(const c of [-1,1]){const q=new THREE.QuadraticBezierCurve3(V(x(m+c*((b-a)/2-6+off*.7)),y(pied),.17),V(x(m+c*((b-a)/2-8+off*.8)),y(som+4-off),.17),V(x(m),y(som-10-off),.17));pierre(new THREE.TubeGeometry(q,18,px(e),7),col,.005)}}}
    pierre(new THREE.ExtrudeGeometry(sh,{depth:.26,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:14}).translate(0,0,-.13),0xf2ebda,.0);
    for(const X of [352,462,590,688]){const z=.1;disque(P(X,400,z),px(19),px(21),px(150),0xfff4e0,20);anneau(P(X,482,z),px(23),px(7));B(X-32,486,X+32,497,z,.3);anneau(P(X,328,z),px(20),px(5));disque(P(X,318,z),px(32),px(21),px(22),0xfff4e0,20);B(X-35,298,X+35,310,z,.32);
      for(let i=-1;i<=1;i++)acanthe(P(X+i*18,328,z+.09),px(20),px(24),i*.5,0xfff4de)}
    /* frise aux palmettes et corniches */
    B(296,180,600,200,.03,.46);B(304,124,576,182,0,.36,{col:0xeee6d2,usure:.004});for(const X of [336,394,452,514])palmette(P(X,178,.18),px(52),px(48),.01);
    B(298,112,578,126,.02,.44);B(302,96,576,114,.03,.48);caillou(620,150,100,70,-.02);caillou(575,190,70,45,0);
    
    
    lierre([[640,130],[690,170],[725,230],[718,300],[745,350],[752,420],[790,480],[772,545]],13,.1,27);buisson(700,190,110,190,130,.22,27);buisson(750,330,60,90,200,.2,24);
    /* gravats, fleurs, herbes */
    caillou(165,650,170,80,.34,{rz:.2});caillou(252,668,110,48,.5);caillou(595,655,130,56,.45);caillou(715,625,130,85,.3);caillou(845,672,135,44,.5);caillou(1040,615,130,120,.18);
    fleurs(322,640,11,120,.3,110);fleurs(836,635,14,170,.3,120);buisson(370,655,50,150,55,.4,22);buisson(960,640,55,170,70,.32,22);buisson(790,650,40,90,60,.4,22);
    herbe(150,590,35,65,.22,90);herbe(400,665,50,60,.36,150);herbe(690,600,50,75,.24,100);herbe(900,660,50,65,.42,140);herbe(120,680,30,35,.45,90);herbe(975,430,30,40,.12,90)},

   ruine_07(){
    const sol=A.hs(0),Wp=(X,Y,h)=>A.W(X,Y,A.hs(h)),A0=Wp(575,690,62),B0=Wp(1085,600,62),A1=Wp(330,298,372),B1=Wp(760,232,372),n=6;
    const av=A1.clone().add(B1).sub(A0).sub(B0).multiplyScalar(.5);av.y=0;const run=av.length()/(n-1);av.normalize();
    const axe=B0.clone().sub(A0);axe.y=0;const ry=Math.atan2(-axe.z,axe.x);
    for(let i=0;i<n;i++){const t=i/(n-1),a=A0.clone().lerp(A1,t),b=B0.clone().lerp(B1,t),L=Math.hypot(b.x-a.x,b.z-a.z),nb=3;let u=0;
      for(let j=0;j<nb;j++){const u1=j===nb-1?1:u+(1/nb)*(.8+r()*.4),c=a.clone().lerp(b,(u+u1)/2).addScaledVector(av,run*.55),h=a.y+(b.y-a.y)*(u+u1)/2,lw=(u1-u)*L-.012;
        bloc(V(c.x,(h-.04)/2,c.z),lw,h-.04,run*1.0,{ry,ch:.012,usure:.002,col:0xffffff,ombre:.74});   /* contremarche dans l'ombre */
        bloc(V(c.x-av.x*.025,h-.02,c.z-av.z*.025),lw+.004,.04,run*1.16,{ry,ch:.008,usure:.001,col:0xffffff,ombre:1.14});   /* dalle claire qui déborde */if(r()<.4){const q=a.clone().lerp(b,(u+u1)/2+(r()-.5)*.1);mousse(V(q.x,h+.004,q.z),.09,10,.04)}u=u1}
      for(const t2 of [.04+r()*.2,.5+r()*.35]){const q=a.clone().lerp(b,t2).addScaledVector(av,run*1.0);A.carte(r()<.5?'@rherbe1':'@rherbe2',V(q.x,a.y-.015,q.z),.09+r()*.06,{pied:true,ry:ry+(r()-.5)*.3})}
      for(let k2=0;k2<0;k2++){const q=a.clone().lerp(b,r()).addScaledVector(av,run*1.05),h=a.y+.01;A.boule([0x8a9428,0x70801f,0xa3a630][k2%3],V(q.x,h,q.z),.03,.012,.018,0,5)}}
    /* socle bas à gauche et haut pilier à droite, avec leur palme sculptée */
    const ax=axe.clone().normalize(),pil=(c,h,w,d,haut)=>{const y1=A.hs(h)*U;const q=(dy,hh,ww,dd,o)=>bloc(V(c.x,dy,c.z),ww,hh,dd,{ry,...o});
      q(y1*.5,y1*.86,w,d);q(y1*.93,y1*.14,w*1.18,d*1.18,{ch:.05});q(.07,.14,w*1.3,d*1.3);if(haut)q(y1+.052,.11,w*.9,d*.8,{ch:.05});
      const nrm=V(Math.sin(ry),0,Math.cos(ry)),f=V(c.x,y1*.4,c.z).addScaledVector(nrm,d/2+.004);
      pierre(new THREE.PlaneGeometry(w*.66,w*1.05).rotateY(ry).translate(f.x,y1*.52,f.z),0,0,true,{mat:'@bpalme'});
      return{c,y1}};
    pil(A0.clone().lerp(A1,.42).addScaledVector(ax,-px(95)),260,px(165),px(150),false);pil(B1.clone().addScaledVector(ax,px(100)).addScaledVector(av,-.05),480,px(180),px(170),true);
    /* paliers latéraux */
    const bl=(X,Y,h,w,d)=>{const c=Wp(X,Y,0),y1=A.hs(h)*U;bloc(V(c.x,y1/2,c.z),w,y1,d,{ry,ch:.045})};
    {const q=(t,dx,h,w,d)=>{const c=A0.clone().lerp(A1,t).addScaledVector(ax,dx),y1=A.hs(h)*U;bloc(V(c.x,y1/2,c.z),w,y1,d,{ry,ch:.045})};q(.75,-px(75),330,px(140),px(150));q(1.12,px(30),390,px(120),px(100))}
    for(const [X,Y,w,h] of [[240,700,130,70],[405,715,140,80],[165,650,80,90]]){const c=Wp(X,Y,0),g=new THREE.IcosahedronGeometry(1,1);bosse(g,.17,r()*9);g.scale(px(w)/2,px(h)/1.6,px(w)/2.4).translate(c.x,px(h)*.28,c.z);pierre(g,ton(),.007);mousse(V(c.x,px(h)*.66,c.z),px(w)*.3,10)}
    /* plantes, relevées en profondeur sur la pierre qui les porte */
    const plante=(X,Y,h,f)=>{const c=Wp(X,Y,h).add(V(0,Math.sin(s.E),Math.cos(s.E)).multiplyScalar(.3));f(c)};   // avancées vers l'œil : même place à l'écran, devant la pierre
    const touffe=(c,n2,H2,L2)=>{for(let i=0;i<Math.max(1,Math.round(n2/14));i++)A.carte(r()<.5?'@rherbe1':'@rherbe2',V(c.x+(r()-.5)*L2,c.y-.02,c.z+(r()-.5)*.1),H2*(.8+r()*.4),{pied:true})};
    const epis=(c,n2,H2)=>{for(let i=0;i<Math.max(1,Math.round(n2/5));i++)A.carte('@rfleur1',c.clone().add(V((r()-.5)*.2,0,(r()-.5)*.1)),H2*1.25,{pied:true,rz:(r()-.5)*.2})};
    const feuilles=(c,n2,w,h)=>{for(let i=0;i<Math.max(1,Math.round(n2/14));i++)A.carte(['@rbuisson','@rlierre1','@rlierre2'][(r()*3)|0],c.clone().add(V((r()-.5)*w*.6,(r()-.5)*h*.6,.03)),Math.max(.14,Math.min(w,h)*.9))};
    for(const [X,Y,h,n2,H2] of [[800,295,310,30,.22],[450,365,250,24,.2],[380,480,200,22,.18],[560,490,170,24,.14],[230,690,0,30,.22],[520,700,0,30,.2],[890,590,100,20,.14]])plante(X,Y,h,c=>touffe(c,n2,H2,.24));
    plante(352,668,0,c=>{c.add(V(0,Math.sin(s.E),Math.cos(s.E)).multiplyScalar(.32));epis(c,11,.45);feuilles(c.clone().add(V(0,.07,0)),20,.34,.12)});plante(790,285,300,c=>feuilles(c,30,.24,.14));
    plante(375,460,230,c=>feuilles(c.clone().add(V(0,.05,.1)),45,.3,.34));{const c=B1.clone().addScaledVector(ax,px(198)),y=A.hs(400)*U;feuilles(V(c.x,y*.8,c.z),34,.14,.42);feuilles(V(c.x,y*.45,c.z),16,.12,.24)}}
  };
  PLANS[k]();
  const g=A.fin();return g}
