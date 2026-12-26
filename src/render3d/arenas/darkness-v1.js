// Elemental arenas, validated by the author on 2026-12-26 (lot 21 of the 3D
// workshop). The arena of darkness.
// Kept as the workshop wrote it: 1 unit is 100 points of the drawing, and the
// pictures come from the drawing of each arena.
export const LOT={arene_tenebres:{nom:'Arène des ténèbres',E:.42,tex:['mur','bord','roc','sol','porte','fenetre','banniere1','banniere2','flamme1','flamme2','herbe','lune']}};
export function buildLot(THREE,k,tex){
  const T=THREE,racine=new T.Group(),V=(x,y,z)=>new T.Vector3(x,y,z);
  let graine=7;const r=()=>(graine=(graine*16807)%2147483647)/2147483647;
  const soleil=V(-.35,.75,.55).normalize(),mats={};
  const mat=(nom,o={})=>mats[nom+JSON.stringify(o)]||=new T.MeshBasicMaterial({map:tex(k+'_'+nom),vertexColors:true,side:T.DoubleSide,...o});
  /* ombrage doux peint dans les sommets */
  function pose(g,nom,o={}){g=g.index?g.toNonIndexed():g;g.computeVertexNormals();const n=g.attributes.normal,c=[];
    for(let i=0;i<n.count;i++){const l=(o.plat??(.7+.34*Math.max(0,n.getX(i)*soleil.x+n.getY(i)*soleil.y+n.getZ(i)*soleil.z)))*(o.t??1);c.push(l,l,l)}
    /* ombre au pied des murs et lueur violette près du sol de l'arène */
    if(o.plat===undefined){const q=g.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i),k=.72+.28*Math.min(1,Math.max(0,y/.7));c[i*3]*=k;c[i*3+1]*=k*(y<.3?.98:1);c[i*3+2]*=Math.min(1,k+.05)}}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,mat(nom,o.mat));racine.add(m);return m}
  /* texture à l'échelle de la pierre, quelle que soit la taille du bloc */
  function echelle(g,sx,sy){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*sx,u.getY(i)*sy);return g}
  function boite(x,y,z,w,h,d,ry=0,nom='mur',o={}){const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,du=r(),dv=r();
    const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let i=0;i<u.count;i++){const [a,b]=dims[(i/4)|0];u.setXY(i,du+u.getX(i)*a/1.6,dv+u.getY(i)*b/1.6)}
    g.rotateY(ry).translate(x,y+h/2,z);return pose(g,nom,o)}
  const P=(phi,R,y=0)=>V(Math.sin(phi)*R,y,Math.cos(phi)*R);
  /* pan de mur courbe entre deux angles (0 = devant) */
  function courbe(a0,a1,R,y0,h,ep,nom='mur',o={}){const n=Math.max(1,Math.ceil((a1-a0)/.2));
    for(let i=0;i<n;i++){const a=a0+(a1-a0)*(i+.5)/n,c=P(a,R);boite(c.x,y0,c.z,2*R*Math.sin((a1-a0)/n/2)+.035,h,ep,a,nom,o)}}
  function plaque(nom,w,h,phi,R,y,o={}){const g=new T.PlaneGeometry(w,h);g.rotateY(phi);const c=P(phi,R);g.translate(c.x,y+h/2,c.z);return pose(g,nom,{plat:1,sansOmbre:true,mat:{alphaTest:.5},...o})}
  const H=.95,R=1.5,D=Math.PI/180;
  /* socle : muraille ronde, ouverte sur la porte */
  courbe(14*D,346*D,R,0,H,.2);
  courbe(-14*D,14*D,R,.84,H-.84,.2);
  { const g=new T.PlaneGeometry(.8,.86);g.translate(0,.43,R+.02);pose(g,'porte',{plat:1.05,mat:{alphaTest:.5}});
    for(const s of [-1,1])boite(s*.44,0,R+.06,.13,.66,.14,0,'bord');
    for(const s of [-1,1]){const l=boite(0,0,0,.52,.1,.14,0,'bord');l.position.set(s*.22,.82,R+.08);l.rotation.z=-s*.62} }
  /* sol de l'arène */
  { const g=new T.CircleGeometry(R-.06,64);g.rotateX(-Math.PI/2).translate(0,H-.02,0);pose(g,'sol',{plat:1}) }
  /* margelle */
  courbe(-180*D,180*D,R+.02,H-.06,.12,.3,'bord',{t:1.22});
  courbe(14*D,346*D,R+.03,0,.13,.26,'bord',{t:1.05});
  /* arcades aveugles tout autour du socle, comme à côté de ta porte */
  for(const a of [-82,-118,-160,160,120,80,39,0.01]){if(a===0.01)continue;
    for(const s of [-1,1]){const l=boite(0,0,0,.28,.06,.05,0,'bord',{t:1.12}),c=P(a*D+s*.072,R+.11);l.position.set(c.x,.66,c.z);l.rotation.y=a*D;l.rotateZ(-s*.66)
      const m=P(a*D+s*.14,R+.11);boite(m.x,.1,m.z,.05,.5,.05,a*D,'bord',{t:1.1})}
    plaque('porte',.34,.62,a*D,R+.105,.1,{t:.62})}
  /* piliers extérieurs */
  for(const a of [-20,20,66,100,142,180,-138,-98,-66]){const c=P(a*D,R+.1);boite(c.x,0,c.z,.2,H+.1,.2,a*D,'mur',{t:1.12});
    boite(c.x,H+.1,c.z,.26,.14,.26,a*D,'bord');
    if(Math.abs(a)<70)pointe(c.x,H+.24,c.z,.08,.22)}
  function pointe(x,y,z,ray,h,o={}){const g=new T.ConeGeometry(ray,h,5);echelle(g,.6,.4);g.translate(x,y+h/2,z);pose(g,'roc',{t:1.05,...o})}
  /* mur du fond à fenêtres lumineuses, par-dessus le socle */
  courbe(108*D,252*D,R-.08,H,.78,.2);
  courbe(108*D,252*D,R-.06,H+.76,.09,.28,'bord');
  for(const [a,w,h] of [[126,.26,.46],[150,.31,.55],[180,.42,.68],[210,.36,.6],[234,.26,.46]]){
    plaque('fenetre',w,h,a*D+Math.PI,-(R-.2),H+.05);}
  for(const [a,h] of [[110,.5],[138,.34],[164,.46],[196,.46],[222,.34],[250,.5]]){const c=P(a*D,R-.07);
    boite(c.x,H,c.z,.17,.9,.27,a*D,'mur',{t:1.1});boite(c.x,H+.9,c.z,.22,.07,.31,a*D,'bord');pointe(c.x,H+.96,c.z,.1,h)}
  /* murets bas sur les côtés */
  for(const s of [1,-1]){courbe(s>0?56*D:-108*D,s>0?108*D:-56*D,R-.04,H,.26,.17);courbe(s>0?56*D:-108*D,s>0?108*D:-56*D,R-.04,H+.26,.06,.22,'bord')}
  for(const a of [-38,38]){const c=P(a*D,R-.02);boite(c.x,H,c.z,.16,.18,.16,a*D,'bord');pointe(c.x,H+.18,c.z,.06,.2)}
  /* colonnes à flammes violettes */
  const flammes=[];
  function flamme(x,y,z,h,nom){for(const a of [0,Math.PI/2]){const g=new T.PlaneGeometry(h*.55,h);g.translate(0,h/2,0);g.rotateY(a);
      const m=pose(g,nom,{plat:1.1,sansOmbre:true,mat:{transparent:true,depthWrite:false,alphaTest:.04}});m.position.set(x,y,z);m.userData.moves=true;flammes.push(m)}
    cristal(x,y,z,h*.66,h*.115,0,0);
    for(const [dx,dz,hh,incl] of [[.07,.02,.36,-.42],[-.065,.035,.3,.45],[.015,-.07,.27,.3]])cristal(x+dx*h,y,z+dz*h,h*hh,h*.05,incl,-incl*.6) }
  /* un cristal à six pans : chaque facette a sa nuance, les arêtes accrochent la lumière */
  function cristal(x,y,z,h,ray,rz,rx){const N=6,pos=[],col=[],pied=V(0,0,0),pointe=V(0,h,0),bas=[],haut=[];
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2+.3;bas.push(V(Math.cos(a)*ray*.72,h*.1,Math.sin(a)*ray*.72));haut.push(V(Math.cos(a)*ray,h*.66,Math.sin(a)*ray))}
    const clair=new T.Color(0xf0b8ff),vif=new T.Color(0xb23cf2),nuit=new T.Color(0x5a189c);
    const face=(pts,cols)=>{for(const i of pts.length===3?[0,1,2]:[0,1,2,0,2,3]){pos.push(pts[i].x,pts[i].y,pts[i].z);col.push(cols[i].r,cols[i].g,cols[i].b)}};
    for(let i=0;i<N;i++){const j=(i+1)%N,a=(i+.5)/N*Math.PI*2+.3,l=Math.max(0,Math.cos(a)*soleil.x+Math.sin(a)*soleil.z*.9+.25),t=nuit.clone().lerp(vif,Math.min(1,l*1.1+(i%2)*.25)),t2=t.clone().lerp(clair,.18+.5*l*(i%2?1:.4));
      face([pied,bas[j],bas[i]],[clair,t,t]);face([bas[i],bas[j],haut[j],haut[i]],[t2,t,t,t2]);face([haut[i],haut[j],pointe],[t,t2,clair])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    const ar=[];for(let i=0;i<N;i++){const j=(i+1)%N;ar.push(haut[i],pointe,bas[i],haut[i],haut[i],haut[j])}
    m.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(ar),new T.LineBasicMaterial({color:0xf6d4ff,transparent:true,opacity:.75})));
    m.position.set(x,y,z);m.rotation.set(rx,0,rz);racine.add(m)}
  for(const [a,haut,hf,nom] of [[-72,.55,.75,'flamme1'],[-118,1.15,.8,'flamme1'],[118,1.35,.8,'flamme1'],[76,.5,.95,'flamme2']]){const c=P(a*D,R-.02);
    boite(c.x,H,c.z,.2,haut,.2,a*D,'mur',{t:1.15});boite(c.x,H+haut,c.z,.3,.07,.3,a*D,'bord');boite(c.x,H+haut+.07,c.z,.24,.07,.24,a*D,'bord');flamme(c.x,H+haut+.12,c.z,hf*1.12,nom)}
  /* bannières */
  plaque('banniere1',.56,1.12,-44*D,R+.22,.02);
  plaque('banniere2',.38,1.12,50*D,R+.22,.02);
  for(const [a,l] of [[-44,.66],[50,.48]]){const c=P(a*D,R+.23);boite(c.x,1.12,c.z,l,.05,.06,a*D,'bord',{t:1.35})}
  /* croissant de lune : le contour de ton dessin, épais, en pierre */
  { const ext=[[282,104],[255,92],[225,90],[190,99],[165,115],[142,138],[125,163],[110,185],[101,215],[91,250],[90,283],[104,302]];
    const int=[[282,104],[247,110],[217,124],[194,143],[177,167],[168,192],[164,217],[170,244],[182,265],[196,280],[210,296]];
    const X=x=>(x-265)/100,Y=y=>H+(318-y)/100*1.13,N=36;
    const courbe2=p=>new T.SplineCurve(p.map(([x,y])=>new T.Vector2(X(x),Y(y)))).getSpacedPoints(N);
    const E=courbe2(ext),I=courbe2(int),z0=-.55,z1=-.83;
    const bande=(A,za,B,zb,teinte,v0=0,v1=1)=>{const pos=[],uv=[];let l=0;
      for(let i=0;i<N;i++){const l2=l+E[i].distanceTo(E[i+1])/3.8;
        const q=[[A[i],za,l,v1],[B[i],zb,l,v0],[B[i+1],zb,l2,v0],[A[i+1],za,l2,v1]];
        for(const n of [0,1,2,0,2,3]){const [p,z,u,v]=q[n];pos.push(p.x,p.y,z);uv.push(u,v)}l=l2}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pose(g,'lune',{t:teinte})};
    const M=E.map((p,i)=>p.clone().lerp(I[i],.42));
    bande(M,z0+.09,E,z0,1.05,.5,1);bande(I,z0,M,z0+.09,1.05,0,.5);        /* face bombée */
    bande(M,z1-.07,E,z1,.9,.5,1);bande(I,z1,M,z1-.07,.9,0,.5);
    bande(E,z1,E,z0,1.12,.55,1);bande(I,z0,I,z1,1.15,0,.3);
    for(const i of [9,15,21,27]){const d=E[i].clone().sub(I[i]).normalize(),g=new T.ConeGeometry(.085,.34,4);echelle(g,.3,.3);
      g.rotateZ(Math.atan2(-d.x,d.y)-.25);g.translate(E[i].x+d.x*.1,E[i].y+d.y*.1,(z0+z1)/2);pose(g,'bord',{t:.8})} }
  /* rochers au pied, herbes */
  function roc(x,z,s){const g=new T.IcosahedronGeometry(s,0),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x0=p.getX(i),y0=p.getY(i),z0=p.getZ(i),h=Math.sin(Math.round(x0*97)*12.9+Math.round(y0*97)*78.2+Math.round(z0*97)*37.7+s*100)*43758.5,q=.75+.5*(h-Math.floor(h));p.setXYZ(i,x0*q,Math.max(-.35*s,y0*q*.85),z0*q)}
    g.rotateY(r()*6).translate(x,s*.3,z);pose(g,'roc',{t:1.18})}
  for(let a=22;a<338;a+=11){const c=P((a+r()*6)*D,R+.2+r()*.12);roc(c.x,c.z,.15+r()*.1)}
  for(const [a,d,s] of [[-19,.3,.13],[19,.3,.14],[-30,.42,.16],[31,.4,.15]]){const c=P(a*D,R+d);roc(c.x,c.z,s)}
  for(const [a,w] of [[-33,.55],[48,.52],[-80,.4],[95,.4]]){plaque('herbe',w,w*.53,a*D,R+.36,0);plaque('herbe',w*.7,w*.37,a*D+.5,R+.3,.02)}
  const groupe=new T.Group();groupe.add(racine);
  groupe.userData.vent=t=>flammes.forEach((m,i)=>m.scale.set(1+.06*Math.sin(t*7+i),1+.09*Math.sin(t*5+i*2),1+.06*Math.sin(t*7+i)));
  return groupe}
