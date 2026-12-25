// Optional canonical world lighting. Absence preserves the historic renderer.
export const WORLD_LIGHTING_DEFAULT_V1=Object.freeze({
 directionDeg:45,shadowColor:'#1a1b3a',shadowOpacityPct:35,flattenPct:40,
 autoShadowAnchor:false,ambientOcclusionPct:25,warmthPct:8,warmColor:'#ffdc9b',
 cloudsEnabled:false,cloudOpacityPct:10,cloudSpeed:12,cloudSize:500,cloudDirectionDeg:45
});
const number=(v,d,min,max)=>Number.isFinite(Number(v))&&v!=null?Math.max(min,Math.min(max,Math.round(Number(v)))):d;
const angle=(v,d)=>Number.isFinite(Number(v))&&v!=null?((Math.round(Number(v))%360)+360)%360:d;
const color=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
export const WORLD_FOG_DEFAULT_V1=Object.freeze({enabled:false,color:'#bccdd0',intensityPct:55,startTiles:3,rangeTiles:8});
export function normalizeWorldFogV1(raw){
 if(!raw||typeof raw!=='object'||raw.enabled!==true)return null;
 const d=WORLD_FOG_DEFAULT_V1;
 return Object.freeze({enabled:true,color:color(raw.color,d.color),
  intensityPct:number(raw.intensityPct,d.intensityPct,0,100),
  startTiles:number(raw.startTiles,d.startTiles,2,40),
  rangeTiles:number(raw.rangeTiles,d.rangeTiles,1,60)});
}
// Weather, next to the fog. windPct 0 is a map without wind, 50 the sway of the
// first models; the author found it too strong, validated 20, where a map starts.
export const WORLD_WEATHER_DEFAULT_V1=Object.freeze({precipitation:'none',intensityPct:50,windPct:20});
export function normalizeWorldWeatherV1(raw){
 const d=WORLD_WEATHER_DEFAULT_V1;if(!raw||typeof raw!=='object')return null;
 const out={precipitation:['rain','snow','petals'].includes(raw.precipitation)?raw.precipitation:'none',
  intensityPct:number(raw.intensityPct,d.intensityPct,10,100),windPct:number(raw.windPct,d.windPct,0,100)};
 return out.precipitation==='none'&&out.windPct===d.windPct?null:Object.freeze(out);
}
export function normalizeWorldLightingV1(raw){
 if(!raw||typeof raw!=='object')return null;
 const fog=normalizeWorldFogV1(raw.fog),weather=normalizeWorldWeatherV1(raw.weather),air={...(fog?{fog}:{}),...(weather?{weather}:{})};
 if(raw.enabled!==true)return fog||weather?Object.freeze({enabled:false,...air}):null;
 const d=WORLD_LIGHTING_DEFAULT_V1;
 return Object.freeze({enabled:true,directionDeg:angle(raw.directionDeg,d.directionDeg),
  shadowColor:color(raw.shadowColor,d.shadowColor),
  shadowOpacityPct:number(raw.shadowOpacityPct,d.shadowOpacityPct,0,65),
  flattenPct:number(raw.flattenPct,d.flattenPct,15,100),
  ...(raw.autoShadowAnchor===true?{autoShadowAnchor:true}:{}),
  ambientOcclusionPct:number(raw.ambientOcclusionPct,d.ambientOcclusionPct,0,50),
  warmthPct:number(raw.warmthPct,d.warmthPct,0,30),warmColor:color(raw.warmColor,d.warmColor),
  cloudsEnabled:raw.cloudsEnabled===true,
  cloudOpacityPct:number(raw.cloudOpacityPct,d.cloudOpacityPct,0,25),
  cloudSpeed:number(raw.cloudSpeed,d.cloudSpeed,0,60),
  cloudSize:number(raw.cloudSize,d.cloudSize,150,1200),
  cloudDirectionDeg:angle(raw.cloudDirectionDeg,d.cloudDirectionDeg),...air});
}
// A map may own its ambiance. Present = this map ignores the world settings,
// even when everything is off ({enabled:false}). Absent/null = inherit.
const AREA_LIGHTING_OFF_V1=Object.freeze({enabled:false});
export function normalizeAreaLightingV1(raw){
 if(!raw||typeof raw!=='object')return null;
 return normalizeWorldLightingV1(raw)??AREA_LIGHTING_OFF_V1;
}
// The ambiance actually used on a map: its own, otherwise the world's.
export function resolveAreaLightingV1(world,area){
 return area?.lighting??world?.lighting??null;
}
// World direction expressed in the object's local mirrored/rotated space.
// Right = 0°, down = 90°. Explicit local exceptions are still authoritative.
export function worldShadowLocalRotationV1(directionDeg,objectAngle,flipX,flatten,shear=-.48){
 const a=directionDeg*Math.PI/180-(Number.isFinite(objectAngle)?objectAngle:0);
 const x=Math.cos(a)*(flipX?-1:1),y=Math.sin(a);
 return Math.atan2(y,x)-Math.atan2(-flatten,-shear);
}
