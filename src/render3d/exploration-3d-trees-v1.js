import {createExplorationTreeModels3DV1,explorationTreeModel3DV1} from './exploration-3d-tree-models-v1.js';
import {modelFootprint3DV1,placedFootprint3DV1} from './exploration-3d-footprint-v1.js';
import {groupedMesh3DV1,solidGeometry3DV1,solidMaterial3DV1,CUTOUT_3D_V1,CUTOUT_MATERIAL_3D_V1} from './exploration-3d-solid-v1.js';
// 3D vegetation, drawn grouped: a few draw calls per species whatever the tree
// count. The round broadleaf is procedural; the others use the author's drawings.
// A tree without a model here keeps its authored 2D picture.
const STYLES=Object.freeze({
 broadleaf:Object.freeze({crown:['#14485a','#1d5f5c','#2f7d4c','#5aa23c','#9ac935','#d6dc3c']})
});
export function explorationTreeStyle3DV1(assetId){
 const id=String(assetId??'').toLowerCase();
 const drawn=explorationTreeModel3DV1(id);if(drawn)return drawn;
 if(!/tree/.test(id)||/snow|bare|dead|palm|user\.|bonsai|willow|birch/.test(id))return null;
 if(/broadleaf|oak/.test(id))return 'broadleaf';
 return null;
}
// [x, y, z, radius] of the foliage clumps, in a 5 unit tall broadleaf.
const CLUMPS=[[0,4.5,0,.62],[-.6,4,.35,.68],[.6,4.1,-.45,.66],[0,3.7,.75,.6],[1.2,3.7,0,.68],[-1.2,3.3,.15,.72],[1.75,3.15,-.2,.66],
 [-.6,3.1,.95,.62],[.7,2.9,-1,.72],[-1.65,2.75,-.4,.58],[.9,2.6,.8,.72],[-1.9,2.1,.1,.56],[-1.05,2.1,.45,.62],[2,2.9,.1,.5],
 [1.65,1.95,.25,.66],[0,4.2,-.85,.62],[-.85,3.35,-.95,.7],[.3,2.85,-1.15,.75],[-1.45,2.2,-.75,.62],[1.45,2.2,-.85,.66],[-.4,2.4,-1.05,.62],[1.5,2.9,.6,.5],[0,3.4,.1,.8]];
