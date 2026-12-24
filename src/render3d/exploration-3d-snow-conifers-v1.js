// Snowy conifers and frosted willow, validated by the author on 2026-12-24.
// A conifer is a stack of painted skirts with a single top, whatever the angle;
// the willow is made of painted strands which rise from the trunk and fall back.
// Pixels of the 512 px drawing; tiers: [lower edge, half width] measured on it.
const S=94;
const CONIFERS={
 fir_tall_03:{origin:[255,483],axis:257,top:33,low:421,tiers:[[110.6,39.5],[172.7,53.5],[234.8,101],[296.8,130.5],[358.9,122.5],[421,123]]},
 fir_tiered_01:{origin:[261,483],axis:261,top:27,low:420,tiers:[[120.6,52.5],[195.4,75.5],[270.3,102.5],[345.1,118],[420,136.5]]},
 fir_wide_02:{origin:[264,483],axis:247,top:27,low:435,tiers:[[108.6,41],[173.9,86],[239.2,115],[304.4,138],[369.7,168.5],[435,147.5]]},
 spruce_dense_01:{origin:[252,482],axis:282,top:75,low:448,tiers:[[163.8,73],[234.9,120],[305.9,147],[377,182],[448,155.5]]},
 spruce_slender_01:{origin:[259,483],axis:266,top:29,low:423,tiers:[[88.7,30],[136.5,47.5],[184.2,64],[232,76.5],[279.7,78.5],[327.5,91],[375.2,94],[423,84]]},
 sapling_01:{origin:[256,481],axis:272,top:122,low:458,tiers:[[220.8,69],[299.9,106.5],[378.9,138],[458,140]]}
};
const WILLOW={origin:[226,482],box:[27,84,484]};
export const EXPLORATION_SNOW_CONIFERS_3D_V1=Object.freeze({...CONIFERS,willow_frosted_01:WILLOW});
const QUAD=[[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]],TURN=Math.PI*2;
const seeded=seed=>{let n=seed;return()=>(n=(n*16807)%2147483647)/2147483647;};
const part=()=>{
 const out={position:[],uv:[],tone:[]};
 return {out,put:([p,uv,tone])=>{out.position.push(...p);out.uv.push(...uv);out.tone.push(...tone);}};
};
export function explorationSkirts3DV1({origin,axis,top:peak,low,tiers,long=1.75,snowless=false},start){
 const {out,put}=part(),random=seeded(start),sides=48,rows=4,ax=(axis-origin[0])/S,Y=y=>(origin[1]-y)/S,step=(low-peak)/tiers.length;
 // Lower skirts start under the cap, and never show the white edge.
 function skirt(edge,R,first,scale,shade,turn,points){
  const bottom=Y(edge),top=first?Y(peak):Math.min(bottom+step/S*long,snowless?Infinity:Y(peak+step*.62)),tall=top-bottom,phase=random();
  const repeat=Math.max(1,Math.round(TURN*R/(3.4*Math.hypot(tall,R))));
  const at=(i,j)=>{
   const a=i/sides*TURN,v=j/rows,c=Math.cos(a*points+turn*7),l=shade*(.86+.2*v)*(.93+.09*Math.cos(a-.7));
   const r=R*Math.pow(v,first?1:.82)*(1+v*v*(.085*c+.035*Math.sin(a*3+turn)))*scale;
   return [[ax+Math.sin(a+turn)*r,top-tall*v+tall*(.1*v*v*v-.09*v*v*Math.max(0,c)),Math.cos(a+turn)*r],[i/sides*repeat+phase,first?.5-.5*v:(snowless?1:.87)*(1-v)],[l*.97,l*.99,l]];
  };
  for(let i=0;i<sides;i++)for(let j=0;j<rows;j++)for(const [u,v] of QUAD)put(at(i+u,j+v));
  if(!first||snowless)return;
  // The snow cap, from the white edge of the picture: the same point, slightly wider, with a scalloped edge.
  const cap=(i,k)=>{
   const [p]=at(i,k*.46*(1+.22*Math.max(0,Math.cos(i/sides*TURN*7)))*rows);
   return [[ax+(p[0]-ax)*1.08,p[1]+.03,p[2]*1.08],[.5,.95],k<.7?[1,1,1]:[.86,.9,1]];
  };
  for(let i=0;i<sides;i++)for(const [k0,k1] of [[0,.7],[.7,1]])for(const [u,v] of QUAD)put(cap(i+u,v?k1:k0));
 }
 tiers.forEach(([edge,half],i)=>{
  const R=Math.max(half,14)/S,points=9+i*3%5;
  skirt(edge-step*.22,R,i===0,1,1.04,i*2.4,points);
  if(i)skirt(edge-step*.5,R,false,.78,.7,i*2.4+1.3,points+2);
 });
 return out;
}
function strands({origin,box:[x0,y0,x1]}){
 const {out,put}=part(),random=seeded(9),steps=10,R=(x1-x0)/2/S,H=(origin[1]-y0)/S,ax=((x0+x1)/2-origin[0])/S;
 // Four crowns: [reach, height, length, strands, width].
 for(const [reach,height,length,count,wide] of [[.9,.74,.6,15,1.05],[.64,.86,.52,11,1.05],[.34,.95,.44,8,1],[.05,.97,.34,4,.9]])for(let q=0;q<count;q++){
  const a=q/count*TURN+reach*5+(random()-.5)*.3,r=R*reach*(.86+random()*.24),h=H*height*(.95+random()*.08),fall=H*length*(.85+random()*.3);
  const width=wide*(.9+random()*.3),cell=(random()*4)|0,l=.86+random()*.14,sin=Math.sin(a),cos=Math.cos(a);
  for(let i=0;i<steps;i++)for(const [u,v] of QUAD){
   const t=(i+v)/steps,s=Math.min(1,t*2),d=r*Math.sin(s*Math.PI/2)+t*.12,w=width*(.45+.55*Math.min(1,t*3))*(u-.5);
   put([[ax+sin*d+cos*w,h+H*.06*Math.sin(s*Math.PI)-fall*t*t,cos*d-sin*w],[(cell+u*.98+.01)/4,1-t],[l,l,l]]);
  }
 }
 return out;
}
export const buildExplorationSnowConifer3DV1=name=>
 name in CONIFERS?explorationSkirts3DV1(CONIFERS[name],5+Object.keys(CONIFERS).indexOf(name)):strands(WILLOW);
