// Sculpt-specific bottom-anchored contact geometry. The canonical native
// ObjectDefinitions still own identities, visual variants and legacy roles.
import {SCULPT_NATIVE_CONTACT_LIBRARY_V1} from './sculpt-native-contact-library-v1.js';
import {compileWorldObjectContactMaskV1} from './world-object-contact-mask-v1.js';
import {createObjectDefinitionCatalog,listNativeObjectDefinitions} from '../objects/object-definition-catalog.js?rev=sculpt-bridge-crossing-v55-deck-v70-ramp-v77';

const PROFILES=Object.freeze({
  building:Object.freeze({widthRatio:.66,heightRatio:.27,offsetX:0,offsetY:-.13}),
  tree:Object.freeze({widthRatio:.28,heightRatio:.19,offsetX:0,offsetY:-.10}),
  rock:Object.freeze({widthRatio:.58,heightRatio:.38,offsetX:0,offsetY:-.18})
});
export const sculptPreviewCollisionCatalog=createObjectDefinitionCatalog(
  listNativeObjectDefinitions().map(def=>{
    // Structural traversal and authored cliff profiles remain authoritative.
    if(['bridge','stairs','ramp'].includes(def.kind)||def.id.startsWith('objectdef.relief.'))return def;
    const profile=PROFILES[def.kind];
    if(!profile&&def.collision?.role!=='obstacle'&&def.footprint?.enabled!==true)return def;
    if(compileWorldObjectContactMaskV1(def.collision?.contactMask)||
       compileWorldObjectContactMaskV1(def.footprint?.contactMask))return def;
    const base=def.kind==='building'?{...def,footprint:{enabled:true,...profile}}:
      profile?{...def,collision:{role:'obstacle',shape:'box',...profile}}:{...def};
    const collisionByAsset={};
    for(const id of new Set([def.visual?.assetId,...(def.visual?.variants??[]).map(v=>v.assetId)].filter(Boolean))){
      const authored=SCULPT_NATIVE_CONTACT_LIBRARY_V1.profiles[id];
      if(authored&&compileWorldObjectContactMaskV1(authored.contactMask))
        collisionByAsset[id]={role:'obstacle',shape:'box',...authored};
    }
    return Object.keys(collisionByAsset).length?{...base,collisionByAsset}:base;
  })
);
