// Exploration transports the presentation contract; Combat owns its application.
// No import for historical pins with no authored ground metadata.
export async function applyNativeArenaPresentationAnchorsV1(arena,presentation,loadCombat){
 if(presentation?.groundAnchors==null)return false;
 if(typeof loadCombat!=='function')throw new TypeError('Projecteur Combat des ancrages indisponible.');
 const {applyArenaGroundAnchorsV1}=await loadCombat();
 if(typeof applyArenaGroundAnchorsV1!=='function')throw new TypeError('Projecteur Combat des ancrages incompatible.');
 applyArenaGroundAnchorsV1(arena,presentation.groundAnchors);
 return true;
}
