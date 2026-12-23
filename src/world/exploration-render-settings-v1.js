// World display engine chosen by the author. 2.5D is native and 3D is optional,
// so only a non-default choice is stored and legacy worlds stay unchanged.
export const EXPLORATION_ENGINES_V1=Object.freeze(['2.5d','3d']);
export const EXPLORATION_VEGETATION_V1=Object.freeze(['images','3d']);
export function normalizeExplorationRenderV1(raw){
 const out={...(raw?.engine==='3d'?{engine:'3d'}:{}),...(raw?.vegetation==='3d'?{vegetation:'3d'}:{})};
 return Object.keys(out).length?Object.freeze(out):null;
}
// A player's own device choice wins over the world's proposal, key by key.
export function resolveExplorationRenderV1(world,preference){
 return Object.freeze({
  engine:EXPLORATION_ENGINES_V1.includes(preference?.engine)?preference.engine:world?.explorationRender?.engine??'2.5d',
  vegetation:EXPLORATION_VEGETATION_V1.includes(preference?.vegetation)?preference.vegetation:world?.explorationRender?.vegetation??'images'
 });
}
