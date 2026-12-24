// Village houses in 3D, built and painted by code: no model file, no picture.
// Shapes by the author's 3D workshop, 2026-12-23 (light version). One house
// recipe; each variant is a set of colours and options. Facade towards +z.
const front=(x,y0,y1)=>[[x,y0,1.68],[x+.08,(y0+y1)/2,1.7],[x-.04,y1,1.68]];
const VARIANTS={
  rouge:{v:{}},
  bleue:{v:{gableFlowers:false,roof:0x2d6fc4,roof2:0x255ca8,tiles:['#153a78','#2a6cc2','#4a90e0'],tiles2:['#102f66','#2259a6','#3b7bc8'],glint:'#a8d4ff',shade:'#0e2458',lip:'#9fd0ff',edge:0x122a5c,under:0x17336b}},
  verte:{v:{awning:true,moss:true,roof:0x3f8c34,roof2:0x33752c,tiles:['#1f5420','#3d8a34','#66ad3e'],tiles2:['#1a461d','#316f2b','#52902f'],glint:'#d8f26a',shade:'#123a18',lip:'#bfe87a',edge:0x17401a,under:0x1f4d20,
    ivy:[front(-2.02,.1,1.5),front(.02,.1,1.2),front(1.86,.1,1.0),[[2.16,.1,.9],[2.18,.9,.95],[2.16,1.4,.6]],[[1.9,2.1,-.55],[1.95,2.9,-.55],[1.75,3.5,-.6]]]}},
  violette:{v:{lattice:true,roof:0x8a52c4,roof2:0x7442aa,tiles:['#3f2178','#7a48bc','#a372de'],tiles2:['#371c68','#683ca4','#8d5cc8'],glint:'#e2c2ff',shade:'#2a125a',lip:'#dcbcff',edge:0x2f1760,under:0x3c2072,
    ivy:[front(-2.02,.1,1.6),front(.0,.1,1.3),front(1.9,.1,1.5),[[-.1,2.15,1.86],[.3,2.75,1.86],[.7,3.3,1.84]],[[.95,3.2,1.86],[1.6,2.55,1.86],[2.25,1.85,1.82]],[[2.16,.1,-.6],[2.18,.8,-.7],[2.16,1.6,-1.1]],[[-2.16,.1,.3],[-2.18,.9,.2],[-2.16,1.7,.5]],[[1.95,2.0,-.55],[1.98,3,-.55],[1.8,3.7,-.6]]]}},
  terre:{v:{gableFlowers:false,wall:0xf6dfae,roof:0xdd5a2a,roof2:0xc84a1f,tiles:['#97300f','#e0582a','#f7833f'],tiles2:['#852a0d','#c94c20','#e86d30'],glint:'#ffc28a',shade:'#80250a',lip:'#ffd09a',edge:0x772209,under:0x86290e,
    ivy:[[[1.95,2.0,-.55],[1.98,2.7,-.55],[1.85,3.3,-.6]],front(1.9,.1,.9)]}},
  // The old wood and stone house: rusty tiles, mossy grey stone walls.
  bois:{v:{gableFlowers:false,moss:true,wall:0x9c9a8c,plaster:['#a5a294','#c6c3b4','#6d6c60','#55564a'],roof:0xa8502c,roof2:0x8f4226,tiles:['#5f2614','#a24a28','#c26a3c'],tiles2:['#53200f','#8c3f22','#ab5831'],glint:'#e0a070',shade:'#43210f',lip:'#d08a5c',edge:0x3f1a0d,under:0x4c2212,
    ivy:[front(-2.02,.1,1.3),front(-.2,.1,.9),front(1.9,.1,1.2),[[2.16,.1,-.6],[2.18,.8,-.7],[2.16,1.4,-1.1]],[[-2.16,.1,.3],[-2.18,.9,.2],[-2.16,1.5,.5]],[[1.95,2.0,-.55],[1.98,2.9,-.55],[1.85,3.5,-.6]]]}},
  auberge:{v:{inn:true,awning:true,thatch:true,gableFlowers:false,roof:0xf2b52c,roof2:0xe0a01f,tiles:['#d08a18','#ffc63c','#ffe474'],tiles2:['#c27c16','#f4b52e','#ffd65a'],glint:'#ffe98a',shade:'#9a5a0c',edge:0x8a4f0c,under:0x9c620f}},
};
function paints(THREE,V={}){
  let n=12345;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
  const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const grad=(g,h,stops)=>{const l=g.createLinearGradient(0,0,0,h);stops.forEach(([p,c])=>l.addColorStop(p,c));g.fillStyle=l};
  const dab=(g,x,y,rx,ry,c,a)=>{g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();g.globalAlpha=1};
  const wood=(base,dark,light)=>tex(256,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
    for(let i=0;i<70;i++){g.strokeStyle=rnd()<.6?dark:light;g.globalAlpha=.25+rnd()*.35;g.lineWidth=1+rnd()*3;const y=rnd()*h,x=rnd()*w,l=40+rnd()*130;
      for(const o of[0,-w]){g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+l/2,y+(rnd()-.5)*9,x+o+l,y);g.stroke()}}
    for(let i=0;i<4;i++){const x=20+rnd()*210,y=25+rnd()*80;dab(g,x,y,9,4,dark,.55);dab(g,x,y,4,2,'#4a2a12',.7)}
    g.globalAlpha=1;grad(g,h,[[0,'rgba(255,225,160,.75)'],[.16,'rgba(255,225,160,0)'],[.7,'rgba(60,25,10,0)'],[1,'rgba(60,25,10,.55)']]);g.fillRect(0,0,w,h)});
  const tile=(a,b,c)=>tex(128,160,(g,w,h)=>{grad(g,h,[[0,a],[.35,b],[.82,c],[1,b]]);g.fillRect(0,0,w,h);
    for(let i=0;i<26;i++)dab(g,rnd()*w,rnd()*h,6+rnd()*14,6+rnd()*14,rnd()<.5?(V.glint||'#ffb08a'):(V.shade||'#7c1a12'),.05+rnd()*.08);
    g.lineCap='round';g.strokeStyle=V.lip||'#ffc39a';g.globalAlpha=.85;g.lineWidth=10;g.beginPath();g.moveTo(14,h-30);g.quadraticCurveTo(w/2,h+2,w-14,h-30);g.stroke();
    g.globalAlpha=.45;g.lineWidth=5;g.beginPath();g.moveTo(11,28);g.lineTo(11,h-42);g.stroke();g.globalAlpha=1});
  const straw=(a,b,c)=>tex(128,160,(g,w,h)=>{grad(g,h,[[0,a],[.4,b],[1,c]]);g.fillRect(0,0,w,h);
    for(let i=0;i<150;i++){g.strokeStyle=rnd()<.55?(V.shade||'#a8650f'):(V.glint||'#ffe680');g.globalAlpha=.16+rnd()*.32;g.lineWidth=1.5+rnd()*3;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*9,y+18+rnd()*40);g.stroke()}g.globalAlpha=1});
  const stone=(a,b)=>tex(128,128,(g,w,h)=>{grad(g,h,[[0,a],[1,b]]);g.fillRect(0,0,w,h);
    for(let i=0;i<90;i++)dab(g,rnd()*w,rnd()*h,1+rnd()*9,1+rnd()*5,rnd()<.5?'#ffffff':'#5d5a72',.08+rnd()*.16);
    g.globalAlpha=.8;g.fillStyle='#f4f1f2';g.fillRect(8,6,w-20,8);g.globalAlpha=.45;g.fillRect(6,10,7,h-30);
    g.globalAlpha=.5;g.fillStyle='#4f4a63';g.fillRect(0,h-20,w,20);g.fillRect(w-12,0,12,h);
    g.globalAlpha=.55;g.strokeStyle='#5a556b';g.lineWidth=2.5;for(let i=0;i<2;i++){let x=20+rnd()*80,y=25+rnd()*60;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++){x+=6+rnd()*12;y+=(rnd()-.4)*18;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1});
  const plaster=V.plaster??['#f7e9d0','#fffaf0','#d9bd98','#a9855f'];
  const wall=tex(256,256,(g,w,h)=>{g.fillStyle=plaster[0];g.fillRect(0,0,w,h);
    for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h,rx=6+rnd()*26,ry=4+rnd()*14,c=rnd()<.5?plaster[1]:plaster[2],a=.07+rnd()*.13;
      for(const ox of[-w,0,w])for(const oy of[-h,0,h])dab(g,x+ox,y+oy,rx,ry,c,a)}
    for(let i=0;i<500;i++)dab(g,rnd()*w,rnd()*h,1.2,1.2,plaster[3],.22)});
  const glow=tex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,36,2,32,36,44);r.addColorStop(0,'#fffbd0');r.addColorStop(.45,'#ffd84a');r.addColorStop(1,'#e8861c');g.fillStyle=r;g.fillRect(0,0,w,h)});
  const leaf=(a,b)=>tex(64,64,(g,w,h)=>{grad(g,h,[[0,a],[1,b]]);g.fillRect(0,0,w,h);for(let i=0;i<14;i++)dab(g,rnd()*w,rnd()*h,4,7,rnd()<.5?'#c6f26a':'#22601c',.45)});
  return {
    wood:{t:wood('#b9762f','#7d4618','#e2a55a'),mode:'long'},woodDark:{t:wood('#8d5327','#532c12','#b9773f'),mode:'long'},
    roof:{t:(V.thatch?straw:tile)(...(V.tiles||['#8f241b','#d8412c','#f4683f'])),mode:'face'},roof2:{t:(V.thatch?straw:tile)(...(V.tiles2||['#7d1e18','#c23625','#e25636'])),mode:'face'},
    stone:{t:stone('#cfccd6','#a5a3b5'),mode:'face'},stone2:{t:stone('#bdbac8','#908ea3'),mode:'face'},
    wall:{t:wall,mode:'world'},glow:{t:glow,mode:'face'},leaf:{t:leaf('#8fd044','#356f22'),mode:'face'},leaf2:{t:leaf('#b4e95a','#4d8f2a'),mode:'face'}};
}

