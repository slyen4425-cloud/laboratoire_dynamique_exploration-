import {normalizeObjectOcclusionMasksV1} from './world-object-occlusion-mask-v1.js';
import {normalizeObjectPassageProfilesV1} from './world-object-passage-profile-v1.js';
import {normalizeWorldObjectInteractionV1} from './world-object-interaction-v1.js';
import {normalizeWorldOrganicReliefV1} from './world-organic-relief-v1.js';
import {normalizeWorldAreaEncounters} from './world-area-model.js';
import {normalizeWorldLightingV1} from './world-lighting-v1.js';
// Prototype-only composition of a canonical sculpt heightfield with standard
// WorldObject placements. It is NOT a WorldDocument nor a runtime save.
import {createSculptTerrain,importSculptTerrain,serializeSculptTerrain,sculptWaterAt,appendSculptTerrainRamp} from './sculpt-height-model.js?rev=author-maps-three-v1';
import {objectDefinitionCatalogV1} from '../objects/object-definition-catalog.js';
import {createSculptSurface,normalizeSculptSurface} from './sculpt-surface-paint.js';
import {normalizeTerrainFamilyEncounterConfig} from '../encounters/terrain-family-encounter-config.js';
import {TERRAIN_FAMILY_IDS} from './terrain-family-registry.js';
import {normalizeWorldActorPlacement,normalizeWorldActorPlacements} from '../actors/world-actor-placement-model.js';
import {normalizeWorldObjectPlacement,normalizeWorldObjectPlacements} from './world-object-placement-model.js?rev=waterfalls-v3-ramp-v77-object-depth-20261202';
import {normalizeWorldObjectImmersionV1} from './world-object-immersion-v1.js';
import {normalizeWorldObjectShadowSettingsV1,worldObjectShadowSettingsEqualV1,normalizeWorldObjectShadowProfilesV1} from './world-object-shadow-settings-v1.js';


/*
 * Scene metadata stores the same WorldDocument EncounterConfig v1 and
 * WorldArea.encounters.randomEnabled fields that the 2D Builder owns. This
 * file validates optional transport fields; it never implements encounter
 * selection, rarity, area traversal, or alternative gameplay rules.
 */
function sculptEncounterSceneSettings(source = {}) {
  let config=null;
  if(Object.hasOwn(source,'encounterConfig')){
    const raw=source.encounterConfig;
    const known=new Set(TERRAIN_FAMILY_IDS);
    if(!raw||raw.version!==1||!Array.isArray(raw.families)||
       raw.families.length!==known.size)
      throw Error('Scène sculptable : configuration des rencontres invalide');
    const used=new Set();
    for(const profile of raw.families){
      if(!known.has(profile?.terrainFamilyId)||used.has(profile.terrainFamilyId)||
         typeof profile.encounterChancePercent!=='number'||
         !Number.isFinite(profile.encounterChancePercent)||
         profile.encounterChancePercent<0||profile.encounterChancePercent>100||
         !Array.isArray(profile.elementChances))
        throw Error('Scène sculptable : famille de rencontre invalide');
      used.add(profile.terrainFamilyId);
      const elements=new Set();
      for(const item of profile.elementChances){
        if(typeof item?.elementId!=='string'||!item.elementId.trim()||
           elements.has(item.elementId)||typeof item.chancePercent!=='number'||
           !Number.isFinite(item.chancePercent)||
           item.chancePercent<=0||item.chancePercent>100)
          throw Error('Scène sculptable : élément de rencontre invalide');
        elements.add(item.elementId);
      }
      if(profile.encounterChancePercent>0&&profile.elementChances.length===0)
        throw Error('Scène sculptable : sélectionne au moins un élément pour les rencontres');
    }
    config=normalizeTerrainFamilyEncounterConfig(raw);
  }
  const rawArea=source.exteriorEncounters;
  if(rawArea!==undefined &&
     (!rawArea||typeof rawArea!=='object'||
       typeof rawArea.randomEnabled!=='boolean'))
    throw Error('Scène sculptable : rencontres de l\'Area extérieure invalides');
  return Object.freeze({
    encounterConfig:config,
    exteriorEncounters:normalizeWorldAreaEncounters(rawArea,'exterior')
  });
}

