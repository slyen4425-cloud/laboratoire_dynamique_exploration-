// Optional 3D picture of the running 2.5D session. It only reads a snapshot:
// movement, portals and encounters stay in Exploration, which also reads the
// ground taken by the models (`footprints`) while the hero walks.
import {createExploration3DWeatherV1} from './exploration-3d-weather-v1.js';
import {
 buildExplorationGround3DV1,buildExplorationSlopes3DV1,buildExplorationRim3DV1,explorationWater3DV1,
 explorationOutsideLevel3DV1,explorationHeight3DV1,EXPLORATION_3D_UNIT as U
} from './exploration-3d-ground-v1.js';
import {createExplorationTrees3DV1,explorationTreeStyle3DV1} from './exploration-3d-trees-v1.js';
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
 const objects=createExplorationObjects3DV1(THREE,{texture,onReady:()=>{sceneryKey=null;}});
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

 // ---- ground and water ----
 let ground=null,groundKey=null,water=null,origin={width:0,height:0};
 const toX=x=>(x-origin.width/2)/U,toZ=y=>(y-origin.height/2)/U;
 // Scene units to map pixels, the way back of toX and toZ.
 const toMap=Object.assign((x,z)=>({x:x*U+origin.width/2,y:z*U+origin.height/2}),{unit:U});
 const waterPicture=paintedCanvas(256,(g,s)=>{
  g.fillStyle='#2f8fb5';g.fillRect(0,0,s,s);g.lineCap='round';
  for(let i=0;i<60;i++){
   const x=(i*97)%s,y=(i*53)%s;g.strokeStyle=i%3?'rgba(190,235,245,.35)':'rgba(20,90,130,.35)';g.lineWidth=2+i%3;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+14,y-6,x+30,y);g.stroke();
  }
 });
 function setGround(data){
  if(groundKey===data.key)return;groundKey=data.key;
  release(ground);ground=new THREE.Group();scene.add(ground);
  const {terrain,tile,corridors}=data;
  const pools=explorationWater3DV1(terrain);
  const built=buildExplorationGround3DV1({terrain:{width:terrain.width,height:terrain.height,levels:pools.levels},tileWidth:tile.width,tileHeight:tile.height,lift:data.lift,corridors});
  origin={width:built.width,height:built.height};
  for(const [key,old] of textures)if(old.userData.ground){old.dispose();textures.delete(key);}
  const picture=texture(data.picture);picture.userData.ground=true;
  const rock=texture(rockPicture(data.rock),{repeat:true});rock.userData.ground=true;
  const mesh=(part,material)=>{
   if(!part.position.length)return;
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.position,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));
   const m=new THREE.Mesh(geometry,material);m.userData.own=true;ground.add(m);
  };
  const basic=(map,color=0xffffff)=>new THREE.MeshBasicMaterial({map,color,side:THREE.DoubleSide});
  mesh(built.tops,basic(picture));
  mesh(built.lips,basic(picture,0xc4c4ae));
  mesh(built.walls,basic(rock,0xe4e4e4));
  const slopes=buildExplorationSlopes3DV1({corridors,width:built.width,height:built.height,levelAt:data.levelAt});
  mesh(slopes.top,basic(picture,0xeee6d8));mesh(slopes.walls,basic(rock,0xd0d0d0));
  const outside=explorationOutsideLevel3DV1(terrain);
  mesh(buildExplorationRim3DV1({terrain,tileWidth:tile.width,tileHeight:tile.height,outside}),basic(rock,0xd8d8d8));
  const wet={position:[],uv:[]};
  for(const cell of pools.cells){
   const h=explorationHeight3DV1(cell.level)-.14,x0=cell.col*tile.width,x1=x0+tile.width,y0=cell.row*tile.height,y1=y0+tile.height;
   for(const [x,y] of [[x0,y0],[x1,y1],[x1,y0],[x0,y0],[x0,y1],[x1,y1]]){wet.position.push(toX(x),h,toZ(y));wet.uv.push(x/160,y/160);}
  }
  const waterMap=texture(waterPicture,{repeat:true});
  water=waterMap;
  mesh(wet,new THREE.MeshBasicMaterial({map:waterMap,transparent:true,opacity:.86,side:THREE.DoubleSide}));
  // The base material continues around the map, so the horizon is never empty.
  const far=140,w=built.width/U/2-.05,h=built.height/U/2-.05,y=explorationHeight3DV1(outside)-.02,meadow={position:[],uv:[]};
  for(const [x0,z0,x1,z1] of [[-far,-far,far,-h],[-far,h,far,far],[-far,-h,-w,h],[w,-h,far,h]])
   for(const [x,z] of [[x0,z0],[x1,z1],[x1,z0],[x0,z0],[x0,z1],[x1,z1]]){meadow.position.push(x,y,z);meadow.uv.push(x/1.76,-z/1.76);}
  let around=null;
  if(data.texture){around=new THREE.Texture(data.texture);around.colorSpace=THREE.SRGBColorSpace;around.wrapS=around.wrapT=THREE.RepeatWrapping;
   around.anisotropy=8;around.needsUpdate=true;around.userData.ground=true;textures.set({},around);}
  mesh(meadow,around?basic(around,0xd6d6d6):new THREE.MeshBasicMaterial({color:data.skirtColor}));
 }

 // ---- objects and vegetation ----
 let scenery=null,sceneryKey=null,boards=[],forest=null,village=null,animated=[],footprints=null;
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
 function setScenery(data,vegetation){
  if(sceneryKey===data.key+'|'+vegetation)return;sceneryKey=data.key+'|'+vegetation;
  release(scenery);forest?.dispose();village?.dispose();boards=[];animated=[];
  scenery=new THREE.Group();scene.add(scenery);
  const planted=[],built=[],solid=new Map();
  // Flat pictures placed on the same line would share one plane and flicker:
  // each one gets its own small, fixed offset.
  let rank=0;const apart=()=>(++rank*.618%1-.5)*.08;
  for(const o of data.objects){
   if(o.climb){
    // Just above the ground slope, which must not show between two steps.
    const c=o.climb,model=explorationObjectModel3DV1(o.assetId),low=explorationHeight3DV1(c.bottomLevel);
    if(model&&objects.ready(model))built.push({model,x:toX(c.foot.x+c.ux*c.length/2),y:low+.06,z:toZ(c.foot.y+c.uy*c.length/2),
     facing:Math.atan2(-c.ux,-c.uy),length:c.length/U,across:c.width/U,rise:explorationHeight3DV1(c.topLevel)-low});
    continue;
   }
   const x=toX(o.x),z=toZ(o.y),floor=explorationHeight3DV1(o.level),y=explorationHeight3DV1(o.level+o.lift),w=o.width/U,h=o.height/U;
   if(o.deck){
    const model=explorationObjectModel3DV1(o.assetId);
    if(model&&objects.ready(model))built.push({model,x,y:y+.03,z,angle:o.angle,length:o.deck.length/U,across:o.deck.width/U});
    else bridge(scenery,o);
    continue;
   }
   const style=vegetation==='3d'&&o.kind==='tree'?explorationTreeStyle3DV1(o.assetId):null;
   if(style&&trees.ready(style)){
    planted.push({id:o.contact&&o.id,style,x,y,z,height:h,turn:(Math.abs(Math.sin(o.x*12.9+o.y*78.2))*6.28)});
    blob(scenery,x,floor,z,w*.32,w*.24);continue;
   }
   const model=o.frame?null:explorationObjectModel3DV1(o.assetId,vegetation);
   if(model&&objects.ready(model)){
    built.push({id:o.contact&&o.id,model,image:o.image,x,y,z:model.type==='plant'?z+apart():z,turn:model.type==='plant'?apart()*8:0,width:w,height:h,angle:o.angle,flipX:o.flipX});
    const house=['house','round'].includes(model.type);
    blob(scenery,x,floor,z-(house?w*.3:0),w*(house?.56:.46),w*(house?.42:.2));continue;
   }
   // Without a model, the object keeps its authored picture, facing the camera.
   let image=o.image,map;
   if(o.frame){
    image=o.frame.canvas;map=canvasTexture(image);animated.push({o,map});
   }else map=texture(image);
   const material=new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.3,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(plane,material);mesh.userData.own=true;
   mesh.position.set(x+apart(),y-o.footOffset/U,z+apart());mesh.scale.set(o.flipX?-w:w,h,1);mesh.rotation.order='YXZ';mesh.rotation.z=-o.angle;
   scenery.add(mesh);
   // The picture turns with the camera around the middle of its volume and stays
   // on the near side of it, so the hero never walks across the drawing.
   const foot=o.contact?pictureFootprint3DV1(o.contact,o.kind==='rock'?o.width*.8:0):null;
   if(foot)solid.set(o.id,foot);
   boards.push({mesh,x:mesh.position.x,z:mesh.position.z,w,h,
    volume:foot&&o.angle===0?{x:toX(foot.x),z:toZ(foot.y),a:foot.length/U/2,b:foot.width/U/2}:null});
   if(o.kind==='tree'||o.kind==='rock'||o.kind==='building')blob(scenery,x,floor,z-(o.kind==='building'?w*.06:0),w*(o.kind==='building'?.46:.36),w*.13);
  }
  forest=trees.build(planted,toMap);scenery.add(forest.group);village=objects.build(built,toMap);scenery.add(village.group);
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
  draw({width,height,dpr,ground:groundData,scenery:sceneryData,vegetation,actors:actorList,portals,hero,yaw,zoom,time,weather,seeThrough=true}){
   if(size.width!==width||size.height!==height||size.dpr!==dpr){
    size={width,height,dpr};renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
    camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
   }
   const changed=groundKey!==groundData.key;
   setGround(groundData);setScenery(sceneryData,vegetation);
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
    if(b.volume){
     const v=b.volume,near=Math.hypot(v.a*fx,v.b*fz)-v.b,dx=b.x-v.x,dz=b.z-v.z-v.b;
     b.mesh.position.x=v.x+dx*fz+(v.b+near+dz)*fx;b.mesh.position.z=v.z-dx*fx+(v.b+near+dz)*fz;
    }
   }
   if(water)water.offset.set((time*.02)%1,(time*.013)%1);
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
  stats(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,trees:scenery?forest.group.children.length:0};},
  dispose(){release(ground);release(scenery);forest?.dispose();village?.dispose();trees.dispose();air.dispose();objects.dispose();for(const t of textures.values())t.dispose();renderer.dispose();}
 });
}
