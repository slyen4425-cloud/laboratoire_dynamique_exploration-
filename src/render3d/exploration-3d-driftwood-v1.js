// Driftwood and roots, validated by the author on 2026-12-25 (lot 19 of the 3D
// workshop): every branch follows the drawing, as a knotted tube with bark, moss
// on top and pale broken ends. Leaves and flowers stand on crossed planes.
// Limbs: [x, y, z, radius]. Plants: [cell, x, y, z, width, height]. Caps are
// mushrooms: [x, y, z, radius]. 02 is hollow, 03 is a stump: see below.
const WOODS={
 '01':{width:764,colour:[150,115,79],broken:true,
  limbs:[[[-1.54,.08,-.94,.146],[-1.26,.08,-.77,.22],[-.91,.1,-.43,.268],[-.51,.1,-.11,.281],[-.06,.1,.06,.275],[.34,.1,.15,.281],[.79,.15,.35,.293],[1.14,.16,.55,.281]],[[-.91,.07,-.43,.122],[-1.21,.1,-.39,.091],[-1.51,.02,-.32,.061],[-1.81,.02,-.31,.037]],[[-.91,.16,-.47,.11],[-1.16,.55,-.26,.079],[-1.31,.87,-.1,.055],[-1.45,1.05,-.1,.037]],[[-1.24,.11,-.77,.079],[-1.46,.49,-.37,.049],[-1.66,.96,.05,.03]],[[-1.06,.04,-.38,.11],[-1.16,.03,-.05,.079],[-1.26,.03,.21,.055]],[[-.41,.36,-.09,.091],[-.35,.53,-.15,.073],[-.16,.6,-.2,.049],[.09,.74,-.2,.03]],[[.24,.44,.12,.055],[.29,.43,-.15,.043],[.44,.61,-.15,.024]],[[.69,.43,.28,.171],[.89,.48,.08,.11],[1.14,.5,-.15,.043]],[[.79,.3,.35,.183],[1.19,.08,.02,.11],[1.72,.02,-.45,.043]],[[1.09,.14,.52,.183],[1.44,.04,.5,.104],[1.84,.02,.47,.037]],[[1.04,.08,.52,.146],[1.24,.03,.66,.079],[1.54,.01,.74,.024]],[[.59,.29,.25,.134],[.86,.44,.07,.085],[1.27,.47,-.15,.037]],[[-.41,.03,.45,.085],[-.21,.04,.37,.11],[.09,.04,.29,.122]]],
  plants:[[0,-.98,.55,-.34,.58,.5],[1,-.94,0,.19,.45,.4],[1,-1.46,0,-.04,.45,.4],[2,-.94,.27,-.17,.28,.52],[3,-1.31,0,.3,.65,.19],[4,-1.41,.06,.17,.2,.26],[5,.61,.06,.54,.3,.25]],caps:[[-.07,.22,.26,.105],[-.18,.16,.29,.095],[.04,.16,.33,.105],[-.04,.12,.38,.095],[.09,.07,.39,.09]]},
 '02':{width:631,colour:[212,170,117],bark:[1.5,1.56,1.5],moss:[.64,.69,1],limbs:[],hollow:{from:[-.9025,.4085,.825,.43],to:[1.1475,.2945,-.375,.31]},
  plants:[[25,.07,.74,.2,.55,.6],[25,.28,.65,.3,.55,.6],[25,.32,.47,.48,.55,.6],[33,.7,0,.27,.48,.29],[29,1.12,0,.26,.53,.37],[29,1.35,0,.35,.53,.37],[27,1.05,0,.12,.3,.43],[35,-1.28,0,.3,.42,.27],[36,-.08,.21,.74,.18,.2]],caps:[[-.98,.16,.62,.07],[-.91,.17,.57,.07],[-.83,.15,.6,.06],[-1.04,.13,.66,.05]]},
 '03':{width:679,colour:[163,125,84],moss:[.64,.69,1],stump:{x:-.1075,z:-.0886,high:.6543,top:.531,foot:.5824},
  limbs:[[[-.2,.15,.08,.235],[-.55,.09,.22,.157],[-.9,.09,.36,.101],[-1.25,.06,.49,.05],[-1.57,.01,.62,.022]],[[-.15,.08,.2,.19],[-.45,.05,.38,.123],[-.9,.02,.66,.062],[-1.27,.01,.8,.022]],[[-.05,.07,.28,.179],[-.4,.05,.7,.129],[-.7,.03,1.02,.084],[-.97,.02,1.14,.039]],[[.03,.19,.28,.224],[.05,.09,.49,.168],[.25,.11,.73,.123],[.23,.02,1.01,.062],[.45,.01,1.24,.022]],[[.25,.14,.73,.078],[-.05,.02,1,.045],[-.3,.01,1.19,.022]],[[.2,.14,.64,.101],[.5,.14,.86,.073],[.75,.02,1.09,.028]],[[.2,.37,.28,.235],[.5,.2,.43,.134],[.9,.08,.6,.078],[1.45,.01,.82,.022]],[[.4,.52,.32,.19],[.8,.23,.39,.112],[1.2,.21,.44,.073],[1.63,.01,.51,.022]],[[-.35,.26,.12,.123],[-.7,.24,.26,.067],[-1.05,.22,.41,.034]],[[.9,.11,.6,.05],[1.15,.02,.7,.034],[1.3,.01,.82,.017]]],
  plants:[[26,-.57,.6,.14,.35,.6],[26,-.5,.37,.15,.35,.6],[26,-.36,.28,.29,.35,.6],[26,-.22,.22,.41,.35,.6],[30,-.78,.07,.66,.28,.35],[31,.7,.58,.35,.25,.35],[28,-.92,.42,.33,.4,.4],[34,.95,.32,.41,.38,.29],[32,.59,.2,.89,.33,.35]],caps:[[.32,.58,.32,.1],[.41,.58,.47,.12]]},
 '04':{width:764,colour:[162,119,81],
  limbs:[[[-1.79,.01,.72,.017],[-1.41,.24,.71,.052],[-1.08,.38,.69,.099],[-.76,.61,.67,.139],[-.41,.78,.66,.128],[-.11,.85,.64,.122],[.19,1.01,.63,.133],[.44,1.17,.62,.145],[.64,1.05,.61,.139],[.79,.74,.6,.128],[1.09,.43,.58,.099],[1.39,.2,.56,.052],[1.79,.01,.55,.017]],[[-1.56,.3,.71,.017],[-1.21,.45,.7,.052],[-.91,.86,.68,.087],[-.69,1.12,.67,.093],[-.41,1.12,.66,.087],[-.16,.96,.65,.081],[.09,.89,.64,.07]],[[-1.16,.01,.99,.017],[-.76,.25,.94,.064],[-.51,.47,.91,.128],[-.31,.75,.88,.174],[-.06,.79,.85,.168],[.24,.65,.82,.162],[.54,.44,.78,.116],[.89,.23,.74,.052],[1.29,.01,.7,.017]],[[-1.81,.01,.81,.017],[-1.41,.14,.77,.046],[-1.01,.41,.83,.075],[-.61,.48,.87,.099],[-.46,.34,.9,.087],[-.61,.09,.93,.046],[-1.01,.01,1.03,.017]],[[-.41,.52,.9,.128],[-.48,.3,.92,.093],[-.66,.16,.95,.058],[-.76,.01,.98,.017]],[[-.41,.41,.91,.087],[-.16,.19,.82,.058],[.19,.01,.7,.017]],[[-1.11,.56,.69,.058],[-1.46,.45,.7,.041],[-1.61,.3,.71,.017]],[[-.01,.89,.64,.075],[.24,.9,-.05,.064],[.42,1,-.05,.058],[.59,.81,-.02,.07],[.89,.48,.04,.075],[1.14,.44,.07,.064],[1.29,.16,.11,.046],[1.59,.01,.15,.017]],[[-.66,.85,.67,.07],[-.91,.62,-.15,.035],[-1.17,.58,-.15,.017]],[[-.71,.73,.67,.11],[-.91,.5,.73,.081],[-1.11,.21,.79,.046],[-1.36,.01,.86,.017]],[[.09,.66,.83,.093],[.29,.34,.8,.058],[.69,.19,.76,.046],[1.04,.01,.72,.017]],[[.89,.37,.58,.058],[1.34,.37,.55,.041],[1.84,.01,.5,.017]]],
  plants:[[6,-.14,1.07,.65,.48,.46],[6,.01,.96,.43,.48,.46],[7,-.92,.82,.76,.28,.58],[8,.4,.76,.81,.2,.52],[9,.69,.58,.77,.5,.32],[9,.82,.42,.58,.5,.32],[10,1.06,.31,.73,.25,.32],[11,.67,1.13,.74,.25,.35],[12,1.02,.52,.02,.35,.17]]},
 '05':{width:744,colour:[170,134,101],
  limbs:[[[-1.76,.06,.35,.097],[-1.41,.06,.4,.16],[-1.01,.25,.41,.148],[-.66,.49,.45,.125],[-.21,.45,.48,.154],[.14,.29,.51,.171],[.54,.12,.55,.16],[.94,.09,.58,.103],[1.27,.02,.61,.034]],[[-1.56,.11,.38,.114],[-1.01,.08,.3,.125],[-.56,.07,.23,.103],[-.21,.18,.18,.114],[.14,.27,.12,.097],[.49,.29,.07,.114],[.89,.55,0,.103],[1.24,.69,-.06,.085],[1.39,.96,-.1,.023]],[[-.36,.44,.47,.114],[-.56,.36,-.1,.085],[-.76,.64,-.12,.057],[-1.01,.75,-.12,.04],[-1.19,.61,-.12,.028]],[[-.76,.63,-.12,.046],[-.79,.82,-.13,.023]],[[-.61,.41,-.11,.046],[-.81,.36,-.11,.028]],[[-.96,.32,.42,.097],[-1.36,.16,-.11,.068],[-1.66,.02,-.5,.034]],[[-.06,.22,.5,.114],[-.46,.19,.59,.103],[-.86,.05,.68,.08],[-1.01,.02,.71,.04]],[[.14,.14,.52,.08],[-.21,.02,.58,.046]],[[.89,.12,.58,.103],[1.24,.19,.36,.091],[1.67,.02,.12,.04]],[[1.14,.64,-.04,.08],[1.44,.22,-.43,.051],[1.81,.01,-.88,.023]],[[1.19,.66,-.05,.046],[1.5,.72,-.1,.023]],[[.54,.14,.07,.074],[1.04,.41,.24,.051],[1.29,.32,.33,.023]]],
  plants:[[13,-.36,.61,.56,.36,.62],[14,.12,.4,.12,.45,.37],[15,.79,.3,.57,.38,.29],[16,-.31,.61,.56,.33,.17]]},
 '06':{width:692,colour:[154,119,82],
  limbs:[[[.55,1.51,0,.264],[.4,.99,-.28,.231],[.2,.45,-.58,.187],[.04,.1,-.79,.154]],[[.4,1.33,-.14,.165],[-.08,.87,.03,.132],[-.58,.81,.17,.099],[-.98,.67,.28,.083],[-1.18,.37,.37,.072],[-1.21,.04,.45,.061]],[[.47,1.27,-.14,.176],[.24,.87,.08,.154],[-.08,.54,.3,.132],[-.53,.39,.52,.11],[-.78,.22,.67,.072],[-.83,.04,.76,.055]],[[.52,1.21,-.14,.165],[.22,.79,.22,.121],[.17,.54,.39,.105],[.35,.36,.57,.094],[.37,.11,.74,.072],[.4,.04,.79,.061]],[[.55,1.27,-.14,.154],[.47,.74,.06,.11],[.77,.53,.19,.094],[1.22,.46,.36,.077],[1.42,.23,.47,.061],[1.54,.1,.54,.044],[1.62,.02,.58,.028]],[[.17,.59,.37,.077],[.62,.38,.51,.072],[.97,.27,.61,.055],[1.17,.02,.7,.039]],[[-.63,.37,.58,.072],[-.51,.19,.68,.05],[-.51,.03,.75,.044]],[[-.73,.38,.6,.061],[-.98,.19,.63,.044],[-1.08,.02,.65,.033]],[[-1.08,.47,.34,.061],[-1.43,.29,.38,.044],[-1.63,.02,.42,.028]],[[.47,.36,.47,.061],[.67,.22,.64,.044],[.62,.02,.78,.033]],[[1.22,.36,.39,.055],[1.2,.17,.55,.039],[1.07,.12,.66,.028]],[[-.48,.37,.5,.055],[-.3,.17,.56,.039],[-.3,.02,.6,.028]],[[-.08,.78,.03,.077],[-.28,.58,.28,.055],[-.43,.38,.51,.044],[-.46,.19,.68,.033]],[[.27,.79,.22,.066],[.02,.33,.35,.044],[-.03,.02,.43,.033]],[[.37,.79,.22,.061],[.55,.41,.38,.05],[.8,.3,.49,.039],[.82,.02,.6,.028]],[[-.98,.59,.29,.044],[-1.33,.31,.32,.033],[-1.38,.01,.33,.022]],[[1.07,.45,.3,.044],[1.02,.3,.48,.033],[.97,.16,.63,.022]]],
  plants:[[17,-.08,.98,.12,.53,.43],[17,.1,1.1,.07,.53,.43],[18,.74,1,-.04,.35,.46],[19,.24,.9,.27,.35,.37]]},
 '07':{width:753,colour:[160,122,81],
  limbs:[[[-1.76,.08,.64,.119],[-1.48,.22,.58,.13],[-1.13,.35,.51,.13],[-.78,.44,.44,.103],[-.43,.29,.37,.103],[-.13,.25,.32,.097],[.12,.03,.27,.081],[.39,.03,.22,.065],[.62,.2,.16,.054],[.87,.27,.11,.054],[1.22,.12,.04,.038],[1.57,.01,-.03,.022],[1.83,.01,-.08,.011]],[[-.63,.34,.41,.065],[-.38,.11,.51,.049],[-.13,.09,.59,.032],[.12,.01,.67,.011]],[[-.23,.26,.34,.065],[-.06,.26,-.1,.054],[.12,.23,-.46,.038],[.32,.11,-.77,.022],[.51,.01,-1.07,.011]],[[.32,.11,-.77,.016],[.64,.01,-.77,.008]],[[.02,.17,-.15,.032],[.32,.32,-.02,.022],[.67,.34,.14,.011]],[[.72,.25,.14,.032],[.84,.36,-.1,.027],[.87,.56,-.15,.016],[.94,.61,-.15,.011]],[[.85,.37,-.1,.022],[1.12,.47,-.15,.016],[1.34,.65,-.15,.008]],[[.97,.27,.09,.027],[1.17,.23,-.19,.022],[1.32,.01,-.39,.011]],[[1.22,.14,.04,.027],[1.42,.06,.27,.016],[1.47,.01,.36,.008]],[[1.57,.01,-.03,.016],[1.82,.01,.27,.008]],[[.32,.01,.24,.027],[.62,.01,.47,.011]],[[.59,.14,.16,.027],[.78,.01,.32,.011]],[[.22,.04,.25,.032],[.44,.26,.18,.016]],[[-1.13,.38,.51,.049],[-.91,.07,0,.022]]],
  plants:[[20,-.16,.31,-.05,.41,.43],[21,-.36,.33,.45,.33,.31],[22,-.74,.22,.43,.17,.14]]},
 '08':{width:610,colour:[179,137,98],flat:0.6,broken:true,
  limbs:[[[-1.43,.05,.46,.092],[-1.18,.06,.4,.199],[-.63,.07,-.03,.213],[-.13,.06,-.44,.199],[.2,.04,-.83,.114],[.34,.02,-.96,.05]],[[-1.1,.08,-.29,.156],[-.63,.11,-.1,.17],[-.07,.08,.12,.185],[.38,.06,.31,.185],[.72,.05,.43,.106]],[[-.85,.26,-.19,.085],[-.38,.2,-.02,.099],[-.03,.17,.12,.085]],[[-.03,.04,.32,.128],[.48,.05,.16,.156],[.88,.04,-.2,.142],[1.22,.03,-.52,.064]],[[.18,.14,.21,.071],[.4,.02,-.3,.05]],[[.38,.03,.31,.092],[.83,.03,.42,.057],[1.03,.01,.48,.021]],[[.95,.13,.45,.05],[1.18,.09,.38,.071],[1.45,.01,.29,.028]]],
  plants:[[23,-.33,0,.36,.53,.35],[24,.58,.11,.21,.41,.23]]}
};
// The cells of the shared picture of plants, 512 pixels wide and high.
const CELLS=[[234,0,117,87],[265,111,90,70],[133,0,55,90],[269,262,130,33],[78,262,40,45],[121,262,60,44],[354,0,95,80],[75,0,55,100],[191,0,40,90],[234,194,100,55],[337,194,50,55],[73,194,50,60],[402,262,70,30],[0,0,72,108],[358,111,90,65],[0,262,75,50],[0,315,65,30],[73,111,105,75],[0,111,70,80],[0,194,70,65],[181,111,81,75],[390,194,65,53],[68,315,33,24],[126,194,105,60],[184,262,82,40],[2,341,117,109],[121,341,74,109],[197,341,47,58],[246,341,62,55],[310,341,82,51],[394,341,43,47],[439,341,39,47],[2,452,51,47],[55,452,74,39],[131,452,58,39],[191,452,66,37],[259,452,27,27]];
const PIXEL=1/200,TURN=Math.PI*2,SUN=[-.449,.799,.4],linear=v=>((v/255+.055)/1.055)**2.4,RIM=[74,48,24].map(linear),PALE=[226,180,120].map(linear);
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],times=(a,k)=>a.map(v=>v*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>times(a,1/(Math.hypot(...a)||1)),blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const light=n=>.6+.52*Math.max(0,dot(n,SUN))+.08*n[1];
const part=()=>({position:[],uv:[],tone:[]});
const put=(to,p,uv,tone)=>{to.position.push(...p);to.uv.push(...uv);to.tone.push(...tone);};
function face(to,[a,b,c],colour,outside){
 let n=unit(cross(add(b,a,-1),add(c,a,-1)));if(dot(n,outside)<0)n=times(n,-1);
 for(const p of [a,b,c])put(to,p,[0,0],times(colour,light(n)));
}
export const EXPLORATION_DRIFTWOODS_3D_V1=Object.freeze(Object.keys(WOODS));
export function explorationDriftwood3DV1(assetId){
 const name=/(?:^|\.)03_bois_et_racines\.bois_(\d\d)$/.exec(String(assetId??''))?.[1];
 return Object.hasOwn(WOODS,name??'')?{name,turn:0,drawn:WOODS[name].width*PIXEL}:null;
}
export const explorationDriftwoodPictures3DV1=()=>['bois_ecorce','bois_mousse','bois_plantes'];
export function buildExplorationDriftwood3DV1(name,[barkPicture,mossPicture,plantPicture],_filled,THREE){
 const wood=WOODS[name],flat=wood.flat??1,colour=wood.colour.map(linear),tint=wood.bark??colour.map((v,i)=>v/linear(WOODS['01'].colour[i])),green=wood.moss??[1,1,1];
 const bark=part(),moss=part(),plain=part(),rim=part(),plants=part();
 let seed=[...`bois_${name}`].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,11);
 const random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
 // A sheet between two outlines of points, seen from both sides.
 const sheet=(to,rows,uv,tone)=>{for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++)for(const [a,b] of [[i-1,j-1],[i-1,j],[i,j-1],[i-1,j],[i,j],[i,j-1]])put(to,rows[a][b],uv(a,b),tone(a,b));};
 // Baked light of a round shape: its normal leaves `core(row)`.
 const round=(rows,core,colour,way=1)=>(i,j)=>times(colour,light(unit(times(add(rows[i][j],core(i),-1),way))));
 if(wood.hollow){
  const {from,to}=wood.hollow,A=from.slice(0,3),B=to.slice(0,3),axis=unit(add(B,A,-1)),length=Math.hypot(...add(B,A,-1)),side=unit(cross(axis,[0,1,0])),up=unit(cross(side,axis)),N=28,M=26;
  const at=(t,a,k)=>{const s=t*length,r=(from[3]+(to[3]-from[3])*t)*.95*(1+.07*Math.sin(5*a+s*4)+.05*Math.sin(9*a-s*11)+.05*Math.sin(s*9+2*a))*k;return add(add(add(A,axis,s),side,Math.cos(a)*r),up,Math.sin(a)*r);};
  const wall=(k,a0=0,a1=TURN,t0=0)=>Array.from({length:N+1},(_,i)=>Array.from({length:M+1},(_,j)=>at(t0+(1-t0)*i/N,a0+(a1-a0)*j/M,k)));
  const core=t0=>i=>add(A,axis,(t0+(1-t0)*i/N)*length),grain=(i,j)=>[i/N*length/(330*PIXEL),j/M*4];
  const outer=wall(1),inner=wall(.74),mossy=wall(1.05,Math.PI*.15,Math.PI*.85,.12);
  sheet(bark,outer,grain,round(outer,core(0),tint));
  sheet(bark,inner,grain,round(inner,core(0),tint.map((v,i)=>v*[.5,.42,.36][i]),-1));
  sheet(rim,wall(1.035).map(row=>row.reverse()),()=>[0,0],()=>RIM);
  sheet(moss,mossy,(i,j)=>[(.12+.88*i/N)*length/(240*PIXEL),j/M],round(mossy,core(.12),green));
  // Pale wood, jagged, around both openings.
  const pale=blend(colour,PALE,.55),bands=[[1,.62],[.86,1.02],[.82,.7],[.76,1.08],[.72,.8]];
  for(const [t,way] of [[0,-1],[1,1]]){
   const rings=bands.map(([k])=>Array.from({length:M+1},(_,j)=>{const a=j/M*TURN,p=at(t,a,k);return k<.99&&k>.75?add(p,axis,way*PIXEL*(5+4*Math.sin(a*7)+3*Math.sin(a*13))):p;}));
   for(let n=0;n+1<rings.length;n++)sheet(plain,[rings[n],rings[n+1]],()=>[0,0],()=>times(pale,bands[n][1]*light(times(axis,way))));
  }
 }
 if(wood.stump){
  const {x,z,high,top,foot}=wood.stump,N=40,M=12;
  const at=(a,t,k=1)=>{const r=(top+(foot-top)*(1-t)**2.2)*(1+.07*Math.sin(7*a+t*3)+.045*Math.sin(13*a-t*5)+.1*(1-t)*Math.max(0,Math.sin(5*a+1)))*k;return [x+Math.cos(a)*r,high*t,z+Math.sin(a)*r*.66];};
  const wall=k=>Array.from({length:M+1},(_,i)=>Array.from({length:N+1},(_,j)=>at(j/N*TURN,i/M,k))),bole=wall(1),core=i=>[x,high*i/M,z];
  sheet(bark,bole,(i,j)=>[bole[i][j][1]/(330*PIXEL),j/N*4],round(bole,core,tint));
  sheet(rim,wall(1.03).map(row=>row.reverse()),()=>[0,0],()=>RIM);
  // The top: pale wood and its rings.
  const fresh=[201,154,98].map(linear),dark=[142,98,56].map(linear),disc=k=>Array.from({length:N+1},(_,j)=>{const a=j/N*TURN,p=at(a,1,k*(1+(k<.95?.04*Math.sin(3*a+k*15)+.02*Math.sin(7*a+k*30):0)));return [p[0],high+(k>.9?0:.004),p[2]];});
  sheet(plain,[disc(1),disc(.93)],()=>[0,0],()=>[120,84,52].map(linear));let last=.93;
  for(let n=8;n>=0;n--){const line=n*.1+.055,thin=n%3?.016:.026;
   sheet(plain,[disc(last),disc(line)],()=>[0,0],()=>fresh);sheet(plain,[disc(line),disc(line-thin)],()=>[0,0],()=>dark);last=line-thin;}
  sheet(plain,[disc(last),disc(0)],()=>[0,0],()=>fresh);
  // Cracks, then the splinters left standing at the back.
  for(const [a,long] of [[-.5,.78],[1.9,.55],[3.6,.67]])for(const [b,r] of [[a-.5,.03],[a+.5,.03],[a,long]]){const p=at(b,1,r);put(plain,[p[0],high+.008,p[2]],[0,0],[122,80,48].map(linear));}
  for(let n=0;n<34;n++){
   const a=-2+2.3*n/33+(random()-.5)*.08,p=at(a,1,.8+.17*random()),h=PIXEL*(16+58*Math.sin(n/33*Math.PI)**.7*(.55+.55*random())),w=PIXEL*(9+8*random()),turn=random()*6,lean=(random()-.5)*.14;
   const c=times(blend(colour,[214,166,108].map(linear),.08+.6*random()),.6+.5*random()),y=high-PIXEL*6;
   const corner=(j,r,up)=>[p[0]+Math.cos(turn+j*TURN/4)*r+lean*up,y+up,p[2]+Math.sin(turn+j*TURN/4)*r*.55];
   for(let j=0;j<4;j++)for(const q of [corner(j,w,0),corner(j+1,w,0),corner(j,w*.12,h),corner(j+1,w,0),corner(j+1,w*.12,h),corner(j,w*.12,h)])put(plain,q,[0,0],times(c,j%2?1:.86));
  }
 }
 for(const limb of wood.limbs){
  const curve=new THREE.CatmullRomCurve3(limb.map(p=>new THREE.Vector3(...p)),false,'centripetal'),length=curve.getLength(),steps=Math.max(8,Math.round(length/.055));
  // Thin twigs need fewer sides and simpler ends.
  const thick=Math.max(...limb.map(p=>p[3])),AROUND=thick>.12?11:thick>.06?9:7,turns=Math.max(1,Math.round(TURN*thick/(160*PIXEL))),phase=random()*9,shift=random();
  const rings=Array.from({length:steps+1},(_,i)=>{
   const t=i/steps,at=curve.getUtoTmapping(t)*(limb.length-1),k=Math.min(limb.length-2,Math.floor(at)),along=curve.getTangentAt(t).toArray();
   let side=cross(along,[0,1,0]);if(dot(side,side)<.02)side=cross(along,[0,0,1]);side=unit(side);
   return {at:curve.getPointAt(t).toArray(),radius:limb[k][3]+(limb[k+1][3]-limb[k][3])*(at-k),along,side,up:unit(cross(side,along)),s:t*length};
  });
  const skin=(to,swell,from,upto,count,uv,tone,back=false)=>{
   const points=rings.map(ring=>Array.from({length:count+1},(_,j)=>{
    const a=from+(upto-from)*j/count,c=Math.cos(a),s=Math.sin(a);
    const r=ring.radius*(1+.09*Math.sin(3*a+ring.s*11+phase)+.06*Math.sin(5*a-ring.s*23)+.07*Math.sin(ring.s*9+phase*2))+swell;
    const n=unit(add(times(ring.side,c*flat),ring.up,s));
    return [add(add(ring.at,ring.side,c*r),ring.up,s*r*flat),uv(ring.s,j/count),tone(n)];
   }));
   for(let i=0;i<steps;i++)for(let j=0;j<count;j++){
    const a=points[i][j],b=points[i][j+1],c=points[i+1][j],d=points[i+1][j+1];
    for(const p of back?[a,c,b,b,c,d]:[a,b,c,b,d,c])put(to,...p);
   }
  };
  skin(bark,0,0,TURN,AROUND,(s,f)=>[s/(330*PIXEL)+shift,f*turns],n=>times(tint,light(n)));
  skin(rim,1.2*PIXEL,0,TURN,AROUND,()=>[0,0],()=>RIM,true);
  if(thick>7*PIXEL)skin(moss,2.2*PIXEL,Math.PI*.18,Math.PI*.82,7,(s,f)=>[s/(240*PIXEL)+shift,f],n=>times(green,light(n)));
  for(const [ring,way] of [[rings[0],-1],[rings[steps],1]]){
   const {at,radius,side,up}=ring,out=times(ring.along,way),pale=blend(colour,PALE,radius>6*PIXEL?.65:.2);
   const around=(centre,r)=>Array.from({length:AROUND+1},(_,j)=>{const a=j/AROUND*TURN;return add(add(centre,side,Math.cos(a)*r),up,Math.sin(a)*r*flat);});
   let before=null;
   for(const [wide,high,shade] of radius>6*PIXEL?[[1,0,.72],[.8,.14,1.06],[.56,.24,.8],[.4,.3,1.08],[.2,.36,.74],[0,.4,.9]]:[[1,0,.72],[0,.4,.9]]){
    const now=around(add(at,out,radius*high*(wood.broken?.5:.6)),radius*wide);
    if(before)for(let j=0;j<AROUND;j++){const c=times(pale,shade);face(plain,[before[j],before[j+1],now[j]],c,out);if(wide)face(plain,[before[j+1],now[j+1],now[j]],c,out);}
    before=now;
   }
   // Splinters of a broken end.
   if(wood.broken&&radius>5*PIXEL)for(let n=0;n<22;n++){
    const a=random()*TURN,q=.75*Math.sqrt(random()),r=radius*(.09+.09*random()),long=radius*(.7+1.2*random());
    const c=blend(times(colour,.7+.5*random()),PALE,random()*.6),foot=add(add(at,side,Math.cos(a)*q*radius),up,Math.sin(a)*q*radius*flat);
    const tip=add(foot,unit(add(out,up,(random()-.5)*.25)),long),base=[0,1,2].map(j=>add(add(foot,side,Math.cos(j*TURN/3)*r),up,Math.sin(j*TURN/3)*r));
    for(let j=0;j<3;j++)for(const p of [base[j],base[(j+1)%3],tip])put(plain,p,[0,0],c);
   }
  }
 }
 const dome=(to,[x,y,z],r,high,c)=>{
  const at=(i,j)=>{const a=i/10*TURN,b=j/4*Math.PI/2;return [x+Math.cos(a)*Math.cos(b)*r,y+Math.sin(b)*r*high,z+Math.sin(a)*Math.cos(b)*r];};
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){const q=[at(i,j),at(i,j+1),at(i+1,j),at(i+1,j),at(i,j+1),at(i+1,j+1)];for(const p of q)put(to,p,[0,0],c);}
 };
 for(const [x,y,z,r] of wood.caps??[]){
  const at=[x,y+r*.35,z+r*.45];
  dome(plain,at,r,.55,[188,122,66].map(linear));dome(plain,add(at,[0,r*.38,0]),r*.55,.6,[214,158,96].map(linear));dome(rim,at,r*1.09,.57,RIM);
 }
 for(const [cell,x,y,z,w,h] of wood.plants){
  const [cx,cy,cw,ch]=CELLS[cell];
  for(let i=0;i<3;i++)for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const a=i*Math.PI/3,k=i?.85:1,d=(u-.5)*w*k;
   put(plants,[x+Math.cos(a)*d,y+(v-.08)*h*k,z-Math.sin(a)*d],[(cx+u*cw)/512,1-(cy+(1-v)*ch)/512],[1,1,1]);
  }
 }
 return [{...bark,picture:barkPicture,repeat:true},{...moss,picture:mossPicture,repeat:true},plain,{...rim,outline:true},{...plants,picture:plantPicture,soft:true}];
}
