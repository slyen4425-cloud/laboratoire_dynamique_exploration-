import {SCULPT_NATIVE_CONTACT_PROFILES_V1} from './sculpt-native-contact-profiles-v1.js';
import {compileWorldObjectContactMaskV1} from './world-object-contact-mask-v1.js';
// Isolated pilot of object contact footprints for 2.5D sculpt preview.
// Uses the official ObjectDefinition catalog and Collision World geometry.
// NEVER changes canonical Builder, WorldDocument, or object asset definitions.
import {createObjectDefinitionCatalog,listNativeObjectDefinitions} from '../objects/object-definition-catalog.js?rev=sculpt-bridge-crossing-v55-deck-v70-ramp-v77';

const PROFILES=Object.freeze({
  building:Object.freeze({widthRatio:.66,heightRatio:.27,offsetX:0,offsetY:-.13}),
  tree:Object.freeze({widthRatio:.28,heightRatio:.19,offsetX:0,offsetY:-.10}),
  rock:Object.freeze({widthRatio:.58,heightRatio:.38,offsetX:0,offsetY:-.18})
});
export const sculptPreviewCollisionCatalog=createObjectDefinitionCatalog(
  listNativeObjectDefinitions().map(def=>{
    const profile=PROFILES[def.kind];
    if(!profile||def.id.startsWith('objectdef.relief.'))return def;
    // Keep an explicitly authored physical contact profile, including its
    // dimensions and offset. Do not mix a mask with a generic kind box.
    if(compileWorldObjectContactMaskV1(def.collision?.contactMask)||
       compileWorldObjectContactMaskV1(def.footprint?.contactMask))return def;
    const base={...def};
    const authored=!def.visual?.variants?.length&&SCULPT_NATIVE_CONTACT_PROFILES_V1[def.visual?.assetId];
    if(authored&&compileWorldObjectContactMaskV1(authored.contactMask))
      return {...base,collision:{role:'obstacle',shape:'box',...authored}};
    if(def.kind==='building')return {...base,footprint:{enabled:true,...profile}};
    return {...base,collision:{role:'obstacle',shape:'box',...profile}};
  })
);
