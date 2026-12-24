// Shared by the models of the Japanese village (lots 15 to 18 of the 3D
// workshop): painted wood, stone and lacquer, the pieces and the tiled roof.
export let T;
export function useThree(three){T=three;}
export const random=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const canvases=new Map();
export function painted(name,w,h,paint){
 let canvas=canvases.get(name);
 if(!canvas){canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'));canvases.set(name,canvas);}
 return canvas;
}
export const veins=()=>painted('veins',256,256,g=>{const r=random(7);g.fillStyle='#f2f2f2';g.fillRect(0,0,256,256);
for(let i=0;i<150;i++){const x=r()*256,y=r()*256,l=30+r()*120;g.strokeStyle=r()<.6?'rgba(70,40,20,'+(.12+r()*.22)+')':'rgba(255,255,255,'+(.3+r()*.5)+')';g.lineWidth=1+r()*3;
      g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.33,y+(r()-.5)*7,x+l*.66,y+(r()-.5)*7,x+l,y+(r()-.5)*5);g.stroke()}});
export const stone=()=>painted('stone',256,256,g=>{const r=random(41);g.fillStyle='#e6e6e2';g.fillRect(0,0,256,256);
  for(let i=0;i<520;i++){g.fillStyle=r()<.5?'rgba(90,92,90,'+(.05+r()*.18)+')':'rgba(255,255,255,'+(.15+r()*.4)+')';g.beginPath();g.ellipse(r()*256,r()*256,1+r()*r()*16,1+r()*r()*11,r()*3,0,6.3);g.fill()}
  for(let i=0;i<26;i++){const x=r()*256,y=r()*256;for(let j=0;j<22;j++){g.fillStyle='rgba('+(105+r()*35|0)+','+(128+r()*30|0)+',62,'+(.25+r()*.4)+')';g.beginPath();g.arc(x+(r()-.5)*30,y+(r()-.5)*18,1+r()*4,0,6.3);g.fill()}}
  g.strokeStyle='rgba(60,62,60,.5)';for(let i=0;i<14;i++){g.lineWidth=.8+r()*1.6;let x=r()*256,y=r()*256;g.beginPath();g.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*26;y+=r()*16;g.lineTo(x,y)}g.stroke()}});
export const lacquer=()=>painted('lacquer',256,512,g=>{const r=random(77);g.fillStyle='#e9e9e9';g.fillRect(0,0,256,512);
  for(let i=0;i<190;i++){g.strokeStyle=r()<.55?'rgba(45,25,15,'+(.08+r()*.32)+')':'rgba(255,255,255,'+(.2+r()*.55)+')';g.lineWidth=.6+r()*r()*7;let x=r()*256,y=r()*512-40;g.beginPath();g.moveTo(x,y);const l=30+r()*210;g.bezierCurveTo(x+(r()-.5)*9,y+l*.3,x+(r()-.5)*9,y+l*.7,x+(r()-.5)*6,y+l);g.stroke()}
  for(let i=0;i<150;i++){g.fillStyle='rgba(60,45,30,'+(.15+r()*.4)+')';const y=512-r()*r()*r()*190;g.beginPath();g.ellipse(r()*256,y,1+r()*5,2+r()*12,0,0,6.3);g.fill()}});
