// Atelier du lot 20 (maisons sur pilotis) : murs, toits, pieux et découpes
// habillés de morceaux des dessins de l'auteur.
export function atelier(THREE,k,tex){
  const T=n=>tex(k+'_'+n),racine=new THREE.Group(),g=new THREE.Group();racine.add(g);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  let graine=5;const r=()=>(graine=(graine*16807)%2147483647)/2147483647;
  /* la peinture porte déjà sa lumière : on n'ajoute qu'une ombre légère selon l'orientation, et aucun contour */
  const soleil=V(.25,.75,.6).normalize(),mats=new Map();
  const mat=(nom,l,o={})=>{const cle=nom+'|'+l.toFixed(2)+'|'+(o.alpha?1:0)+'|'+(o.teinte??'');if(!mats.has(cle)){
      const c=new THREE.Color(o.teinte??0xffffff).multiplyScalar(l);mats.set(cle,new THREE.MeshBasicMaterial({map:T(nom),color:c,side:THREE.DoubleSide,alphaTest:o.alpha?.45:0}))}return mats.get(cle)};
  const lum=n=>.66+.4*Math.max(0,n.dot(soleil));
  function maille(pos,uv,nom,o={}){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const a=V(pos[0],pos[1],pos[2]),n=V(pos[3],pos[4],pos[5]).sub(a).cross(V(pos[6],pos[7],pos[8]).sub(a)).normalize();if(o.dehors&&n.dot(o.dehors)<0)n.negate();
    const m=new THREE.Mesh(geo,mat(nom,o.l??lum(n),o));g.add(m);return m}
  /* quadrilatère : bas gauche, bas droit, haut droit, haut gauche ; u et v = morceau de texture */
  function quad(p,nom,o={}){const [u0,v0,u1,v1]=o.uv??[0,0,1,1],t=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],pos=[],uv=[];for(const i of [0,1,2,0,2,3]){pos.push(p[i].x,p[i].y,p[i].z);uv.push(...t[i])}return maille(pos,uv,nom,o)}
  /* boîte alignée : une texture par face, répétée à la bonne échelle */
  function boite(x0,x1,y0,y1,z0,z1,noms,o={}){
    const f={devant:[V(x0,y0,z1),V(x1,y0,z1),V(x1,y1,z1),V(x0,y1,z1),V(0,0,1)],derriere:[V(x1,y0,z0),V(x0,y0,z0),V(x0,y1,z0),V(x1,y1,z0),V(0,0,-1)],
      droite:[V(x1,y0,z1),V(x1,y0,z0),V(x1,y1,z0),V(x1,y1,z1),V(1,0,0)],gauche:[V(x0,y0,z0),V(x0,y0,z1),V(x0,y1,z1),V(x0,y1,z0),V(-1,0,0)],
      dessus:[V(x0,y1,z1),V(x1,y1,z1),V(x1,y1,z0),V(x0,y1,z0),V(0,1,0)],dessous:[V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1),V(0,-1,0)]};
    for(const [k2,p] of Object.entries(f)){const nom=typeof noms==='string'?noms:noms[k2]??noms.autre;if(nom)quad(p,nom,{...o,dehors:p[4],uv:o.uv})}}
  /* poutre d'un point à un autre, fil du bois dans la longueur */
  function barre(a,b,e,nom='poutre'){const d=b.clone().sub(a),L=d.length(),m=new THREE.Group(),garde=g.children.length;
    boite(-L/2,L/2,-e/2,e/2,-e/2,e/2,nom,{uv:[0,0,Math.min(1,L/1.1),1]});for(const c of g.children.splice(garde))m.add(c);
    m.quaternion.setFromUnitVectors(V(1,0,0),d.normalize());m.position.copy(a).add(b).multiplyScalar(.5);g.add(m)}
  function rond(x,z,R,y0,y1,nom,n=14){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(an,y)=>V(x+Math.sin(an)*R,y,z+Math.cos(an)*R),u=t=>1-Math.abs(((t*2/n)%2)-1);
      quad([p(a,y0),p(b,y0),p(b,y1),p(a,y1)],nom,{uv:[u(i),0,u(i+1),1],dehors:V(Math.sin((a+b)/2),0,Math.cos((a+b)/2))})}
    const c=V(x,y1,z);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;maille([c.x,c.y,c.z,x+Math.sin(a)*R,y1,z+Math.cos(a)*R,x+Math.sin(b)*R,y1,z+Math.cos(b)*R],[.5,.8,.2,.95,.8,.95],nom,{l:1.08})}}
  const anneau=(x,y,z,R)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(R+.006,.011,6,20).rotateX(Math.PI/2),mat('poutre',.95,{teinte:0xf0d9a8}));m.position.set(x,y,z);g.add(m)};


  const carte=(nom,x,y,z,h,ry=0,l=1)=>{const im=T(nom).image,w=h*im.width/im.height,c=Math.cos(ry),s=Math.sin(ry);
    quad([V(x-c*w/2,y,z+s*w/2),V(x+c*w/2,y,z-s*w/2),V(x+c*w/2,y+h,z-s*w/2),V(x-c*w/2,y+h,z+s*w/2)],nom,{alpha:true,l,dehors:V(s,0,c)})};
  const nappe=(nom,a,b,fleche,bombe)=>{const N=10;for(let i=0;i<N;i++){const f=(u,v)=>a.clone().lerp(b,u).add(V(0,-v*fleche*(.55+.45*Math.sin(Math.PI*u)),0)).addScaledVector(bombe,Math.sin(Math.PI*u)*(.3+v));
      quad([f(i/N,1),f((i+1)/N,1),f((i+1)/N,0),f(i/N,0)],nom,{alpha:true,l:1,uv:[i/N,0,(i+1)/N,1]})}};
  const dome=(nom,x,y,z,R,h)=>{const s=new THREE.SphereGeometry(1,28,14,0,6.2832,0,Math.PI/2),p=s.attributes.position,uv=s.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setXY(i,.06+.88*(p.getX(i)*.5+.5),.04+.9*p.getY(i)*(1-.12*Math.abs(p.getX(i))));
    const m=new THREE.Mesh(s,mat(nom,1,{}));m.scale.set(R,h,R*.85);m.position.set(x,y,z);g.add(m)};
  /* plancher rectangulaire en lames, bordé de poutres */
  function plancher(x0,x1,z0,z1,Y,o={}){const n=Math.max(2,Math.round((x1-x0)/.3));
    for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;
      quad([V(a,Y,z1),V(b,Y,z1),V(b,Y,z0),V(a,Y,z0)],o.nom??'plancher',{dehors:V(0,1,0),l:1,teinte:o.teinte??0xe6d8c4,uv:i%2?[0,0,.5,1]:[.5,0,1,1]})}
    for(const [a,b] of [[V(x0,0,z1),V(x1,0,z1)],[V(x1,0,z1),V(x1,0,z0)],[V(x1,0,z0),V(x0,0,z0)],[V(x0,0,z0),V(x0,0,z1)]])barre(a.setY(Y-.055),b.setY(Y-.055),.1)}
  /* pieux cordés et jambes de force sur le pourtour ; haut : hauteur des bornes qui dépassent */
  function pilotis(x0,x1,z0,z1,Y,o={}){const nx=o.nx??Math.max(2,Math.round((x1-x0)/.55)+1),nz=o.nz??Math.max(2,Math.round((z1-z0)/.65)+1),R=o.R??.055,
      xs=[...Array(nx)].map((_,i)=>x0+.02+(x1-x0-.04)*i/(nx-1)),zs=[...Array(nz)].map((_,j)=>z0+.02+(z1-z0-.04)*j/(nz-1));
    xs.forEach((x,i)=>zs.forEach((z,j)=>{const bord=i===0||i===nx-1||j===0||j===nz-1;if(!bord&&(i+j)%2)return;const sort=bord&&o.haut&&o.haut(x,z),h=sort?Y+sort:Y-.06;
      rond(x,z,R,-.12,h,'pieu');if(sort){anneau(x,h-.05,z,R);anneau(x,h-.075,z,R)}anneau(x,Y*.3,z,R);anneau(x,Y*.3+.025,z,R);if(bord)boite(x-R-.016,x+R+.016,Y-.11,Y+.01,z-R-.016,z+R+.016,'poutre',{uv:[0,0,.2,1]})}));
    for(const z of [zs[0],zs[nz-1]])for(let i=0;i<nx-1;i++)barre(V(xs[i],i%2?Y*.8:Y*.2,z),V(xs[i+1],i%2?Y*.2:Y*.8,z),.04);
    for(const x of [xs[0],xs[nx-1]])for(let j=0;j<nz-1;j++)barre(V(x,j%2?Y*.8:Y*.2,zs[j]),V(x,j%2?Y*.2:Y*.8,zs[j+1]),.04)}
  /* mur de face (normale donnée par les deux coins) ; uv dans la peinture du mur entier */
  function mur(a,b,y0,y1,nom,o={}){quad([V(a.x,y0,a.z),V(b.x,y0,b.z),V(b.x,y1,b.z),V(a.x,y1,a.z)],nom,o)}
  /* pignon : rectangle jusqu'aux égouts et triangle jusqu'au faîte, dans une seule peinture ; s = côté (+1 devant, -1 derrière) */
  function pignon(larg,z,s,Y,hm,hf,nom,o={}){const p=(x,y)=>V(x*s,Y+y,z),v=hm/hf;
    quad([p(-larg/2,0),p(larg/2,0),p(larg/2,hm),p(-larg/2,hm)],nom,{...o,dehors:V(0,0,s),uv:[0,0,1,v]});
    maille([-larg/2*s,Y+hm,z,larg/2*s,Y+hm,z,0,Y+hf,z],[0,v,1,v,.5,1],nom,{...o,dehors:V(0,0,s)})}
  /* toit à deux pans le long de z, épais, avec sa faîtière et ses rives en bois */
  function toit(o){const {larg,z0,z1,Y,hm,hf,nom='toit'}=o,ov=o.ov??.13,ep=o.ep??.05,x=larg/2+ov,fy=Y+hf+.04,pente=(hf-hm)/(larg/2),by=Y+hm-ov*pente+.04,za=z1+(o.av??.12),zb=z0-(o.av??.12);
    for(const s of [1,-1]){const d=V(s*(fy-by),x,0).normalize(),B=z=>V(s*x,by+ep,z),F=z=>V(0,fy+ep,z),a=s>0?za:zb,b=s>0?zb:za;
      quad([B(a),B(b),F(b),F(a)],nom,{dehors:d});
      quad([V(s*x,by,za),V(s*x,by,zb),V(0,fy,zb),V(0,fy,za)],nom,{dehors:V(0,-1,0),l:.45});
      quad([V(s*x,by,za),V(s*x,by,zb),V(s*x,by+ep,zb),V(s*x,by+ep,za)],nom,{dehors:V(s,0,0),uv:[0,0,1,.1],l:.7});
      for(const z of [za,zb])barre(V(s*x,by+ep*.4,z),V(0,fy+ep*.4,z),.06);
      /* tuiles qui dépassent à l'égout */
      const n=Math.round((za-zb)/.11);for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,z=zb+(za-zb)*u,z2=zb+(za-zb)*v-.012,l=.03+r()*.035;
        quad([V(s*(x+l*.8),by+ep-l*.7,z),V(s*(x+l*.8),by+ep-l*.7,z2),V(s*x,by+ep+.004,z2),V(s*x,by+ep+.004,z)],nom,{dehors:d,uv:[u,0,v,.09]})}}
    const n=Math.round((za-zb)/.17);for(let i=0;i<n;i++){const a=zb+(za-zb)*i/n,b=zb+(za-zb)*(i+1)/n;
      boite(-.05,.05,fy+ep-.02,fy+ep+.045+(i%2)*.006,a+.006,b,o.faite??'poutre',{uv:[0,0,.3,1]})}}
  function tonneau(x,y,z,R,h,nom='tonneau'){rond(x,z,R,y,y+h,nom);for(const u of [.16,.84])anneau(x,y+h*u,z,R)}
  function fin(angle){g.rotation.y=angle;const b=new THREE.Box3().setFromObject(racine),c=b.getCenter(V());g.position.set(-c.x,0,-c.z);return racine}
  return {T,racine,g,V,r,mat,maille,quad,boite,barre,rond,anneau,carte,nappe,dome,plancher,pilotis,mur,pignon,toit,tonneau,fin};
}
