// The temple and the house of the Japanese village, validated by the author on
// 2026-12-24: walls flattened from their drawings, tiled roof, veranda and
// lanterns in volume. One painting each; rectangles are in 1024ths of it.
import {Builder,lerp,mix} from './exploration-3d-snow-houses-v1.js';
const TILES=[0,512,512,384],PLANKS=[512,512,256,256],POST=[768,512,64,256],GABLE=[832,512,192,160],STONE=[832,672,64,64],
 LANTERN=[834,772,76,120],CURTAIN=[912,768,112,100],DARK=[512,768,256,128],BEAM_END=[512,896,64,64],BLACK=[520,776,8,8];
const FRONT=[0,0,512,256],BACK=[512,0,512,256],RIGHT=[0,256,512,256],LEFT=[512,256,512,256];
const box=(B,x0,y0,z0,x1,y1,z1,r=POST,l=1)=>{
 B.quad([x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[x0,y0,z1],r,l);B.quad([x1,y1,z0],[x0,y1,z0],[x0,y0,z0],[x1,y0,z0],r,l*.82);
 B.quad([x1,y1,z1],[x1,y1,z0],[x1,y0,z0],[x1,y0,z1],r,l*.9);B.quad([x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[x0,y0,z0],r,l*.9);
 B.quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],r,l*1.12);B.quad([x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0],r,l*.6)};
const walls=(B,w,d,y0,y1,yf=y0)=>{B.quad([-w,y1,d],[w,y1,d],[w,yf,d],[-w,yf,d],FRONT);B.quad([w,y1,-d],[-w,y1,-d],[-w,y0,-d],[w,y0,-d],BACK);
 B.quad([w,y1,d],[w,y1,-d],[w,y0,-d],[w,y0,d],RIGHT);B.quad([-w,y1,-d],[-w,y1,d],[-w,y0,d],[-w,y0,-d],LEFT);
 for(const x of [-w,w])for(const z of [-d,d])box(B,x-.08,y0,z-.08,x+.08,y1,z+.08,POST,.95)};