function buildHouse(THREE,V){
const C={roof:V.roof??0xd9452f,roof2:V.roof2??0xc23a29,wood:0xb5763a,woodDark:0x8a5328,wall:0xf4e6cf,stone:0xb9bcc6,stone2:0xa3a7b3,leaf:0x4f9a32,leaf2:0x6fbb3c,bloom:0xffffff,moss:0x8cc63f,glow:0xffd54a,iron:0x35303a,line:0x2a1a14};
if(V.wall!=null)C.wall=V.wall;
const house=new THREE.Group(),mats=new Map();
const mat=(c,glow)=>{const k=c+'/'+(glow?1:0);if(!mats.has(k)){const kind=kindOf.get(c),e=glow?.75:c===C.wall?.24:.08;
  const m=new THREE.MeshLambertMaterial(kind?{color:0xffffff,map:P[kind].t,emissive:0xffffff,emissiveMap:P[kind].t,emissiveIntensity:glow?e:e*.8,vertexColors:true}:{color:c,emissive:c,emissiveIntensity:e});
  if(kind)m.userData.kind=kind;mats.set(k,m)}return mats.get(k)};
const P=paints(THREE,V),kindOf=new Map();
for(const k of Object.keys(P))kindOf.set(C[k],k);
const line=new THREE.MeshBasicMaterial({color:C.line,side:THREE.BackSide});
/* boîte à arêtes cassées : 44 triangles */
function chamfer(w,h,d,r){const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:1,curveSegments:1});g.translate(0,0,-(d-2*r)/2);return g}
/* boîte aux arêtes adoucies, avec un liseré sombre comme sur les dessins */
function rgeo(w,h,d,r){return Math.max(w,h,d)<.6||Math.min(w,h,d)<.13?new THREE.BoxGeometry(w,h,d):chamfer(w,h,d,Math.min(r,w/3,h/3,d/3))}
function put(g,color,x,y,z,parent=house,glow){const m=new THREE.Mesh(g,mat(color,glow));m.position.set(x,y,z);m;parent.add(m);return m}
function box(w,h,d,color,x,y,z,{r=.05,parent=house,ol=.025,glow,rx=0,ry=0,rz=0}={}){
  const m=put(rgeo(w,h,d,r),color,x,y,z,parent,glow);m.rotation.set(rx,ry,rz);
  if(ol){const o=new THREE.Mesh(rgeo(w+ol*2,h+ol*2,d+ol*2,r+ol),line);m.add(o)}
  return m}
