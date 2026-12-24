// Gentle hills and hollows: a smooth, walkable rise of the ground. They are
// part of the SculptTerrain data (terrain.softHills) and only change how high
// the ground is drawn: Collision World keeps the flat map underneath, so the
// hero, paths and objects simply follow the slope.
export const SCULPT_SOFT_HILL_LIMIT=64;
export const SCULPT_SOFT_HILL_MAX_HEIGHT=8;
export const SCULPT_SOFT_HILL_MAX_DEPTH=4;
export const SCULPT_SOFT_HILL_MAX_RADIUS=560;
const CELL_W=28,CELL_H=21;
// Below this radius the 2.5D projection of the slope would fold over itself.
export const sculptSoftHillMinRadius=height=>Math.max(56,40*Math.abs(height));
export const validSculptSoftHill=(f,width,height)=>!!f&&typeof f.id==='string'&&/^sculpt-soft-[1-9][0-9]*$/.test(f.id)&&
  [f.x,f.y,f.radius].every(Number.isFinite)&&Number.isInteger(f.height)&&f.height!==0&&
  f.height>=-SCULPT_SOFT_HILL_MAX_DEPTH&&f.height<=SCULPT_SOFT_HILL_MAX_HEIGHT&&
  f.radius>=sculptSoftHillMinRadius(f.height)&&f.radius<=SCULPT_SOFT_HILL_MAX_RADIUS&&
  Number.isInteger(f.baseLevel)&&f.baseLevel>=0&&f.baseLevel<=16&&
  f.x-f.radius>=0&&f.y-f.radius>=0&&f.x+f.radius<=width*CELL_W&&f.y+f.radius<=height*CELL_H;
// Smooth profile: rounded summit, no edge at the foot. Result in levels.
function profile(f,x,y){
  const d=Math.hypot(x-f.x,y-f.y)/f.radius;
  if(d>=1)return 0;
  const t=Math.max(0,(d-.15)/.85);
  return f.height*(1-t*t*(3-2*t));
}
// Overlapping hills merge into one ridge instead of stacking.
function merge(hills,x,y,worldY){
  let up=0,down=0;
  for(const f of hills){
    const v=profile(f,x,worldY(f,y));
    if(v>0)up+=v*v*v*v;else if(v<0)down+=v*v*v*v;
  }
  return Math.sqrt(Math.sqrt(up))-Math.sqrt(Math.sqrt(down));
}
const same=(f,y)=>y;
export function sculptSoftLiftAt(terrain,x,y){
  const hills=terrain?.softHills;
  if(!hills?.length||!Number.isFinite(x)||!Number.isFinite(y))return 0;
  return merge(hills,x,y,same);
}
// Same lift, addressed by a point of the flat 2.5D picture (the screen row a
// cell is painted on before the slope moves it).
export function sculptSoftPictureLiftAt(terrain,x,pictureY,rise){
  const hills=terrain?.softHills;
  if(!hills?.length)return 0;
  return merge(hills,x,pictureY,(f,y)=>y+f.baseLevel*rise);
}
// Inverse projection for pointing: from a point of the raised picture back to
// the flat picture. The slope limit keeps this single-valued.
export function sculptSoftUnlift(terrain,x,y,rise=18){
  if(!terrain?.softHills?.length||!Number.isFinite(y))return y;
  let low=y-SCULPT_SOFT_HILL_MAX_DEPTH*rise*2,high=y+SCULPT_SOFT_HILL_MAX_HEIGHT*rise*2;
  for(let i=0;i<24;i++){
    const middle=(low+high)/2;
    if(middle-sculptSoftPictureLiftAt(terrain,x,middle,rise)*rise<y)low=middle;else high=middle;
  }
  return (low+high)/2;
}
export function sculptSoftHillAt(terrain,x,y,padding=0){
  const hills=terrain?.softHills??[];
  for(let i=hills.length-1;i>=0;i--)
    if(Math.hypot(x-hills[i].x,y-hills[i].y)<hills[i].radius+padding)return hills[i];
  return null;
}
export const sculptSoftHillCoversCell=(terrain,col,row)=>!!terrain?.softHills?.length&&
  !!sculptSoftHillAt(terrain,(col+.5)*CELL_W,(row+.5)*CELL_H);
// A hill needs a flat, dry patch, so that its foot joins the ground cleanly.
// Returns the same terrain when the place does not allow it.
export function appendSculptSoftHill(terrain,{x,y,radius=196,height=3}={}){
  if(!terrain||![x,y,radius,height].every(Number.isFinite)||
     (terrain.softHills?.length??0)>=SCULPT_SOFT_HILL_LIMIT)return terrain;
  const size=Math.min(SCULPT_SOFT_HILL_MAX_RADIUS,Math.max(radius,sculptSoftHillMinRadius(height)));
  const col=Math.floor(x/CELL_W),row=Math.floor(y/CELL_H);
  if(col<0||row<0||col>=terrain.width||row>=terrain.height)return terrain;
  const baseLevel=terrain.levels[row*terrain.width+col];
  const ids=new Set((terrain.softHills??[]).map(f=>f.id));
  let index=1;while(ids.has('sculpt-soft-'+index))index++;
  const hill=Object.freeze({id:'sculpt-soft-'+index,x,y,radius:size,height:Math.trunc(height),baseLevel});
  if(!validSculptSoftHill(hill,terrain.width,terrain.height))return terrain;
  for(let r=Math.floor((y-size)/CELL_H);r<=Math.floor((y+size)/CELL_H);r++)
    for(let c=Math.floor((x-size)/CELL_W);c<=Math.floor((x+size)/CELL_W);c++){
      if(c<0||r<0||c>=terrain.width||r>=terrain.height)continue;
      if(Math.hypot((c+.5)*CELL_W-x,(r+.5)*CELL_H-y)>=size)continue;
      const i=r*terrain.width+c;
      if(terrain.levels[i]!==baseLevel||terrain.waterLevels[i]>terrain.levels[i])return terrain;
    }
  if((terrain.spheres??[]).some(s=>Math.hypot(x-s.x,y-s.y)<size+s.radius))return terrain;
  return Object.freeze({...terrain,softHills:Object.freeze([...(terrain.softHills??[]),hill])});
}
export function removeSculptSoftHillAt(terrain,x,y){
  const found=sculptSoftHillAt(terrain,x,y);
  if(!found)return terrain;
  const rest=terrain.softHills.filter(f=>f!==found);
  const {softHills,...base}=terrain;
  return Object.freeze({...base,...(rest.length?{softHills:Object.freeze(rest)}:{})});
}
