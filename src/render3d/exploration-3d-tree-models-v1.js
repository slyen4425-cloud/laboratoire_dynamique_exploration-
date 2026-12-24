// 3D trees built from the author's own drawings, validated on 2026-12-23.
// Conifers: the drawing on crossed planes around a turned trunk. Blossoms: the
// painted trunk given volume, with foliage clusters facing the camera.
// Coordinates are those of the drawing brought to 512 px; 94 px = 1 model unit.
import {solidGeometry3DV1,solidMaterial3DV1} from './exploration-3d-solid-v1.js';
import {EXPLORATION_SNOW_TREES_3D_V1,explorationSnowTreePictures3DV1,buildExplorationSnowTree3DV1,snowMaterial3DV1} from './exploration-3d-snow-trees-v1.js';
import {EXPLORATION_SNOW_CONIFERS_3D_V1,buildExplorationSnowConifer3DV1} from './exploration-3d-snow-conifers-v1.js';
import {EXPLORATION_JAPAN_TREES_3D_V1 as JAPAN,explorationJapanTreePictures3DV1,buildExplorationJapanTree3DV1} from './exploration-3d-japan-trees-v1.js';
import {EXPLORATION_PLANTS_3D_V1 as PLANTS,explorationPlantPicture3DV1,buildExplorationPlant3DV1} from './exploration-3d-plants-v1.js';
const S=94;
const CONIFERS={
 pine_dense:Object.freeze({file:'pin_dense',origin:[250,488],drawn:476,lathe:330}),
 spruce_tall:Object.freeze({file:'epicea',origin:[258,498],drawn:485,lathe:350}),
 pine:Object.freeze({file:'pin',origin:[266,446],drawn:462})
};
const PAINTED={
 blossom:Object.freeze({file:'cerisier',origin:[262,478],drawn:474,lathe:330,shade:.62,
  clumps:[[230,55,0,40],[300,65,-.2,42],[262,62,.4,40],[365,105,.1,42],[395,140,-.2,38],[250,125,.7,44],[305,160,.6,40],[165,185,.5,44],[215,210,.8,40],[105,220,.4,44],[62,245,.1,36],[385,245,.6,46],[445,240,.1,38],[462,288,.2,34],[415,300,.6,38],[110,322,.6,42],[75,350,.4,34],[160,325,.8,34],[290,110,-.9,48],[180,180,-1,48],[350,190,-1.1,48],[240,215,-1.4,46],[420,235,-.7,40],[90,260,-.5,38]],touffes2:[[180,95,.1,42],[115,165,.2,42],[320,205,.4,40],[400,195,.2,42],[375,340,.2,38],[130,290,.3,36],[330,245,.2,38],[230,170,-.5,48],[300,230,-.9,46],[140,230,-.6,42]],
  clumpsAlt:[[180,95,.1,42],[115,165,.2,42],[320,205,.4,40],[400,195,.2,42],[375,340,.2,38],[130,290,.3,36],[330,245,.2,38],[230,170,-.5,48],[300,230,-.9,46],[140,230,-.6,42]],crownTint:[.93,.62,.78]}),
 ancient_blossom:Object.freeze({file:'cerisier_ancien',origin:[270,440],drawn:425,lathe:300,shade:.7,
  clumps:[[175,88,0,42],[225,95,.2,42],[270,80,0,42],[150,140,.4,42],[215,150,.6,44],[90,165,.1,40],[55,200,0,36],[110,212,.5,42],[230,190,.7,38],[70,272,.3,40],[130,240,.7,36],[160,305,.6,38],[395,112,.1,44],[350,145,.4,42],[415,170,.5,42],[455,215,.2,38],[355,200,.6,38],[345,262,.6,36],[440,270,.4,40],[395,285,.6,36],[200,130,-.8,46],[300,120,-.8,46],[380,180,-.9,46],[120,220,-.7,44],[260,190,-1.2,46],[430,240,-.5,40]],foot:[130,24]}),
 ancient_twist:Object.freeze({file:'arbre_torsade',origin:[262,470],drawn:487,lathe:330,shade:.7,
  clumps:[[300,62,0,48],[345,95,.1,44],[255,90,.3,46],[180,85,.1,44],[130,115,.2,42],[205,140,.6,48],[260,150,.5,42],[95,175,.3,42],[150,175,.7,42],[50,205,.1,38],[95,228,.5,38],[160,235,.6,40],[162,285,.6,34],[392,120,-.1,44],[420,150,0,34],[385,195,.4,44],[345,225,.6,36],[432,215,.4,42],[472,242,.1,36],[415,250,.6,38],[405,312,.5,34],[445,325,.4,38],[465,345,.2,28],[425,370,.5,30],[250,120,-.8,48],[180,170,-.7,46],[330,150,-.9,48],[400,200,-.7,42]]})
};
// Bare snowy trees: the inflated wood twice at a right angle, from the picture
// of the catalogue. Snowy conifers take their trunk from it.
const drawing=(origin,extra)=>Object.freeze({origin,drawn:512,...extra});
const SNOWY={
 ...Object.fromEntries(Object.entries(EXPLORATION_SNOW_CONIFERS_3D_V1).map(([name,{origin}])=>['snow.'+name,drawing(origin,{lathe:420})])),
 'snow.birch_bare_01':drawing([258,483],{lathe:400,bare:true}),'snow.oak_bare_01':drawing([244,483],{lathe:400,bare:true})
};
const MODELLED=Object.fromEntries(Object.entries(EXPLORATION_SNOW_TREES_3D_V1).map(([name,{origin}])=>['snow.'+name,drawing(origin)]));
export const EXPLORATION_TREE_MODELS_3D_V1=Object.freeze({...CONIFERS,...PAINTED,...SNOWY,...MODELLED,...JAPAN,...PLANTS});
export function explorationTreeModel3DV1(assetId){
 const id=String(assetId??''),name=/(?:^|\.)tree\.(?:forest|fantasy)\.([a-z_]+)\.01$/.exec(id)?.[1]??/(?:^|\.)tree\.((?:snow|japan)\.\w+)$/.exec(id)?.[1];
 return name&&Object.hasOwn(EXPLORATION_TREE_MODELS_3D_V1,name)?name:null;
}
export const explorationTreePictures3DV1=key=>{
 if(key in PLANTS)return [explorationPlantPicture3DV1(key)];
 if(key in JAPAN)return explorationJapanTreePictures3DV1(key);
 if(key==='snow.willow_frosted_01')return ['saule_bois','saule_meches'];
 if(key in SNOWY)return ['../tree_'+key.replace('.','_'),...(SNOWY[key].bare?[]:['neige_etages'])];
 if(key in MODELLED)return explorationSnowTreePictures3DV1(key.slice(5));
 const {file,lathe}=EXPLORATION_TREE_MODELS_3D_V1[key];
 return key in CONIFERS?[file+'_i',...(lathe?[file+'_t']:[])]:[file+'_t',file+'_f'];
};
const seeded=seed=>{let n=seed;return()=>(n=(n*16807)%2147483647)/2147483647;};
function opaqueReader(image){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,512,512);
 const data=g.getImageData(0,0,512,512).data;
 return (x,y)=>x>=0&&y>=0&&x<512&&y<512&&data[(y*512+x)*4+3]>110;
}
const part=()=>({position:[],uv:[],tone:[]});
// The painted trunk "inflated": the drawing itself from the front, with a round
// section on every branch (distance to the edge, then local radius).
function inflatedTrunk(opaque,origin){
 const P=8,n=512/P+1,R=5,inside=new Uint8Array(n*n),D=new Float32Array(n*n),Z=new Float32Array(n*n),out=part();
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;inside[k]=opaque(Math.min(511,i*P),Math.min(511,j*P))?1:0;D[k]=inside[k]?1e9:0;}
 for(const dir of [1,-1])for(let jj=0;jj<n;jj++)for(let ii=0;ii<n;ii++){
  const j=dir>0?jj:n-1-jj,i=dir>0?ii:n-1-ii,k=j*n+i;
  for(const [u,v,w] of [[-1,0,1],[0,-1,1],[-1,-1,1.414],[1,-1,1.414]]){
   const x=i+u*dir,y=j+v*dir;if(x>=0&&y>=0&&x<n&&y<n)D[k]=Math.min(D[k],D[y*n+x]+w);
  }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i;if(!D[k])continue;let m=D[k];
  for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){
   const x=i+u,y=j+v;
   if(x>=0&&y>=0&&x<n&&y<n&&D[y*n+x]>m&&u*u+v*v<=D[y*n+x]**2+2)m=D[y*n+x];
  }
  Z[k]=Math.sqrt(D[k]*Math.max(0,2*m-D[k]))*P;
 }
 const put=(i,j,side)=>{
  const k=j*n+i;
  out.position.push((i*P-origin[0])/S,(origin[1]-j*P)/S,Z[k]*side/S);out.uv.push(i*P/512,1-j*P/512);
  out.tone.push((side>0?1:.82)*(.8+.2*Math.min(1,D[k]*P/12)));
 };
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
  if(!(inside[j*n+i]||inside[j*n+i+1]||inside[(j+1)*n+i]||inside[(j+1)*n+i+1]))continue;
  for(const side of [1,-1])for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]])put(i+u,j+v,side);
 }
 return out;
}
// The foot of the trunk, turned as on a lathe with the drawing wrapped around.
function turnedTrunk(opaque,origin,top,scale){
 const rows=[],out=part(),n=16;let centre=origin[0];
 for(let y=top;y<512;y+=6){
  let best=null;
  for(let x=0;x<512;x++){
   if(!opaque(x,y))continue;let e=x;while(e+1<512&&opaque(e+1,y))e++;
   const off=centre<x?x-centre:centre>e?centre-e:0,score=(e-x)-off*4;if(!best||score>best.score)best={x,e,score};x=e;
  }
  if(!best||best.e-best.x<8)continue;
  const m=(best.x+best.e)/2;centre=centre*.6+m*.4;rows.push({y,c:centre,r:(best.e-best.x)/2});
 }
 if(rows.length<2)return out;
 const end=rows[rows.length-1].y;
 const put=(row,k)=>{
  const t=k/n*6.2832,root=Math.max(0,1-(end-row.y)/45),r=row.r*scale*(1+(.05+.2*root)*Math.cos(5*t));
  out.position.push((row.c-origin[0]+r*Math.sin(t))/S,(origin[1]-row.y)/S,r*Math.cos(t)/S);
  out.uv.push((row.c+row.r*.86*Math.sin(t))/512,1-row.y/512);out.tone.push(.74+.26*Math.max(0,Math.cos(t+.6)));
 };
 for(let i=0;i+1<rows.length;i++)for(let k=0;k<n;k++)for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])put(rows[i+u],k+v);
 return out;
}
function crossedPlanes(origin,count=4){
 return Array.from({length:count},(_,i)=>{
  const out=part();
  const turn=i*Math.PI/count,c=Math.cos(turn),s=Math.sin(turn),tone=i===0?1:.86+.1*((i*2)%3)/2;
  for(const [u,v] of [[0,0],[1,1],[0,1],[0,0],[1,0],[1,1]]){
   const x=(u*512-origin[0])/S;out.position.push(x*c,(origin[1]-(1-v)*512)/S,-x*s);out.uv.push(u,v);out.tone.push(tone);
  }
  return {...out,facing:[s,0,c,.16]};
 });
}
function foliage(model,cells){
 const cards=[],rnd=seeded(9),main=cells===6?[0,1,2,3]:[...Array(cells).keys()],tint=model.crownTint??[1,1,1];
 const card=(x,y,z,size,cell,light)=>{
  const s=Math.round(Math.max(0,Math.min(1,light))*5)/5,b=model.shade,mix=low=>low+(1-low)*s;
  cards.push({x,y,z,size:[size,size],cell:[cell/cells,0,1/cells,1],turn:0,sway:[size*.02,x*9+y*5],color:[mix(b)*tint[0],mix(b*.96)*tint[1],mix(b*1.08)*tint[2]]});
 };
 const clump=([px,py,z,r],choice)=>{
  const x=(px-model.origin[0])/S,y=(model.origin[1]-py)/S,R=r/S*1.12,pick=()=>choice[(rnd()*choice.length)|0];
  const light=Math.min(1,Math.max(0,(y-1.6)/2.2+(z>0?.2:-.15)));
  card(x,y,z,R*2.15,pick(),light);
  for(let i=0;i<2;i++){const a=i*3.14+px*.05,up=i?-.22:.3;card(x+Math.cos(a)*R*.6,y+up*R,z+Math.sin(a)*R*.6,R*1.45,pick(),light+up*.5);}
 };
 for(const t of model.clumps)clump(t,main);
 for(const t of model.clumpsAlt??[])clump(t,cells===6?[4,5]:main);
 if(model.foot)for(let i=0;i<model.foot[1];i++){
  const a=i*2.4,r=model.foot[0]/S*Math.sqrt((i+4)/(model.foot[1]+4));
  card(Math.cos(a)*r,.14+rnd()*.08,Math.sin(a)*r*.85,.62+rnd()*.2,cells===6?4+i%2:i%cells,.9);
 }
 return cards;
}
export function createExplorationTreeModels3DV1(THREE,{onReady=()=>{},wind=null,
 url=name=>new URL(`../../assets/exploration/objects/trees/models-3d/${name}.webp`,import.meta.url).href}){
 const pictures=new Map(),loading=new Map(),shapes=new Map(),loader=new THREE.TextureLoader();
 function shapeOf(key){
  if(shapes.has(key))return shapes.get(key);
  const model=EXPLORATION_TREE_MODELS_3D_V1[key],[first,second]=explorationTreePictures3DV1(key).map(name=>pictures.get(name)),solids=[];
  const solid=(data,map,options)=>{
   if(data.position.length)solids.push({geometry:solidGeometry3DV1(THREE,data),material:solidMaterial3DV1(THREE,{map,...options})});
  };
  const crossed=()=>crossedPlanes(model.origin).forEach(({facing,...plane})=>solid(plane,first,{facing,wind}));
  let crown=null,trunk=null;
  if(key in PLANTS){
   const plant=buildExplorationPlant3DV1(THREE,key,first.image);trunk=[];
   if(plant.solid)solid(plant.solid,first,{wind});
   if(plant.crown){
    const map=new THREE.CanvasTexture(plant.crown.canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    pictures.set(key+'/clusters',map);crown={map,cards:plant.crown.cards};
   }
  }else if(key in SNOWY){
   const opaque=opaqueReader(first.image),turned=turnedTrunk(opaque,model.origin,model.lathe??420,model.bare?.85:1);
   if(model.bare||key==='snow.willow_frosted_01')for(const facing of [[0,0,1,.3],[1,0,0,.3]]){
    const wood=inflatedTrunk(opaque,model.origin);
    if(facing[0])for(let i=0;i<wood.position.length;i+=3)[wood.position[i],wood.position[i+2]]=[wood.position[i+2],-wood.position[i]];
    solid(wood,first,{facing,wind:model.bare?null:wind});
   }
   if(second){second.wrapS=THREE.RepeatWrapping;second.needsUpdate=true;solid(buildExplorationSnowConifer3DV1(key.slice(5)),second,{wind});}
   // The willow keeps no turned foot, but a walker still bumps into it.
   if(key!=='snow.willow_frosted_01')solid(turned,first);
   trunk=[{geometry:solidGeometry3DV1(THREE,turned)}];
  }else if(key in MODELLED||key in JAPAN){
   const relief=pictures.get(explorationTreePictures3DV1(key)[2])?.image;
   const {bark,stems,snow,rim,leaves,cards}=key in JAPAN?buildExplorationJapanTree3DV1(THREE,key,relief):buildExplorationSnowTree3DV1(THREE,key.slice(5),relief);
   if(second){second.wrapS=second.wrapT=THREE.RepeatWrapping;second.needsUpdate=true;}
   const plain=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);
   plain.needsUpdate=true;pictures.set(key+'/plain',plain);
   if(bark)solid(bark,second);
   if(stems)solid(stems,plain,{wind});
   solid(rim,plain,{outline:true,wind:stems?wind:null});
   if(leaves){first.wrapS=THREE.RepeatWrapping;first.needsUpdate=true;solid(leaves,first,{wind});}
   if(snow?.position.length)solids.push({geometry:solidGeometry3DV1(THREE,snow),material:snowMaterial3DV1(THREE)});
   crown=cards?.length?{map:first,cards}:null;trunk=solids.slice(0,1);
  }else if(key in CONIFERS){
   crossed();
   if(second)solid(turnedTrunk(opaqueReader(second.image),model.origin,model.lathe,1),second);
  }else{
   const opaque=opaqueReader(first.image),cells=Math.round(second.image.width/second.image.height);
   solid(inflatedTrunk(opaque,model.origin),first);solid(turnedTrunk(opaque,model.origin,model.lathe,.82),first);
   crown={map:second,cards:foliage(model,cells)};
  }
  // What a walker bumps into: conifers start with four planes of foliage.
  const shape={solids,crown,trunk:trunk??(key in CONIFERS?solids.slice(4):solids)};shapes.set(key,shape);return shape;
 }
 // A drawing once it is here, or null; the first call asks for it.
 function picture(name){
  if(!loading.has(name))loading.set(name,loader.loadAsync(url(name)).then(map=>{
   map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;pictures.set(name,map);onReady();
  }).catch(()=>{}));// A missing drawing leaves the authored 2D picture.
  return pictures.get(name)??null;
 }
 return Object.freeze({
  picture,
  // True once every drawing of this tree is here; the first call asks for them.
  ready(key){
   return explorationTreePictures3DV1(key).map(picture).every(Boolean);
  },
  scaleFor:(key,height)=>height*S/EXPLORATION_TREE_MODELS_3D_V1[key].drawn,
  shapeOf,
  trunkOf:key=>shapeOf(key).trunk.map(s=>s.geometry),
  dispose(){
   for(const {solids} of shapes.values())for(const s of solids){s.geometry.dispose();s.material.dispose();}
   for(const map of pictures.values())map.dispose();
  }
 });
}
