// A placed NPC's local interaction policy. Creature stats, drops, equipment,
// quests, merchant inventory and combat state remain in their own modules.
import {normalizeNpcCombatInstanceTransportV1} from './npc-combat-instance-transport-v1.js';
export const MAP_ACTOR_NPC_SCHEMA_V1='gensrpg.map-actor-npc.v1';
export const MAP_ACTOR_NPC_KINDS=Object.freeze([
  'dialogue','quest','trainer','wild','merchant'
]);
export const NPC_TRAINER_ROSTER_LIMIT_V1=6;
const NPC_INTERACTION_RANGE_V1=65; // Aggressive trainer detection remains unchanged.
export const NPC_DIALOGUE_RANGE_V1=36;
export function normalizeCreatureSlot(raw,label){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||
     typeof raw.creatureId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/.test(raw.creatureId))
    throw new TypeError(label+' needs a valid canonical Capture creature reference');
  if(!Number.isSafeInteger(raw.level)||raw.level<1||raw.level>9999)
    throw new RangeError(label+' level must be an integer from 1 to 9999');
  // The snapshot carries a scoped override contract only. Combat validates
  // all registry IDs, actually unlocked skills and effects at encounter time.
  const npcInstance=raw.npcInstance==null?null:
    normalizeNpcCombatInstanceTransportV1(raw.npcInstance);
  return Object.freeze({creatureId:raw.creatureId,level:raw.level,
    ...(npcInstance?{npcInstance}:{})});
}
export function normalizeNpcTrainerRosterV1(raw){
  if(!Array.isArray(raw)||raw.length>NPC_TRAINER_ROSTER_LIMIT_V1)
    throw new RangeError('NPC trainer roster must contain at most six slots');
  return Object.freeze(raw.map((slot,index)=>
    normalizeCreatureSlot(slot,'Trainer slot '+(index+1))));
}
// Transport de scénario uniquement. L'inventaire officiel Capture
// valide et attribue ces références au résultat du Combat.
export function normalizeNpcTrainerRewardV1(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||
    !Number.isSafeInteger(raw.currency)||raw.currency<0||raw.currency>100000000||
    !Array.isArray(raw.items)||raw.items.length>24||
    Object.keys(raw).some(key=>!['currency','items','xpStones'].includes(key)))
   throw new RangeError('NPC reward must contain currency and up to 24 canonical item references');
 const ids=new Set();
 const items=raw.items.map(entry=>{
  if(!entry||typeof entry!=='object'||Array.isArray(entry)||
     Object.keys(entry).some(key=>!['itemId','quantity'].includes(key))||
     typeof entry.itemId!=='string'||!(/^[a-z0-9][a-z0-9_:.-]{0,129}$/i).test(entry.itemId)||
     !Number.isSafeInteger(entry.quantity)||entry.quantity<1||entry.quantity>9999||
     ids.has(entry.itemId))
   throw new RangeError('Invalid or duplicate NPC reward item');
  ids.add(entry.itemId);
  return Object.freeze({itemId:entry.itemId,quantity:entry.quantity});
 });
 const stones=raw.xpStones;
 if(stones!==undefined&&(!stones||typeof stones!=='object'||Array.isArray(stones)||Object.keys(stones).some(k=>!['quantity','xp'].includes(k))||!Number.isSafeInteger(stones.quantity)||stones.quantity<1||stones.quantity>99||!Number.isSafeInteger(stones.xp)||stones.xp<1||stones.xp>100000000))throw new RangeError('Invalid NPC XP stone reward');
 return Object.freeze({currency:raw.currency,items:Object.freeze(items),...(stones?{xpStones:Object.freeze({quantity:stones.quantity,xp:stones.xp})}:{})});
}
function line(value,max,label){
  if(value===undefined||value===null||value==='')return '';
  if(typeof value!=='string'||value.length>max)
    throw new RangeError(label+' must contain at most '+max+' characters');
  return value.trim();
}
// Player answers offered at the end of a NPC dialogue. Each answer may show a
// reply, run ONE action and open further answers.
export const NPC_CHOICE_LIMIT_V1=4;
export const NPC_CHOICE_DEPTH_V1=3;
export const NPC_CHOICE_GIFT_ITEM_LIMIT_V1=6;
const CHOICE_REF=/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,129}$/;
function choiceRef(value,label){
  if(typeof value!=='string'||!CHOICE_REF.test(value))throw new TypeError(label+' : référence manquante');
  return value;
}
function choiceAmount(value,min,max,label){
  if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(label+' : nombre invalide');
  return value;
}
function normalizeChoiceAction(raw){
  if(raw?.kind==='quest')return Object.freeze({kind:'quest',questId:choiceRef(raw.questId,'Quête')});
  if(raw?.kind==='duel')return Object.freeze({kind:'duel'});
  if(raw?.kind==='battle')return Object.freeze({kind:'battle',creatureId:choiceRef(raw.creatureId,'Créature'),
    level:choiceAmount(raw.level,1,9999,'Niveau')});
  if(raw?.kind==='gift'){
    if(!Array.isArray(raw.items)||raw.items.length>NPC_CHOICE_GIFT_ITEM_LIMIT_V1)
      throw new RangeError('Cadeau : '+NPC_CHOICE_GIFT_ITEM_LIMIT_V1+' objets au maximum');
    const items=raw.items.map(entry=>{
      const label=line(entry?.label,80,'Nom de l’objet');
      return Object.freeze({itemId:choiceRef(entry?.itemId,'Objet'),
        quantity:choiceAmount(entry.quantity,1,9999,'Quantité'),...(label?{label}:{})});
    });
    if(new Set(items.map(i=>i.itemId)).size!==items.length)throw new RangeError('Cadeau : objet en double');
    const currency=choiceAmount(raw.currency??0,0,100000000,'Pièces');
    if(!items.length&&!currency)throw new RangeError('Cadeau vide');
    return Object.freeze({kind:'gift',giftId:choiceRef(raw.giftId,'Cadeau'),items:Object.freeze(items),currency});
  }
  throw new RangeError('Action de réponse inconnue');
}
export function normalizeNpcChoicesV1(raw,depth=1){
  if(!Array.isArray(raw)||raw.length>NPC_CHOICE_LIMIT_V1||depth>NPC_CHOICE_DEPTH_V1)
    throw new RangeError('Au plus '+NPC_CHOICE_LIMIT_V1+' réponses, sur '+NPC_CHOICE_DEPTH_V1+' niveaux');
  return Object.freeze(raw.map(entry=>{
    const label=line(entry?.label,80,'Réponse du joueur');
    if(!label)throw new RangeError('Une réponse ne peut pas être vide');
    const reply=line(entry.reply,600,'Suite du dialogue');
    const choices=entry.choices?.length?normalizeNpcChoicesV1(entry.choices,depth+1):null;
    return Object.freeze({label,...(reply?{reply}:{}),
      ...(entry.action?{action:normalizeChoiceAction(entry.action)}:{}),
      ...(choices?{choices}:{})});
  }));
}
export const NPC_PATROL_MODES_V1=Object.freeze(['once','loop','pingpong']);
export function normalizeNpcMovementV1(raw={}){
  const mode=raw?.mode??'static';
  const speed=raw?.speed??38,waitSeconds=raw?.waitSeconds??.6;
  if(!Number.isFinite(speed)||speed<1||speed>200||
     !Number.isFinite(waitSeconds)||waitSeconds<0||waitSeconds>60)
    throw new RangeError('Vitesse ou attente du trajet hors limites');
  if(mode==='static'||mode==='wander'){
    const radius=raw?.radius??90;
    if(!Number.isFinite(radius)||radius<16||radius>600)
      throw new RangeError('NPC wander radius must be 16–600 world units');
    return Object.freeze({mode,radius,
      ...(raw?.speed!==undefined?{speed}:{}),...(raw?.waitSeconds!==undefined?{waitSeconds}:{})});
  }
  if(!NPC_PATROL_MODES_V1.includes(mode)||!Array.isArray(raw.points)||
     raw.points.length<1||raw.points.length>128)
    throw new RangeError('Un trajet doit compter entre 1 et 128 points après le départ');
  const points=raw.points.map(point=>{
    if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||
       Math.abs(point.x)>100000||Math.abs(point.y)>100000)
      throw new RangeError('Point du trajet hors limites');
    return Object.freeze({x:point.x,y:point.y});
  });
  return Object.freeze({mode,speed,waitSeconds,points:Object.freeze(points)});
}
export const NPC_WILD_CONTACT_RANGE_V1=24;
export const NPC_WILD_BEHAVIOR_DEFAULTS_V1=Object.freeze({
  mode:'pacific',detectionRadius:100,disengageRadius:180,returnHome:true,cooldownSeconds:8
});
export function normalizeNpcWildBehaviorV1(raw={}){
  const value={...NPC_WILD_BEHAVIOR_DEFAULTS_V1,...raw};
  if(!['pacific','contact','aggressive','flee'].includes(value.mode)||
     !Number.isFinite(value.detectionRadius)||value.detectionRadius<24||value.detectionRadius>600||
     !Number.isFinite(value.disengageRadius)||value.disengageRadius<value.detectionRadius||value.disengageRadius>1200||
     typeof value.returnHome!=='boolean'||!Number.isFinite(value.cooldownSeconds)||
     value.cooldownSeconds<0||value.cooldownSeconds>300)
    throw new RangeError('Comportement sauvage : distances ou délai hors limites');
  return Object.freeze({mode:value.mode,detectionRadius:value.detectionRadius,
    disengageRadius:value.disengageRadius,returnHome:value.returnHome,cooldownSeconds:value.cooldownSeconds});
}
export function normalizeMapActorNpcSettingsV1(raw){
  if(raw===undefined||raw===null)return null;
  if(!raw||typeof raw!=='object'||Array.isArray(raw))
    throw new TypeError('NPC settings must be an object');
  if(!MAP_ACTOR_NPC_KINDS.includes(raw.kind))
    throw new RangeError('Unknown NPC kind');
  const movement=normalizeNpcMovementV1(raw.movement);
  const hasAllowFlee=Object.hasOwn(raw,'allowFlee');
  if(hasAllowFlee&&typeof raw.allowFlee!=='boolean')
    throw new TypeError('NPC allowFlee must be a boolean');
  const hasTrainerEngagement=Object.hasOwn(raw,'trainerEngagement');
  if(hasTrainerEngagement&&raw.trainerEngagement!=='offer'&&raw.trainerEngagement!=='aggressive')
    throw new RangeError('NPC trainer engagement must be offer or aggressive');
  return Object.freeze({
    schema:MAP_ACTOR_NPC_SCHEMA_V1,version:1,kind:raw.kind,
    name:line(raw.name,80,'NPC name'),
    movement,
    // Line breaks separate text screens; HTML is never interpreted.
    dialogue:line(raw.dialogue,2000,'NPC dialogue'),
    questId:line(raw.questId,120,'Quest reference'),
    trainerTeamId:line(raw.trainerTeamId,120,'Trainer team reference'),
    merchantId:line(raw.merchantId,130,'Merchant reference'),
    // NPC-specific scenario composition, not a new reusable Combat/GenSRPG
    // team library. The canonical Combat bestiary owns all creature data.
    ...(Object.hasOwn(raw,'trainerRoster')?
      {trainerRoster:normalizeNpcTrainerRosterV1(raw.trainerRoster)}:{}),
    ...(raw.choices?.length?{choices:normalizeNpcChoicesV1(raw.choices)}:{}),
    ...(hasTrainerEngagement?{trainerEngagement:raw.trainerEngagement}:{}),
    ...(hasAllowFlee?{allowFlee:raw.allowFlee}:{}),
    ...(Object.hasOwn(raw,'trainerReward')?
      {trainerReward:normalizeNpcTrainerRewardV1(raw.trainerReward)}:{}),
    ...(raw.wildBehavior!=null?{wildBehavior:normalizeNpcWildBehaviorV1(raw.wildBehavior)}:{}),
    ...(raw.wildCreature!=null?
      {wildCreature:normalizeCreatureSlot(raw.wildCreature,'Wild creature')}:{})
  });
}
function isMapPosition(position){
  return Number.isFinite(position?.x)&&Number.isFinite(position?.y);
}
function mapDistance(a,b){
  return Math.hypot(a.x-b.x,a.y-b.y);
}
export function nearestDialogNpcV1(actors,position,range=NPC_DIALOGUE_RANGE_V1,canChallengeTrainer,canChallengeWild,canOfferQuest){
  if(!Array.isArray(actors)||!isMapPosition(position))return null;
  let closest=null,distance=Infinity;
  for(const actor of actors){
    if(!actor?.npc)continue;
    const d=mapDistance(actor,position);
    if(!(d<=range&&d<distance))continue;
    const {npc}=actor;
    const canChallenge=npc.kind==='trainer'&&canChallengeTrainer?.(actor);
    if(canChallenge&&npc.trainerEngagement==='aggressive')continue;
    const canWild=npc.kind==='wild'&&canChallengeWild?.(actor);
    // A disabled or misconfigured trainer must remain interactable so the
    // existing dialogue can explain WHY a duel cannot start (missing roster,
    // defeated trainer, KO party, or inactive Adventure session).
    if(!npc.dialogue&&!npc.choices?.length&&npc.kind!=='merchant'&&npc.kind!=='trainer'&&!canChallenge&&!canWild&&canOfferQuest?.(actor)!==true)continue;
    closest=actor;distance=d;
  }
  return closest;
}
export function nearestAggressiveTrainerV1(actors,previous,position,canChallengeTrainer){
  if(!Array.isArray(actors)||!isMapPosition(position)||
     (previous!==null&&!isMapPosition(previous)))return null;
  let closest=null,distance=Infinity;
  for(const actor of actors){
    if(actor?.npc?.kind!=='trainer'||actor.npc.trainerEngagement!=='aggressive')continue;
    const d=mapDistance(actor,position);
    if(!(d<=NPC_INTERACTION_RANGE_V1&&d<distance&&
         (previous===null||mapDistance(actor,previous)>NPC_INTERACTION_RANGE_V1)))continue;
    if(!canChallengeTrainer(actor))continue;
    closest=actor;distance=d;
  }
  return closest;
}

// Read-only projection of the published Combat species already loaded by
// both native NPC editors. Capture owns and validates the fragment balance.
export function npcFragmentRewardChoicesV1(creatures=[]){
 return Object.freeze(creatures.filter(c=>typeof c?.id==='string'&&
  /^[a-z0-9][a-z0-9_:.-]{0,120}$/i.test(c.id)&&typeof c.name==='string'&&c.name.trim())
  .map(c=>Object.freeze({id:'fragment:'+c.id,name:'Fragment de '+c.name})));
}