export const SCULPT_SCENE_PREVIEW_VERSION=1;
export const SCULPT_SCENE_PREVIEW_KIND='sculpt-preview-scene';
// Restored official dense-forest budget from PR #307; author data is never silently truncated.
export const SCULPT_OBJECT_LIMIT=2048;
export const SCULPT_ACTOR_LIMIT=80;
// Only the existing sculpt terrain and placement formats own the data.
// This constructor is a scene-level editor command, not a second world model.
export function createBlankSculptPreviewScene({width=36,height=24}={}){
  const terrain=createSculptTerrain({width,height});
  return Object.freeze({terrain,objects:Object.freeze([]),actors:Object.freeze([]),surface:createSculptSurface(),isScene:true});
}
const validKinds=new Set(['building','tree','rock','bridge','stairs','ramp','decor']);
export function listSculptPlaceableDefinitions(catalog=objectDefinitionCatalogV1){
  // New slopes belong to the terrain sculpture tools, NOT Object placement.
  return Object.freeze(catalog.list().filter(d=>
    validKinds.has(d.kind)&&d.kind!=='ramp'&&!d.id.startsWith('objectdef.relief.')));
}
// Read older V77 scenes to migrate ramps without data loss, but never offer
// their historical pseudo-object definitions for new placements.
function isAllowedDefinition(definition){
  return Boolean(definition&&validKinds.has(definition.kind)&&
    (definition.kind==='ramp'||!definition.id.startsWith('objectdef.relief.')));
}
function requireAvailablePersonalDefinition(id,catalog){
  if(typeof id==='string'&&id.startsWith('user.objectdef.')&&!isAllowedDefinition(catalog.get(id)))
    throw Error('Ressource graphique personnelle manquante ou non compatible : '+id);
}
// One Sculpt authoring policy for BOTH placing and dragging native objects.
// Ordinary objects and bridges can occupy wet cells; stairs and ramps retain their dry-support rule.
// Collision World alone decides whether an actor may traverse that surface.
export function sculptObjectCanOccupyCell(terrain,definitionId,col,row,catalog=objectDefinitionCatalogV1){
  if(!terrain||!Number.isInteger(col)||!Number.isInteger(row)||
    col<0||row<0||col>=terrain.width||row>=terrain.height)return false;
  const definition=catalog.get(definitionId);
  if(!isAllowedDefinition(definition))return false;
  return !['stairs','ramp'].includes(definition.kind)||sculptWaterAt(terrain,col,row)<=0;
}
export function sculptPreviewVariants(definitionId,catalog=objectDefinitionCatalogV1){
  const def=catalog.get(definitionId);
  return Object.freeze([...(def?.visual?.variants??[])]);
}
function validVariant(definitionId,variantId,catalog){
  return sculptPreviewVariants(definitionId,catalog).some(v=>v.id===variantId)?variantId:null;
}
export function normalizeSculptPreviewObjects(raw=[],catalog=objectDefinitionCatalogV1){
  const safe=Array.isArray(raw)?raw:[];
  if(safe.length>SCULPT_OBJECT_LIMIT)
    throw Error('Scène sculptable : limite de '+SCULPT_OBJECT_LIMIT+' objets dépassée');
  for(const item of safe)requireAvailablePersonalDefinition(item?.objectDefinitionId,catalog);
  const valid=safe.filter(o=>isAllowedDefinition(catalog.get(o?.objectDefinitionId)));
  return normalizeWorldObjectPlacements(valid,catalog);
}
export function appendSculptPreviewObject(objects,{
  definitionId,x,y,scale=.38,scaleX=scale,scaleY=scale,rotationDeg=0,variantId=null,flipX=false,passageProfiles,occlusionMasks
}={},catalog=objectDefinitionCatalogV1){
  const list=normalizeSculptPreviewObjects(objects,catalog);
  if(list.length>=SCULPT_OBJECT_LIMIT||!isAllowedDefinition(catalog.get(definitionId))||
      !Number.isFinite(x)||!Number.isFinite(y))return list;
  const used=new Set(list.map(o=>o.id));
  let suffix=1;
  while(used.has('sculpt-object-'+suffix))suffix++;
  const placement=normalizeWorldObjectPlacement({
    id:'sculpt-object-'+suffix,objectDefinitionId:definitionId,
    transform:{x,y,scaleX,scaleY,rotationDeg,...(flipX===true?{flipX:true}:{})},
    overrides:{visualVariantId:validVariant(definitionId,variantId,catalog),...(passageProfiles?.length?{passageProfiles:normalizeObjectPassageProfilesV1(passageProfiles)}:{}),...(occlusionMasks?.length?{occlusionMasks:normalizeObjectOcclusionMasksV1(occlusionMasks)}:{})}
  },list.length,catalog);
  return Object.freeze([...list,placement]);
}
export function updateSculptPreviewObject(objects,id,{scale,scaleX,scaleY,rotationDeg,variantId,x,y,shadow,flipX,stairTraversal,interaction,z,passageProfiles,championArena,occlusionMasks,immersion}={},catalog=objectDefinitionCatalogV1){
  const items=normalizeSculptPreviewObjects(objects,catalog);
  if(!items.some(o=>o.id===id))return items;
  return Object.freeze(items.map((item,i)=>{
    if(item.id!==id)return item;
    const nextTransform={...item.transform};
    if(Number.isFinite(x))nextTransform.x=x;
    if(Number.isFinite(y))nextTransform.y=y;
    const definition=catalog.get(item.objectDefinitionId);
    const maxScale=['bridge','stairs','ramp'].includes(definition?.kind)?3:1.2;
    if(Number.isFinite(scale)&&scale>=.25&&scale<=maxScale){
      nextTransform.scaleX=scale;nextTransform.scaleY=scale;
    }
    // Canonical independent axes: X is bridge LONGITUDINAL length even
    // when the selected bitmap faces vertically; Y is the deck width.
    if(Number.isFinite(scaleX)&&scaleX>=.25&&scaleX<=maxScale)
      nextTransform.scaleX=scaleX;
    if(Number.isFinite(scaleY)&&scaleY>=.25&&scaleY<=maxScale)
      nextTransform.scaleY=scaleY;
    if(Number.isFinite(rotationDeg))nextTransform.rotationDeg=rotationDeg;
    if(typeof z==='number'&&Number.isFinite(z)){
      // Keep zero for building exceptions; the canonical normalizer removes
      // redundant zero for definitions whose default is already zero.
      nextTransform.z=Math.max(-224,Math.min(224,z));
    }
    if(flipX===true)nextTransform.flipX=true;
    else if(flipX===false)delete nextTransform.flipX;
    const nextVariant=variantId===undefined?item.overrides.visualVariantId:
      validVariant(item.objectDefinitionId,variantId,catalog);
    const nextImmersion=immersion===undefined?item.overrides.immersion??null:normalizeWorldObjectImmersionV1(immersion);
    const nextShadow=shadow===undefined?item.overrides.shadow??null:
      normalizeWorldObjectShadowSettingsV1(shadow);
    // The authored path follows this WorldObject when the stair is moved;
    // it is an offset from the original object's anchor, not a second ramp.
    const nextInteraction=interaction===undefined?item.overrides.interaction??null:normalizeWorldObjectInteractionV1(interaction);
    const nextOcclusionMasks=occlusionMasks===undefined?item.overrides.occlusionMasks??[]:normalizeObjectOcclusionMasksV1(occlusionMasks);
    const nextPassageProfiles=passageProfiles===undefined?item.overrides.passageProfiles??[]:normalizeObjectPassageProfilesV1(passageProfiles);
    const nextStairTraversal=stairTraversal===undefined
      ?item.overrides.stairTraversal??null:stairTraversal;
    if(nextTransform.scaleX===item.transform.scaleX&&
       nextTransform.scaleY===item.transform.scaleY&&
       nextTransform.x===item.transform.x&&nextTransform.y===item.transform.y&&
       nextTransform.rotationDeg===item.transform.rotationDeg&&
       nextTransform.z===item.transform.z&&
       (nextTransform.flipX===true)===(item.transform.flipX===true)&&
       nextVariant===item.overrides.visualVariantId&&
       JSON.stringify(nextImmersion)===JSON.stringify(item.overrides.immersion??null)&&
        worldObjectShadowSettingsEqualV1(nextShadow,item.overrides.shadow)&&
       JSON.stringify(nextStairTraversal)===JSON.stringify(item.overrides.stairTraversal??null)&&
       (championArena===undefined || JSON.stringify(championArena)===JSON.stringify(item.overrides.championArena??null))&&
       JSON.stringify(nextInteraction)===JSON.stringify(item.overrides.interaction??null)&&
       JSON.stringify(nextPassageProfiles)===JSON.stringify(item.overrides.passageProfiles??[])&&
       JSON.stringify(nextOcclusionMasks)===JSON.stringify(item.overrides.occlusionMasks??[]))return item;
    return normalizeWorldObjectPlacement({...item,transform:nextTransform,
      overrides:{...item.overrides,...(championArena!==undefined?{championArena}:{}),visualVariantId:nextVariant,shadow:nextShadow,immersion:nextImmersion,
        stairTraversal:nextStairTraversal,interaction:nextInteraction,passageProfiles:nextPassageProfiles,occlusionMasks:nextOcclusionMasks}},
      i,catalog);
  }));
}
function editScopeTest(selected,scope,catalog){
 const kind=catalog.get(selected.objectDefinitionId)?.kind;
 return item=>scope==='object'?item.id===selected.id:scope==='model'?item.objectDefinitionId===selected.objectDefinitionId:
  !!kind&&catalog.get(item.objectDefinitionId)?.kind===kind;
}
// Height in the 3D view (percent of a level), same scopes as the depth edit.
export function updateSculptPreviewObjectLift3DV1(objects,id,{scope='object',lift3d=0}={},catalog=objectDefinitionCatalogV1){
 const items=normalizeSculptPreviewObjects(objects,catalog),selected=items.find(o=>o.id===id);
 if(!selected||!['object','model','category'].includes(scope))return items;
 const concerned=editScopeTest(selected,scope,catalog);
 return Object.freeze(items.map((item,i)=>{
  if(!concerned(item))return item;
  const next=normalizeWorldObjectPlacement({...item,overrides:{...item.overrides,lift3d}},i,catalog);
  return (next.overrides.lift3d??0)===(item.overrides.lift3d??0)?item:next;
 }));
}
// One normalized batch and one undoable commit for model/category depth edits.
export function updateSculptPreviewObjectDepthGroupV1(objects,id,{scope='object',z,reset=false}={},catalog=objectDefinitionCatalogV1){
 const items=normalizeSculptPreviewObjects(objects,catalog),selected=items.find(o=>o.id===id);
 if(!selected||!['object','model','category'].includes(scope)||(!reset&&!Number.isFinite(z)))return items;
 const concerned=editScopeTest(selected,scope,catalog);
 return Object.freeze(items.map((item,i)=>{
  if(!concerned(item))return item;
  const transform={...item.transform};
  if(reset)delete transform.z;else transform.z=Math.max(-224,Math.min(224,z));
  const next=normalizeWorldObjectPlacement({...item,transform},i,catalog);
  return JSON.stringify(next)===JSON.stringify(item)?item:next;
 }));
}
export function removeSculptPreviewObject(objects,id,catalog=objectDefinitionCatalogV1){
  return Object.freeze(normalizeSculptPreviewObjects(objects,catalog).filter(o=>o.id!==id));
}
export function findSculptPreviewObjectNear(objects,x,y,maxDistance=50,catalog=objectDefinitionCatalogV1){
  let found=null,best=Infinity;
  for(const item of normalizeSculptPreviewObjects(objects,catalog)){
    const definition=catalog.get(item.objectDefinitionId);
    const width=(definition?.baseSize?.width??0)*item.transform.scaleX;
    const height=(definition?.baseSize?.height??0)*item.transform.scaleY;
    // Pick objects using the anchor/collision footprint, independent of pixels.
    const dx=x-item.transform.x,dy=y-item.transform.y;
    // Image is anchored at the character's foot. Permit selecting the full
    // upper silhouette rather than requiring a tap on the invisible anchor.
    if(Math.abs(dx)>Math.max(maxDistance,width*.5)||
       dy<-Math.max(maxDistance,height)||dy>maxDistance)continue;
    const score=Math.hypot(dx,dy);
    if(score<best){best=score;found=item;}
  }
  return found;
}
// Actor definitions and asset visuals are resolved by Capture, never owned here.
export function normalizeSculptPreviewActors(raw=[]){
  if(!Array.isArray(raw)||raw.length>SCULPT_ACTOR_LIMIT||
     raw.some(item=>!item||typeof item.actorDefinitionId!=='string'||
       !item.actorDefinitionId.trim()||!Number.isFinite(item.x)||
       !Number.isFinite(item.y)))
    throw Error('Scène sculptable : placements acteur invalides');
  const placements=normalizeWorldActorPlacements(raw);
  if(placements.length!==raw.length)throw Error('Scène sculptable : acteurs incohérents');
  return placements;
}
export function appendSculptPreviewActor(raw,{
  definitionId,x,y,facingX=1,visualScale=1,visualView='front',npc=null
}={}){
  const actors=normalizeSculptPreviewActors(raw);
  if(actors.length>=SCULPT_ACTOR_LIMIT||!definitionId||
     !Number.isFinite(x)||!Number.isFinite(y))return actors;
  const ids=new Set(actors.map(a=>a.id));let serial=1;
  while(ids.has('sculpt-actor-'+serial))serial++;
  const placed=normalizeWorldActorPlacement({
    id:'sculpt-actor-'+serial,actorDefinitionId:definitionId,x,y,facingX,
    ...(visualScale===1?{}:{visualScale}),
    ...(visualView==='front'?{}:{visualView}),
    ...(npc===null?{}:{npc})
  },actors.length);
  return Object.freeze([...actors,placed]);
}
export function findSculptPreviewActorNear(raw,x,y,threshold=28){
  const actors=normalizeSculptPreviewActors(raw);
  let best=null,bestDistance=Infinity;
  for(const actor of actors){
    const scale=actor.visualScale??1;
    const dx=x-actor.x,dy=y-actor.y;
    // The actor asset stands ABOVE its ground anchor; allow tapping its body.
    // Still use world-coordinate anchors, never a second sprite collision.
    if(Math.abs(dx)>Math.max(threshold,scale*44)||
       dy< -Math.max(threshold,scale*95)||dy>threshold)continue;
    const distance=Math.hypot(dx,Math.max(0,dy));
    if(distance<bestDistance){best=actor;bestDistance=distance;}
  }
  return best;
}
export function updateSculptPreviewActor(raw,id,{
  x,y,facingX,visualScale,visualView,visualDepthZ,visualShadow,npc,movementOverride
}={}){
  if((x!==undefined&&!Number.isFinite(x))||(y!==undefined&&!Number.isFinite(y)))
    throw new TypeError('Actor coordinates must be finite');
  const actors=normalizeSculptPreviewActors(raw);
  if(!actors.some(actor=>actor.id===id))return actors;
  return Object.freeze(actors.map((actor,index)=>{
    if(actor.id!==id)return actor;
    const next=normalizeWorldActorPlacement({
      ...actor,
      x:x===undefined?actor.x:x,y:y===undefined?actor.y:y,
      facingX:facingX===undefined?actor.facingX:facingX,
      ...(visualScale===undefined?{}:{visualScale}),
      ...(visualView===undefined?{}:{visualView}),
      ...(visualDepthZ===undefined?{}:{visualDepthZ}),
      ...(visualShadow===undefined?{}:{visualShadow}),
      ...(npc===undefined?{}:{npc}),
      ...(movementOverride===undefined?{}:{movementOverride})
    },index);
    return JSON.stringify(next)===JSON.stringify(actor)?actor:next;
  }));
}
export function removeSculptPreviewActorAt(raw,x,y,threshold=24){
  const actors=normalizeSculptPreviewActors(raw);
  const found=findSculptPreviewActorNear(actors,x,y,threshold);
  return found?Object.freeze(actors.filter(a=>a.id!==found.id)):actors;
}
export function serializeSculptPreviewScene(terrain,objects=[],surface=createSculptSurface(),actors=[],encounterSettings=null,objectShadowProfiles=[],lighting=null,{catalog=objectDefinitionCatalogV1,materialRegistry=null,organicRelief=null}={}){
  const paint=normalizeSculptSurface(surface,materialRegistry);
  const settings=encounterSettings===null?null:sculptEncounterSceneSettings(encounterSettings);
  return JSON.stringify({kind:SCULPT_SCENE_PREVIEW_KIND,
    sceneVersion:SCULPT_SCENE_PREVIEW_VERSION,
    terrain:JSON.parse(serializeSculptTerrain(terrain)),
    objects:normalizeSculptPreviewObjects(objects,catalog),
    ...(normalizeWorldOrganicReliefV1(organicRelief)?{organicRelief:normalizeWorldOrganicReliefV1(organicRelief)}:{}),
    ...(normalizeWorldLightingV1(lighting)?{lighting:normalizeWorldLightingV1(lighting)}:{}),
    ...(normalizeWorldObjectShadowProfilesV1(objectShadowProfiles).length?
      {objectShadowProfiles:normalizeWorldObjectShadowProfilesV1(objectShadowProfiles)}:{}),
    ...(paint.routes.length||paint.zones.length||
      paint.baseTerrainFamilyId!==createSculptSurface().baseTerrainFamilyId||
      paint.baseMaterialId!==createSculptSurface().baseMaterialId
      ?{surface:paint}:{}),
    ...(actors.length?{actors:normalizeSculptPreviewActors(actors)}:{}),
    ...(settings?.encounterConfig?{encounterConfig:settings.encounterConfig}:{}),
    ...(settings?{exteriorEncounters:settings.exteriorEncounters}:{})});
}
export function importSculptPreviewScene(raw,{catalog=objectDefinitionCatalogV1,materialRegistry=null}={}){
  const source=typeof raw==='string'?JSON.parse(raw):raw;
  if(source?.schemaVersion===1&&Array.isArray(source.levels)){
    // Exact compatibility with earlier "export heights" users.
    return Object.freeze({terrain:importSculptTerrain(source),
      objects:Object.freeze([]),actors:Object.freeze([]),surface:createSculptSurface(),
      encounterConfig:null,exteriorEncounters:Object.freeze({randomEnabled:true}),isScene:false});
  }
  if(source?.kind!==SCULPT_SCENE_PREVIEW_KIND||
      source?.sceneVersion!==SCULPT_SCENE_PREVIEW_VERSION||
      !Array.isArray(source?.objects)||
      source.objects.length>SCULPT_OBJECT_LIMIT)
    throw new Error('Scène sculptable invalide : format ou objets inconnus');
  for(const item of source.objects)requireAvailablePersonalDefinition(item?.objectDefinitionId,catalog);
  if(source.objects.some(o=>!isAllowedDefinition(catalog.get(o?.objectDefinitionId))))
    throw Error('Scène sculptable invalide : objets inconnus');
  let terrain=importSculptTerrain(source.terrain);
  const objects=normalizeSculptPreviewObjects(source.objects,catalog);
  if(objects.length!==source.objects.length)
    throw new Error('Scène sculptable invalide : placements incohérents');
  if(objects.some(o=>o.transform.x<0||o.transform.x>=terrain.width*28||
     o.transform.y<0||o.transform.y>=terrain.height*21))
    throw new Error('Scène sculptable invalide : objet hors terrain');
  // Legacy V77 slopes saved as WorldObjects are migrated to native terrain.
  // If an obsolete invalid placement cannot be migrated, retain it intact
  // instead of silently deleting user data.
  const migrated=[];
  for(const object of objects){
    const definition=catalog.get(object.objectDefinitionId);
    if(definition?.kind!=='ramp'){migrated.push(object);continue;}
    const t=object.transform,a=t.rotationDeg*Math.PI/180;
    const length=definition.baseSize.height*t.scaleY;
    const next=appendSculptTerrainRamp(terrain,{
      x:t.x,y:t.y,endX:t.x+Math.sin(a)*length,
      endY:t.y-Math.cos(a)*length,width:definition.baseSize.width*t.scaleX*.68});
    if(next===terrain){migrated.push(object);continue;}
    terrain=next;
  }
  const actors=normalizeSculptPreviewActors(source.actors??[]);
  if(actors.some(a=>a.x<0||a.x>=terrain.width*28||a.y<0||a.y>=terrain.height*21))
    throw Error('Scène sculptable : acteur hors terrain');
  const surface=normalizeSculptSurface(source.surface,materialRegistry);
  for(const feature of [...surface.routes,...surface.zones]){
    if(feature.points.some(p=>p.x>=terrain.width*28||p.y>=terrain.height*21))
      throw Error('Peinture sculptable hors de la carte');
  }
  const settings=sculptEncounterSceneSettings(source);
  return Object.freeze({terrain,objects:Object.freeze(migrated),actors,surface,
    ...(normalizeWorldOrganicReliefV1(source.organicRelief)?{organicRelief:normalizeWorldOrganicReliefV1(source.organicRelief)}:{}),
    ...(normalizeWorldLightingV1(source.lighting)?{lighting:normalizeWorldLightingV1(source.lighting)}:{}),
    ...(source.objectShadowProfiles?.length?{objectShadowProfiles:normalizeWorldObjectShadowProfilesV1(source.objectShadowProfiles)}:{}),
    ...settings,isScene:true});
}
