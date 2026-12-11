import {buildingGuardianChoices,buildingGuardianInformation,normalizeChampionArena} from '../world/champion-arena.js';

export function mountChampionArenaControls({get,context,commit,resolveDefinition,resolveCreatureName,resolveItemName}) {
  const panel=get('champion-arena');
  if (!panel) return null;
  const picker=get('champion-arena-guardian');
  const minutes=get('champion-arena-minutes');
  const status=get('champion-arena-status');
  const save=get('champion-arena-save');
  const remove=get('champion-arena-remove');
  const info=get('champion-arena-info');
  let binding;
  function showInformation(){
    if(!info)return;
    const choice=picker.value===''?null:binding?.choices[Number(picker.value)];
    const {world,areaId,building}=context();
    const view=building&&buildingGuardianInformation(world,areaId,building.id,choice,resolveDefinition);
    info.hidden=!view;info.replaceChildren();if(!view)return;
    const lines=[view.name+' — '+view.interiorName,
      'Équipe : '+view.team.map(slot=>(resolveCreatureName?.(slot.creatureId)||slot.creatureId)+' (niv. '+slot.level+')').join(', '),
      'Récompenses configurées : '+view.reward.currency+' monnaie'+(view.reward.items.length?' · '+view.reward.items.map(item=>(resolveItemName?.(item.itemId)||item.itemId)+' × '+item.quantity).join(', '):'')+(view.reward.xpStones?' · '+view.reward.xpStones.quantity+' pierre(s) XP de '+view.reward.xpStones.xp+' XP':'')];
    if(minutes.value!==''&&minutes.checkValidity())lines.push('Protection après conquête : '+minutes.value+' min');
    for(const text of lines){const p=info.ownerDocument.createElement('p');p.textContent=text;info.append(p);}
  }
  function refresh() {
    const {world,areaId,building}=context();
    panel.hidden=!world || !building;
    if (panel.hidden) { binding=null; showInformation(); return; }
    const choices=buildingGuardianChoices(world,areaId,building.id,resolveDefinition);
    const saved=building.overrides.championArena;
    const signature=JSON.stringify([areaId,building.id,choices,saved]);
    if (binding?.signature===signature) {showInformation();return;}
    binding={world,areaId,buildingId:building.id,choices,signature};
    picker.replaceChildren(new Option('Choisir un dresseur amical…',''));
    for (const [i,choice] of choices.entries()) {
      picker.add(new Option(choice.label,String(i)));
      if (choice.interiorId===saved?.interiorId && choice.guardianId===saved.guardianId) picker.value=String(i);
    }
    minutes.value=saved ? String(saved.protectionMinutes) : '';
    showInformation();
    save.disabled=!choices.length;
    remove.disabled=!saved;
    status.textContent=saved && !picker.value ? 'Le gardien enregistré est introuvable. Choisis son remplaçant.' :
      choices.length ? '' : 'Lie un intérieur, puis place dans celui-ci un dresseur amical avec son équipe.';
  }
  function apply(clear) {
    const {world,areaId,building}=context();
    if (!building || binding?.world!==world || binding.areaId!==areaId || binding.buildingId!==building.id) {
      binding=null; refresh(); return;
    }
    try {
      let value=null;
      if (!clear) {
        const chosen=picker.value===''?null:binding.choices[Number(picker.value)];
        if (!chosen || !buildingGuardianChoices(world,areaId,building.id,resolveDefinition).some(
          item=>item.interiorId===chosen.interiorId && item.guardianId===chosen.guardianId)) throw Error('Choisis un gardien disponible.');
        value=normalizeChampionArena({...chosen,protectionMinutes:minutes.valueAsNumber});
      }
      commit(value);
      if (JSON.stringify(context().building?.overrides.championArena??null)!==JSON.stringify(value)) throw Error('Modification refusée.');
      status.textContent=clear?'Déclaration retirée.':'Arène enregistrée sur ce bâtiment.';
    } catch (error) {status.textContent=error.message;}
  }
  panel.addEventListener('toggle',()=>{if(panel.open) refresh();});
  picker.addEventListener('change',showInformation);
  minutes.addEventListener('input',showInformation);
  save.addEventListener('click',()=>apply(false));
  remove.addEventListener('click',()=>apply(true));
  return {refresh};
}
