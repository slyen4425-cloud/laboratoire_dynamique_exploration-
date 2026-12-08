// A disposable authored scenario, using canonical builder commands and existing
// actor/asset references. This never updates the creator's current WorldDocument.
import {createBlankWorldBuilderDraft,createWorldBuilderDraft,addWorldArea,connectWorldAreas,updateSpawn} from '../builder/world-builder-draft.js';
import {createSculptTerrain} from '../world/sculpt-height-model.js';
import {mintProgressionIdV1,assetQuestItemIdV1} from '../world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1,compileWorldQuestProgressionV1} from '../world/world-quest-progression-v1.js';
export function createQuestLabFixtureV1({actorDefinitionId,cryptoApi=globalThis.crypto}){
 if(typeof actorDefinitionId!=='string'||!actorDefinitionId)throw Error('Choisis un PNJ déjà disponible dans ton monde.');
 const id=()=>cryptoApi.randomUUID(),progressionId=()=>mintProgressionIdV1(cryptoApi);
 const width=36*28,height=24*21;
 let world=createBlankWorldBuilderDraft({id:'quest-lab-'+id(),width,height});
 world=addWorldArea(world,{name:'La clairière',width,height});
 const from=world.initialAreaId,to=world.areas[1].id;
 world=connectWorldAreas(world,{sourceAreaId:from,targetAreaId:to,sourceExitPoint:{x:850,y:252},returnPortal:true});
 world=updateSpawn(world,from,world.initialSpawnId,{x:190,y:252});
 const giver=id(),rock=id(),q=progressionId(),visit=progressionId();
 const flower='objectdef.decor.genesis.flower_blue.01',itemId=assetQuestItemIdV1(flower);
 const giverId=worldProgressionPlacementRefV1('actor',from,giver);
 const rockId=worldProgressionPlacementRefV1('object',from,rock);
 const portal=world.portals.find(p=>p.sourceAreaId===from);
 const transform=(x,y)=>({x,y,scale:1,rotationDeg:0});
 world=createWorldBuilderDraft({...world,areas:world.areas.map(area=>({
  ...area,label:area.id===from?'Le village':'La clairière',encounters:{randomEnabled:false},
  sculptTerrain:createSculptTerrain({width:36,height:24,levels:Array(36*24).fill(2)}),
  actors:area.id===from?[{id:giver,actorDefinitionId,x:220,y:252,npc:{kind:'quest',name:'Jardinier',dialogue:'Rapporte-moi trois bleuets. Je pourrai dégager le chemin.',movement:{mode:'static'}}}]:[],
  objects:area.id===from?[
   ...[360,470,580].map(x=>({id:id(),objectDefinitionId:flower,transform:transform(x,252),
    overrides:{interaction:{enabled:true,action:'pickup',radius:46,label:'Ramasser',message:'Bleuet récupéré.',once:true,quantity:1,respawn:'never'}}})),
   {id:rock,objectDefinitionId:'objectdef.rock.moss.wide_boulder.01',transform:transform(735,252)}
  ]:[]
 })),questProgression:{quests:[
  {id:q,name:'Les bleuets du village',giverId,turnInId:giverId,
   objectives:[{id:progressionId(),kind:'collect',targetId:itemId,label:'Ramasser trois bleuets',quantity:3}],
   turnInItems:[{itemId,quantity:3}],reward:{currency:15,items:[]}},
  {id:visit,name:'La clairière',giverId,requires:{kind:'questCompleted',targetId:q},
   objectives:[{id:progressionId(),kind:'visit',targetId:to,label:'Rejoindre la clairière',quantity:1}]}
 ],gates:[
  {id:progressionId(),targetKind:'object',targetId:rockId,trigger:'automatic',requires:{kind:'questCompleted',targetId:q}},
  {id:progressionId(),targetKind:'portal',targetId:portal.id,trigger:'automatic',requires:{kind:'questCompleted',targetId:q},blockedMessage:'Rapporte les bleuets au jardinier.'}
 ]}});
 compileWorldQuestProgressionV1(world);
 return world;
}