/* poutre entre deux points d'un même plan vertical */
function beam(a,b,color=C.wood,t=.17,dp=.17){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),dir=vb.clone().sub(va);
  const m=box(dir.length(),t,dp,color,0,0,0);m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),dir.normalize());return m}

/* ── murs ─────────────────────────────── */
const BASE=.55,EAVE=1.75;
box(4.1,EAVE-.1,3,C.wall,0,(EAVE-.1)/2+.05,0,{r:.03});
/* soubassement en pierres */
let k=0;const stone=(x,y,z,w,h,d)=>box(w,h,d,(k++*7)%3?C.stone:C.stone2,x,y,z,{r:.07,ol:.018});
for(const s of [-1,1]){
  for(let row=0;row<2;row++)for(let x=-2.05+(row?.22:0),i=0;x<1.9;i++){const w=.42+((i*5+row*3)%3)*.06;if(!(s>0&&x+w>.12&&x<1.35))stone(x+w/2,.14+row*.25,s*1.53,w-.03,.23,.18);x+=w}
  for(let row=0;row<2;row++)for(let z=-1.45+(row?.2:0),i=0;z<1.3;i++){const w=.44+((i*3+row)%3)*.05;stone(s*2.08,.14+row*.25,z+w/2,.18,.23,w-.03);z+=w}
  for(const t of [-1,1]){stone(s*2.08,.19,t*1.53,.34,.4,.34);stone(s*2.08,.5,t*1.53,.29,.22,.29)}
}
/* colombages */
for(const s of [-1,1]){const z=s*1.53;
  for(const x of [-2.04,-.55,1.55,2.04])box(.17,EAVE-BASE+.05,.14,C.wood,x,(EAVE+BASE)/2,z);
  box(4.25,.15,.16,C.wood,0,BASE+.04,z);box(4.25,.19,.2,C.wood,0,EAVE-.04,z);
  beam([-2,1.2,z],[-1.65,EAVE-.1,z],C.wood,.12,.12);beam([-.6,1.2,z],[-.95,EAVE-.1,z],C.wood,.12,.12);
}
for(const s of [-1,1]){const x=s*2.08;
  for(const z of [-1.5,0,1.5])box(.14,EAVE-BASE+.05,.17,C.wood,x,(EAVE+BASE)/2,z);
  box(.16,.15,3.1,C.wood,x,BASE+.04,0);box(.18,.19,3.1,C.wood,x,EAVE-.04,0);
}

