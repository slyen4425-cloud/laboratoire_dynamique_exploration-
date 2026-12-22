import {objectLibraryDisplayPath} from './object-library-taxonomy.js?rev=collision-boundary-worldobject-obstacles-v1';

// Authoring aid only: the drawn size is stored in the placement transform like
// any manual size, so maps, saves and exports keep their existing format.
export function isVegetationDefinition(definition){
  if(!definition||['bridge','stairs','ramp'].includes(definition.kind))return false;
  return definition.kind==='tree'||objectLibraryDisplayPath(definition)[0]==='Végétation';
}

export function variedObjectScale(base,variationPercent,random=Math.random){
  const spread=Math.max(0,Math.min(50,Number(variationPercent)||0))/100;
  if(!spread)return base;
  const scale=base*(1+(random()*2-1)*spread);
  // Same bounds as the "Taille uniforme" slider, whole percents only.
  return Math.round(Math.max(.25,Math.min(1.2,scale))*100)/100;
}
