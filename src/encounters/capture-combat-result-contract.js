export const CAPTURE_COMBAT_RESULT_SCHEMA =
  'capture-combat-result-v1';
export const CAPTURE_COMBAT_RESULT_VERSION = 1;

const OUTCOMES = new Set([
  'victory',
  'defeat',
  'fled'
]);

function requiredText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(`${field} is required`);
  }
  return value.trim();
}

function jsonValue(value, fallback) {
  return value === undefined
    ? fallback
    : structuredClone(value);
}

// Project only the hero's native roster. The separate enemy roster has no
// Adventure instance IDs and cannot report Encourager uses to the save owner.
export function projectAdventureCombatMembersV1({party,members,instanceIds}={}) {
  if (!party || (!party.reserve?.length && !party.encourage)) return null;
  const saved = new Map([party.active,...(party.reserve??[])].map(actor=>[actor.instanceId,actor.speciesId]));
  if (!Array.isArray(members) || members.length!==saved.size || !instanceIds)
    throw new Error('Native Combat reserve snapshot does not match the saved party');
  const seen = new Set();
  const immediate = members.some(member=>Object.hasOwn(member,'encourageRiskResolved'));
  if(immediate&&(!party.encourage||members.some(member=>member.encourageRiskResolved!==true)))
    throw new RangeError('Native Combat Encourager resolution mode is inconsistent');
  return members.map(member=>{
    const instanceId=Object.hasOwn(instanceIds,member.id)?instanceIds[member.id]:null;
    if (!saved.has(instanceId) || saved.get(instanceId)!==member.creatureId || seen.has(instanceId))
      throw new Error('Native Combat reserve snapshot does not match the saved party');
    seen.add(instanceId);
    const uses=member.encourageUses??0;
    if (!Number.isSafeInteger(uses) || uses<0 || (uses>0&&!party.encourage))
      throw new RangeError('Native Combat Encourager uses are invalid for this party');
    const loss=member.permanentLoss;
    if(loss!==undefined&&(!immediate||!uses||member.hp!==0||
      !loss||Object.keys(loss).length!==1||!Number.isInteger(loss.riskPercent)||
      loss.riskPercent<1||loss.riskPercent>100))
      throw new RangeError('Native Combat permanent loss receipt is invalid');
    return Object.freeze({instanceId,speciesId:member.creatureId,hp:member.hp,
      ...(uses>0?{encourageUses:uses}:{}),
      ...(immediate?{encourageRiskResolved:true}:{}),
      ...(loss!==undefined?{permanentLoss:Object.freeze({riskPercent:loss.riskPercent})}:{})});
  });
}

export function createCaptureCombatResult(raw = {}) {
  const outcome = requiredText(raw.outcome, 'outcome');

  if (!OUTCOMES.has(outcome)) {
    throw new RangeError(
      'outcome must be victory, defeat or fled'
    );
  }

  return Object.freeze({
    schema: CAPTURE_COMBAT_RESULT_SCHEMA,
    version: CAPTURE_COMBAT_RESULT_VERSION,
    encounterId: requiredText(
      raw.encounterId,
      'encounterId'
    ),
    returnToken: requiredText(
      raw.returnToken,
      'returnToken'
    ),
    outcome,
    partyState: jsonValue(raw.partyState, null),
    rewards: Object.freeze(
      Array.isArray(raw.rewards)
        ? structuredClone(raw.rewards)
        : []
    ),
    capture: jsonValue(raw.capture, null),
    worldEffects: Object.freeze(
      Array.isArray(raw.worldEffects)
        ? structuredClone(raw.worldEffects)
        : []
    )
  });
}