// Hipped roof with gables, raised corners, round tiles and ridges.
function roof(B,o){const{a,bf,bd,He,gw,gl,Hg,Hr,raise,w,d,top}=o;
 const corner=s=>raise*Math.pow(Math.abs(s),3.4),ridge=s=>Hr+.16*Math.pow(Math.abs(s),4);
 const slope=(E,G,t)=>[lerp(E[0],G[0],t),lerp(E[1],G[1],Math.pow(t,1.4)),lerp(E[2],G[2],t)];
 const wave=(x,n)=>.035*Math.pow(Math.abs(Math.sin(x*n*3.1416)),.5);
 const V=[];
 for(const k of [1,-1]){const b=k>0?bf:bd;
  V.push({n:12,low:s=>[s*a*k,He+corner(s),k*b],high:s=>[s*gw*k,Hg,k*gl],crest:s=>[s*gw*k,ridge(s),0]});
  V.push({n:9,low:s=>[k*a,He+corner(s),(s<0?(k>0?bf:bd):(k>0?bd:bf))*-s],high:s=>[k*gw,Hg,-s*k*gl*k]})}
 V[1].low=s=>[a,He+corner(s),s<0?-s*bf:-s*bd];V[1].high=s=>[gw,Hg,-s*gl];
 V[3].low=s=>[-a,He+corner(s),s<0?s*bd:s*bf];V[3].high=s=>[-gw,Hg,s*gl];
 for(const v of V){const P=(x,t)=>{const s=x*2-1,u=1-t;
   const q=v.crest?(u<.55?slope(v.low(s),v.high(s),u/.55):mix(v.high(s),v.crest(s),(u-.55)/.45)):slope(v.low(s),v.high(s),u);
   return[q[0],q[1]+wave(x,v.n)+.02,q[2]]};
  const r=v.crest?TILES:[0,512,Math.round(v.n*512/12),v.crest?384:214];
  B.sheet(P,v.n*4,10,r,1,.3);
  const edge=s=>v.low(s*2-1);
  B.sheet((s,t)=>{const q=edge(s);return[q[0],q[1]+.03-t*.09,q[2]]},36,1,[0,860,512,32],.9,.05);
  for(let i=0;i<v.n;i++){const q=edge((i+.5)/v.n);B.ball([q[0]*1.004,q[1]+.015,q[2]*1.004],.062,.062,[40,540,20,40],.95)}
  B.sheet((s,t)=>{const q=edge(s);return[q[0]*.985,q[1]-.06-t*.11,q[2]*.985]},36,1,DARK,1,.05);
  for(let i=0;i<v.n*2;i++){const q=edge((i+.5)/(v.n*2)),x=q[0]*.95,z=q[2]*.95,y=q[1]-.2;box(B,x-.04,y-.04,z-.04,x+.04,y+.04,z+.04,BEAM_END)}
  B.sheet((s,t)=>{const q=edge(s),wall=[Math.max(-w,Math.min(w,q[0])),top-.02,Math.max(-d,Math.min(d,q[2]))];return mix([q[0]*.98,q[1]-.15,q[2]*.98],wall,t)},36,2,DARK,.62,.02)}
 const tile=(pts,r,l=1)=>B.roll(pts,()=>r,[40,540,400,24],l,20);
 const knob=(p,r)=>{B.ball(p,r,r*1.15,[40,540,20,60],1.12);B.ball(p,r*.5,r*.55,BLACK,1)};
 const F=[[-gw-.05,ridge(-1)+.1,0],[-gw*.5,Hr+.08,0],[0,Hr+.07,0],[gw*.5,Hr+.08,0],[gw+.05,ridge(1)+.1,0]];
 tile(F,.12,1.05);tile(F.map(p=>[p[0]*.98,p[1]+.155,p[2]]),.085,1.28);
 for(const k of [-1,1]){knob([k*(gw+.08),ridge(1)+.2,0],.14);
  for(const j of [-1,1]){const b=j>0?bf:bd,C=[k*a,He+raise+.1,j*b],G=[k*gw,Hg+.07,j*gl];
   tile([G,[...slope(C,G,.5)].map((v,i)=>i===1?v+.07:v),[...slope(C,G,.15)].map((v,i)=>i===1?v+.06:v),C],.095,1.18);knob(C,.11);
   tile([[k*gw,Hg+.07,j*gl],[k*gw,(Hg+Hr)/2+.05,j*gl*.48],[k*gw,ridge(1)+.08,0]],.095,1.18)}
  const x=k*(gw-.07),A=[x,Hr+.02,0],g=[x,Hg,gl],h=[x,Hg,-gl];
  B.tri(A,k>0?g:h,k>0?h:g,[928,514],[834,670],[1022,670],1,.06);
  for(const j of [-1,1])B.sheet((s,t)=>{const p=mix(A,[x,Hg,j*gl],s);return[x+k*.05,p[1]+.02-t*.12,p[2]]},6,1,POST,1.05,.05)}
}
function lantern(B,x,y,z){box(B,x-.012,y+.2,z-.012,x+.012,y+.42,z+.012,BLACK);
 B.sheet((s,t)=>{const a=s*6.2832+2.2,R=.085+.06*Math.sin(t*3.1416);return[x+R*Math.sin(a),y+.19-t*.38,z+R*Math.cos(a)]},14,8,LANTERN,1.14,.1);
 for(const h of [.2,-.22])box(B,x-.075,y+h-.025,z-.075,x+.075,y+h+.025,z+.075,DARK,.8)}
