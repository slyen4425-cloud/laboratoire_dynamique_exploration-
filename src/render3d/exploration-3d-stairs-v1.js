// The ten 2.5D stairs in 3D: the steps are cut from the front drawing, the two
// sides from the side drawing. Shapes by the author's 3D workshop, 2026-12-23.
// They stand on the slope the hero climbs: walking stays that of Exploration.
import {Forme,rect,mix} from './exploration-3d-props-v1.js';
import {R,barre,boite,pointe,rondin,anneau} from './exploration-3d-bridges-v1.js';
const STEPS=8;
function escalier(F,e,G){
  const n=STEPS,h=.27,p=.46,W=2.4,w=W/2,z0=n*p/2;
  for(let i=0;i<n;i++){const zf=z0-i*p,za=zf-p,y0=i*h,y1=y0+h,[x0,x1,t0,t1,r1]=e.marches[i%e.marches.length],gi=rect(x0,t0,x1,t1),co=rect(x0,t1,x1,r1);
    F.nappe(10,2,(u,v)=>[(u-.5)*W,y1,mix(za,zf,v)],gi,1.05,[0,-9,0]);
    F.nappe(10,2,(u,v)=>[(u-.5)*W,mix(y1,y0,v),zf],co,.95,[0,y0,za])}
  barre(G,-w,w,-z0-.03,-z0,0,n*h,0,n*h,R(e.flanc),.85,.9);
  /* les flancs : le mur de profil dessiné, du poteau du haut au poteau du bas */
  const yr=z=>(z0-z)/p*h+.42,[TL,TR,BR,BL]=e.q,N=16;
  const px=(u,v)=>[0,1].map(i=>mix(mix(TL[i],TR[i],u),mix(BL[i],BR[i],u),v));
  for(const sx of [-1,1]){const xi=sx*(w-.01),xo=sx*(w+.34),x=sx*(w+.17);
    for(const [xf,t,in0] of [[xo,1.06,sx*(w-1)],[xi,.88,sx*(w+1)]])
      G.nappe(N,3,(u,v)=>{const z=mix(-z0,z0,u);return[xf,mix(yr(z),0,v),z]},px,t,[in0,n*h/2,0]);
    G.nappe(N,1,(u,v)=>{const z=mix(-z0,z0,u);return[mix(xi,xo,v),yr(z),z]},(u,v)=>px(u,.02+v*.09),1.14,[0,-9,0]);
    /* les poteaux, eux aussi pris sur le dessin de profil */
    for(const [z,y] of [[z0+.06,0],[-z0-.06,n*h]]){const top=y+1.05;
      if(e.rond){rondin(F,x,z,0,top,.27,R(e.fut),R(e.tete));for(const d of [.2,.3])anneau(F,x,z,top-d,.29,.05,R(e.corde))}
      else{const [x0,y0,x1,y1]=e.pb,cap=(x1-x0)*.55,haut=y0+cap,bas=y0+(y1-y0)*.55;
        boite(G,x,z,0,top,.56,.56,rect(x0+4,haut,x1-4,bas),1,3);
        boite(G,x,z,top,top+.14,.66,.66,rect(x0+2,y0+cap*.55,x1-2,haut),1.04,3);
        pointe(G,x,z,top+.14,.62,.28,rect(x0+(x1-x0)*.3,y0+cap*.35,x1-(x1-x0)*.3,y0+cap*.7))}}
    if(e.rond)rondin(F,x,0,0,yr(0)+.35,.2,R(e.fut),R(e.tete));
  }
}
const ESCALIERS={
  stone_rustic:{marches:[[106,286,308,328,356],[110,282,268,284,308]],q:[[108,102],[284,246],[284,332],[108,288]],pb:[69,46,110,284],flanc:[130,240,210,290]},
  stone_cobble_town:{marches:[[108,286,310,330,356],[110,282,270,286,308]],q:[[94,86],[250,228],[250,342],[94,294]],pb:[59,32,97,286],flanc:[110,230,190,290]},
  stone_fortress_dark:{marches:[[110,282,308,328,356],[112,280,268,284,308]],q:[[112,102],[284,248],[284,334],[112,294]],pb:[71,48,112,286],flanc:[130,240,210,290]},
  stone_ruins_moss:{marches:[[110,282,308,328,356],[112,280,268,284,308]],q:[[118,100],[282,244],[282,332],[118,288]],pb:[81,46,120,284],flanc:[140,240,220,290]},
  stone_cliff_moss:{marches:[[150,260,324,340,361],[152,258,290,304,322]],q:[[120,80],[266,210],[264,334],[120,290]],pb:[88,51,128,286],flanc:[140,220,220,290]},
  stone_temple:{marches:[[114,274,314,332,358],[116,272,276,292,312]],q:[[112,100],[284,248],[284,332],[112,284]],pb:[74,46,113,282],flanc:[130,230,210,280]},
  marble_palace:{marches:[[112,278,310,332,353],[114,276,282,296,310]],q:[[88,94],[294,260],[293,354],[88,300]],pb:[45,16,89,260],flanc:[120,250,200,290]},
  timber_stone_village:{marches:[[110,282,320,334,358],[112,280,276,288,308]],q:[[98,78],[294,242],[294,336],[98,290]],pb:[63,32,103,284],flanc:[120,230,200,290]},
  wood_rustic:{marches:[[110,278,316,330,356],[112,276,272,286,308]],q:[[94,78],[298,242],[298,344],[94,292]],pb:[56,15,93,286],flanc:[100,240,180,280]},
  earth_log_path:{rond:1,marches:[[112,288,300,336,355],[112,286,250,268,297]],fut:[68,270,102,345],tete:[68,228,104,246],corde:[66,256,104,272],q:[[416,194],[91,316],[91,372],[459,372]],pb:[420,135,460,235],flanc:[240,320,340,370]},
};
export function explorationStairs3DV1(assetId){
 const name=/(?:^|\.)stairs\.([a-z_]+)_2p5d\.[a-z_]+\.01$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(ESCALIERS,name??'')?name:null;
}
export const explorationStairsPictures3DV1=name=>['front',ESCALIERS[name].rond?'side_alt':'side'].map(view=>`stairs/stairs_${name}_2p5d_${view}_01`);
// Model size: eight steps climbing towards -z, foot at +length/2.
export const EXPLORATION_STAIRS_SIZE_3D_V1=Object.freeze({length:STEPS*.46,width:2.4,rise:STEPS*.27});
export function buildExplorationStairs3DV1(name,[front,side],filled){
 const top=filled(front),flank=filled(side),F=new Forme(top),G=new Forme(flank);escalier(F,ESCALIERS[name],G);
 return [[F,top],[G,flank]].map(([f,picture])=>({picture,position:f.p,uv:f.u,tone:f.c}));
}
