import {normalizeQuestProgressionV1} from './quest-progression-v1.js';
import {normalizeWorldObjectInteractionV1} from './world-object-interaction-v1.js';

// WorldDocument owns placements. Scenario pickup entries are a pure projection,
// never a second authored list, inventory catalog, or persisted copy.
export function compileWorldQuestProgressionV1(world){
 if(!world||!Array.isArray(world.areas))throw new Error('WorldDocument required');
 const scenario=world.questProgression??{};
 if(Object.hasOwn(scenario,'pickups'))throw new Error('Pickup settings belong to object placements');
 const pickups=[];
 for(const area of world.areas){
  for(const placement of area.objects??[]){
   const interaction=normalizeWorldObjectInteractionV1(placement.overrides?.interaction);
   if(interaction?.action!=='pickup')continue;
   pickups.push({areaId:area.id,placementId:placement.id,
    objectDefinitionId:placement.objectDefinitionId,quantity:interaction.quantity,
    respawn:interaction.respawn,delaySeconds:interaction.delaySeconds});
  }
 }
 return normalizeQuestProgressionV1({...scenario,pickups});
}

// The authored world stores only scenario rules; pickups remain on placements.
// Keep the field absent on legacy worlds so their normalized fingerprint stays stable.
export function normalizeWorldQuestDefinitionsV1(raw){
 if(raw==null)return null;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid quest definitions');
 if(Object.hasOwn(raw,'pickups'))throw new Error('Pickup settings belong to object placements');
 const {schema,quests,gates}=normalizeQuestProgressionV1(raw);
 return Object.freeze({schema,quests:Object.freeze(quests),gates:Object.freeze(gates)});
}
