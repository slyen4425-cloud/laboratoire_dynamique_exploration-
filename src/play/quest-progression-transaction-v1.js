// Host transaction boundary. No persistence, inventory or balance is owned here.
// The Aventure host supplies a coherent revisioned snapshot and performs an
// atomic compare-and-commit of state + effects using its existing save owner.
import {applyQuestProgressionV1,readQuestProgressionStateV1} from '../world/quest-progression-v1.js';
import {proposeWorldPickupV1,proposeWorldQuestCommandV1} from './world-quest-progression-runtime-v1.js';

export function createQuestProgressionTransactionV1({world,definition,sessionId,readCommitted,commit}){
 if(typeof sessionId!=='string'||!sessionId||typeof readCommitted!=='function'||typeof commit!=='function')
  throw new TypeError('Quest progression host required');
 function snapshot(){
  const raw=readCommitted(sessionId);
  if(!raw||raw.sessionId!==sessionId||raw.worldId!==world.id||!(typeof raw.revision==='string'&&raw.revision||Number.isSafeInteger(raw.revision)&&raw.revision>=0)||
     typeof raw.inventory?.quantityOf!=='function')throw new Error('Unconfirmed adventure state');
  return {...raw,state:readQuestProgressionStateV1(definition,raw.state)};
 }
 let pending=false;
 async function execute(propose){
  if(pending)return {ok:false,reason:'pending'};
  pending=true;
  try{
   const before=snapshot(),proposal=propose(before);
   if(!proposal.accepted)return {ok:false,reason:proposal.reason};
   const result=await commit({sessionId,worldId:world.id,expectedRevision:before.revision,
    state:proposal.state,effects:proposal.effects});
   if(result?.committed!==true)return {ok:false,reason:result?.reason??'commit-refused'};
   // A receipt alone is not the state owner. Re-read the canonical snapshot.
   const after=snapshot();
   if(after.revision===before.revision||!proposal.state.eventIds.every(id=>after.state.eventIds.includes(id)))
    return {ok:false,reason:'unconfirmed-commit'};
   return {ok:true,state:after.state,revision:after.revision};
  }catch{return {ok:false,reason:'state-unavailable'};}
  finally{pending=false;}
 }
 return Object.freeze({
  read(){return snapshot().state;},
  // Only for events already validated by the owning runtime. Do not pass raw
  // UI messages here. Pickup must use its dedicated proximity adapter.
  trustedEvent(command){
   if(command?.kind==='pickup')return Promise.resolve({ok:false,reason:'use-pickup-adapter'});
   return execute(before=>applyQuestProgressionV1(definition,before.state,command,before.inventory));
  },
  command({command,areaId,eventId,now,sampleLevel,actorViews}){
   return execute(before=>proposeWorldQuestCommandV1({world,definition,committedState:before.state,
    navigation:before.navigation,areaId,eventId,command,now,sampleLevel,actorViews,inventory:before.inventory}));
  },
  pickup({placementId,eventId,now,sampleLevel}){
   return execute(before=>proposeWorldPickupV1({world,definition,committedState:before.state,
    navigation:before.navigation,placementId,eventId,now,sampleLevel,inventory:before.inventory}));
  }
 });
}
