// Play-side memory of the zone events authored in WorldDocument.events. The
// trigger geometry and entry detection stay with the world event controller.
import {createWorldEventController} from '../world/world-event-controller.js?rev=zone-events-v1';

export const SCULPT_ZONE_EVENTS_KEY_V1='gensrpg.exploration.play.zone-events.v1';
export const sculptZoneEventsKeyV1=sessionId=>
  SCULPT_ZONE_EVENTS_KEY_V1+':'+(sessionId??'standalone');

// Without storage (editor Tester) the memory lasts until reset().
export function createSculptZoneEventsV1({storage=null,sessionId=null}={}){
  const key=sculptZoneEventsKeyV1(sessionId);
  const consumedIds=new Set();
  let worldId=null,pending=null,controller=null,source=null;
  function save(){
    if(!storage||worldId===null)return;
    try{storage.setItem(key,JSON.stringify({worldId,consumed:[...consumedIds],pending}));}
    catch(error){console.warn('Événements de zone non mémorisés',error);}
  }
  function load(id){
    worldId=id;consumedIds.clear();pending=null;
    if(!storage)return;
    try{
      const value=JSON.parse(storage.getItem(key));
      if(value?.worldId!==id)return;
      for(const eventId of value.consumed??[])consumedIds.add(eventId);
      pending=value.pending??null;
    }catch(error){console.warn('Mémoire des événements de zone illisible',error);}
  }
  function bind(world){
    if(world===source)return;
    if(world.id!==worldId)load(world.id);
    source=world;
    controller=createWorldEventController(world,{
      consumedIds,consumesOnTrigger:event=>event.action.kind==='message'
    });
  }
  const eventById=id=>source?.events?.find(event=>event.id===id)??null;
  return Object.freeze({
    // Returns the event the hero just walked into, or null.
    step({world,areaId,entity}){
      if(!world?.events?.length)return null;
      bind(world);
      const intent=controller.step({currentAreaId:areaId,entity});
      if(!intent)return null;
      if(intent.action.kind==='message')save();
      return eventById(intent.eventId);
    },
    battleStarted(eventId,encounterId){
      pending={eventId,encounterId};
      save();
    },
    // Idempotent: a recovered fight may report the same result twice.
    battleEnded(world,envelope){
      const encounterId=envelope?.snapshot?.encounterId;
      if(!world)return;
      bind(world);
      if(!pending||pending.encounterId!==encounterId)return;
      const event=eventById(pending.eventId);
      if(event){
        controller.markInside(event.id);
        if(event.repeatPolicy==='once'&&envelope.result?.outcome==='victory')consumedIds.add(event.id);
      }
      pending=null;
      save();
    },
    reset(){
      consumedIds.clear();pending=null;controller=null;source=null;worldId=null;
    }
  });
}
