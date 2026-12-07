// Presentation-only settings of the canonical WorldObject placement.
import {sculptWaterMaterialCells} from './sculpt-water-materials-v1.js';
export const WORLD_OBJECT_IMMERSION_DEFAULT_V1=Object.freeze({
 depthPct:0,visibilityPct:65,tintPct:45,ripplePct:0,foamPct:0,floatPct:0,shadowPct:25
});
export function normalizeWorldObjectImmersionV1(raw){
 if(!raw||typeof raw!=='object')return null;
 const result={};
 for(const [key,fallback] of Object.entries(WORLD_OBJECT_IMMERSION_DEFAULT_V1)){
  const value=raw[key];
  result[key]=typeof value==='number'&&Number.isFinite(value)?Math.round(Math.max(0,Math.min(100,value))):fallback;
 }
 if(!result.depthPct&&!result.ripplePct&&!result.foamPct&&!result.floatPct)return null;
 return Object.freeze(result);
}
export function worldObjectSupportsImmersionV1(kind){
 return ['rock','tree','decor','building'].includes(kind);
}
export function sculptObjectWaterImmersionV1(object,terrain,tileWidth=28,tileHeight=21){
 const settings=object?.immersion;
 if(!settings||!worldObjectSupportsImmersionV1(object.kind)||!terrain)return null;
 const col=Math.floor(object.transform.x/tileWidth),row=Math.floor(object.transform.y/tileHeight);
 if(!(col>=0&&row>=0&&col<terrain.width&&row<terrain.height))return null;
 const index=row*terrain.width+col;
 if(!(terrain.waterLevels?.[index]>terrain.levels?.[index]))return null;
 const materialId=sculptWaterMaterialCells(terrain)[index];
 if(materialId==='water.lava')return null;
 return {settings,materialId};
}