/* ── toits en tuiles ──────────────────── */
function tileGeo(w,h){const s=new THREE.Shape();s.moveTo(-w/2,h/2);s.lineTo(w/2,h/2);
  if(V.thatch){s.lineTo(w/2,-h/2+.05);for(let i=5;i>=0;i--)s.lineTo(-w/2+w*i/6,-h/2+(i%2?.11:0));}
  else{s.lineTo(w/2,-h/2+w*.3);s.quadraticCurveTo(w/2,-h/2,0,-h/2);s.quadraticCurveTo(-w/2,-h/2,-w/2,-h/2+w*.3);}s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false,curveSegments:2});g.translate(0,0,-.02);return g}
const edge=new THREE.MeshBasicMaterial({color:V.edge??0x6e1c14});const TG=tileGeo(.34,.42),TGflat=new THREE.ShapeGeometry(TG.parameters.shapes,1),dark=new THREE.MeshLambertMaterial({color:V.under??0x7a2119});
/* un pan : e0→e1 le long du bas, r0→r1 le long du faîte */
function slope(e0,e1,r0,r1){
  const E0=new THREE.Vector3(...e0),E1=new THREE.Vector3(...e1),R0=new THREE.Vector3(...r0),R1=new THREE.Vector3(...r1);
  const u=E1.clone().sub(E0),len=u.length();u.normalize();const v=R0.clone().sub(E0),H=v.length();v.normalize();
  let n=new THREE.Vector3().crossVectors(u,v).normalize();if(n.y<0){n.negate();u.negate()}
  const basis=new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(v,n),v,n);
  const q=new THREE.Quaternion().setFromRotationMatrix(basis);
  const under=new THREE.BufferGeometry().setFromPoints([E0,E1,R1,E0,R1,R0]);under.computeVertexNormals();
  const um=new THREE.Mesh(under,dark);um.material.side=THREE.DoubleSide;um;house.add(um);
  const rows=Math.max(2,Math.round(H/.34));
  for(let j=0;j<rows;j++){const t=(j+.5)/rows,a=E0.clone().lerp(R0,t),b=E1.clone().lerp(R1,t),L=a.distanceTo(b),cols=Math.max(1,Math.round(L/.39));
    for(let i=0;i<cols;i++){const s=(i+.5+(j%2?.18:-.18))/cols,p=a.clone().lerp(b,Math.min(.97,Math.max(.03,s)));
      const m=new THREE.Mesh(TG,mat((i*3+j*5)%4?C.roof:C.roof2));m.position.copy(p).addScaledVector(n,.055);m.quaternion.copy(q);
      m.rotateX(.15);m.scale.set(L/cols/.34*.93,H/rows/.42*1.34,1);m;
      const o=new THREE.Mesh(TGflat,edge);o.position.set(0,-.038,-.022);o.scale.set(1.12,1.06,.55);m.add(o);house.add(m)}}
}
const tuftGeo=r=>new THREE.OctahedronGeometry(r*1.12,0);
const cap=(x,y,z,s=.3)=>box(s,s,s,C.wood,x,y,z,{r:.08});

/* grand toit à pignon, faîte d'avant en arrière, à droite */
const GX=.75,GW=1.55,GY=3.35,Zf=1.78,Zb=-1.78;
for(const s of [-1,1])slope([GX+s*GW,EAVE,Zb],[GX+s*GW,EAVE,Zf],[GX,GY,Zb],[GX,GY,Zf]);
/* pignons avant et arrière */
for(const s of [1,-1]){const z=s*1.5;
  const sh=new THREE.Shape([new THREE.Vector2(-GW+.1,0),new THREE.Vector2(GW-.1,0),new THREE.Vector2(0,GY-EAVE-.08)]);
  const g=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false});put(g,C.wall,GX,EAVE,z-.05);
  const zz=s*1.6;
  box(2.75,.18,.2,C.wood,GX,EAVE+.06,zz);box(1.55,.13,.14,C.wood,GX,EAVE+.78,zz);
  for(const x of [-.62,.62])box(.11,.72,.12,C.wood,GX+x,EAVE+.42,zz);box(.11,.45,.12,C.wood,GX,EAVE+1.12,zz);
  for(const side of [-1,1])beam([GX+side*(GW+.05),EAVE+.02,s*1.8],[GX,GY+.06,s*1.8],C.wood,.22,.2);
  cap(GX,GY+.06,s*1.86,.34);for(const side of [-1,1])cap(GX+side*GW,EAVE+.04,s*1.84,.32);
  window_(GX,EAVE+.42,s*1.66,s,.5,.5,true);if(V.gableFlowers!==false)flowers(GX,EAVE+.06,s*1.78,s,1.05);
}
beam([GX,GY+.1,Zb],[GX,GY+.1,Zf],C.wood,.18,.2);