function post(B,x,z,h){box(B,x-.1,0,z-.1,x+.1,.14,z+.1,STONE);box(B,x-.065,.14,z-.065,x+.065,h,z+.065,POST,.9)}
function deck(B,x0,x1,z0,z1,y,across){const n=Math.max(1,Math.round((across==='x'?x1-x0:z1-z0)/1.2));
 for(let i=0;i<n;i++){const X0=across==='x'?x0+(x1-x0)*i/n:x0,X1=across==='x'?x0+(x1-x0)*(i+1)/n:x1,Z0=across==='z'?z0+(z1-z0)*i/n:z0,Z1=across==='z'?z0+(z1-z0)*(i+1)/n:z1;
  if(across==='x')B.quad([X0,y,Z0],[X1,y,Z0],[X1,y,Z1],[X0,y,Z1],PLANKS,1.08);else B.quad([X0,y,Z1],[X0,y,Z0],[X1,y,Z0],[X1,y,Z1],PLANKS,1.02)}
 box(B,x0,y-.12,z0,x1,y-.005,z1,DARK,1.25)}
// Steps leave the edge at (x, z) and go down towards (dx, dz).
function steps(B,x,z,dx,dz,wide,h,n,stony){const step=.19,hx=(wide/2)*Math.abs(dz),hz=(wide/2)*Math.abs(dx);
 for(let i=1;i<n;i++){const y=h*(1-i/n),cx=x+dx*step*(i-.5),cz=z+dz*step*(i-.5),ex=Math.abs(dx)*step*.62+hx,ez=Math.abs(dz)*step*.62+hz;
  box(B,cx-ex,y-.08,cz-ez,cx+ex,y,cz+ez,PLANKS,1.05)}
 for(const s of [-1,1]){const ox=s*(wide/2+.05)*dz,oz=s*(wide/2+.05)*-dx,r=stony?STONE:POST,L=step*(n-.6),
   P=(t,y,e)=>[x+ox+dx*L*t+e*.05*dz,y,z+oz+dz*L*t-e*.05*dx];
  for(const e of [-1,1])B.quad(P(0,h+.04,e),P(1,h/n+.02,e),P(1,0,e),P(0,Math.max(0,h-.3),e),r,1);
  B.quad(P(0,h+.04,-1),P(1,h/n+.02,-1),P(1,h/n+.02,1),P(0,h+.04,1),r,1.15);B.quad(P(1,h/n+.02,-1),P(1,0,-1),P(1,0,1),P(1,h/n+.02,1),r,.9)}}
function railing(B,p,q,y){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(L/.75));
 for(let i=0;i<=n;i++){const x=lerp(p[0],q[0],i/n),z=lerp(p[1],q[1],i/n),end=i===0||i===n;
  box(B,x-.04,y,z-.04,x+.04,y+(end?.52:.38),z+.04);if(end){B.ball([x,y+.57,z],.058,.072,BLACK,1.6)}}
 for(const h of [.16,.36])box(B,Math.min(p[0],q[0])-.025,y+h,Math.min(p[1],q[1])-.025,Math.max(p[0],q[0])+.025,y+h+.055,Math.max(p[1],q[1])+.025,POST,1.12)}
