// Atelier du lot 20 (pontons, bateaux) : pièces de bois, cordages et chargements
// habillés de morceaux des dessins de l'auteur.
export const U=1/200;
export const C0={bois:1,bois2:2,pont:[10,11,12,13,14],bout:3,fer:4,corde:5,corde2:6,mousse:7,mousse2:8,coquille:9,toile:15,or:16};
export const TEX=['@planches','@pieu','@tete','@collier','@poutre','@corde','@tonneau','@fond','@caisse','@sac','@filet','@lanterne','@nasse','@couronne','@rouleau','@pierres','@poissons','@flotteur','@grain'];
/* les planches relevées sur la rampe du ponton : bords de chaque lame, en hauteur de texture */
const LAMES=[0,96,171,244,310,375,443,512].map(y=>1-y/512);

export function atelier(THREE,cfg,tex,cle){
  const T=THREE,racine=new T.Group(),lots=new Map(),K=cfg.K,E=cfg.E,SE=Math.sin(E),CE=Math.cos(E),[u0,v0]=cfg.c;
  let n=13;const r=()=>(n=(n*16807)%2147483647)/2147483647;
  const V=(x,y,z)=>new T.Vector3(x,y,z),HAUT=V(0,1,0);
  const W=(X,Y,h=0)=>V(((X-40)/K-u0)*U,h*U,((Y-30)/K-v0+h*CE)/SE*U),px=v=>v/K*U,hs=v=>v/K/CE;
  const soleil=V(-.3,.75,.6).normalize(),lum=m=>.68+.38*Math.max(0,m.dot(soleil));
  /* une face : sommets, uv, texture ; la lumière du dessin est déjà peinte, on n'ajoute qu'une ombre légère */
  function face(nom,pts,uvs,dehors,o={}){
    let L=lots.get(nom);if(!L)lots.set(nom,L={p:[],u:[],c:[]});
    const nrm=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();if(dehors&&nrm.dot(dehors)<0)nrm.negate();
    const l=o.l??lum(nrm),t=o.teinte??[1,1,1];
    for(let i=1;i+1<pts.length;i++)for(const k of [0,i,i+1]){L.p.push(pts[k].x,pts[k].y,pts[k].z);L.u.push(uvs[k][0],uvs[k][1]);L.c.push(l*t[0],l*t[1],l*t[2])}}
  const lin=c=>new T.Color(c);
  const matiere=c=>{if(!(c>100))return['@poutre',[1,1,1]];const R=(c>>16&255)/255,G=(c>>8&255)/255,B=(c&255)/255,k=lin(c);
    if(R>G*1.12&&G>B*1.15&&R<.78&&G>R*.55){const ref=lin(0xa06e40);return['@poutre',[Math.min(1.7,k.r/ref.r),Math.min(1.7,k.g/ref.g),Math.min(1.7,k.b/ref.b)]]}
    const ref=lin(0xcdcdcd);return['@grain',[k.r/ref.r,k.g/ref.g,k.b/ref.b]]};
  /* toute géométrie de three, avec ses uv */
  function pose(nom,geo,o={}){if(typeof o==='number'){const[n2,t2]=matiere(o);nom=n2;o={teinte:t2,su:.6,sv:.6}}
    const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,uv=g.attributes.uv,no=g.attributes.normal;
    let L=lots.get(nom);if(!L)lots.set(nom,L={p:[],u:[],c:[]});const t=o.teinte??[1,1,1];
    for(let i=0;i<p.count;i++){L.p.push(p.getX(i),p.getY(i),p.getZ(i));L.u.push(uv.getX(i)*(o.su??1),uv.getY(i)*(o.sv??1));
      const l=o.l??lum(V(no.getX(i),no.getY(i),no.getZ(i)));L.c.push(l*t[0],l*t[1],l*t[2])}}
  /* boîte : une texture par face, répétée le long du plus grand côté */
  function boite(nom,c,ax,ay,az,o={}){ /* ax, ay, az : demi-axes */
    const P=(x,y,z)=>c.clone().addScaledVector(ax,x).addScaledVector(ay,y).addScaledVector(az,z);
    for(const [n3,a,b] of [[ax,az,ay],[ay,ax,az],[az,ax,ay]])for(const s of [1,-1]){
      const F=(x,y)=>c.clone().addScaledVector(n3,s).addScaledVector(a,x*s).addScaledVector(b,y);
      const la=a.length()*2,lb=b.length()*2;let q=[F(-1,-1),F(1,-1),F(1,1),F(-1,1)],uv;
      if(o.plein)uv=[[0,0],[1,0],[1,1],[0,1]];
      else{const e=o.echelle??.9,long=la>=lb,u=o.u0??0,U1=u+Math.max(la,lb)*e,v1=Math.min(1,Math.min(la,lb)*3+.2);
        uv=long?[[u,0],[U1,0],[U1,v1],[u,v1]]:[[u,0],[u,v1],[U1,v1],[U1,0]]}
      face(nom,q,uv,n3.clone().multiplyScalar(s),o)}}
  const axes=(w,h,d,ry)=>[V(Math.cos(ry)*w/2,0,-Math.sin(ry)*w/2),V(0,h/2,0),V(Math.sin(ry)*d/2,0,Math.cos(ry)*d/2)];
  function bloc(c,p,w,h,d,ry=0){const[nom,teinte]=matiere(c);boite(nom,p,...axes(w,h,d,ry),{u0:r(),teinte})}
  function poutre(c,a,b,h=.07,d=.07){const dir=b.clone().sub(a),L=dir.length();if(L<.01)return;dir.normalize();
    const cote=Math.abs(dir.y)>.99?V(1,0,0):HAUT.clone().cross(dir).normalize(),dessus=dir.clone().cross(cote).normalize();
    const lame=C0.pont.includes(c);const m=a.clone().add(b).multiplyScalar(.5);
    if(lame){const i=(c-10+(r()*3|0))%7,v0=LAMES[i+1]+.01,v1=LAMES[i]-.01,u=.08+r()*.1,P=(x,y,z)=>m.clone().addScaledVector(dir,x*L/2).addScaledVector(dessus,y*h/2).addScaledVector(cote,z*d/2);
      for(const [q,n3] of [[[P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],dessus],[[P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1)],cote],[[P(-1,-1,-1),P(1,-1,-1),P(1,1,-1),P(-1,1,-1)],cote.clone().negate()],[[P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1)],dir],[[P(-1,-1,1),P(-1,-1,-1),P(-1,1,-1),P(-1,1,1)],dir.clone().negate()]])
        face('@planches',q,[[u,v0],[u+Math.min(.85,L*.8),v0],[u+Math.min(.85,L*.8),v1],[u,v1]],n3)}
    else{const[nom,teinte]=matiere(c);boite(nom,m,dir.clone().multiplyScalar(L/2),dessus.multiplyScalar(h/2),cote.multiplyScalar(d/2),{u0:r(),teinte})}}
  function cyl(c,p,r1,r2,h,n=14){const[nom,teinte]=matiere(c);pose(nom,new T.CylinderGeometry(r1,r2,h,n).translate(p.x,p.y,p.z),{su:2,teinte})}
  function boule(c,p,rx,ry=rx,rz=rx){if(rx<.012)return;const[nom,teinte]=c===C0.fer?['@grain',[.12,.13,.15]]:c===C0.mousse||c===C0.mousse2?['@grain',[.24,.27,.04]]:c>100?matiere(c):['@pierres',[1,1,1]];
    pose(nom,new T.SphereGeometry(1,8,6).scale(rx,ry,rz).translate(p.x,p.y,p.z),{teinte,su:.3,sv:.3})}
  function tube(c,pts,rad,n=6,seg){const cv=new T.CatmullRomCurve3(pts),L=cv.getLength(),geo=new T.TubeGeometry(cv,seg||Math.max(4,pts.length*3),rad,n,false);
    if(c>100){const[nom,teinte]=matiere(c);pose(nom,geo,{su:L,teinte})}else pose('@corde',geo,{su:L*3.5})}
  const corde=(pts,rad=.022)=>tube(0,pts,rad*1.1,7,Math.max(12,Math.round(new T.CatmullRomCurve3(pts).getLength()*30)));
  const guirlande=(a,b,fleche,rad)=>corde([0,.25,.5,.75,1].map(t=>a.clone().lerp(b,t).add(V(0,-fleche*4*t*(1-t),0))),rad);
  function anneaux(p,R,nb=3,rad=.02){for(let i=0;i<nb;i++){const q=[];for(let k=0;k<=20;k++){const a=k/20*6.2832;q.push(V(p.x+Math.cos(a)*(R+rad*.4),p.y+i*rad*1.75,p.z+Math.sin(a)*(R+rad*.4)))}tube(0,q,rad,6,24)}}
  /* tour d'un cylindre avec la peinture repliée en miroir, sans couture */
  function fut(nom,p,R1,R2,y0,y1,V0,V1,n=18,tours=1,a0=0){
    for(let i=0;i<n;i++){const a=a0+i/n*6.2832,b=a0+(i+1)/n*6.2832,u=k=>1-Math.abs((k/n*2*tours)%2-1),P=(an,R,y)=>V(p.x+Math.sin(an)*R,y,p.z+Math.cos(an)*R);
      face(nom,[P(a,R1,y0),P(b,R1,y0),P(b,R2,y1),P(a,R2,y1)],[[u(i),V0],[u(i+1),V0],[u(i+1),V1],[u(i),V1]],V(Math.sin((a+b)/2),0,Math.cos((a+b)/2)))}}
  function disque(nom,c,R,n=18,o={}){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;
      face(nom,[c,V(c.x+Math.sin(a)*R,c.y,c.z+Math.cos(a)*R),V(c.x+Math.sin(b)*R,c.y,c.z+Math.cos(b)*R)],[[.5,.5],[.5+Math.sin(a)*.48,.5-Math.cos(a)*.48],[.5+Math.sin(b)*.48,.5-Math.cos(b)*.48]],HAUT,o)}}
  function pilotis(p,R,haut,o={}){
    const bas=o.bas??-.12,ry=o.ry??0,v=y=>Math.max(0,(y-bas)/1.25);
    if(o.carre){const d=R*.9;for(let f=0;f<4;f++){const a=ry+f*Math.PI/2,n3=V(Math.sin(a),0,Math.cos(a)),t=V(n3.z,0,-n3.x),P=(s,y)=>V(p.x,y,p.z).addScaledVector(n3,d).addScaledVector(t,s*d);
        face('@pieu',[P(-1,bas),P(1,bas),P(1,haut),P(-1,haut)],[[0,0],[1,0],[1,v(haut)],[0,v(haut)]],n3)}
      bloc(0,V(p.x,haut+.02,p.z),R*2,.05,R*2,ry);const e=R*.98,c=(x,z)=>V(p.x+x*Math.cos(ry)+z*Math.sin(ry),haut+.047,p.z-x*Math.sin(ry)+z*Math.cos(ry));
      face('@tete',[c(-e,e),c(e,e),c(e,-e),c(-e,-e)],[[0,0],[1,0],[1,1],[0,1]],HAUT)}
    else{fut('@pieu',p,R,R*.97,bas,haut-.02,0,v(haut),16,1,r()*6);fut('@pieu',p,R*.97,R*.86,haut-.02,haut+.012,v(haut)-.02,v(haut),16);
      if(o.tete!==false)disque('@tete',V(p.x,haut+.012,p.z),R*.86)}
    if(o.corde!=null)anneaux(V(p.x,o.corde,p.z),R,o.tours??3,R*.19);
    if(o.collier!=null)boite('@collier',V(p.x,o.collier,p.z),...axes(R*2.3,R*1.6,R*2.3,ry),{plein:true})}
  const coupe=(P,ax,az,lim,s)=>{const out=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=s*(a[0]*ax+a[1]*az-lim),db=s*(b[0]*ax+b[1]*az-lim);
    if(da<=0)out.push(a);if(da*db<0){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return out};
  /* une lame du platelage : la peinture d'une vraie planche, le fil dans la longueur */
  function lame(P,y0,y1,ux,uz,o={}){if(P.length<3)return;
    const i=o.i??0,v0=LAMES[i+1]+.008,v1=LAMES[i]-.008,q=P.map(w=>w[0]*ux+w[1]*uz),a=P.map(w=>-w[0]*uz+w[1]*ux),a0=Math.min(...a),a1=Math.max(...a),q0=Math.min(...q),dec=.08+r()*.1;
    const uv=k=>[dec+(q[k]-q0)*.55,v0+(v1-v0)*((a[k]-a0)/Math.max(.01,a1-a0))];
    face('@planches',P.map(w=>V(w[0],y1,w[1])),P.map((_,k)=>uv(k)),HAUT,{teinte:o.teinte});
    const gx=P.reduce((s,w)=>s+w[0],0)/P.length,gz=P.reduce((s,w)=>s+w[1],0)/P.length;
    for(let k=0;k<P.length;k++){const A=P[k],B=P[(k+1)%P.length],n3=V((A[0]+B[0])/2-gx,0,(A[1]+B[1])/2-gz),L=Math.hypot(B[0]-A[0],B[1]-A[1]);
      face('@planches',[V(A[0],y0,A[1]),V(B[0],y0,B[1]),V(B[0],y1,B[1]),V(A[0],y1,A[1])],[[dec,v0],[dec+L*.55,v0],[dec+L*.55,v0+.05],[dec,v0+.05]],n3,{teinte:[.8,.76,.72]})}}
  function platelage(P,dir,y,o={}){
    const L=Math.hypot(dir.x,dir.z),ux=dir.x/L,uz=dir.z/L,ax=-uz,az=ux,pts=P.map(p=>[p.x,p.z]),pr=pts.map(q=>q[0]*ax+q[1]*az),a=Math.min(...pr),b=Math.max(...pr);
    const n=Math.max(1,Math.round((b-a)/(o.larg??.135))),w=(b-a)/n,j=.004;
    lame(pts,y-.075,y-.045,ux,uz,{teinte:[.22,.18,.15],i:0});
    for(let i=0;i<n;i++){const s=coupe(coupe(pts,ax,az,a+i*w+j,-1),ax,az,a+(i+1)*w-j,1);if(s.length>2)lame(s,y-.06,y+(r()-.5)*.008,ux,uz,{i:(i*3+(r()*2|0))%7})}
    for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];poutre(C0.bois2,V(p.x,y-.13,p.z),V(q.x,y-.13,q.z),.14,.08)}}
  function bordure(pts,y){for(let i=0;i+1<pts.length;i++){const a=V(pts[i].x,y,pts[i].z),b=V(pts[i+1].x,y,pts[i+1].z),L=a.distanceTo(b),n=Math.max(1,Math.round(L/.17));
      for(let k=0;k<n;k++)poutre(C0.pont[(k+i)%5],a.clone().lerp(b,k/n+.01/L),a.clone().lerp(b,(k+1)/n-.01/L),.055,.085)}}
  function contrefiches(a,b,H){const d=b.clone().sub(a);d.y=0;const L=d.length();if(L<.3)return;
    const P=(t,y)=>V(a.x+d.x*t,y,a.z+d.z*t),hb=H*.34,hh=H-.17,k=Math.min(.42,.3/L+.1);
    poutre(C0.bois2,P(.08,hb),P(.08+k,hh),.065,.055);poutre(C0.bois2,P(.92,hb),P(.92-k,hh),.065,.055)}
  function tonneau(p,R,h){const prof=[[.82,0],[.92,.04],[1,.25],[1.04,.5],[1,.75],[.92,.96],[.85,1]];
    for(let i=0;i+1<prof.length;i++){const [a,t]=prof[i],[b,s]=prof[i+1];fut('@tonneau',p,a*R,b*R,p.y+t*h,p.y+s*h,t,s,20,2)}
    disque('@fond',V(p.x,p.y+h-.012,p.z),R*.86,20)}
  function caisse(p,w,h,d,ry,o={}){
    const c=Math.cos(ry),s=Math.sin(ry),P=(x,y,z)=>V(p.x+x*c+z*s,p.y+y,p.z-x*s+z*c),H=o.ouverte?h*.72:h;
    for(const [a,b,n3] of [[[-1,1],[1,1],[0,1]],[[1,1],[1,-1],[1,0]],[[1,-1],[-1,-1],[0,-1]],[[-1,-1],[-1,1],[-1,0]]])
      face('@caisse',[P(a[0]*w/2,0,a[1]*d/2),P(b[0]*w/2,0,b[1]*d/2),P(b[0]*w/2,H,b[1]*d/2),P(a[0]*w/2,H,a[1]*d/2)],[[0,0],[1,0],[1,1],[0,1]],P(n3[0],0,n3[1]).sub(p).setY(0));
    const dessus=o.contenu==='pierres'?'@pierres':o.contenu==='poissons'?'@poissons':'@caisse',yd=o.contenu?H-.02:H;
    face(dessus,[P(-w/2,yd,d/2),P(w/2,yd,d/2),P(w/2,yd,-d/2),P(-w/2,yd,-d/2)],[[0,0],[1,0],[1,1],[0,1]],HAUT);
    if(o.contenu){for(const [a,b] of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]])poutre(0,P(a[0]*w/2,H,a[1]*d/2),P(b[0]*w/2,H,b[1]*d/2),.035,.035);
      const s2=new T.SphereGeometry(1,14,6,0,6.2832,0,Math.PI/2).scale(w*.4,h*.18,d*.4).rotateY(ry).translate(...P(0,yd,0).toArray());pose(dessus,s2)}
    return P}
  /* nappe de filet sur une surface f(s,t) */
  function filet(f,ns,nt){for(let i=0;i<ns;i++)for(let j=0;j<nt;j++){const uv=(a,b)=>[a/ns,1-b/nt];
      face('@filet',[f(i/ns,j/nt),f((i+1)/ns,j/nt),f((i+1)/ns,(j+1)/nt),f(i/ns,(j+1)/nt)],[uv(i,j),uv(i+1,j),uv(i+1,j+1),uv(i,j+1)],null,{l:1})}}
  function filetCaisse(P,w,h,d,o={}){const x0=o.x0??-.1,x1=o.x1??.55;
    filet((s,t)=>{const x=(x0+(x1-x0)*s)*w;const L=d*.5+h*.95,a=t*(d*.55+L);
      if(a<d*.55)return P(x,h+.012+Math.sin(s*11)*.006,-d*.05+a);const b=a-d*.55;if(b<h)return P(x,h+.01-b,d/2+.012+b*.05);return P(x,.012,d/2+.02+(b-h))},6,10)}
  function sac(p,R,h){const prof=[[.001,0],[.82,.02],[1,.18],[.95,.45],[.7,.66],[.3,.78],[.26,.82],[.45,.95],[.3,1],[.001,.97]];
    for(let i=0;i+1<prof.length;i++){const [a,t]=prof[i],[b,s]=prof[i+1];fut('@sac',p,a*R,b*R,p.y+t*h,p.y+s*h,t,s,16,2)}
    anneaux(V(p.x,p.y+h*.79,p.z),R*.27,2,.009)}
  const carte=(nom,x,y,z,h,ry=0,o={})=>{const im=tex(cle+'_'+nom).image,w=o.w??h*im.width/im.height,c=Math.cos(ry),s=Math.sin(ry);
    face(nom,[V(x-c*w/2,y,z+s*w/2),V(x+c*w/2,y,z-s*w/2),V(x+c*w/2,y+h,z-s*w/2),V(x-c*w/2,y+h,z+s*w/2)],[[0,0],[1,0],[1,1],[0,1]],V(s,0,c),{l:1,...o})};
  function rouleau(p,R){for(const [y,k] of [[.012,1],[.045,.86],[.07,.66]]){const a=R*1.12*k,b=R*.95*k;
      face('@rouleau',[V(p.x-a,p.y+y,p.z+b),V(p.x+a,p.y+y,p.z+b),V(p.x+a,p.y+y,p.z-b),V(p.x-a,p.y+y,p.z-b)],[[0,0],[1,0],[1,1],[0,1]],HAUT,{l:.85+y*2})}}
  function lanterne(p,s){const h=.34*s;poutre(C0.fer,p,V(p.x,p.y-.05*s,p.z),.012,.012);for(const a of [0,Math.PI/2])carte('@lanterne',p.x,p.y-.04*s-h,p.z,h,a)}
  function potence(p,R,y0,haut,crochet){
    pilotis(V(p.x,0,p.z),R*.8,haut,{bas:y0,carre:true});
    for(const [y,h] of [[y0+.07,.13],[haut-.16,.12]])boite('@collier',V(p.x,y,p.z),...axes(R*2,h,R*2,0),{plein:true});
    const b=V(crochet.x,haut-.13,crochet.z),d=b.clone().sub(V(p.x,b.y,p.z)),fin=b.clone().addScaledVector(d.clone().normalize(),.09);
    poutre(C0.bois,V(p.x,b.y,p.z),fin,.09,.09);poutre(C0.bois2,V(p.x,b.y-.3,p.z),V(p.x,b.y,p.z).lerp(b,.7),.06,.055);
    lanterne(V(b.x,b.y-.045,b.z),1.15)}
  const bouee=(p,R)=>carte('@flotteur',p.x,p.y-R*1.3,p.z,R*3.6);
  function couronne(p,R,ry){carte('@couronne',p.x,p.y-R*1.3,p.z,R*2.6,ry)}
  function nasse(p,R,h){const s=new T.SphereGeometry(1,28,14,0,6.2832,0,Math.PI/2),q=s.attributes.position,uv=s.attributes.uv;
    for(let i=0;i<q.count;i++)uv.setXY(i,.07+.86*(q.getX(i)*.5+.5),.05+.9*q.getY(i)*(1-.1*Math.abs(q.getX(i))));
    pose('@nasse',s.scale(R,h,R*.9).translate(p.x,p.y,p.z),{l:1})}
  function fin(){
    for(const [nom,L] of lots){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.u,2));g.setAttribute('color',new T.Float32BufferAttribute(L.c,3));
      const decoupe=['@filet','@lanterne','@nasse','@couronne','@rouleau','@flotteur','voile','fanion','lierre','lierre2','lierre3','lierre4'].includes(nom);
      const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex(cle+'_'+nom),vertexColors:true,side:T.DoubleSide,alphaTest:decoupe?.45:0}));m.castShadow=true;racine.add(m)}
    const b=new T.Box3().setFromObject(racine),c=b.getCenter(V()),g=new T.Group();racine.position.set(-c.x,0,-c.z);g.add(racine);return g}
  /* filet à mailles de cordes, quand on doit voir à travers */
  function resille(f,ns,nt,rad){for(let i=0;i<=ns;i++)tube(0,Array.from({length:9},(_,k)=>f(i/ns,k/8)),rad,4,16);for(let j=0;j<=nt;j++)tube(0,Array.from({length:9},(_,k)=>f(k/8,j/nt)),rad,4,16)}
  return{resille,matiere,r,V,W,px,hs,U,face,pose,boite,bloc,poutre,cyl,boule,tube,corde,guirlande,anneaux,pilotis,platelage,bordure,contrefiches,tonneau,caisse,filet,filetCaisse,sac,rouleau,lanterne,potence,bouee,couronne,nasse,carte,fin}
}