/* aile gauche : faîte de gauche à droite, plus bas */
const WY=2.72,X0=-2.38,X1=GX-.2;
for(const s of [-1,1])slope([X0,EAVE,s*1.76],[X1,EAVE,s*1.76],[X0,WY,0],[X1,WY,0]);
beam([X0,WY+.08,0],[GX-.55,WY+.08,0],C.wood,.18,.2);cap(X0,WY+.08,0,.3);
{const sh=new THREE.Shape([new THREE.Vector2(-1.5,0),new THREE.Vector2(1.5,0),new THREE.Vector2(0,WY-EAVE-.05)]);
  const g=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false});g.rotateY(Math.PI/2);put(g,C.wall,-2.1,EAVE,0);
  for(const s of [-1,1]){beam([X0,EAVE+.02,s*1.76],[X0,WY+.05,0],C.wood,.2,.2);cap(X0,EAVE+.04,s*1.76,.3)}
  box(.14,.8,.13,C.wood,-2.18,EAVE+.4,0)}
/* lucarne sur l'avant de l'aile */
{const x=-1.32,y=2.28,z=1.22;
  box(.62,.6,.5,C.wall,x,y,z-.1,{r:.02});
  for(const s of [-1,1]){slope([x+s*.52,y+.2,z+.28],[x+s*.52,y+.2,z-.55],[x,y+.72,z+.28],[x,y+.72,z-.55]);beam([x+s*.52,y+.2,z+.3],[x,y+.74,z+.3],C.wood,.13,.13)}
  cap(x,y+.74,z+.32,.2);box(.8,.11,.14,C.wood,x,y-.27,z+.16);window_(x,y,z+.18,1,.36,.38,false)}

/* ── fenêtres, porte, lanterne, fleurs ── */
function window_(x,y,z,s,w,h,shutters){
  box(w+.14,h+.14,.09,C.woodDark,x,y,z);box(w,h,.06,C.glow,x,y,z+s*.035,{ol:0,glow:true,r:.01});
  box(.05,h,.05,C.woodDark,x,y,z+s*.07,{ol:0});box(w,.05,.05,C.woodDark,x,y,z+s*.07,{ol:0});
  if(shutters)for(const d of [-1,1]){const sx=x+d*(w/2+.2);box(.22,h+.1,.07,C.wood,sx,y,z+s*.02);for(const t of [-.14,.14])box(.2,.04,.03,C.woodDark,sx,y+t,z+s*.07,{ol:0})}
}
function flowers(x,y,z,s,w){
  box(w,.14,.18,C.woodDark,x,y,z);
  let n=Math.abs(Math.round(x*977+y*463+s*89))+1;const rnd=()=>{n=(n*16807+12345)%2147483647;return n/2147483647};
  const leaf=tuftGeo(.105,0);
  for(let i=0;i<70;i++){const px=x+(rnd()-.5)*w,hang=(i%9===0||i%7===0)?rnd()*.46:rnd()*.1;
    put(leaf,i%3?C.leaf:C.leaf2,px,y+.09-hang,z+s*(.11+rnd()*.09)).rotation.set(rnd()*3,rnd()*3,0)}
  const petal=tuftGeo(.06,0);
  for(let i=0;i<6;i++)put(petal,C.bloom,x+(i/5-.5)*w*.85,y+.14+rnd()*.06,z+s*.25);
}
/* fenêtre et jardinière à gauche de la porte, petite fenêtre derrière et sur les côtés */
window_(-1.32,1.12,1.56,1,.44,.44,true);flowers(-1.32,.77,1.66,1,.9);
window_(.9,1.12,-1.56,-1,.36,.4,false);
for(const s of [-1,1]){const g=new THREE.Group();g.position.set(s*2.12,1.12,.72);g.rotation.y=s*Math.PI/2;house.add(g);
  box(.5,.54,.08,C.woodDark,0,0,0,{parent:g});box(.36,.4,.05,C.glow,0,0,.04,{parent:g,ol:0,glow:true});box(.04,.4,.04,C.woodDark,0,0,.075,{parent:g,ol:0});box(.36,.04,.04,C.woodDark,0,0,.075,{parent:g,ol:0})}
