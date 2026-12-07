import {buildingGuardianChoices,normalizeChampionArena} from '../world/champion-arena.js';

export function mountChampionArenaControls({get,context,commit,resolveDefinition}) {
  const panel=get('champion-arena');
  if (!panel) return null;
  const picker=get('champion-arena-guardian');
  const minutes=get('champion-arena-minutes');
  const rewardInterval=get('champion-arena-reward-minutes');
  const status=get('champion-arena-status');
  const save=get('champion-arena-save');
  const remove=get('champion-arena-remove');
  let binding;
  function refresh() {
    const {world,areaId,building}=context();
    panel.hidden=!world || !building;
    if (panel.hidden) { binding=null; return; }
    const choices=buildingGuardianChoices(world,areaId,building.id,resolveDefinition);
    const saved=building.overrides.championArena;
    const signature=JSON.stringify([areaId,building.id,choices,saved]);
    if (binding?.signature===signature) return;
    binding={world,areaId,buildingId:building.id,choices,signature};
    picker.replaceChildren(new Option('Choisir un dresseur amical…',''));
    for (const [i,choice] of choices.entries()) {
      picker.add(new Option(choice.label,String(i)));
      if (choice.interiorId===saved?.interiorId && choice.guardianId===saved.guardianId) picker.value=String(i);
    }
    minutes.value=saved ? String(saved.protectionMinutes) : '';
    if(rewardInterval) rewardInterval.value=String(saved?.rewardIntervalMinutes??0);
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
        const chosen=binding.choices[picker.value];
        if (!chosen || !buildingGuardianChoices(world,areaId,building.id,resolveDefinition).some(
          item=>item.interiorId===chosen.interiorId && item.guardianId===chosen.guardianId)) throw Error('Choisis un gardien disponible.');
        value=normalizeChampionArena({...chosen,protectionMinutes:minutes.valueAsNumber,
          rewardIntervalMinutes:rewardInterval?.valueAsNumber??context().building.overrides.championArena?.rewardIntervalMinutes??0});
      }
      commit(value);
      if (JSON.stringify(context().building?.overrides.championArena??null)!==JSON.stringify(value)) throw Error('Modification refusée.');
      status.textContent=clear?'Déclaration retirée.':'Arène enregistrée sur ce bâtiment.';
    } catch (error) {status.textContent=error.message;}
  }
  panel.addEventListener('toggle',()=>{if(panel.open) refresh();});
  save.addEventListener('click',()=>apply(false));
  remove.addEventListener('click',()=>apply(true));
  return {refresh};
}
