// Player side of the 3D option: device preference, lazy loading, buttons and
// camera rotation. three.js is only downloaded by someone who asks for 3D.
import {resolveExplorationRenderV1,readExplorationUniverseRenderV1,explorationUniverseRenderKeyV1} from '../world/exploration-render-settings-v1.js';

export const EXPLORATION_3D_PREFERENCE_KEY='gensrpg.exploration.view3d.v1';

export function createExploration3DControllerV1({host,storage,getWorld,isShown,requestDraw,notify,
  universeId=null,menuOwned=false,events=globalThis.window,
  load=()=>Promise.all([import('../render3d/vendor/three.module.min.js'),import('../render3d/exploration-3d-view-v1.js')])}){
 let preference={},view=null,loading=null,failed=false,yaw=0,canvas=null,drag=null;
 let universe=null;
 function readChoices(){
  try{preference=JSON.parse(storage?.getItem(EXPLORATION_3D_PREFERENCE_KEY)??'{}')??{};}catch{preference={};}
  universe=readExplorationUniverseRenderV1(storage,universeId);
 }
 readChoices();
 const settings=()=>resolveExplorationRenderV1(getWorld(),preference,universe);
 // The adventure menu (another document) writes the same choices.
 events?.addEventListener('storage',event=>{
  if(event.key!==EXPLORATION_3D_PREFERENCE_KEY&&event.key!==explorationUniverseRenderKeyV1(universeId))return;
  failed=false;readChoices();sync();requestDraw();
 });
 function remember(next){
  preference=next;
  try{storage?.setItem(EXPLORATION_3D_PREFERENCE_KEY,JSON.stringify(next));}catch{/* private browsing: choice lasts the session */}
  sync();requestDraw();
 }
 const bar=document.createElement('div');bar.id='view3d-controls';bar.hidden=true;
 const button=(id,label,action)=>{
  const b=document.createElement('button');b.type='button';b.id=id;b.setAttribute('aria-label',label);b.title=label;
  b.addEventListener('click',event=>{event.stopPropagation();action();b.blur();});bar.append(b);return b;
 };
 const engine=button('view3d-engine','Changer la vue : 2.5D ou 3D',()=>{failed=false;remember({...preference,engine:settings().engine==='3d'?'2.5d':'3d'});});
 const trees=button('view3d-trees','Arbres en 3D ou en images',()=>remember({...preference,vegetation:settings().vegetation==='3d'?'images':'3d'}));
 const left=button('view3d-left','Tourner la caméra à gauche',()=>{yaw-=Math.PI/8;requestDraw();});
 const right=button('view3d-right','Tourner la caméra à droite',()=>{yaw+=Math.PI/8;requestDraw();});
 left.textContent='⟲';right.textContent='⟳';
 host.append(bar);
 function sync(){
  const now=settings(),three=now.engine==='3d'&&!failed;
  engine.textContent=three?(view?'🧊 Vue 3D':'⏳ 3D…'):'🖼 Vue 2.5D';
  engine.setAttribute('aria-pressed',String(three));
  trees.textContent=now.vegetation==='3d'?'🌳 Arbres 3D':'🌳 Arbres images';
  engine.hidden=menuOwned;
  left.hidden=right.hidden=!(three&&view);trees.hidden=menuOwned||left.hidden;
 }
 function fail(error){
  failed=true;console.warn('Vue 3D indisponible',error);hide();sync();
  notify('La vue 3D n’a pas pu démarrer sur cet appareil. La carte reste en 2.5D.');requestDraw();
 }
 function prepare(){
  if(view||loading||failed)return;
  loading=load().then(([THREE,module])=>{
   canvas=document.createElement('canvas');canvas.id='view3d-canvas';canvas.hidden=true;
   canvas.setAttribute('aria-label','Vue 3D de la carte');
   host.insertBefore(canvas,host.firstChild?.nextSibling??null);
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();view=null;canvas.remove();canvas=null;fail('contexte graphique perdu');});
   canvas.addEventListener('pointerdown',event=>{drag={id:event.pointerId,x:event.clientX};canvas.setPointerCapture(event.pointerId);});
   canvas.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;yaw-=(event.clientX-drag.x)*.008;drag.x=event.clientX;requestDraw();});
   for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,()=>{drag=null;});
   view=module.createExploration3DViewV1({THREE,canvas});
   loading=null;sync();requestDraw();
  }).catch(error=>{loading=null;canvas?.remove();canvas=null;fail(error);});
 }
 function hide(){if(canvas)canvas.hidden=true;}
 return Object.freeze({
  settings,sync,
  // The author changed the world's proposal: show it, not an older device choice.
  forgetPreference(){remember({});},
  get active(){return !!(view&&canvas&&!canvas.hidden);},
  get yaw(){return yaw;},
  // Ground taken by the 3D models, or null in 2.5D.
  get footprints(){return this.active?view.footprints:null;},
  // Walking input follows the rotated camera.
  worldIntent(intent){
   if(!this.active||!yaw)return intent;
   const cos=Math.cos(yaw),sin=Math.sin(yaw);
   return {...intent,x:intent.x*cos+intent.y*sin,y:-intent.x*sin+intent.y*cos};
  },
  // Returns true when the frame was painted in 3D.
  paint(snapshot){
   const playing=isShown();
   bar.hidden=!playing.navigating;sync();
   // Between two maps the last picture stays, instead of a flash of 2.5D.
   if(playing.held&&this.active&&settings().engine==='3d'&&!failed)return true;
   if(!playing.navigating||!playing.ready||settings().engine!=='3d'||failed){hide();return false;}
   if(!view){prepare();return false;}
   try{canvas.hidden=false;view.draw({...snapshot(),yaw,vegetation:settings().vegetation,seeThrough:settings().seeThrough,outskirts:settings().outskirts});}
   catch(error){fail(error);return false;}
   return true;
  },
  // Resolves once the map is wholly shown in 3D, or at once in 2.5D, so that a
  // loading cover only opens on the chosen view. Never waits beyond `patience`.
  async arrive({patience=6000,frame=()=>new Promise(next=>requestAnimationFrame(next)),now=()=>performance.now()}={}){
   const end=now()+patience;
   while(now()<end){
    const playing=isShown();
    if(settings().engine!=='3d'||failed||!playing.navigating||!playing.ready||(this.active&&view.complete))return;
    requestDraw();await frame();
   }
  },
  project(x,y,level){return view.project(x,y,level);},
  stats(){return view?.stats()??null;}
 });
}
