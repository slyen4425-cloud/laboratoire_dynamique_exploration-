// Optional 3D picture of the running 2.5D session. It only reads a snapshot:
// movement, portals and encounters stay in Exploration, which also reads the
// ground taken by the models (`footprints`) while the hero walks.
import {explorationPlant3DV1} from './exploration-3d-plants-v1.js';
import {createExploration3DWeatherV1} from './exploration-3d-weather-v1.js';
import {
 buildExplorationGround3DV1,buildExplorationSlopes3DV1,buildExplorationHills3DV1,explorationWater3DV1,explorationHeight3DV1,EXPLORATION_3D_STEP,EXPLORATION_3D_UNIT as U
} from './exploration-3d-ground-v1.js';
import {buildExplorationRoadBorders3DV1,EXPLORATION_ROAD_BORDER_PICTURE_3D_V1} from './exploration-3d-road-borders-v1.js';
import {buildExplorationSurroundings3DV1,buildExplorationRim3DV1} from './exploration-3d-surroundings-v1.js';
import {placeExplorationOutskirts3DV1} from './exploration-3d-outskirts-v1.js';
import {EXPLORATION_WATER_DROP_3D_V1,buildExplorationWater3DV1,explorationWaterMaterial3DV1,explorationShore3DV1,explorationDryLand3DV1} from './exploration-3d-water-v1.js';
import {createExplorationTrees3DV1,explorationTreeStyle3DV1} from './exploration-3d-trees-v1.js';
import {buildExplorationRipples3DV1,explorationAfloat3DV1,explorationBob3DV1} from './exploration-3d-floating-v1.js';
import {pictureFootprint3DV1} from './exploration-3d-footprint-v1.js';
import {createExplorationObjects3DV1,explorationObjectModel3DV1} from './exploration-3d-objects-v1.js';

