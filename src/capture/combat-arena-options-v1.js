// Read-only projection of the SAME packaged Combat library as the battle.
// Older pins and unavailable personal storage keep all official options.
export async function loadCombatArenaOptionsV1({
 loadOfficial=()=>import('../../combat-preview/examples/dom-demo/demo-assets.js'),
 loadPersonal=()=>import('../../combat-preview/src/assets/personal-arena-catalog-v1.js')
}={}){
 const {demoPresentationAssets}=await loadOfficial();
 const options=[...demoPresentationAssets.arenaOptions()];
 let personal;
 try{
  const {createPersonalArenaCatalogV1}=await loadPersonal();
  personal=createPersonalArenaCatalogV1();
  await personal.refresh();
  options.push(...personal.arenaOptions());
 }catch(error){console.warn('Catalogue personnel indisponible : arènes officielles conservées',error);}
 finally{personal?.dispose();}
 return Object.freeze(options);
}
