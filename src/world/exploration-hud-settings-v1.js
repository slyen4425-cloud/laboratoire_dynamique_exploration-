// Player landmarks chosen by the world author. Both are on by default, so the
// field is stored only when one is turned off and legacy worlds stay unchanged.
export function normalizeExplorationHudV1(raw){
 const off={...(raw?.minimap===false?{minimap:false}:{}),...(raw?.proximity===false?{proximity:false}:{})};
 return Object.keys(off).length?Object.freeze(off):null;
}
export const explorationHudShowsV1=(world,part)=>world?.explorationHud?.[part]!==false;
