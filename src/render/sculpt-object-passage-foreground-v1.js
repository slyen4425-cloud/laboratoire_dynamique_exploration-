// The rectangles are in the exact local coordinates of the native sprite.
// Rotation, mirror, camera projection and image alpha are already owned by
// drawPreviewObject. This helper never draws another image or alters physics.
import {compileObjectPassageProfileV1} from '../world/world-object-passage-profile-v1.js';
export function sculptPassageForegroundRegionsV1(rect,artShift,profile){
 const mask=compileObjectPassageProfileV1(profile);
 if(!mask?.paintedOcclusion)return null;
 const {width,height}=rect;
 return mask.occlusion.map(r=>({x:-width/2+r.x*width,y:-height+artShift+r.y*height,width:r.width*width,height:r.height*height}));
}
