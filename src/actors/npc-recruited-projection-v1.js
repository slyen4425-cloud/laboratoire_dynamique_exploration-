// Read-only projection of the authenticated Adventure party (20 décembre 2026).
// A placed character NPC (dialogue, quête, dresseur) whose name is the name
// of a creature/hero now in the player's team has joined that team: it is no
// longer drawn nor interactive on the map in THIS saved game. The author's
// WorldArea and reusable NPC definitions are never mutated, and the link is
// driven only by editable data (the NPC's name and the creature's name).
// Wild creatures and merchants are never hidden by this rule.
const HIDEABLE_KINDS=new Set(['dialogue','quest','trainer']);
export function normalizeRecruitNameV1(value){
 return typeof value==='string'
  ?value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('fr').replace(/\s+/g,' ')
  :'';
}
export function projectRecruitedNpcsV1(actors,party=null,resolveCreatureName=()=>null){
 if(!Array.isArray(actors))throw new TypeError('Placed actors must be an array');
 if(!party?.active)return actors;
 const names=new Set();
 for(const member of [party.active,...(party.reserve??[])]){
  const name=normalizeRecruitNameV1(resolveCreatureName(member?.speciesId));
  if(name)names.add(name);
 }
 if(!names.size)return actors;
 const kept=actors.filter(actor=>!(HIDEABLE_KINDS.has(actor?.npc?.kind)&&
  names.has(normalizeRecruitNameV1(actor.npc.name))));
 return kept.length===actors.length?actors:Object.freeze(kept);
}