function temple(THREE){const B=new Builder(THREE),w=1.9,d=1.45,f=.8,top=2.44,v=.55;
 walls(B,w,d,f,top);
 const X=w+v,Z=d+v;
 deck(B,-X,X,d,Z,f,'x');deck(B,-X,X,-Z,-d,f,'x');deck(B,w,X,-d,d,f,'z');deck(B,-X,-w,-d,d,f,'z');
 for(let i=0;i<=5;i++){const x=-X+.1+(2*X-.2)*i/5;post(B,x,Z-.12,f-.1);post(B,x,-Z+.12,f-.1)}
 for(let i=1;i<4;i++){const z=-Z+.12+(2*Z-.24)*i/4;post(B,X-.1,z,f-.1);post(B,-X+.1,z,f-.1)}
 steps(B,0,Z,0,1,1.55,f,5,true);steps(B,X,-.15,1,0,.75,f,5,false);steps(B,-.6,-Z,0,-1,.75,f,5,false);
 const e=.07;railing(B,[-X+e,Z-e],[-.95,Z-e],f);railing(B,[.95,Z-e],[X-e,Z-e],f);
 railing(B,[X-e,Z-e],[X-e,.4],f);railing(B,[X-e,-.7],[X-e,-Z+e],f);railing(B,[-X+e,Z-e],[-X+e,-Z+e],f);
 roof(B,{a:w+.52,bf:d+.55,bd:d+.5,He:top+.16,gw:1.36,gl:1.02,Hg:top+.76,Hr:top+1.74,raise:.3,w,d,top});
 // Bell-shaped porch roof above the entrance.
 const pw=1.4,za=d+.2,zb=d+1.22,cl=x=>top+.02+.48*Math.exp(-Math.pow(x/.5,2))+.13*Math.pow(Math.abs(x)/pw,3);
 B.sheet((s,t)=>{const x=(s*2-1)*pw,z=lerp(za,zb,t);return[x,cl(x)+.2+(1-t)*.22+.03*Math.pow(Math.abs(Math.sin(s*9*3.1416)),.5),z]},44,6,[0,512,384,200],1.05,.3);
 B.sheet((s,t)=>{const x=(s*2-1)*pw;return[x,cl(x)+.21-t*.09,zb]},44,1,[0,860,512,32],.95,.05);
 B.sheet((s,t)=>{const x=(s*2-1)*(pw-.04);return[x,cl(x)+.12-t*.16,zb-.03]},44,1,PLANKS,1.02,.05);
 B.sheet((s,t)=>{const x=(s*2-1)*(pw-.04),z=lerp(za,zb-.03,t);return[x,cl(x)-.04,z]},24,2,DARK,.8,.02);
 for(let i=0;i<9;i++){const x=(i-4)/4.5*pw;B.ball([x,cl(x)+.19,zb+.01],.06,.06,[40,540,20,40],1)}
 for(const s of [-1,1]){B.roll([[s*pw,cl(pw)+.24,zb],[s*pw,cl(pw)+.46,za]],()=>.075,[40,540,400,24],1,8);
  box(B,s*.86-.075,f,zb-.2,s*.86+.075,top-.02,zb-.05,POST,1.05);box(B,s*.86-.12,f,zb-.245,s*.86+.12,f+.1,zb-.005,STONE)}
 B.roll([[0,cl(0)+.3,zb-.02],[0,cl(0)+.5,za]],()=>.09,[40,540,400,24],1.05,8);B.ball([0,cl(0)+.32,zb+.02],.13,.14,[40,540,20,60],1.15);
 box(B,-1.02,top-.2,zb-.18,1.02,top-.07,zb-.07,POST,1.1);
 for(let i=0;i<3;i++){const x=-.63+i*.43,u=CURTAIN[0]+i*CURTAIN[2]/3;B.quad([x,top-.2,zb-.06],[x+.4,top-.2,zb-.06],[x+.4,top-.76,zb-.05],[x,top-.76,zb-.05],[u,CURTAIN[1],CURTAIN[2]/3,CURTAIN[3]],1.02)}
 for(const s of [-1,1])lantern(B,s*(w+.55),top-.32,d+.55);
 lantern(B,w+.14,top-.5,d+.14);
 return B;}