export class Chantier{
  constructor(){this.lots={bois:[],uni:[],contour:[]};this.m=new T.Matrix4();this.pile=[]}
  dans(x,y,z,ry,f){const a=this.m.clone();this.m.multiply(new T.Matrix4().makeRotationY(ry||0).setPosition(x,y,z));f();this.m.copy(a)}
  /* une pièce : géométrie, matière, couleur ; l'ombre de chaque face est peinte une fois pour toutes */
  piece(mat,geo,couleur,x,y,z,rx=0,ry=0,rz=0,ombre=true){
    let g=geo.index?geo.toNonIndexed():geo.clone();
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX')).setPosition(x,y,z)).applyMatrix4(this.m);
    if(mat!=='contour'){const n=g.attributes.normal,c=new T.Color(couleur),col=new Float32Array(n.count*3),s=new T.Vector3(-.45,.78,.43).normalize();
      for(let i=0;i<n.count;i++){const d=n.getX(i)*s.x+n.getY(i)*s.y+Math.abs(n.getZ(i))*s.z,l=ombre?.66+.62*Math.max(0,d):1;col.set([c.r*l,c.g*l,c.b*l],i*3)}
      g.setAttribute('color',new T.BufferAttribute(col,3))}
    (this.lots[mat]||=[]).push(g)}
  boite(mat,c,w,h,d,x,y,z,rx=0,ry=0,rz=0,trait=.028){
    this.piece(mat,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
    if(trait)this.piece('contour',new T.BoxGeometry(w+trait,h+trait,d+trait),0,x,y,z,rx,ry,rz)}
  barre(c,a,b,h,d,z,trait){const dx=b[0]-a[0],dy=b[1]-a[1];this.boite('bois',c,Math.hypot(dx,dy)+.012,h,d,(a[0]+b[0])/2,(a[1]+b[1])/2,z,0,0,Math.atan2(dy,dx),trait)}
  rond(c,r1,r2,h,x,y,z,rx=0,ry=0,rz=0,n=10,trait=.016,mat='uni'){
    this.piece(mat,new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,rx,ry,rz);if(trait)this.piece('contour',new T.CylinderGeometry(r1+trait,r2+trait,h+trait,n),0,x,y,z,rx,ry,rz)}
  // A round tile: the upper half of a cylinder and its front, all one ever sees.
  tuile(c,r1,r2,h,x,y,z,rx){
    for(const [mat,t] of [['uni',0],['contour',.012]]){
      const g=new T.CylinderGeometry(r1+t,r2+t,h+t,4,1,false,Math.PI/2,Math.PI);
      const {start}=g.groups[2],seen=g.toNonIndexed();for(const name of ['position','normal','uv']){const a=seen.attributes[name];seen.setAttribute(name,new T.BufferAttribute(a.array.slice(0,start*a.itemSize),a.itemSize));}
      this.piece(mat,seen,mat==='uni'?c:0,x,y,z,rx)}}
  // Parts for the shared 3D material, one per kind of paint.
  parts(pictures){
    return Object.entries(this.lots).filter(([,lot])=>lot.length).map(([kind,lot])=>{
      const join=(name,size)=>{const out=new Float32Array(lot.reduce((n,g)=>n+g.attributes.position.count,0)*size);let i=0;for(const g of lot)if(g.attributes[name]){out.set(g.attributes[name].array,i);i+=g.attributes[name].array.length;}return out;};
      const position=join('position',3),dark=kind==='contour',tone=dark?new Float32Array(position.length):join('color',3);
      if(dark){const c=new T.Color(0x241a18);for(let i=0;i<tone.length;i+=3)tone.set([c.r,c.g,c.b],i);}
      return {kind,position,uv:join('uv',2),tone,outline:dark,picture:pictures[kind]??null};
    });
  }
}
/* un pan de tuiles : du faîte (z=0,y=haut) au bord (z=prof,y=bas), en colonnes de tuiles rondes qui se recouvrent */
function pan(C,larg,prof,haut,bas,sens){
  const dy=bas-haut,len=Math.hypot(prof,dy),a=Math.atan2(-dy,prof),n=Math.max(3,Math.round(larg/.21)),pas=larg/n,rangs=Math.max(2,Math.round(len/.19)),lr=len/rangs;
  C.dans(0,haut,0,sens>0?0:Math.PI,()=>{
    C.boite('uni',0x30343e,larg,.05,len,0,dy/2-.025,prof/2,a,0,0,.03);
    for(let i=0;i<n;i++){const x=-larg/2+(i+.5)*pas;
      for(let j=0;j<rangs;j++){const t=(j+.5)/rangs,y=dy*t,z=prof*t;
        C.tuile([0x565c6a,0x50566a,0x5d6270][(i*7+j*3)%3],pas*.42,pas*.23,lr*1.08,x,y+.04,z,Math.PI/2+a);}
      C.boite('uni',0x454a57,pas*.5,.022,len,x+pas/2,dy/2+.02,prof/2,a,0,0,.01);
      C.rond(0x666c7a,pas*.36,pas*.36,.05,x,bas-haut+.03,prof+.02,Math.PI/2+a,0,0,10,.014);
      C.rond(0x3a3e49,pas*.19,pas*.19,.02,x,bas-haut+.028,prof+.052,Math.PI/2+a,0,0,8,0)}
  });
}
/* toit à deux pans, faîtière ronde annelée et ses deux fleurons */
export function toit(C,larg,prof,haut,bas,bouts=[true,true]){
  pan(C,larg,prof,haut,bas,1);pan(C,larg,prof,haut,bas,-1);
  C.boite('uni',0x454a58,larg+.04,.13,.16,0,haut+.04,0);
  C.rond(0x5a606e,.075,.075,larg+.06,0,haut+.13,0,0,0,Math.PI/2,10,.018);
  for(let i=0,n=Math.round(larg/.34);i<=n;i++)C.rond(0x6c7280,.092,.092,.05,-larg/2+i*larg/n,haut+.13,0,0,0,Math.PI/2,10,.012);
  const pente=Math.atan2(haut-bas,prof),len=Math.hypot(prof,haut-bas);
  for(const s of [-1,1]){const x=s*(larg/2+.02);if(!bouts[s<0?0:1])continue;
    C.rond(0x555b69,.15,.15,.09,x,haut+.15,0,0,0,Math.PI/2,12);C.rond(0x6c7280,.085,.085,.11,x+s*.02,haut+.24,0,0,0,Math.PI/2,12);C.rond(0x3a3e49,.045,.045,.02,x+s*.085,haut+.22,0,0,0,Math.PI/2,8,0);
    /* rives en bois sous les tuiles */
    for(const c of [-1,1])C.boite('bois',0x80522f,.07,.13,len,x-s*.05,(haut+bas)/2-.09,c*prof/2,c*pente,0,0)}
}
export const BOIS=0x8a5a35,BOIS2=0x6f4527,PIERRE=0x9a988e;
// Colours of the workshop, brought to those of the drawings.
export function match(parts,rules){
 const c=new T.Color();
 for(const {tone,outline} of parts)if(!outline)for(let i=0;i<tone.length;i+=3){
  c.setRGB(tone[i],tone[i+1],tone[i+2]).convertLinearToSRGB();
  const max=Math.max(c.r,c.g,c.b),d=max-Math.min(c.r,c.g,c.b),sat=max?d/max:0,hue=!d?0:60*(max===c.r?((c.g-c.b)/d+6)%6:max===c.g?(c.b-c.r)/d+2:(c.r-c.g)/d+4);
  const rule=rules.find(([h0,h1,s0,s1])=>sat>=s0&&sat<=s1&&(h0<h1?hue>=h0&&hue<=h1:hue>=h0||hue<=h1));if(!rule)continue;
  c.setRGB(Math.min(1,c.r*rule[4]),Math.min(1,c.g*rule[5]),Math.min(1,c.b*rule[6])).convertSRGBToLinear();tone.set([c.r,c.g,c.b],i);
 }
}