flowers(2.2,.66,.72,1,.3);
/* porte en arc */
{const x=.72,z=1.54,w=.74,h=.86;
  const sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h);sh.absarc(0,h,w/2,0,Math.PI,false);sh.lineTo(-w/2,0);
  put(new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:8}),C.wood,x,.12,z-.02);
  for(const dx of [-.19,0,.19])box(.02,h+.2,.02,C.woodDark,x+dx,.12+(h+.2)/2,z+.085,{ol:0});
  for(let i=0;i<=8;i++){const a=Math.PI*i/8;box(.21,.2,.22,i%2?C.stone:C.stone2,x+Math.cos(a)*(w/2+.11),.12+h+Math.sin(a)*(w/2+.11),z+.04,{rz:a-Math.PI/2,r:.05,ol:.018})}
  for(const d of [-1,1])for(let j=0;j<4;j++)box(.21,.2,.22,j%2?C.stone:C.stone2,x+d*(w/2+.11),.22+j*.215,z+.04,{r:.05,ol:.018});
  for(const y of [.4,.9])box(.3,.06,.04,C.iron,x-.2,y,z+.1,{ol:.008});
  const ring=put(new THREE.TorusGeometry(.075,.018,4,8),C.iron,x+.18,.66,z+.11);
  box(1.15,.12,.34,C.stone,x,.06,z+.22);box(.9,.1,.2,C.stone2,x,.15,z+.14)}
/* lanterne */
{const x=1.52,z=1.82;box(.09,.09,.34,C.wood,x,1.52,1.66);
  box(.2,.24,.2,C.glow,x,1.22,z,{glow:true,ol:0,r:.02});
  for(const dx of [-.11,.11])for(const dz of [-.11,.11])box(.035,.28,.035,C.iron,x+dx,1.22,z+dz,{ol:0});
  box(.3,.07,.3,C.iron,x,1.38,z);box(.16,.08,.16,C.iron,x,1.45,z);box(.26,.06,.26,C.iron,x,1.06,z)}
/* cheminée en pierres */
for(let j=0;j<9;j++){const y=2+j*.21,o=j%2?.06:-.06;
  box(.3+o,.2,.56,j%3?C.stone:C.stone2,1.66+o/2-.16,y,-.85,{r:.06,ol:.018});box(.3-o,.2,.56,j%3?C.stone2:C.stone,1.66+o/2+.15,y,-.85,{r:.06,ol:.018})}
box(.82,.2,.76,C.stone,1.66,3.96,-.85,{r:.07});box(.38,.05,.34,C.iron,1.66,4.075,-.85,{ol:0});
const rand=(()=>{let n=4321;return()=>(n=(n*16807)%2147483647)/2147483647})();
/* barre de bois posée sur le pan de toit de gauche, comme sur les dessins */
if(!V.thatch){const y=2.34,z=1.76*(1-(y-EAVE)/(WY-EAVE))+.14;box(1.0,.13,.13,C.wood,-1.86,y+.06,z);cap(-2.36,y+.06,z,.19)}
/* croisillons en losange sur la fenêtre du pignon */
if(V.lattice)for(const s of [-1,1])for(const o of [-.16,0,.16])for(const a of [.8,-.8])box(.4-Math.abs(o),.025,.025,C.woodDark,GX+o*Math.cos(a+1.571),EAVE+.42+o*Math.sin(a+1.571),s*1.755,{ol:0,rz:a});
/* plaques de mousse */
if(V.moss){const tuft=tuftGeo(.16,1),onSlope=(x,z)=>EAVE+(GY-EAVE)*(1-Math.abs(x-GX)/GW);
  for(const [x,z] of [[1.55,1.1],[1.85,.4],[1.2,-1.1],[2.0,1.35],[-.05,1.3],[1.45,-.2]]){const side=x>GX?-1:1,a=Math.atan((GY-EAVE)/GW)*side;
    const m=put(tuft,C.moss,x,onSlope(x,z)+.11,z);m.scale.set(1.15,.22,.85);m.rotation.z=a}}
