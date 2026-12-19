// Capture owns the authenticated title and verdict. Exploration owns only
// the read-only presentation of the existing authored guardian placement.
export const SHARED_ARENA_SNAPSHOT_SCHEMA_V1='gensrpg.capture.v2.shared-arena-titles.v1';
export const SHARED_ARENA_OPEN_SCHEMA_V1='gensrpg.exploration.shared-arena.open.v1';
const key=(areaId,buildingId)=>JSON.stringify([areaId,buildingId]);
const identifier=v=>typeof v==='string'&&v.length>0&&v.length<=160&&!/[\u0000-\u001f\u007f]/.test(v);
const heroId=v=>typeof v==='string'&&v.length<=96&&/^hero\.official\.\d{2}_[a-z_]+$/.test(v);
export function createSharedArenaChampionProjectionV1({sessionId,worldId,worldFingerprint}={}){
 if(![sessionId,worldId,worldFingerprint].every(identifier))throw new TypeError('Shared arena scope required');
 let titles=new Map(),sequence=-1,active=false;
 function apply(snapshot){
  if(snapshot?.schema!==SHARED_ARENA_SNAPSHOT_SCHEMA_V1||snapshot.version!==1||
     snapshot.sessionId!==sessionId||snapshot.worldId!==worldId||snapshot.worldFingerprint!==worldFingerprint||
     !Number.isSafeInteger(snapshot.sequence)||snapshot.sequence<=sequence||
     !Array.isArray(snapshot.titles)||snapshot.titles.length>512)return false;
  const next=new Map();
  for(const row of snapshot.titles){
   if(!row||Object.keys(row).some(k=>!['areaId','buildingId','champion','officialHeroId','revision'].includes(k))||
      !identifier(row.areaId)||!identifier(row.buildingId)||!identifier(row.champion)||row.champion.length>80||
      !(row.officialHeroId==null||heroId(row.officialHeroId))||
      !Number.isSafeInteger(row.revision)||row.revision<0)return false;
   const id=key(row.areaId,row.buildingId);
   if(next.has(id))return false;
   next.set(id,Object.freeze({champion:row.champion,officialHeroId:row.officialHeroId??null,revision:row.revision}));
  }
  titles=next;sequence=snapshot.sequence;active=true;return true;
 }
 function resolve(world,identity){
  if(!active||!identity||world?.id!==worldId)return null;
  const matches=[];
  for(const area of world.areas??[]){
   for(const building of area.objects??[]){
    const declaration=building.overrides?.championArena;
    if(building.id!==identity.buildingId||declaration?.interiorId!==identity.interiorId||
       declaration?.guardianId!==identity.guardianId)continue;
    if(!world.portals?.some(p=>p.enabled&&p.sourceAreaId===area.id&&p.targetAreaId===identity.interiorId&&
       p.trigger?.kind==='object-anchor'&&p.trigger.objectId===building.id))continue;
    matches.push({areaId:area.id,buildingId:building.id,interiorId:identity.interiorId,guardianId:identity.guardianId});
   }
  }
  if(matches.length!==1)return null;
  const location=matches[0];
  return Object.freeze({...location,title:titles.get(key(location.areaId,location.buildingId))??null});
 }
 return Object.freeze({apply,resolve,active:()=>active,dispose(){active=false;titles.clear();}});
}
