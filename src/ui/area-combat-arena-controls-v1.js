// Shared view adapter: writes use the canonical area command.
export function mountAreaCombatArenaControlsV1({mode,fixed,status,commit,read,options}){
 if(!mode||!fixed||!status)return null;
 const explanation={
  inherit:'Hérite des réglages existants (bâtiment, zone, monde et terrain). Les autres choix locaux sont inactifs.',
  fixed:'Décor précis actif : aucun tirage par texture ou famille dans cette carte.',
  material:'Texture active : seul le groupe associé à la texture sous le joueur est utilisé. Sans décor disponible, Combat utilise son décor de secours.',
  family:'Famille active : seul le groupe associé à la famille sous le joueur est utilisé. Sans décor disponible, Combat utilise son décor de secours.'
 };
 let pending=false;
 function refresh(){
  const raw=read()??{},list=options()??[];
  const actual=raw.combatArenaMode??(raw.combatArenaId?'fixed':'inherit');
  if(!pending)mode.value=actual;
  fixed.replaceChildren(new Option('Choisir un décor…',''),...list.map(a=>new Option(a.label,a.id)));
  if(raw.combatArenaId&&!list.some(a=>a.id===raw.combatArenaId)){
   const saved=new Option('Décor enregistré indisponible',raw.combatArenaId);saved.disabled=true;fixed.add(saved);
  }
  fixed.value=raw.combatArenaId??'';
  fixed.disabled=mode.value!=='fixed'||!list.length;
  status.textContent=pending?'Choisis un décor précis pour enregistrer ce mode.':raw.combatArenaId&&raw.combatArenaMode===undefined?'Décor enregistré (ancienne règle de secours). Sélectionne à nouveau un décor pour activer le mode exclusif.':explanation[mode.value];
 }
 mode.addEventListener('change',()=>{
  pending=mode.value==='fixed'&&!read()?.combatArenaId;
  if(!pending)commit({mode:mode.value,arenaId:read()?.combatArenaId});
  refresh();
 });
 fixed.addEventListener('change',()=>{
  if(fixed.disabled||!fixed.value||!options()?.some(a=>a.id===fixed.value))return;
  pending=false;commit({mode:'fixed',arenaId:fixed.value});refresh();
 });
 return {refresh,reset(){pending=false;refresh();}};
}
