// The two snowy round houses, validated by the author on 2026-12-24: volumes
// turned from the profile of their front drawing. Snow roofs wear the back view,
// without door nor window; the wall is one painting unrolled all around.
// Pixels of the drawing brought to 512 px; 100 px = 1 model unit.
const TILT=.27,S=100,SIDES=96,TURN=Math.PI*2;
// front, back: [axis, top of the roof, foot of the walls]. roofs and wall:
// [radius, height] at the top, then at the bottom.
const HOUSES={
 mushroom_round:{front:[262,112,478],back:[272,118,482],roofs:[[[0,110],[72,180]],[[66,194],[145,252]],[[134,262],[212,345]]],
  arch:{tall:58,wide:.7},wall:[[188,338],[202,478]]},
 round_earth:{front:[262,165,470],back:[272,135,475],roofs:[[[0,165],[72,230]],[[68,243],[150,292]],[[142,294],[212,336]]],
  arch:{tall:36,wide:.75},wall:[[190,346],[205,470]],porch:{x:221,half:76,top:312,low:352}}
};
export const EXPLORATION_ROUND_HOUSES_3D_V1=Object.freeze(Object.keys(HOUSES));
export const EXPLORATION_ROUND_HOUSE_WIDTH_3D_V1=512/S;
const VIEWS={front:0,side:Math.PI/2,back:Math.PI};
export function explorationRoundHouse3DV1(assetId){
 const [,name,view]=/(?:^|\.)building\.house\.snow_([a-z_]+)_2p5d\.([a-z]+)\.01$/.exec(String(assetId??''))??[];
 return Object.hasOwn(HOUSES,name??'')&&Object.hasOwn(VIEWS,view)?{name,turn:VIEWS[view]}:null;
}
export const explorationRoundHousePictures3DV1=name=>[...['front','back'].map(view=>`buildings/building_house_snow_${name}_2p5d_${view}_01`),`buildings/maison_${name}_mur`];
const QUAD=[[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]];
export function buildExplorationRoundHouse3DV1(name,[front,back,wall],filled){
 const {front:[axis,peak,ground],back:seen,roofs,arch,wall:[[rh,yh],[rb,yb]],porch}=HOUSES[name];
 const part=picture=>({picture,position:[],uv:[],tone:[]}),roof=part(filled(back)),walls=part(wall),parts=[roof,walls];
 const Y=(y,r)=>(ground-TILT*205-(y-TILT*r))/S,shine=a=>.93+.09*Math.cos(a-.6);
 const put=(to,p,uv,l)=>{to.position.push(...p);to.uv.push(...uv);to.tone.push(l);};
 // at(angle, t): [radius, height in the drawing]; paint(angle, t): uv.
 const turned=(to,rows,light,at,paint)=>{
  for(let i=0;i<SIDES;i++)for(let j=0;j<rows;j++)for(const [u,v] of QUAD){
   const a=(i+u)/SIDES*TURN-Math.PI,t=(j+v)/rows,[r,y]=at(a,t);
   put(to,[r/S*Math.sin(a),Y(y,r),r/S*Math.cos(a)],paint(a,t,y),light*shine(a));
  }
 };
 // The eaves rise above the door.
 const rise=a=>arch.tall*Math.max(0,1-(a/arch.wide)**2)**2;
 // The snow of the back view, mirrored around the roof.
 const snow=(a,r,y)=>{
  const wide=.7,k=Math.floor((a+wide)/(2*wide)),m=a+wide-k*2*wide,turn=k&1?wide-m:m-wide,q=r*.955;
  return [(seen[0]+q*Math.sin(turn))/512,1-(seen[1]+(y-TILT*r+TILT*q*Math.cos(turn)-peak)*(seen[2]-seen[1])/(ground-peak))/512];
 };
 roofs.forEach(([[top,yTop],[low,yLow]],i)=>{
  const r0=top*.72,y0=i?yTop-12:yTop,waves=18+i*7,lift=a=>i===2?rise(a):0,radius=t=>r0+(low-r0)*Math.sin(t*Math.PI/2),down=t=>1-Math.cos(t*Math.PI/2);
  turned(roof,8,1.03,(a,t)=>{const edge=Math.cos(a*waves)*t*t*t;return [radius(t)*(1+.035*edge),y0+(yLow-lift(a)-y0)*down(t)+8*edge];},
   (a,t)=>snow(a,radius(t),y0+(yLow-lift(a)-y0)*down(t)*.95+7*(1-t)+(i?10*(1-t):0)));
  // Underneath, set back and in the shade.
  turned(roof,2,.62,(a,t)=>{const c=Math.cos(a*waves)*(1-t);return [low*(1+.035*c)-t*low*.17,yLow-lift(a)+8*c-t*8];},(a,t)=>snow(a,low*.9,yLow-lift(a)-4-t*6));
 });
 const high=yh-28-arch.tall,unrolled=(a,y)=>[(a+Math.PI)/TURN,1-(y-high)/(yb-high)];
 turned(walls,10,1,(a,t)=>{const top=yh-28-rise(a);return [rh+(rb-rh)*t,top+(yb-top)*t];},(a,_t,y)=>unrolled(a,y));
 // The snow at the foot.
 turned(walls,3,1,(a,t)=>[(rb-4+t*34)*(1+.04*Math.cos(a*13)+.03*Math.sin(a*7)),yb-20+t*30],(a,t)=>unrolled(a,yb-22+t*20));
 if(porch){
  // The snowy canopy above the door, painted with its own drawing.
  const canopy=part(filled(front)),{x,half,top,low}=porch,across=16,rows=6,r0=rh+(rb-rh)*.3,a=Math.asin((x-axis)/r0),c=Math.cos(a),s=Math.sin(a);
  for(const under of [false,true])for(let i=0;i<across;i++)for(let j=0;j<rows;j++)for(const [p,q] of QUAD){
   const u=(i+p)/across*2-1,t=(j+q)/rows,y=(top+u*u*40)*(1-t)+(low+u*u*22)*t,r=r0-6+t*46,dx=u*half/S,dz=r/S;
   put(canopy,[dx*c+dz*s,Y(y,r)+Math.sin(t*Math.PI)*.07-(under?.07:0),dz*c-dx*s],[(x+u*half*.98)/512,1-(y+(t>.99?5*Math.cos(u*14):0))/512],under?.55:1.03);
  }
  parts.push(canopy);
 }
 return parts;
}