/* lierre : des touffes de feuilles le long d'un tracé, avec des petites fleurs */
function ivy(points){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),len=curve.getLength(),leaf=tuftGeo(.085,0),petal=tuftGeo(.045,0);
  for(let i=0,n=Math.round(len*30);i<n;i++){const c=curve.getPoint(i/n),w=.05+.11*Math.sin(Math.PI*(i+1)/(n+1));
    put(leaf,rand()<.6?C.leaf:C.leaf2,c.x+(rand()-.5)*w*2,c.y+(rand()-.5)*w*1.6,c.z+(rand()-.5)*w*1.2).rotation.set(rand()*3,rand()*3,0);
    if(rand()<.1)put(petal,C.bloom,c.x+(rand()-.5)*w*2,c.y+(rand()-.5)*w,c.z+(rand()-.5)*w*2)}
}
for(const path of V.ivy||[])ivy(path);
if(V.awning){ /* petit auvent au-dessus de la porte */
  slope([.08,1.4,2.1],[1.4,1.4,2.1],[.08,1.78,1.6],[1.4,1.78,1.6]);
  for(const x of [.1,1.38])beam([x,1.18,1.6],[x,1.4,2.02],C.wood,.09,.09)}
if(V.inn){
  /* appentis sur le côté, avec ses poteaux et sa barrière */
  slope([3.3,1.2,-1.45],[3.3,1.2,1.62],[2.05,1.92,-1.45],[2.05,1.92,1.62]);
  for(const z of [-1.3,.15,1.48]){box(.17,1.2,.17,C.wood,3.1,.6,z);box(.3,.16,.3,C.stone,3.1,.08,z)}
  box(.13,.12,2.95,C.wood,3.1,1.16,.09);
  for(const y of [.42,.7])box(.09,.08,2.8,C.woodDark,3.1,y,.09);
  for(let z=-1.1;z<1.4;z+=.28)box(.07,.55,.07,C.wood,3.1,.42,z);
  /* lucarne sur le pan de droite */
  {const x=1.72,y=2.55,z=.45;
    box(.5,.56,.6,C.wall,x-.1,y,z,{r:.02});
    for(const s of [-1,1]){slope([x+.28,y+.2,z+s*.5],[x-.55,y+.2,z+s*.5],[x+.28,y+.68,z],[x-.55,y+.68,z]);beam([x+.3,y+.2,z+s*.5],[x+.3,y+.7,z],C.wood,.12,.12)}
    box(.09,.46,.46,C.woodDark,x+.17,y,z);box(.05,.34,.34,C.glow,x+.22,y,z,{ol:0,glow:true});box(.04,.34,.04,C.woodDark,x+.25,y,z,{ol:0});box(.04,.04,.34,C.woodDark,x+.25,y,z,{ol:0})}
  /* seconde lanterne, sur une potence à gauche */
  {const x=-2.75,z=1.35;beam([-2.1,1.62,z],[x,1.62,z],C.wood,.12,.12);beam([-2.1,1.25,z],[-2.5,1.6,z],C.wood,.09,.09);
    box(.03,.16,.03,C.iron,x,1.5,z,{ol:0});box(.22,.26,.22,C.glow,x,1.28,z,{glow:true,ol:0,r:.02});
    for(const dx of [-.12,.12])for(const dz of [-.12,.12])box(.035,.3,.035,C.iron,x+dx,1.28,z+dz,{ol:0});
    box(.32,.07,.32,C.iron,x,1.45,z);box(.28,.06,.28,C.iron,x,1.11,z)}
  /* buissons au pied des murs */
  const bush=tuftGeo(.13,0);
  for(const [x,z] of [[-2.25,1.7],[-.2,1.78],[1.75,1.8],[-2.35,-.9]])for(let i=0;i<22;i++)put(bush,rand()<.5?C.leaf:C.leaf2,x+(rand()-.5)*.55,.12+rand()*.26,z+(rand()-.5)*.3).rotation.set(rand()*3,rand()*3,0);
}
/* toutes les pièces d'une même couleur sont fusionnées : une quinzaine de dessins au lieu de plus de mille */
house.updateMatrixWorld(true);
const groups=new Map(),v=new THREE.Vector3(),nl=new THREE.Vector3(),AX=['x','y','z'];
house.traverse(o=>{if(!o.isMesh)return;if(!groups.has(o.material))groups.set(o.material,{p:[],n:[],uv:[],c:[]});
  const local=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),g=local.clone().applyMatrix4(o.matrixWorld),G=groups.get(o.material),kind=o.material.userData.kind;
  for(const x of g.attributes.position.array)G.p.push(x);for(const x of g.attributes.normal.array)G.n.push(x);
  if(kind){local.computeBoundingBox();const bb=local.boundingBox,size=bb.getSize(new THREE.Vector3()).multiply(o.scale),long=AX.reduce((a,b)=>size[b]>size[a]?b:a),mode=P[kind].mode;
    const L=local.attributes.position,W=g.attributes.position,count=L.count;
    for(let t=0;t<count;t+=3){
      /* la face est projetée selon sa direction moyenne, pour ne pas couper la texture au milieu d'un triangle */
      nl.set(0,0,0);for(let i=t;i<t+3;i++)nl.add(v.fromBufferAttribute(local.attributes.normal,i));
      const main=AX.reduce((a,b)=>Math.abs(nl[b])>Math.abs(nl[a])?b:a),rest=AX.filter(a=>a!==main);
      for(let i=t;i<t+3;i++){const f=a=>(L['get'+a.toUpperCase()](i)-bb.min[a])/Math.max(1e-6,bb.max[a]-bb.min[a]);
        if(mode==='world'){const w=[W.getX(i),W.getY(i),W.getZ(i)];const side=Math.abs(g.attributes.normal.getX(i))>.7;G.uv.push((side?w[2]:w[0])/2,w[1]/2)}
        else if(mode==='long'){const across=rest.find(a=>a!==long)||rest[0],along=rest.includes(long)?long:rest[1];
          G.uv.push(L['get'+along.toUpperCase()](i)*o.scale[along]/1.6,f(across))}
        else{const [a,b]=main==='y'?['x','z']:main==='x'?['z','y']:['x','y'];G.uv.push(f(a),f(b))}
        /* ombres peintes : sous le toit pour les murs, au ras du sol pour le reste */
        const y=W.getY(i);let k=1;
        if(kind==='wall')k=y<EAVE?1-.3*Math.max(0,(y-(EAVE-.6))/.6):1-.12*Math.max(0,1-(y-EAVE)/.3);
        else if(kind!=='glow')k=.8+.2*Math.min(1,Math.max(0,y/.9));
        G.c.push(k,k*.98,k*.97+(1-k)*.08)}}}
  local.dispose();g.dispose()});