const PITCH=38*Math.PI/180;
// Seen from above, an upright picture looks shorter: characters keep the
// proportions of their drawing on screen.
const UPRIGHT=1/Math.cos(PITCH);
function paintedCanvas(size,paint){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;paint(canvas.getContext('2d'),size);return canvas;
}
function rockPicture(colors){
 return paintedCanvas(128,(g,s)=>{
  g.fillStyle=colors[2];g.fillRect(0,0,s,s);
  for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
   const x=col*32+(row%2)*16,y=row*32,n=(row*7+col*13+40)%3;
   g.fillStyle=colors[n===0?0:1];g.beginPath();g.roundRect(x+2,y+2,28,27,9);g.fill();
   g.fillStyle=colors[0];g.globalAlpha=.5;g.fillRect(x+7,y+5,16,3);g.globalAlpha=1;
  }
 });
}
export function createExploration3DViewV1({THREE,canvas}){
 // Opaque canvas: the softened edges of the foliage must not show the page behind.
 const settings={alpha:false,antialias:true,powerPreference:'high-performance'},context=canvas.getContext('webgl2',settings);
 const renderer=new THREE.WebGLRenderer({canvas,...settings,...(context?{context}:{})});
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.5,260);
 const sky=new THREE.Color('#9cc9e8');scene.background=sky;scene.fog=new THREE.Fog(sky,45,110);
 const plane=new THREE.PlaneGeometry(1,1).translate(0,.5,0),flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const textures=new Map(),trees=createExplorationTrees3DV1(THREE,{onReady:()=>{sceneryKey=null;}});
 function texture(image,{repeat=false}={}){
  let out=textures.get(image);
  if(!out){
   out=new THREE.Texture(image);out.colorSpace=THREE.SRGBColorSpace;out.anisotropy=4;
   if(repeat)out.wrapS=out.wrapT=THREE.RepeatWrapping;
   out.needsUpdate=true;textures.set(image,out);
  }
  return out;
 }
 const objects=createExplorationObjects3DV1(THREE,{texture,wind:trees.wind,onReady:()=>{sceneryKey=null;}});
 const canvasTexture=(image,options)=>texture(image,options);
 const shadowPicture=paintedCanvas(128,(g,s)=>{
  const fill=g.createRadialGradient(s/2,s/2,4,s/2,s/2,s/2-2);fill.addColorStop(0,'rgba(0,0,0,.5)');fill.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=fill;g.fillRect(0,0,s,s);
 });
 const shadowMaterial=new THREE.MeshBasicMaterial({map:canvasTexture(shadowPicture),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
 function blob(parent,x,y,z,rx,rz){const m=new THREE.Mesh(flat,shadowMaterial);m.position.set(x,y+.03,z);m.scale.set(rx*2,1,rz*2);parent.add(m);return m;}
 function release(group){
  if(!group)return;scene.remove(group);
  group.traverse(o=>{
   if(o.geometry&&o.geometry!==plane&&o.geometry!==flat&&!o.isInstancedMesh&&!o.geometry.isInstancedBufferGeometry)o.geometry.dispose();
   if(o.userData.own)o.material.dispose();
  });
 }

 // The picture which dresses the road borders, asked for by the first of them.
 // Until it comes, they are not shown.
 let bordersPicture=null;const borders=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,alphaTest:.5,alphaToCoverage:true,visible:false});
 function borderMaterial(){
  if(!bordersPicture){
   bordersPicture=new Image();
   bordersPicture.onload=()=>{borders.map=texture(bordersPicture,{repeat:true});borders.visible=true;borders.needsUpdate=true;};
   bordersPicture.src=new URL(`../../assets/exploration/objects/${EXPLORATION_ROAD_BORDER_PICTURE_3D_V1}.webp`,import.meta.url).href;
  }
  return borders;
 }
 // ---- ground and water ----
 let ground=null,groundKey=null,around=null,waters=[],surfaces=new Map(),origin={width:0,height:0};
 const toX=x=>(x-origin.width/2)/U,toZ=y=>(y-origin.height/2)/U;
 // Scene units to map pixels, the way back of toX and toZ.
 const toMap=Object.assign((x,z)=>({x:x*U+origin.width/2,y:z*U+origin.height/2}),{unit:U});
 function setGround(data,outskirts,exits){
  if(groundKey===data.key+'|'+outskirts)return;groundKey=data.key+'|'+outskirts;sceneryKey=null;
  release(ground);ground=new THREE.Group();scene.add(ground);
  const {terrain,tile,corridors}=data;
  const pools=explorationWater3DV1(terrain);
  surfaces=new Map(pools.cells.map(c=>[c.row*terrain.width+c.col,explorationHeight3DV1(c.level)-EXPLORATION_WATER_DROP_3D_V1]));
  surfaces.at=(x,y)=>surfaces.get(Math.floor(y/tile.height)*terrain.width+Math.floor(x/tile.width));
  const built=buildExplorationGround3DV1({terrain:{width:terrain.width,height:terrain.height,levels:pools.levels},tileWidth:tile.width,tileHeight:tile.height,lift:data.lift,corridors,faceAt:data.faceAt});
  origin={width:built.width,height:built.height};
  for(const [key,old] of textures)if(old.userData.ground){old.dispose();textures.delete(key);}
  // Beyond the edge the ground picture goes on as in a mirror, without a seam.
  const picture=texture(data.picture);picture.userData.ground=true;picture.wrapS=picture.wrapT=THREE.MirroredRepeatWrapping;
  // The cliffs of the 2.5D map: its own rock, or the wall painted on a relief.
  const cladding=id=>{
   const {image,span}=data.faces.get(id)??{image:rockPicture(data.rock),span:[55,52]},map=texture(image,{repeat:true});
   map.userData.ground=true;map.repeat.set(1/span[0],1/span[1]);return map;
  };
  const rock=cladding('rock');
  const mesh=(part,material,order=0)=>{
   if(!part.position.length)return;
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.position,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));
   if(part.tone)geometry.setAttribute('color',new THREE.Float32BufferAttribute(part.tone,3));
   const m=new THREE.Mesh(geometry,material);m.userData.own=material!==borders;m.renderOrder=order;ground.add(m);
  };
  const basic=(map,color=0xffffff)=>new THREE.MeshBasicMaterial({map,color,side:THREE.DoubleSide});
  mesh(built.tops,basic(picture));
  mesh(built.lips,basic(picture,0xc4c4ae));
  const face=map=>{const m=basic(map);m.vertexColors=true;return m;};
  mesh(built.walls,face(rock));for(const [id,part] of built.clad)mesh(part,face(cladding(id)));
  for(const [id,part] of buildExplorationHills3DV1({hills:data.hills,...origin,lift:data.lift})){
   const flank=face(cladding(id));Object.assign(flank,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});mesh(part,flank);
  }
  const slopes=buildExplorationSlopes3DV1({corridors,width:built.width,height:built.height,levelAt:data.levelAt});
  mesh(slopes.top,basic(picture,0xeee6d8));mesh(slopes.walls,basic(rock,0xd0d0d0));
  if(data.borders.length){
   // The ground under a border: its plateau, or the slope it climbs.
   const groundAt=(x,y)=>{
    if(x<0||y<0||x>=origin.width||y>=origin.height)return null;
    const c=corridors.find(c=>{const dx=x-c.foot.x,dy=y-c.foot.y,along=dx*c.ux+dy*c.uy;return along>=0&&along<=c.length&&Math.abs(dy*c.ux-dx*c.uy)<=c.width/2;});
    const level=c?c.bottomLevel+(c.topLevel-c.bottomLevel)*((x-c.foot.x)*c.ux+(y-c.foot.y)*c.uy)/c.length:data.levelAt(x,y);
    return (explorationHeight3DV1(level??2)+data.lift(x,y)*EXPLORATION_3D_STEP)*U;
   };
   const part=buildExplorationRoadBorders3DV1({lines:data.borders,groundAt,place:(x,y,h)=>[toX(x),h/U,toZ(y)]});
   mesh(part,borderMaterial());
  }
  around=buildExplorationSurroundings3DV1({stream:outskirts!=='none',exits,terrain,levels:pools.levels,pools:pools.cells,tileWidth:tile.width,tileHeight:tile.height,lift:data.lift});
  const land=basic(picture);land.vertexColors=true;mesh(around.ground,land);
  mesh(buildExplorationRim3DV1({terrain,levels:pools.levels,tileWidth:tile.width,tileHeight:tile.height,edge:around.edge}),basic(rock,0xd8d8d8));
  for(const w of waters)w.dispose();waters=[];
  const {water}=data,cells=[...pools.cells,...around.cells],size={tileWidth:tile.width,tileHeight:tile.height};
  const shore=cells.length?explorationShore3DV1({cells,...size,dry:explorationDryLand3DV1({...origin,bankAt:built.bankAt,groundAt:around.at})}):null;
  for(const [id,part] of buildExplorationWater3DV1({terrain,cells,materials:water.materials,...size,pattern:water.pattern})){
   const look=explorationWaterMaterial3DV1(THREE,{lava:id==='water.lava',foamPct:water.foamPct,shore,mask:part.mask,over:part.over,...origin});
   mesh(part,look.material,part.over?-1:0);waters.push({dispose:look.dispose,update:time=>look.update(time,water.picture(id,time))});
  }
 }

 // ---- objects and vegetation ----
 let scenery=null,sceneryKey=null,boards=[],forest=null,village=null,animated=[],ripples=null,footprints=null,waiting=0;
 function bridge(group,o){
  const length=o.deck.length/U,width=o.deck.width/U,deck=new THREE.Group();
  deck.position.set(toX(o.x),explorationHeight3DV1(o.level+o.lift)+.05,toZ(o.y));deck.rotation.y=-o.angle;
  const wood=new THREE.MeshBasicMaterial({color:'#b98449'}),gap=new THREE.MeshBasicMaterial({color:'#8d5f33'}),
   stone=new THREE.MeshBasicMaterial({color:'#d2cab7'}),shade=new THREE.MeshBasicMaterial({color:'#a89f8c'});
  const box=(w,h,d,material,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);deck.add(m);};
  const planks=Math.max(4,Math.round(length/.35));
  for(let i=0;i<planks;i++)box(length/planks-.03,.12,width,i%2?wood:gap,-length/2+(i+.5)*length/planks,-.07,0);
  for(const side of [-1,1]){
   box(length,.3,.2,stone,0,.02,side*(width/2+.1));box(length,.08,.14,stone,0,.5,side*(width/2+.1));
   for(let i=0;i<=6;i++)box(.14,.45,.16,shade,-length/2+i*length/6,.27,side*(width/2+.1));
  }
  deck.traverse(m=>{if(m.isMesh)m.userData.own=true;});
  group.add(deck);
 }
 function setScenery(data,vegetation,outskirts,portals){
  if(sceneryKey===data.key+'|'+vegetation)return;sceneryKey=data.key+'|'+vegetation;
  release(scenery);forest?.dispose();village?.dispose();ripples?.dispose();boards=[];animated=[];
  scenery=new THREE.Group();scene.add(scenery);
  const planted=[],built=[],waves=[],solid=new Map();
  // Flat pictures placed on the same line would share one plane and flicker:
  // each one gets its own small, fixed offset.
  // Models whose drawings are still on their way show their 2.5D picture.
  waiting=0;const here=(owner,what)=>owner.ready(what)||(waiting++,false);
  let rank=0;const apart=()=>(++rank*.618%1-.5)*.08;
  const outside=placeExplorationOutskirts3DV1({...data,...origin,exits:portals,around,amount:outskirts});
  for(const o of [...data.objects,...outside]){
   if(o.climb){
    // Just above the ground slope, which must not show between two steps.
    const c=o.climb,model=explorationObjectModel3DV1(o.assetId),low=explorationHeight3DV1(c.bottomLevel);
    if(model&&here(objects,model))built.push({model,x:toX(c.foot.x+c.ux*c.length/2),y:low+.06,z:toZ(c.foot.y+c.uy*c.length/2),
     facing:Math.atan2(-c.ux,-c.uy),length:c.length/U,across:c.width/U,rise:explorationHeight3DV1(c.topLevel)-low});
    continue;
   }
   const x=toX(o.x),z=toZ(o.y),floor=explorationHeight3DV1(o.level),w=o.width/U,h=o.height/U;
   // An object set to float or sink lies on the water instead of the ground.
   const surface=o.water?surfaces.at(o.x,o.y):undefined,water=surface===undefined?null:o.water,y=water?surface+o.lift*EXPLORATION_3D_STEP:explorationHeight3DV1(o.level+o.lift);
   const afloat=water&&explorationAfloat3DV1(water.settings,h),shade=(...at)=>{if(!water)blob(scenery,...at);};
   if(o.deck){
    const model=explorationObjectModel3DV1(o.assetId);
    if(model&&here(objects,model))built.push({model,x,y:y+.03,z,angle:o.angle,length:o.deck.length/U,across:o.deck.width/U});
    else bridge(scenery,o);
    continue;
   }
   const plant=vegetation==='3d'?explorationPlant3DV1(o.assetId):null,style=plant??(vegetation==='3d'&&o.kind==='tree'?explorationTreeStyle3DV1(o.assetId):null);
   if(style&&here(trees,style)){
    planted.push({id:!plant&&o.contact&&o.id,style,x,y:y-(afloat?.sink??0),z:plant?z+apart():z,height:h,turn:(Math.abs(Math.sin(o.x*12.9+o.y*78.2))*6.28)});
    if(water)waves.push({x,y,z,turn:0,a:w*.2,b:w*.14,...water});
    shade(x,floor,z,w*(plant?.42:.32),w*(plant?.2:.24));continue;
   }
   // Plants follow the choice between pictures and 3D trees.
   const found=explorationObjectModel3DV1(o.assetId),plantish=found?.type==='water_plant',model=plantish&&vegetation!=='3d'?null:found;
   if(model&&here(objects,model)){
    built.push({id:o.contact&&o.id,model,image:o.image,x,y,z,turn:0,width:w,height:h,angle:o.angle,flipX:o.flipX,water});
    if(plantish){if(!model.flat)shade(x,floor,z,w*.3,w*.18);continue;}
    if(model.type==='kerb')continue;
    const house=['house','round','snow','mill','arena'].includes(model.type);
    shade(x,floor,z-(house?w*.3:0),w*(house?.56:.46),w*(house?.42:.2));continue;
   }
   // Without a model, the object keeps its authored picture, facing the camera.
   let image=o.image,map;
   if(o.frame){
    image=o.frame.canvas;map=canvasTexture(image);animated.push({o,map});
   }else map=texture(image);
   const material=new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.3,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(plane,material);mesh.userData.own=true;
   mesh.position.set(x+apart(),y-o.footOffset/U-(afloat?.sink??0),z+apart());mesh.scale.set(o.flipX?-w:w,h,1);mesh.rotation.order='YXZ';mesh.rotation.z=-o.angle;
   scenery.add(mesh);
   // The picture turns with the camera around the middle of its volume and stays
   // on the near side of it, so the hero never walks across the drawing.
   const foot=o.contact?pictureFootprint3DV1(o.contact,o.kind==='rock'?o.width*.8:0):null;
   if(foot)solid.set(o.id,foot);
   if(water)waves.push({x,y,z,turn:0,a:w*.34,b:w*.14,...water});
   boards.push({mesh,afloat,y:mesh.position.y,x:mesh.position.x,z:mesh.position.z,w,h,
    volume:foot&&o.angle===0?{x:toX(foot.x),z:toZ(foot.y),a:foot.length/U/2,b:foot.width/U/2}:null});
   if(o.kind==='tree'||o.kind==='rock'||o.kind==='building')shade(x,floor,z-(o.kind==='building'?w*.06:0),w*(o.kind==='building'?.46:.36),w*.13);
  }
  forest=trees.build(planted,toMap);scenery.add(forest.group);village=objects.build(built,toMap);scenery.add(village.group);
  ripples=buildExplorationRipples3DV1(THREE,[...waves,...village.ripples]);scenery.add(ripples.group);
  for(const part of [forest,village])for(const [id,foot] of part.footprints)solid.set(id,foot);
  footprints=Object.freeze([...solid.values()]);
 }

 // ---- actors and portals ----
 const actors=new Map(),rings=new Map();
 function syncActors(list,yaw,dt){
  const seen=new Set();
  for(const a of list){
   seen.add(a.id);
   let entry=actors.get(a.id);
   if(!entry){
    const map=new THREE.CanvasTexture(a.canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;
    const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.05,side:THREE.DoubleSide}));
    const shadow=blob(scene,0,0,0,.4,.28);
    scene.add(mesh);entry={mesh,shadow,map,revision:-1,lift:a.lift};actors.set(a.id,entry);
   }
   if(entry.revision!==a.revision){entry.map.needsUpdate=true;entry.revision=a.revision;}
   const x=toX(a.x),z=toZ(a.y),size=a.size/U,tall=size*UPRIGHT;
   // Stepping on a raised or lowered bridge is a short climb, not a jump.
   entry.lift+=(a.lift-entry.lift)*Math.min(1,dt*12);
   const y=explorationHeight3DV1(a.level+entry.lift);
   // The canvas keeps the actor's foot at its anchor line.
   entry.mesh.position.set(x,y-tall*(1-a.footLine),z);entry.mesh.scale.set(size,tall,1);entry.mesh.rotation.y=yaw;
   entry.shadow.position.set(x,y+.04,z);
  }
  for(const [id,entry] of actors)if(!seen.has(id)){
   scene.remove(entry.mesh,entry.shadow);entry.mesh.material.dispose();entry.map.dispose();actors.delete(id);
  }
 }
 const air=createExploration3DWeatherV1(THREE);scene.add(air.points);
 // The hero, drawn again wherever something hides him; the scenery stays whole.
 const hidden=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({transparent:true,opacity:.55,alphaTest:.1,depthFunc:THREE.GreaterDepth,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 hidden.renderOrder=5;hidden.visible=false;scene.add(hidden);
 function showHidden(mesh){
  if(!(hidden.visible=!!mesh))return;
  if(hidden.material.map!==mesh.material.map){hidden.material.map=mesh.material.map;hidden.material.needsUpdate=true;}
  hidden.position.copy(mesh.position);hidden.scale.copy(mesh.scale);hidden.rotation.copy(mesh.rotation);
 }
 const ringGeometry=new THREE.TorusGeometry(.55,.07,8,28).rotateX(-Math.PI/2),ringMaterial=new THREE.MeshBasicMaterial({color:0x8fe8ff});
 function syncPortals(list){
  const seen=new Set();
  for(const p of list){
   seen.add(p.id);
   let ring=rings.get(p.id);if(!ring){ring=new THREE.Mesh(ringGeometry,ringMaterial);scene.add(ring);rings.set(p.id,ring);}
   ring.position.set(toX(p.x),explorationHeight3DV1(p.level)+.1,toZ(p.y));
  }
  for(const [id,ring] of rings)if(!seen.has(id)){scene.remove(ring);rings.delete(id);}
 }

 const focus=new THREE.Vector3(),want=new THREE.Vector3(),projected=new THREE.Vector3();
 let focused=false,size={width:0,height:0,dpr:0},last=0;
 return Object.freeze({
  draw({width,height,dpr,ground:groundData,scenery:sceneryData,vegetation,actors:actorList,portals,hero,yaw,zoom,time,weather,seeThrough=true,outskirts='normal'}){
   if(size.width!==width||size.height!==height||size.dpr!==dpr){
    size={width,height,dpr};renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
    camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
   }
   const before=groundKey;
   setGround(groundData,outskirts,portals);setScenery(sceneryData,vegetation,outskirts,portals);
   const changed=groundKey!==before;
   for(const {o,map} of animated)if(o.frame.update(time))map.needsUpdate=true;
   const dt=Math.min(.1,Math.max(0,time-last));last=time;
   syncActors(actorList,yaw,dt);showHidden(seeThrough&&actors.get('hero')?.mesh);syncPortals(portals);
   want.set(toX(hero.x),explorationHeight3DV1(hero.level+(hero.lift??0))+1.1,toZ(hero.y));
   if(changed||!focused||focus.distanceTo(want)>6){focus.copy(want);focused=true;}else focus.lerp(want,Math.min(1,dt*9));
   const distance=25/Math.max(.9,zoom)*(camera.aspect<1?1.2:1),level=Math.cos(PITCH)*distance;
   const near=Math.max(.5,distance*.15);if(Math.abs(camera.near-near)>.01){camera.near=near;camera.updateProjectionMatrix();}
   camera.position.set(focus.x+Math.sin(yaw)*level,focus.y+Math.sin(PITCH)*distance,focus.z+Math.cos(yaw)*level);
   camera.lookAt(focus);
   const fx=Math.sin(yaw),fz=Math.cos(yaw);
   for(const b of boards){
    b.mesh.rotation.y=yaw;
    if(b.afloat?.bob)b.mesh.position.y=b.y+explorationBob3DV1(b.afloat,b.x,b.z,time).y;
    if(b.volume){
     const v=b.volume,near=Math.hypot(v.a*fx,v.b*fz)-v.b,dx=b.x-v.x,dz=b.z-v.z-v.b;
     b.mesh.position.x=v.x+dx*fz+(v.b+near+dz)*fx;b.mesh.position.z=v.z-dx*fx+(v.b+near+dz)*fz;
    }
   }
   for(const w of waters)w.update(time);
   objects.update(time);ripples?.update(time);
   trees.wind.value.set(time,(weather?.windPct??20)/50);
   air.update(weather,{focus,time,camera,pixels:height*dpr});
   renderer.render(scene,camera);
  },
  // CSS position, inside the 3D canvas, of a map point.
  project(x,y,level){
   projected.set(toX(x),explorationHeight3DV1(level),toZ(y)).project(camera);
   return {x:(projected.x+1)/2*size.width,y:(1-projected.y)/2*size.height};
  },
  // Ground taken by the models, in map pixels. A new list when they change.
  get footprints(){return footprints;},
  // False while some models still show their picture.
  get complete(){return !!scenery&&sceneryKey!==null&&!waiting&&(!bordersPicture||bordersPicture.complete);},
  stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,trees:scenery?forest.group.children.length:0};},
  dispose(){release(ground);borders.dispose();release(scenery);for(const w of waters)w.dispose();forest?.dispose();village?.dispose();ripples?.dispose();trees.dispose();air.dispose();objects.dispose();for(const t of textures.values())t.dispose();renderer.dispose();}
 });
}