const HEIGHT=5.2,BARK='japon_maple_ecorce';
function seeded(seed){let n=seed;return()=>(n=(n*16807)%2147483647)/2147483647;}
// Four painted leaf clusters side by side, light from the upper left.
function foliageSheet(THREE,palette){
 const size=256,canvas=document.createElement('canvas');canvas.width=size*4;canvas.height=size;
 const g=canvas.getContext('2d'),rnd=seeded(31);
 for(let v=0;v<4;v++){
  const cx=size*v+size/2,cy=size/2;
  for(let i=0;i<260;i++){
   const a=rnd()*6.283,d=Math.sqrt(rnd())*size*.40,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.9,
     light=(cy-y)/size+(cx-x)/(size*2.4)+.5+(i/260-.5)*.5+(rnd()-.5)*.25;
   const s=13+rnd()*10,turn=Math.atan2(y-cy,x-cx)+(rnd()-.5),thick=.75;
   g.save();g.translate(x,y);g.rotate(turn);
   g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*thick,s,0);g.quadraticCurveTo(0,s*thick,-s,0);
   g.fillStyle=palette[Math.max(0,Math.min(palette.length-1,Math.floor(light*palette.length)))];g.fill();
   g.lineWidth=1.4;g.strokeStyle='rgba(20,30,40,.35)';g.stroke();g.restore();
  }
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
// Limbs in one geometry, round and wrapped in bark along their length.
function merged(THREE,parts){
 const position=[],uv=[],tone=[],v=new THREE.Vector3(),sun=new THREE.Vector3(-.6,.55,.6).normalize();
 for(const {geometry,matrix,tint} of parts){
  const flat=geometry.toNonIndexed().applyMatrix4(matrix),{radiusBottom,height}=geometry.parameters;
  const p=flat.attributes.position,n=flat.attributes.normal,t=flat.attributes.uv,around=Math.max(1,Math.round(radiusBottom*3));
  for(let i=0;i<p.count;i++){
   const lit=.62+.6*Math.max(0,v.fromBufferAttribute(n,i).dot(sun));
   position.push(p.getX(i),p.getY(i),p.getZ(i));uv.push(t.getX(i)*around,t.getY(i)*height*.4);tone.push(tint.r*lit,tint.g*lit,tint.b*lit);
  }
  flat.dispose();geometry.dispose();
 }
 return solidGeometry3DV1(THREE,{position,uv,tone});
}
function limb(THREE,from,to,r0,r1,tint){
 const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),dir=b.clone().sub(a),len=dir.length();
 const geometry=new THREE.CylinderGeometry(r1,r0,len,12,1,true);
 const matrix=new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5),
  new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()),new THREE.Vector3(1,1,1));
 return {geometry,matrix,tint};
}
function trunkGeometry(THREE){
 const bark=new THREE.Color(1.5,1.25,1.2),dark=new THREE.Color(1.2,.98,.95);
 const parts=[limb(THREE,[0,-.1,0],[0,1.2,0],.55,.32,bark),limb(THREE,[0,1.2,0],[0,2.6,0],.32,.22,bark)];
 for(const [x,z] of [[-1,.3],[-.4,.8],[.3,.95],[.9,.4],[.85,-.5],[-.1,-.9],[-.8,-.5]])
  parts.push(limb(THREE,[x*.12,.55,z*.12],[x*.95,.02,z*.95],.22,.05,dark));
 for(const [x,y,z] of [[-1.5,2.4,.3],[-1.2,2.9,.2],[.4,3.6,.2],[1.6,2.6,.3],[-1,3.2,-.7],[1.2,3.1,-.6],[-.5,3.9,-.2]])
  parts.push(limb(THREE,[0,1.5,0],[x,y,z],.2,.07,bark));
 return merged(THREE,parts);
}
const VERTEX=`attribute vec3 iPos,iCol;attribute vec4 iCell;attribute vec2 iSize,iSway;attribute float iTurn;varying vec2 vUv;varying vec3 vCol;uniform vec2 uWind;
void main(){float a=iSway.x*uWind.y,t=uWind.x,ph=iSway.y;
 vec4 mv=viewMatrix*vec4(iPos+vec3(sin(t*1.3+ph+iPos.y),sin(t*2.1+ph)*.4,cos(t*1.1+ph)*.6)*a,1.);
 // Clusters at the same distance keep a fixed order instead of flickering.
 mv.z+=min(.05,.1*iSize.x)*fract(dot(iPos,vec3(12.9,78.2,37.7)));
 vec2 q=position.xy*iSize;float c=cos(iTurn),s=sin(iTurn);mv.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
 vUv=iCell.xy+uv*iCell.zw;vCol=iCol;gl_Position=projectionMatrix*mv;}`;
