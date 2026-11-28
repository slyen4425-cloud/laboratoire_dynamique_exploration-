export const RELIEF_PRESETS=Object.freeze({
  light:Object.freeze({amount:.35,organic:.35,ambient:.45,shadowWidth:10,contrast:.45,rearWidth:2,rearOpacity:.35,frontWidth:1,frontOpacity:.25,lip:1}),
  natural:Object.freeze({amount:.5,organic:.7,ambient:.78,shadowWidth:18,contrast:.75,rearWidth:4,rearOpacity:.65,frontWidth:2,frontOpacity:.45,lip:1}),
  marked:Object.freeze({amount:.5,organic:.9,ambient:1,shadowWidth:26,contrast:1,rearWidth:7,rearOpacity:.9,frontWidth:5,frontOpacity:.8,lip:2})
});
export function normalizeReliefSettings(input={}){
  const clamp=(key,max)=>{const n=Number(input[key]??RELIEF_PRESETS.natural[key]);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):RELIEF_PRESETS.natural[key];};
  return Object.freeze({amount:clamp('amount',.5),organic:clamp('organic',1),
    ambient:clamp('ambient',1),shadowWidth:clamp('shadowWidth',32),
    contrast:clamp('contrast',1),rearWidth:clamp('rearWidth',10),
    rearOpacity:clamp('rearOpacity',1),frontWidth:clamp('frontWidth',10),
    frontOpacity:clamp('frontOpacity',1),lip:clamp('lip',4)});
}

// Optional, versioned presentation data in the canonical WorldArea.
// Missing/invalid legacy metadata is disabled. Explicit off retains sliders.
export function normalizeWorldOrganicReliefV1(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.enabled!=='boolean')return null;
  return Object.freeze({version:1,enabled:raw.enabled,settings:normalizeReliefSettings(raw.settings&&typeof raw.settings==='object'?raw.settings:{})});
}
