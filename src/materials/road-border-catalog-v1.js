const bandNames={naturelle:'Terre et herbe',cailloux:'Cailloux en bande',pierre_taillee:'Pierre taillée',beton:'Béton',bois:'Bois',neige:'Neige',trottoir_pierre_beige:'Trottoir pierre beige'};
const root='./assets/exploration/materials/road-borders/';
// Optional source preparation describes the authored image, not route geometry.
const bandPreparation=Object.freeze({trottoir_pierre_beige:Object.freeze({profile:Object.freeze([65,25,28,100,104]),repairGapMax:10,coreRows:Object.freeze([36,91])})});
export const ROAD_BORDER_ASSETS=Object.freeze([
  ...Object.entries(bandNames).map(([key,label])=>Object.freeze({id:'road-border.bordure_'+key,label,kind:'band',path:root+'bandes/bordure_'+key+'.webp',...(bandPreparation[key]?{sourcePreparation:bandPreparation[key]}:{})})),
  Object.freeze({id:'road-border.cailloux',label:'Cailloux individuels (8 variantes)',kind:'sprites',paths:Object.freeze(Array.from({length:8},(_,i)=>root+'sprites_cailloux/caillou_'+String(i+1).padStart(2,'0')+'.webp'))})
]);