function house(THREE){const B=new Builder(THREE),w=2.05,d=1.55,f=.38,top=2.04;
 walls(B,w,d,.13,top,f);
 for(let i=0;i<10;i++){const x=-w+(2*w)*i/10;for(const z of [-d,d])box(B,x+.01,0,z-.09,x+2*w/10-.01,.15,z+.09,STONE,.9+.2*(i%2))}
 for(let i=0;i<7;i++){const z=-d+(2*d)*i/7;for(const x of [-w,w])box(B,x-.09,0,z+.01,x+.09,.15,z+2*d/7-.01,STONE,.9+.2*(i%2))}
 deck(B,-w-.12,w+.12,d,d+.78,f,'x');
 for(const x of [-w,-.7,.7,w])post(B,x,d+.68,f-.1);
 steps(B,-.35,d+.78,0,1,.85,f,3,false);
 for(const s of [-1,1]){box(B,s*(w-.02)-.07,f,d+.62,s*(w-.02)+.07,top,d+.76);lantern(B,s*(w+.12),top-.36,d+.82)}
 box(B,-w-.1,top-.14,d+.63,w+.1,top-.03,d+.75,POST,1.05);
 box(B,-1.19,top-.36,d+.05,.45,top-.31,d+.11,DARK,1.1);
 [[114,-1.13],[180,-.6],[244,-.09]].forEach(([u,x])=>B.quad([x,top-.36,d+.07],[x+.48,top-.36,d+.07],[x+.48,top-.86,d+.14],[x,top-.86,d+.14],[u,14,62,88],1.22));
 roof(B,{a:w+.45,bf:d+.8,bd:d+.4,He:top+.2,gw:1.5,gl:1.05,Hg:top+.74,Hr:top+1.72,raise:.3,w,d,top});
 for(const s of [-1,1]){const X=s*w;B.quad([X+s*.02,top-.42,-.55*s],[X+s*.02,top-.42,.55*s],[X+s*.36,top-.62,.55*s],[X+s*.36,top-.62,-.55*s],DARK,1.5);
  for(const z of [-.45,.45])box(B,Math.min(X,X+s*.3),top-.66,z-.025,Math.max(X,X+s*.3),top-.61,z+.025)}
 box(B,w+.14,0,-.25,w+.52,.11,.4,STONE,1.1);
 // Wood shed against the left side.
 const x0=-w-.04,x1=-w-.72,z0=-d+.02,z1=-.3;
 B.sheet((s,t)=>[lerp(x0,x1-.12,t),lerp(1.22,.95,t)+.025*Math.pow(Math.abs(Math.sin(s*6*3.1416)),.5),lerp(z0-.08,z1+.08,s)],24,3,[0,512,256,150],1,.3);
 for(const z of [z0,z1])box(B,x1-.04,0,z-.04,x1+.04,.97,z+.04);
 box(B,x1-.14,.9,z0-.09,x1-.1,.97,z1+.09,DARK,1.3);
 for(let j=0;j<4;j++)for(let i=0;i<6-(j>2);i++){const z=z0+.11+i*.18+(j%2)*.08,y=.09+j*.145,X=x1+.04;
  B.sheet((s,t)=>{const a=s*6.2832;return[lerp(x0,X,t),y+.085*Math.sin(a),z+.085*Math.cos(a)]},8,1,POST,1.15,.3);
  for(let q=0;q<8;q++){const a=q/8*6.2832,b=(q+1)/8*6.2832,P=c=>[X,y+.085*Math.sin(c),z+.085*Math.cos(c)],U=c=>[544+30*Math.cos(c),928-30*Math.sin(c)];B.tri([X,y,z],P(a),P(b),[544,928],U(a),U(b),1.05,.05)}}
 box(B,x1+.02,0,z1+.14,x0-.12,.34,z1+.52,PLANKS,1);box(B,x1-.01,.34,z1+.11,x0-.09,.4,z1+.55,DARK,1.5);
 return B;}
// drawn: width of the drawing, in model units. front, side, back: how far each
// drawing shows the building turned.
const HOUSES={
 temple:{build:temple,picture:'temple',drawn:6.3,front:-.6,side:-2.17,back:Math.PI-.6},
 house:{build:house,picture:'maison',drawn:6.6,front:-.6,side:.6,back:Math.PI-.6}
};
export const EXPLORATION_JAPAN_HOUSES_3D_V1=Object.freeze(Object.keys(HOUSES));
export function explorationJapanHouse3DV1(assetId){
 const [,name,view]=/(?:^|\.)building\.japan\.([a-z]+)_2p5d\.(front|side|back)\.01$/.exec(String(assetId??''))??[];
 return Object.hasOwn(HOUSES,name??'')?{name,turn:HOUSES[name][view],drawn:HOUSES[name].drawn}:null;
}
export const explorationJapanHousePictures3DV1=name=>['buildings/japon_'+HOUSES[name].picture];
export function buildExplorationJapanHouse3DV1(name,[picture],_filled,THREE){
 const {position,uv,tone}=HOUSES[name].build(THREE);return [{picture,position,uv,tone}];
}
