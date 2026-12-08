import {findTerrainFamilyEncounterProfile} from './terrain-family-encounter-config.js';
import {terrainEncounterStrokeContainsPoint} from './terrain-family-resolver.js';

// Optional authored overrides. Omitted fields inherit independently; zero
// chance and empty type selection are deliberate, never coerced to inheritance.
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&v.trim()&&v.length<=256;
const fail=()=>{throw new RangeError('WorldArea local encounter rules invalid');};
const list=(v,max)=>{if(!Array.isArray(v)||v.length>max)fail();return v;};
function profile(raw){
 if(!record(raw))fail();
 const out={};
 if(Object.hasOwn(raw,'encounterChancePercent')){
  const n=raw.encounterChancePercent;
  if(!Number.isFinite(n)||n<0||n>100)fail();
  out.encounterChancePercent=n;
 }
 if(Object.hasOwn(raw,'elementIds')){
  const ids=list(raw.elementIds,128);
  if(ids.some(v=>!id(v)))fail();
  out.elementIds=Object.freeze([...new Set(ids)]);
 }
 return Object.freeze(out);
}
function zone(raw){
 if(!record(raw)||!Number.isFinite(raw.width)||raw.width<1||raw.width>20000||
    !['round','square',undefined].includes(raw.brushShape))fail();
 const points=list(raw.points,512);
 if(points.length<2||points.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))fail();
 return Object.freeze({width:raw.width,
  points:Object.freeze(points.map(p=>Object.freeze({x:p.x,y:p.y}))),
  ...(raw.brushShape==='square'?{brushShape:'square'}:{}),profile:profile(raw.profile)});
}
export function normalizeAreaEncounterLocalRules(raw){
 if(!record(raw)||raw.version!==1)fail();
 const seen=new Set();
 const textures=list(raw.textures??[],256).map(t=>{
  if(!record(t)||!id(t.materialId)||seen.has(t.materialId))fail();
  seen.add(t.materialId);
  return Object.freeze({materialId:t.materialId,profile:profile(t.profile)});
 });
 return Object.freeze({version:1,
  ...(Object.hasOwn(raw,'map')?{map:profile(raw.map)}:{}),
  textures:Object.freeze(textures),zones:Object.freeze(list(raw.zones??[],1024).map(zone))});
}

// Use the existing surface hit result, so route/river/zone precedence and
// brush geometry stay identical to the semantic terrain resolver.
export function terrainEncounterMaterialAt(surface,family){
 const kind=family.featureKind;
 const features=kind==='route'?surface.routes:kind==='river'?surface.rivers:kind==='zone'?surface.zones:null;
 return features?features.find(f=>f.id===family.featureId)?.materialId:surface.baseMaterialId;
}
export function resolveAreaEncounterProfile(area,family,x,y,config){
 const rules=area?.encounters?.localRules;
 if(!rules)return null;
 const inherited=findTerrainFamilyEncounterProfile(config,family.terrainFamilyId);
 if(!inherited)return null;
 const materialId=terrainEncounterMaterialAt(area.surface,family);
 const texture=rules.textures.find(t=>t.materialId===materialId)?.profile;
 let zoneProfile;
 for(let i=rules.zones.length-1;i>=0;i--){
  const z=rules.zones[i];
  if(terrainEncounterStrokeContainsPoint(z,x,y)){zoneProfile=z.profile;break;}
 }
 const override={...rules.map,...texture,...zoneProfile};
 return Object.freeze({...inherited,
  ...(Object.hasOwn(override,'encounterChancePercent')?{encounterChancePercent:override.encounterChancePercent}:{}),
  ...(Object.hasOwn(override,'elementIds')?{elementChances:Object.freeze(override.elementIds.map(elementId=>Object.freeze({elementId,chancePercent:100})))}:{})
 });
}
