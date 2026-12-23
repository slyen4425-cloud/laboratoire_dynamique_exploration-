// Height of one placed object in the optional 3D view, in percent of a terrain
// level. Display only: 2.5D, collisions, depth Z and passages never read it.
export const WORLD_OBJECT_LIFT_3D_LIMIT_V1=200;
export function normalizeWorldObjectLift3DV1(raw){
 if(typeof raw!=='number'||!Number.isFinite(raw))return 0;
 return Math.round(Math.max(-WORLD_OBJECT_LIFT_3D_LIMIT_V1,Math.min(WORLD_OBJECT_LIFT_3D_LIMIT_V1,raw)))||0;
}
// Stairs and ramps are drawn as slopes of the ground itself.
export function worldObjectSupportsLift3DV1(kind){return !!kind&&kind!=='stairs'&&kind!=='ramp';}
