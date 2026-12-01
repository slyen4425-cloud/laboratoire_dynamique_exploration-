const bandNames={naturelle:'Terre et herbe',cailloux:'Cailloux en bande',pierre_taillee:'Pierre taillée',beton:'Béton',bois:'Bois',neige:'Neige',trottoir_pierre_beige:'Trottoir pierre beige'};
const root='./assets/exploration/materials/road-borders/';
// Optional source preparation describes the authored image, not route geometry.
const bandPreparation=Object.freeze({trottoir_pierre_beige:Object.freeze({profile:Object.freeze([65,25,28,100,104]),repairGapMax:10,coreRows:Object.freeze([36,91])})});
export const ROAD_BORDER_ASSETS=Object.freeze([
  ...Object.entries(bandNames).map(([key,label])=>Object.freeze({id:'road-border.bordure_'+key,label,kind:'band',path:root+'bandes/bordure_'+key+'.webp',...(bandPreparation[key]?{sourcePreparation:bandPreparation[key]}:{})})),
  // Alias to the existing authored city visual, not a second image or library.
  // The native V3 contour supplies curves/corners/junctions; the straight
  // module contributes only the repeatable cross-section of its own artwork.
  Object.freeze({id:'road-border.bordure_ville_module_droit',label:'Ville · bordure pierre (module d’origine)',kind:'band',
    path:'./assets/exploration/objects/city/bordures_modules/bordure_droite_horizontale.webp',
    sourcePreparation:Object.freeze({profile:Object.freeze([64,0,0,128,128]),moduleRepeat:Object.freeze({trimFraction:.25})})}),
  Object.freeze({id:'road-border.cailloux',label:'Cailloux individuels (8 variantes)',kind:'sprites',paths:Object.freeze(Array.from({length:8},(_,i)=>root+'sprites_cailloux/caillou_'+String(i+1).padStart(2,'0')+'.webp'))})
]);