return bake(THREE,groups);
}
// The scene has no light: the light of the workshop is baked in the vertices.
function bake(THREE,groups){
 const sun=new THREE.Vector3(-6,11,8).normalize(),warm=new THREE.Color(0xfff1d6).multiplyScalar(2.6/Math.PI),
  sky=new THREE.Color(0xdfefff).multiplyScalar(1.25/Math.PI),grass=new THREE.Color(0x50603a).multiplyScalar(1.25/Math.PI);
 const n=new THREE.Vector3(),lit=new THREE.Color(),parts=[],plain={position:[],uv:[],tone:[],map:null,outline:false};
 for(const [material,G] of groups){
  const outline=material.side===THREE.BackSide,map=material.map??null;
  const part=map||outline?{position:[],uv:[],tone:[],map,outline}:plain;if(part!==plain)parts.push(part);
  const glow=material.isMeshLambertMaterial&&material.emissiveIntensity&&material.emissive.getHex()?material.emissiveIntensity:0;
  for(let i=0;i<G.p.length;i+=3){
   part.position.push(G.p[i],G.p[i+1],G.p[i+2]);
   if(map)part.uv.push(G.uv[i/3*2],G.uv[i/3*2+1]);else part.uv.push(0,0);
   if(material.isMeshLambertMaterial){
    n.set(G.n[i],G.n[i+1],G.n[i+2]).normalize();const d=Math.max(0,n.dot(sun));
    lit.copy(grass).lerp(sky,.5+n.y*.5);lit.r+=warm.r*d;lit.g+=warm.g*d;lit.b+=warm.b*d;
    const c=G.c.length?[G.c[i],G.c[i+1],G.c[i+2]]:[1,1,1];
    part.tone.push(material.color.r*(lit.r*c[0]+glow),material.color.g*(lit.g*c[1]+glow),material.color.b*(lit.b*c[2]+glow));
   }else part.tone.push(material.color.r,material.color.g,material.color.b);
  }
 }
 if(plain.position.length)parts.push(plain);
 return parts;
}
const NAMES={red_tile:'rouge',blue_cottage:'bleue',green_moss:'verte',purple_ivy:'violette',terracotta:'terre',golden_thatch:'auberge',fantasy_wood_stone:'bois'};
// How each drawing looks at the house, as a turn of the model.
const VIEWS={front:-.18,oblique:-.5,side:Math.PI/2,back:Math.PI-.4},STRAIGHT={front:0,side:Math.PI/2,back:Math.PI};
export function explorationHouse3DV1(assetId){
 const [,name,drawing,view='front']=/(?:^|\.)building\.(?:house|inn)\.([a-z_]+?)(_2p5d)?(?:\.([a-z]+))?\.01$/.exec(String(assetId??''))??[];
 if(!Object.hasOwn(NAMES,name??''))return null;
 // The older drawings, seen straight on: the red, blue and thatched houses
 // share the model of their 2.5D version.
 const views=drawing?VIEWS:STRAIGHT;
 return Object.hasOwn(views,view)?{name,turn:views[view]}:null;
}
// Parts: [{position, uv, tone, map|null, outline}].
export const buildExplorationHouse3DV1=(THREE,name)=>buildHouse(THREE,VARIANTS[NAMES[name]].v);
