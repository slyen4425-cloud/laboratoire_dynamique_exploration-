// The trees of the Japanese village, validated by the author on 2026-12-24:
// wisterias and red maple built like the snowy trees but without snow, a fir in
// painted skirts, and a clump of bamboo.
// Pixels of the 512 px drawing; drawn: height of the picture of the catalogue.
import {buildExplorationModelledTree3DV1} from './exploration-3d-snow-trees-v1.js';
import {explorationSkirts3DV1} from './exploration-3d-snow-conifers-v1.js';
const S=94,TURN=Math.PI*2,RIM=[.0423,.0176,.0116];
const WISTERIA={bark:'wisteria',sheet:924,shade:[.74,.68,.82],rim:RIM,bunches:true},MAPLE={bark:'maple',shade:[.7,.5,.54],rim:RIM};
const FIR_TIERS=[[101,49],[146,86],[194,112],[244,134],[296,154],[347,144]];
const TREES={
 wisteria_wide_01:{...WISTERIA,origin:[253,442],drawn:391,crown:[253,407],
  limbs:[[[[253,442,0],[265,384,0],[234,349,0.05],[261,307,0],[257,253,0],[250,192,0]],38,10,0.9],[[[261,307,0],[215,284,0.2],[161,269,0.3],[108,261,0.3]],17,4,0.7],[[[260,284,0],[307,261,-0.1],[361,246,-0.1],[415,253,0]],17,4,0.7],[[[257,253,0],[215,215,-0.5],[169,184,-0.8]],13,4,0.7],[[[257,261,0],[292,207,-0.4],[338,177,-0.6]],13,4,0.7],[[[257,276,0],[253,253,0.6],[230,223,1]],12,4,0.7],[[[253,230,0],[284,200,0.6],[307,177,0.9]],10,3,0.7]],
  roots:[[184,445,0.3],[323,445,0.35],[230,430,0.8],[292,430,-0.7],[207,430,-0.6]],
  pads:[[253,114,0,57],[165,145,0.2,53],[346,141,0,53],[104,210,0.3,50],[407,214,0,48],[188,192,0.7,44],[319,188,0.7,44],[253,142,0.9,42],[192,118,-0.8,50],[323,118,-0.8,50],[253,203,-0.9,53],[123,172,-0.4,44],[384,164,-0.4,44],[253,86,0,44]]},
 wisteria_tall_01:{...WISTERIA,origin:[248,438],drawn:358,crown:[248,403],
  limbs:[[[[248,438,0],[237,384,0],[271,346,0],[256,284,0],[244,230,0],[244,177,0]],34,9,1],[[[260,307,0],[302,296,0.1],[329,253,0.2],[379,230,0.2]],16,4,0.7],[[[252,276,0],[195,253,0.2],[141,246,0.3],[95,261,0.3]],15,4,0.7],[[[244,230,0],[202,184,-0.4],[164,154,-0.6]],12,4,0.7],[[[247,238,0],[294,177,-0.4],[340,154,-0.6]],12,4,0.7],[[[252,261,0],[264,230,0.6],[294,200,1]],11,3,0.7]],
  roots:[[179,445,0.3],[317,442,0.3],[225,430,0.8],[287,430,-0.7]],
  pads:[[256,114,0,57],[179,134,0.2,50],[333,145,0,50],[102,210,0.2,50],[410,218,0,48],[175,188,0.7,42],[325,204,0.6,42],[256,146,0.9,42],[210,111,-0.8,44],[310,111,-0.8,44],[256,203,-0.9,50],[125,157,-0.4,41],[387,172,-0.4,41],[210,83,0,44]]},
 wisteria_twin_01:{...WISTERIA,origin:[257,442],drawn:391,crown:[257,411],
  limbs:[[[[239,442,0],[255,376,0],[243,330,0],[205,300,0],[193,230,0],[186,184,0]],25,8,0.9],[[[278,442,0],[257,384,0.05],[274,330,0.1],[297,300,0.1],[316,230,0],[320,177,0]],25,8,-0.9],[[[205,300,0],[151,269,0.2],[97,269,0.3]],13,4,0.7],[[[297,300,0],[351,261,0.1],[412,261,0.2]],13,4,0.7],[[[197,238,0],[166,184,-0.5],[128,154,-0.6]],11,4,0.7],[[[312,238,0],[351,184,-0.5],[389,161,-0.6]],11,4,0.7],[[[247,338,0],[251,276,0.6],[255,230,1]],10,3,0.7]],
  roots:[[189,445,0.3],[328,445,0.3],[243,430,0.8],[274,430,-0.7]],
  pads:[[255,107,0,60],[170,130,0.2,50],[343,130,0,50],[105,203,0.3,48],[408,199,0,48],[186,181,0.7,42],[328,181,0.6,42],[255,142,0.9,44],[197,95,-0.8,44],[316,95,-0.8,44],[255,195,-0.9,53],[120,157,-0.4,38],[397,157,-0.4,38],[197,67,0,44]]},
 wisteria_old_01:{...WISTERIA,origin:[253,421],drawn:385,crown:[253,394],
  limbs:[[[[253,421,0],[246,348,0],[300,302,0],[230,248,0],[276,195,0],[257,141,0]],40,9,1.1],[[[242,260,0],[184,241,0.2],[131,237,0.3],[84,248,0.3]],16,4,0.7],[[[284,314,0],[338,287,0],[384,264,0.1],[422,271,0.2]],16,4,0.7],[[[269,206,0],[207,172,-0.4],[161,148,-0.6]],13,4,0.7],[[[269,202,0],[330,164,-0.4],[369,141,-0.6]],13,4,0.7],[[[265,225,0],[269,195,0.6],[300,172,1]],11,3,0.7]],
  roots:[[154,429,0.3],[349,425,0.35],[223,417,0.9],[300,413,-0.8],[184,410,-0.6]],
  pads:[[253,113,0,57],[169,136,0.2,53],[338,132,0,53],[92,205,0.3,50],[415,213,0,48],[180,183,0.7,42],[330,179,0.6,42],[261,137,0.9,42],[200,105,-0.8,44],[315,105,-0.8,44],[253,198,-0.9,50],[123,159,-0.4,41],[384,159,-0.4,41],[200,77,0,44]]},
 maple_red_01:{...MAPLE,origin:[256,440],drawn:427,crown:[256,413],
  limbs:[[[[256,440,0],[258,371,0],[252,317,0],[256,256,0],[258,179,0],[256,125,0]],34,9,0.6],[[[254,325,0],[202,294,0.1],[141,256,0.2],[95,248,0.3]],17,4,0.7],[[[256,317,0],[310,287,0.1],[364,264,0.1],[417,256,0]],17,4,0.7],[[[256,264,0],[195,210,-0.4],[148,164,-0.6]],13,4,0.7],[[[256,264,0],[325,195,-0.4],[371,156,-0.6]],13,4,0.7],[[[256,279,0],[248,233,0.6],[225,179,1]],12,3,0.7]],
  roots:[[164,444,0.3],[352,444,0.3],[225,433,0.9],[294,429,-0.8],[202,429,-0.6]],
  pads:[[256,110,0,59],[175,141,0.2,52],[340,141,0,52],[102,225,0.3,49],[413,221,0,49],[168,237,0.7,46],[348,237,0.6,46],[256,195,0.9,49],[202,102,-0.8,44],[317,102,-0.8,44],[256,225,-0.9,52],[118,172,-0.4,41],[398,164,-0.4,41]]},
 fir_green_01:{bark:'fir',rim:[.0273,.0110,.0070],origin:[255,478],drawn:446,crown:[255,440],rootWidth:.17,
  limbs:[[[[255,478,0],[257,390,0],[254,280,0],[256,160,0],[255,60,0]],27,3,.4],
   ...[[150,24,0],[205,62,1.9],[262,88,3.8]].map(([y,w,a])=>{const x=Math.sin(a)*w,z=Math.cos(a)*w/S;return [[[255,y,0],[255+x*.5,y+4,z*.5],[255+x,y+18,z]],7,2,.3];})],
  roots:[[178,474,.3],[336,472,.3],[232,478,.75],[292,476,-.7],[205,470,-.55]],pads:[],
  skirts:{origin:[255,478],axis:255,top:28,low:347,tiers:FIR_TIERS,long:1.3,snowless:true}},
 // [top x, y, foot x, y, depth, radius] of the canes, then of the cut ones.
 bamboo_01:{origin:[253,461],drawn:429,
  canes:[[131,157,192,453,.3,.085],[207,96,240,461,-.1,.095],[257,137,258,461,.35,.095],[296,91,274,453,-.45,.085],[324,182,290,461,.55,.095],[374,132,323,430,-.3,.08],[380,188,332,445,.1,.08],[211,184,224,453,.7,.095],[165,146,215,430,-.65,.07],[246,84,247,432,-.85,.07],[338,115,303,430,-.8,.07]],
  stumps:[[207,396,215,453,.9,.12],[273,442,273,478,1,.12],[315,403,309,459,.8,.12]]}
};
export const EXPLORATION_JAPAN_TREES_3D_V1=Object.freeze(Object.fromEntries(Object.entries(TREES).map(([name,tree])=>['japan.'+name,Object.freeze(tree)])));
export function explorationJapanTreePictures3DV1(key){
 const {bark,skirts}=EXPLORATION_JAPAN_TREES_3D_V1[key],name='japon_'+key.slice(6,-3);
 if(!bark)return ['japon_bamboo_feuilles'];
 return [skirts?'japon_fir_etages':name+'_f',`japon_${bark}_ecorce`,`japon_${bark}_ecorce_h`];
}
const seeded=seed=>{let n=seed;return()=>(n=(n*16807)%2147483647)/2147483647;};
const part=()=>({position:[],uv:[],tone:[]});
// Bunches hang all around each pad, more of them on the lower ones; rosettes of
// green leaves sit on top.
function bunches({pads,origin,sheet,shade}){
 const cards=[],random=seeded(31),ys=pads.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys);
 pads.forEach(([px,py,z,r],j)=>{
  const x=(px-origin[0])/S,y=(origin[1]-py)/S,R=r/S,low=(py-y0)/(y1-y0),count=Math.round(2+low*4);
  for(let i=0;i<count;i++){
   const a=i/count*TURN+random(),d=R*(.55+random()*.5),h=R*(1+random()*.95)*(.72+.34*low);
   const cell=(random()*6)|0,mirror=random()<.5,s=Math.round(Math.min(1,.45+.55*Math.max(0,Math.sin(a+.6)*.5+.5))*5)/5;
   const top=Math.max(y-R*(.12+random()*.3),h+.55);
   cards.push({x:x+Math.cos(a)*d,y:top-h/2,z:z+Math.sin(a)*d,size:[h*.46,h],turn:0,sway:[h*.04,random()*TURN],
    cell:[(cell+(mirror?1:0))/8,0,mirror?-.125:.125,256/sheet],color:shade.map(c=>c+(1-c)*s)});
  }
  if(j%3!==2)for(const [a,up,k] of [[j*2.4,.34,1],[j*2.4+3.14,.62,.8]])
   cards.push({x:x+Math.cos(a)*R*.9,y:y+R*up,z:z+Math.abs(Math.sin(a))*R*(k<1?-1.05:1.15),size:[R*1.25*k,R*.78*k],turn:0,sway:[.02,a],
    cell:[(j+(k<1?1:0))%2?.75:0,1-180/sheet,.25,180/sheet],color:[1,1,1]});
 });
 return cards;
}
// Canes are painted in their vertices: light band on the left, dark and pale
// ring at each node. Leaves are fixed crossed planes from the drawing.
const linear=hex=>[16,8,0].map(shift=>{const c=(hex>>shift&255)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
const SKIN=[[0,0x3d5a1c],[.22,0x8cae38],[.34,0xb4cc58],[.55,0x789a2e],[.8,0x557723],[1,0x3d5a1c]].map(([at,hex])=>[at,linear(hex)]);
const skinAt=u=>{const i=Math.max(1,SKIN.findIndex(([at])=>at>=u)),[a,from]=SKIN[i-1],[b,to]=SKIN[i];return from.map((c,k)=>c+(to[k]-c)*(u-a)/(b-a));};
function bamboo(THREE,{origin,canes,stumps}){
 const stems=part(),rim=part(),leaves=part(),random=seeded(12),sides=12,V=(x,y,z)=>new THREE.Vector3(x,y,z),dummy=new THREE.Object3D();
 const DARK=linear(0x2f4616),PALE=linear(0xd3dc86),EDGE=linear(0x26340f),CUT=linear(0xd9c987),HOLLOW=linear(0x6f5a2a);
 const put=(to,p,uv,tone)=>{to.position.push(p.x,p.y,p.z);to.uv.push(...uv);to.tone.push(...tone);};
 const leaf=(p,size,shaded)=>{
  const cell=(random()*8)|0,a=random()*TURN;
  for(const turn of [0,TURN/4]){
   dummy.position.copy(p);dummy.scale.setScalar(size);dummy.rotation.set((random()-.5)*.7,a+turn,(random()-.5)*.6);dummy.updateMatrix();
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])put(leaves,V(u-.5,v-.5,0).applyMatrix4(dummy.matrix),[(cell+.01+u*.98)/8,v],shaded?[.66,.76,.66]:[1,1,1]);
  }
 };
 const cane=([tx,ty,fx,fy,z,r],spread)=>{
  const foot=V((fx-origin[0])/S,0,z*.6*spread),end=V((tx-origin[0])/S,(origin[1]-ty)/S,z*spread),along=end.clone().sub(foot);
  const count=Math.max(1,Math.round(along.length()/.55)),turn=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),along.clone().normalize());
  const at=(t,k,radius)=>V(Math.sin(k/sides*TURN)*radius,0,Math.cos(k/sides*TURN)*radius).applyQuaternion(turn).add(foot).addScaledVector(along,t);
  for(let i=0;i<count;i++){
   const w=r*(1-.3*i/count);
   for(const [from,to,ring,wide] of [[0,.92,null,1],[.92,.96,PALE,1.03],[.96,1,DARK,1.1]])for(let k=0;k<sides;k++)
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     // The light band faces the camera from the left.
     const t=(i+(v?to:from))/count,lit=skinAt((((k+u)/sides+.62)%1));
     put(stems,at(t,k+u,w*wide),[0,0],ring?ring.map((c,j)=>c*(.6+lit[j])):lit);
     if(!ring)put(rim,at((i+v)/count,k+u,w*1.16),[0,0],EDGE);
    }
  }
  const last=r*(1-.3*(count-1)/count);
  for(const [radius,tone,up] of [[last,CUT,.004],[last*.62,HOLLOW,.009]])for(let k=0;k<sides;k++)
   for(const p of [V(0,0,0).add(end),at(1,k,radius),at(1,k+1,radius)])put(stems,p.add(V(0,up,0)),[0,0],tone);
  return [foot,along];
 };
 for(const line of canes){
  const [foot,along]=cane(line,1.2);
  for(let i=0;i<5;i++){
   const p=foot.clone().addScaledVector(along,Math.min(1.07,.58+i*.11+random()*.04)),a=i*2.4+random(),e=.18+random()*.3;
   p.x+=Math.cos(a)*e;p.z+=Math.sin(a)*e;leaf(p,.7+random()*.34,i===1);
  }
 }
 for(const line of stumps)cane(line,1);
 for(let i=0;i<16;i++){const a=random()*TURN,d=.45+random()*.75;leaf(V(Math.cos(a)*d,.22+random()*.3,Math.sin(a)*d*.8),.45+random()*.3,i%2);}
 return {stems,rim,leaves};
}
export function buildExplorationJapanTree3DV1(THREE,key,relief){
 const model=EXPLORATION_JAPAN_TREES_3D_V1[key];
 if(model.canes)return bamboo(THREE,model);
 const tree=buildExplorationModelledTree3DV1(THREE,model,relief);
 if(model.bunches)tree.cards.push(...bunches(model));
 return model.skirts?{...tree,leaves:explorationSkirts3DV1(model.skirts,5)}:tree;
}