const FRAGMENT=`uniform sampler2D map;varying vec2 vUv;varying vec3 vCol;
void main(){vec4 t=texture2D(map,vUv);${CUTOUT_3D_V1}
 gl_FragColor=vec4(t.rgb*vCol,min(cut,1.));
 #include <colorspace_fragment>
}`;
export function createExplorationTrees3DV1(THREE,{onReady}={}){
 const feet=new Map(),sheets=new Map(),trunk=trunkGeometry(THREE);
 // Shared by every foliage: time in seconds, strength (1 as drawn by the author).
 const wind={value:new THREE.Vector2(0,1)};
 const models=createExplorationTreeModels3DV1(THREE,{onReady,wind});let solid=null;
 function crown(group,disposables,map,cards){
  const quad=new THREE.PlaneGeometry(1,1),leaves=new THREE.InstancedBufferGeometry();
  leaves.index=quad.index;leaves.setAttribute('position',quad.attributes.position);leaves.setAttribute('uv',quad.attributes.uv);
  for(const [name,data,width] of [['iPos',cards.pos,3],['iSize',cards.size,2],['iCell',cards.cell,4],['iTurn',cards.turn,1],['iSway',cards.sway,2],['iCol',cards.col,3]])
   leaves.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(data),width));
  leaves.instanceCount=cards.turn.length;
  const material=new THREE.ShaderMaterial({uniforms:{map:{value:map},uWind:wind},vertexShader:VERTEX,fragmentShader:FRAGMENT,...CUTOUT_MATERIAL_3D_V1});
  const mesh=new THREE.Mesh(leaves,material);mesh.frustumCulled=false;group.add(mesh);disposables.push(leaves,material);
 }
 function grouped(group,disposables,geometry,material,matrices){
  const mesh=groupedMesh3DV1(THREE,geometry,material,matrices);group.add(mesh);disposables.push(mesh);
 }
 return Object.freeze({
  wind,
  // False while the drawings of a model are on their way: show the picture.
  ready:style=>style in STYLES?!!models.picture(BARK):models.ready(style),
  // trees: [{id,style,x,y,z,height,turn}] in scene units.
  build(trees,at){
   const footprints=new Map(),group=new THREE.Group(),dummy=new THREE.Object3D(),disposables=[],v=new THREE.Vector3();
   for(const style of new Set(trees.map(t=>t.style))){
    const list=trees.filter(t=>t.style===style),drawn=!(style in STYLES),cards={pos:[],size:[],cell:[],turn:[],sway:[],col:[]};
    const scales=list.map(t=>drawn?models.scaleFor(style,t.height):t.height/HEIGHT);
    // A walker bumps into the foot of the trunk, not into the foliage.
    if(!feet.has(style))feet.set(style,modelFootprint3DV1((drawn?models.trunkOf(style):[trunk]).map(g=>g.attributes.position.array),drawn?.12:.2));
    const matrices=list.map((t,i)=>{dummy.position.set(t.x,t.y,t.z);
     // A drawn trunk has a front: it only turns a little.
     dummy.rotation.set(0,drawn?(t.turn/6.28-.5)*.5:t.turn,0);
     const foot=feet.get(style);if(t.id&&foot)footprints.set(t.id,placedFootprint3DV1(foot,{x:t.x,z:t.z,turn:dummy.rotation.y,scaleX:scales[i],scaleZ:scales[i]},at));
     dummy.scale.setScalar(scales[i]);dummy.updateMatrix();return dummy.matrix.clone();});
    if(drawn){
     const shape=models.shapeOf(style);
     for(const s of shape.solids)grouped(group,disposables,s.geometry,s.material,matrices);
     if(shape.crown){
      matrices.forEach((m,i)=>{for(const c of shape.crown.cards){
       v.set(c.x,c.y,c.z).applyMatrix4(m);cards.pos.push(v.x,v.y,v.z);cards.size.push(c.size[0]*scales[i],c.size[1]*scales[i]);
       cards.cell.push(...c.cell);cards.turn.push(c.turn);cards.sway.push(c.sway[0]*scales[i],c.sway[1]+i*1.7);cards.col.push(...c.color);
      }});
      crown(group,disposables,shape.crown.map,cards);
     }
     continue;
    }
    if(!solid){const map=models.picture(BARK);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.needsUpdate=true;solid=solidMaterial3DV1(THREE,{map});}
    grouped(group,disposables,trunk,solid,matrices);
    if(!sheets.has(style))sheets.set(style,foliageSheet(THREE,STYLES[style].crown));
    const rnd=seeded(7),low=new THREE.Color('#7d9aa6'),high=new THREE.Color('#ffffff'),tone=new THREE.Color();
    matrices.forEach((m,i)=>{for(const [x,y,z,r] of CLUMPS){
     v.set(x,y,z).applyMatrix4(m);cards.pos.push(v.x,v.y,v.z);
     const size=r*2.25*scales[i];cards.size.push(size,size);cards.cell.push(Math.floor(rnd()*4)*.25,0,.25,1);
     cards.turn.push(0);cards.sway.push(size*.02,x*9+y*5+i*1.7);
     tone.copy(low).lerp(high,Math.max(0,Math.min(1,(y-1.8)/2.4+(rnd()-.5)*.2)));cards.col.push(tone.r,tone.g,tone.b);
    }});
    crown(group,disposables,sheets.get(style),cards);
   }
   return Object.freeze({group,footprints,dispose(){for(const d of disposables)d.dispose();}});
  },
  dispose(){models.dispose();solid?.dispose();for(const t of sheets.values())t.dispose();}
 });
}
