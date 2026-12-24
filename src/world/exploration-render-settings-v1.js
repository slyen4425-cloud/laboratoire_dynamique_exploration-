// World display engine chosen by the author. 2.5D is native and 3D is optional,
// so only a non-default choice is stored and legacy worlds stay unchanged.
export const EXPLORATION_ENGINES_V1=Object.freeze(['2.5d','3d']);
export const EXPLORATION_VEGETATION_V1=Object.freeze(['images','3d']);
// Scenery around the map in the 3D view: normal unless the author says otherwise.
export const EXPLORATION_OUTSKIRTS_V1=Object.freeze(['none','few','normal','many']);
export function normalizeExplorationRenderV1(raw){
 const out={...(raw?.engine==='3d'?{engine:'3d'}:{}),...(raw?.vegetation==='3d'?{vegetation:'3d'}:{}),
  ...(raw?.outskirts!=='normal'&&EXPLORATION_OUTSKIRTS_V1.includes(raw?.outskirts)?{outskirts:raw.outskirts}:{})};
 return Object.keys(out).length?Object.freeze(out):null;
}
// A player's own device choice wins over the world's proposal, key by key.
// The creator's default for a whole universe, kept on the author's device next
// to its other presentation settings. Nothing stored: each map decides, and
// the hero shows through whatever hides him.
export const explorationUniverseRenderKeyV1=universeId=>'gensrpg.exploration.universe-view3d.v1:'+(universeId??'monster-invoc');
const known=(list,value)=>list.includes(value)?value:undefined;
function normalizeUniverseRender(value){
 const engine=known(EXPLORATION_ENGINES_V1,value?.engine);
 const out={...(engine?{engine,vegetation:known(EXPLORATION_VEGETATION_V1,value?.vegetation)??'images'}:{}),
  ...(value?.seeThrough===false?{seeThrough:false}:{})};
 return Object.keys(out).length?out:null;
}
export function readExplorationUniverseRenderV1(storage,universeId){
 try{return normalizeUniverseRender(JSON.parse(storage?.getItem(explorationUniverseRenderKeyV1(universeId))??'null'));}catch{return null;}
}
export function writeExplorationUniverseRenderV1(storage,universeId,value){
 const next=normalizeUniverseRender(value),key=explorationUniverseRenderKeyV1(universeId);
 if(next)storage.setItem(key,JSON.stringify(next));else storage.removeItem(key);
 return next;
}
// The player's choice first, then the universe, then the map.
export function resolveExplorationRenderV1(world,preference,universe=null){
 const pick=(list,name,fallback)=>known(list,preference?.[name])??universe?.[name]??world?.explorationRender?.[name]??fallback;
 return Object.freeze({engine:pick(EXPLORATION_ENGINES_V1,'engine','2.5d'),vegetation:pick(EXPLORATION_VEGETATION_V1,'vegetation','images'),
  outskirts:known(EXPLORATION_OUTSKIRTS_V1,world?.explorationRender?.outskirts)??'normal',seeThrough:universe?.seeThrough!==false});
}
