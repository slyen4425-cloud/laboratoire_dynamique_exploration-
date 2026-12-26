// Elemental arenas, validated by the author on 2026-12-26 (lot 21 of the 3D
// workshop). Shared tools: walls, domes, rocks, crystals, flames and flowing water.
// Kept as the workshop wrote it: 1 unit is 100 points of the drawing, and the
// pictures come from the drawing of each arena.
export function kit(T,k,tex){
  const racine=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z),D=Math.PI/180;
  let graine=7;const r=()=>(graine=(graine*16807)%2147483647)/2147483647;
  const soleil=V(-.35,.75,.55).normalize(),mats={},anims=[];
  const map=nom=>tex(k+'_'+nom);
  const mat=(nom,o={})=>mats[nom+JSON.stringify(o)]||=new T.MeshBasicMaterial({map:map(nom),vertexColors:true,side:T.DoubleSide,...o});
  function pose(g,nom,o={}){g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const n=g.attributes.normal,q=g.attributes.position,c=[];
    const tn=new T.Color(o.teinte??0xffffff);
    for(let i=0;i<n.count;i++){let l=(o.plat??(.72+.36*Math.max(0,n.getX(i)*soleil.x+n.getY(i)*soleil.y+n.getZ(i)*soleil.z)))*(o.t??1);
      if(o.plat===undefined)l*=.76+.24*Math.min(1,Math.max(0,q.getY(i)/.7));c.push(l*tn.r,l*tn.g,l*tn.b)}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,mat(nom,o.mat));racine.add(m);return m}
  function echelle(g,sx,sy){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*sx,u.getY(i)*sy);return g}
  function boite(x,y,z,w,h,d,ry=0,nom='mur',o={}){const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,du=r(),dv=r();
    const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let i=0;i<u.count;i++){const [a,b]=dims[(i/4)|0];o.plein?u.setXY(i,u.getX(i),u.getY(i)*Math.max(1,Math.round(b/a))):u.setXY(i,du+u.getX(i)*a/1.6,dv+u.getY(i)*b/(o.vh??1.6))}
    g.rotateY(ry).translate(x,y+h/2,z);return pose(g,nom,o)}
  const P=(phi,R,y=0,cx=0,cz=0)=>V(cx+Math.sin(phi)*R,y,cz+Math.cos(phi)*R);
  function courbe(a0,a1,R,y0,h,ep,nom='mur',o={}){const n=Math.max(1,Math.ceil((a1-a0)/(o.pas??.2)));
    for(let i=0;i<n;i++){const a=a0+(a1-a0)*(i+.5)/n,c=P(a,R,0,o.cx,o.cz);boite(c.x,y0,c.z,2*R*Math.sin((a1-a0)/n/2)+.035,h,ep,a,nom,o)}}
  function plan(nom,w,h,x,y,z,ry=0,o={}){const g=new T.PlaneGeometry(w,h);g.rotateY(ry).translate(x,y+h/2,z);
    return pose(g,nom,{plat:1,sansOmbre:true,...o,mat:{alphaTest:.45,...o.mat}})}
  /* porte ou fenêtre : toujours tournée vers l'extérieur du cercle */
  function arche(a,R,y,w,h,nom='porte',o={}){const c=P(a,R,0,o.cx,o.cz);return plan(nom,w,h,c.x,y,c.z,a,o)}
  function disque(R,y,nom,o={}){const g=new T.CircleGeometry(R,64);g.rotateX(-Math.PI/2).translate(o.cx??0,y,o.cz??0);return pose(g,nom,{plat:1,...o})}
  function cylindre(x,y,z,r0,r1,h,nom='mur',o={}){const g=new T.CylinderGeometry(r1,r0,h,o.n??14,1,o.ouvert??false);
    echelle(g,Math.max(1,Math.round(6.28*r0/1.6*(o.ru??1))),h/(o.vh??1.6));g.translate(x,y+h/2,z);return pose(g,nom,o)}
  function cone(x,y,z,ray,h,nom,o={}){const g=new T.ConeGeometry(ray,h,o.n??10);echelle(g,o.ru??1,o.rv??.5);if(o.ry)g.rotateY(o.ry);g.translate(x,y+h/2,z);return pose(g,nom,o)}
  function dome(x,y,z,ray,h,nom='dome',o={}){const g=new T.SphereGeometry(ray,24,10,0,6.29,0,Math.PI/2);g.scale(1,h/ray,1);echelle(g,o.ru??3,1);g.translate(x,y,z);pose(g,nom,{t:1.08})
    for(let i=0;i<(o.cotes??8);i++){const a=i/(o.cotes??8)*6.283,pts=[];for(let j=0;j<=10;j++){const b=j/10*1.5708;pts.push(V(x+Math.sin(a)*Math.cos(b)*ray*1.01,y+Math.sin(b)*h*1.01,z+Math.cos(a)*Math.cos(b)*ray*1.01))}
      tube(pts,.018,'or')}
    tore(x,y,z,ray,.045,'or');cone(x,y+h,z,ray*.09,h*.35,'or',{n:6})}
  function tube(pts,ray,nom,o={}){const c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,o.seg??pts.length*3,ray,o.n??5,false);
    if(o.fin!==undefined){const p=g.attributes.position,s=o.seg??pts.length*3,m=(o.n??5)+1;for(let i=0;i<=s;i++){const q=c.getPointAt(i/s),f=1+(o.fin-1)*i/s;
      for(let j=0;j<m;j++){const id=i*m+j;p.setXYZ(id,q.x+(p.getX(id)-q.x)*f,q.y+(p.getY(id)-q.y)*f,q.z+(p.getZ(id)-q.z)*f)}}}
    echelle(g,o.ru??c.getLength()/1.2,o.rv??1);return pose(g,nom,o)}
  function tore(x,y,z,R,ray,nom,o={}){const g=new T.TorusGeometry(R,ray,6,o.n??32);echelle(g,8,1);g.rotateX(Math.PI/2+(o.rx??0));g.rotateZ(o.rz??0);g.translate(x,y,z);return pose(g,nom,o)}
  /* roche taillée à pans, texture projetée sans étirement */
  function rocher(x,y,z,sx,sy,sz,o={}){let g=new T.IcosahedronGeometry(1,o.det??1);g=g.index?g.toNonIndexed():g;const p=g.attributes.position,se=r()*100,ir=o.ir??.45;
    for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),h=Math.sin(Math.round(a*97)*12.9+Math.round(b*97)*78.2+Math.round(c*97)*37.7+se)*43758.5,q=1-ir/2+ir*(h-Math.floor(h));
      p.setXYZ(i,a*q*sx,b*q*sy,c*q*sz)}
    g.rotateY(o.ry??r()*6);if(o.rz)g.rotateZ(o.rz);if(o.rx)g.rotateX(o.rx);g.translate(x,y,z);triplan(g,o.e??1.1);return pose(g,o.nom??'roc',o)}
  function triplan(g,e){const p=g.attributes.position,u=g.attributes.uv,a=V(0,0,0),b=V(0,0,0),c=V(0,0,0),du=r(),dv=r();
    for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
      const n=b.clone().sub(a).cross(c.clone().sub(a)),ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
      [a,b,c].forEach((q,j)=>{const uv=ay>ax&&ay>az?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y];u.setXY(i+j,du+uv[0]/e,dv+uv[1]/e)})}}
  /* cristal à six pans, peint avec la texture de glace ou teinté */
  function cristal(x,y,z,h,ray,rz=0,rx=0,o={}){const N=o.n??6,pos=[],pied=V(0,0,0),bout=V(0,h,0),bas=[],haut=[],cols=[];
    for(let i=0;i<N;i++){const a=i/N*6.283+.3;bas.push(V(Math.cos(a)*ray*.74,h*.1,Math.sin(a)*ray*.74));haut.push(V(Math.cos(a)*ray,h*.66,Math.sin(a)*ray))}
    const C=(o.couleurs??[0xf0b8ff,0xb23cf2,0x5a189c]).map(v=>new T.Color(v)),uv=[];
    const face=(pts,cs)=>{for(const i of pts.length===3?[0,1,2]:[0,1,2,0,2,3]){const q=pts[i];pos.push(q.x,q.y,q.z);cols.push(cs[i].r,cs[i].g,cs[i].b);uv.push((q.x+q.z*.7)/(h*.9)+x,q.y/(h*1.1)+z)}};
    for(let i=0;i<N;i++){const j=(i+1)%N,a=(i+.5)/N*6.283+.3,l=Math.max(0,Math.cos(a)*soleil.x+Math.sin(a)*soleil.z*.9+.25),t=C[2].clone().lerp(C[1],Math.min(1,l*1.1+(i%2)*.25)),t2=t.clone().lerp(C[0],.18+.5*l*(i%2?1:.4));
      face([pied,bas[j],bas[i]],[C[0],t,t]);face([bas[i],bas[j],haut[j],haut[i]],[t2,t,t,t2]);face([haut[i],haut[j],bout],[t,t2,C[0]])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const m=new T.Mesh(g,o.nom?mat(o.nom):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    const ar=[];for(let i=0;i<N;i++){const j=(i+1)%N;ar.push(haut[i],bout,bas[i],haut[i],haut[i],haut[j])}
    m.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(ar),new T.LineBasicMaterial({color:C[0],transparent:true,opacity:.6})));
    m.position.set(x,y,z);m.rotation.set(rx,0,rz);racine.add(m);return m}
  /* halo, flamme : dessinés une fois dans une petite image */
  function image(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
  function halo(x,y,z,s,coul,op=.8){const c=new T.Color(coul).getStyle();const t=image(64,64,g=>{const d=g.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'#fff');d.addColorStop(.25,c);d.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=d;g.fillRect(0,0,64,64)});
    const m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,opacity:op,depthWrite:false}));m.position.set(x,y,z);m.scale.set(s,s,1);racine.add(m);const i=anims.length;anims.push(v=>m.scale.setScalar(s*(1+.08*Math.sin(v*4+i))));return m}
  let fl=null;
  function feu(x,y,z,h){fl||=image(96,160,g=>{const f=(s,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(48,156-s*150);g.bezierCurveTo(48+s*14,156-s*105,48+s*50,156-s*70,48+s*40,156-s*30);g.bezierCurveTo(48+s*30,160,48-s*30,160,48-s*40,156-s*30);g.bezierCurveTo(48-s*52,156-s*75,48-s*12,156-s*80,48,156-s*150);g.fill()};f(1,'#e8480c');f(.72,'#ff9a12');f(.46,'#ffd23c');f(.24,'#fff6c0')});
    const m=new T.Sprite(new T.SpriteMaterial({map:fl,transparent:true,alphaTest:.1}));m.center.set(.5,.05);m.position.set(x,y,z);m.scale.set(h*.62,h,1);racine.add(m);
    const i=anims.length;anims.push(v=>m.scale.set(h*.62*(1+.08*Math.sin(v*9+i)),h*(1+.12*Math.sin(v*7+i*2)),1));halo(x,y+h*.4,z,h*1.7,0xff8a20,.45)}
  /* eau ou lave qui coule : un ruban qui suit les points donnés */
  function ruban(pts,larg,nom,o={}){const c=new T.CatmullRomCurve3(pts),N=o.seg??20,pos=[],uv=[],cot=o.cote??V(1,0,0),L=c.getLength();
    for(let i=0;i<N;i++){const q=[];for(const j of [i,i+1]){const p=c.getPointAt(j/N),tg=c.getTangentAt(j/N);let s=V(-tg.z,0,tg.x);if(s.lengthSq()<.04)s=cot.clone();s.normalize();if(s.dot(cot)<0)s.negate();
        const w=(typeof larg==='function'?larg(j/N):larg)/2;q.push([p.clone().addScaledVector(s,-w),0,-j/N*L/1.2],[p.clone().addScaledVector(s,w),o.ru??1,-j/N*L/1.2])}
      for(const n of [0,1,3,0,3,2]){const [p,u,v]=q[n];pos.push(p.x,p.y,p.z);uv.push(u,v)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const m=pose(g,nom,{plat:o.plat??1.08,sansOmbre:true});const t=map(nom);if(!t.userData.coule){t.userData.coule=1;anims.push(v=>t.offset.y=v*(o.vit??.35)%1)}return m}
  /* touffes découpées dans le dessin, tournées dans tous les sens */
  function buisson(x,y,z,s,noms=['feuille1'],o={}){const n=o.n??9;
    for(let i=0;i<n;i++){const a=i/n*6.283*2.4+r(),d=(i?s*.34*(.4+r()*.8):0),nom=noms[i%noms.length],w=s*(.8+r()*.35),t=map(nom),h=w*(t.image?t.image.height/t.image.width:.75);
      const g=new T.PlaneGeometry(w,h);g.rotateX(-.25-r()*.5);g.rotateY(a+(r()-.5));g.translate(x+Math.sin(a)*d,y+(r()-.3)*s*.4+(o.haut?i/n*s*.3:0),z+Math.cos(a)*d);
      pose(g,nom,{plat:.88+.3*r()*(1),mat:{alphaTest:.45},sansOmbre:i%2==0})}}
  function banniere(a,R,y,w,h,nom='ban',o={}){const c=P(a,R,0,o.cx,o.cz);plan(nom,w,h,c.x,y,c.z,a);
    const b=P(a,R+.01,0,o.cx,o.cz);boite(b.x,y+h-.03,b.z,w+.1,.05,.06,a,o.or??'bord',{t:1.3})}
  /* marches : deux ou trois pierres nettes par marche, jamais un morceau de mur découpé au hasard */
  function escalier(a,H,R,larg,nom='bord',o={}){const n=Math.round(H/.11),pr=o.prof??.11,B=map('bloc'),N=B?(larg>.4?2:1):1;
    for(let i=0;i<n;i++){const h=H*(n-i)/(n+1),c=P(a,R+pr*(i+.5),0,o.cx,o.cz),cote=V(Math.cos(a),0,-Math.sin(a));
      const parts=B?(i%2?[.5,.5]:[.34,.66]):[1];let x=-larg/2;
      for(const f of (N>1?parts:[1])){const l=larg*f,q=c.clone().add(cote.clone().multiplyScalar(x+l/2));x+=l;
        const m=boite(q.x,0,q.z,l-(B?.008:0),h,pr+.012,a,B?'bloc':nom,{t:i%2?1.1:1.02,plein:!!B});if(B)marche(m,h)}
      for(const s of [-1,1]){const q=c.clone().add(cote.clone().multiplyScalar(s*(larg/2+.05)));boite(q.x,0,q.z,.1,h+.1,pr+.012,a,B?'bloc':(o.limon??'mur'),{t:1.04,plein:!!B})}}}
  /* dessus des marches clair, contremarches à l'ombre : on lit chaque marche */
  function marche(m){const N=m.geometry.attributes.normal,C=m.geometry.attributes.color;for(let i=0;i<N.count;i++){const l=N.getY(i)>.8?1.12:.82;C.setXYZ(i,C.getX(i)*l,C.getY(i)*l,C.getZ(i)*l)}}
  /* socle rond : muraille, sol gravé, margelle, niches en arcade */
  function socle(R,H,o={}){const trou=o.porte;
    if(trou===undefined)courbe(0,360*D,R,0,H,.2,o.nom??'mur',o);else{courbe(trou+15*D,trou+345*D,R,0,H,.2,o.nom??'mur',o);courbe(trou-15*D,trou+15*D,R,H*.86,H*.14,.2,o.nom??'mur',o);courbe(trou-22*D,trou+22*D,R-.14,0,H*.9,.06,o.nom??'mur',{...o,t:.34});arche(trou,R+.03,0,.82,H*.9,'porte',{cx:o.cx,cz:o.cz})
      for(const s of [-1,1]){const c=P(trou+s*19*D,R+.08,0,o.cx,o.cz);boite(c.x,0,c.z,.15,H*.72,.16,trou+s*19*D,'bord')}}
    disque(R-.06,H-.02,'sol',{cx:o.cx,cz:o.cz});
    const M=o.marge??(map('bloc')?'bloc':'bord'),pl=M==='bloc';courbe(-180*D,180*D,R+.02,H-.06,.12,.3,M,{t:1.16,cx:o.cx,cz:o.cz,plein:pl,pas:pl?.24:.2});
    courbe(-180*D,180*D,R+.03,0,.13,.26,M,{t:1.02,cx:o.cx,cz:o.cz,plein:pl,pas:pl?.24:.2});
    for(const a of o.niches??[]){arche(a*D,R+.11,.1,.34,H*.66,'porte',{t:.66,cx:o.cx,cz:o.cz})}
    for(const a of o.piliers??[]){const c=P(a*D,R+.1,0,o.cx,o.cz);boite(c.x,0,c.z,.18,H+.06,.18,a*D,o.nom??'mur',{t:1.12});boite(c.x,H+.06,c.z,.24,.12,.24,a*D,o.marge??'bord')}}
  /* rochers au pied */
  function pied(R,a0,a1,o={}){for(let a=a0;a<a1;a+=o.pas??12){if((o.sauf??[]).some(([u,v])=>a>u&&a<v))continue;const c=P((a+r()*6)*D,R+r()*.12,0,o.cx,o.cz),s=(o.s??.17)*(.75+r()*.6);rocher(c.x,s*.45,c.z,s,s*.9,s,{e:.8,t:1.1,nom:o.nom??'roc'})}}
  /* petit arbre : tronc penché, deux branches, couronne ; posé sur la roche qui est dessous */
  function arbre(x,z,s,o={}){const sous=new T.Raycaster(V(x,9,z),V(0,-1,0)).intersectObjects(o.sur??[]);const y=(sous.length?sous[0].point.y:o.sol??0)-.04;
    const h=s*.95,px=x+(r()-.5)*s*.3,pz=z+(r()-.3)*s*.2,br=(pts,a,b)=>tube(pts,a,o.nom??'ecorce',{n:6,seg:8,fin:b/a});
    br([V(x,y,z),V((x+px)/2+s*.08,y+h*.5,(z+pz)/2),V(px,y+h,pz)],s*.11,s*.055);
    br([V((x+px)/2+s*.06,y+h*.45,(z+pz)/2),V(px-s*.26,y+h*.78,pz+s*.08),V(px-s*.36,y+h*1.05,pz+s*.1)],s*.055,s*.025);
    br([V((x+px)/2+s*.06,y+h*.6,(z+pz)/2),V(px+s*.26,y+h*.9,pz-s*.04),V(px+s*.32,y+h*1.12,pz)],s*.048,s*.022);
    buisson(px,y+h*1.16,pz,s*.92,o.feuilles??['feuille1'],{n:12})}
  function fin(){const g=new T.Group();g.add(racine);g.userData.vent=t=>anims.forEach(f=>f(t));return g}
  return {T,V,D,r,racine,anims,map,mat,pose,echelle,boite,P,courbe,plan,arche,disque,cylindre,cone,dome,tube,tore,rocher,cristal,image,halo,feu,ruban,buisson,banniere,escalier,socle,pied,arbre,triplan,fin}}
