// 2.5D picture of the gentle hills: the ground already painted flat (grass,
// paths, borders) is shaded then slid upwards along the slope. Presentation only.
import {sculptSoftPictureLiftAt} from '../world/sculpt-soft-hills-v1.js';
const STRIP=3,SLICE=7,MARGIN=8,SHADE_CELL=6;
// Light from the north-west, as on the painted cliffs.
const LIGHT=[-.5,-.62,.6];
// Picture-space rectangles to repaint; hills that touch are handled together.
export function sculptSoftHillRegionsV1(terrain,tile){
  const boxes=(terrain?.softHills??[]).map(f=>({
    left:f.x-f.radius-MARGIN,right:f.x+f.radius+MARGIN,
    top:f.y-f.radius-f.baseLevel*tile.rise-MARGIN,bottom:f.y+f.radius-f.baseLevel*tile.rise+MARGIN}));
  for(let merged=true;merged;){
    merged=false;
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
      const a=boxes[i],b=boxes[j];
      if(a.left>b.right||b.left>a.right||a.top>b.bottom||b.top>a.bottom)continue;
      boxes[i]={left:Math.min(a.left,b.left),right:Math.max(a.right,b.right),top:Math.min(a.top,b.top),bottom:Math.max(a.bottom,b.bottom)};
      boxes.splice(j,1);merged=true;j--;
    }
  }
  return boxes;
}
export function sculptSoftShadeV1(terrain,x,pictureY,rise){
  const z=(dx,dy)=>sculptSoftPictureLiftAt(terrain,x+dx,pictureY+dy,rise)*rise;
  const gx=(z(4,0)-z(-4,0))/8,gy=(z(0,4)-z(0,-4))/8;
  const light=(-gx*LIGHT[0]-gy*LIGHT[1]+LIGHT[2])/Math.hypot(gx,gy,1)-LIGHT[2];
  // A little extra brightness on the summit, a little less in the hollow.
  return Math.max(-1,Math.min(1,light+z(0,0)/rise*.022));
}
function paintShade(picture,terrain,region,rise,makeCanvas){
  const w=Math.ceil((region.right-region.left)/SHADE_CELL),h=Math.ceil((region.bottom-region.top)/SHADE_CELL);
  const shade=makeCanvas(w,h),g=shade.getContext('2d'),data=g.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const v=sculptSoftShadeV1(terrain,region.left+(i+.5)*SHADE_CELL,region.top+(j+.5)*SHADE_CELL,rise),k=(j*w+i)*4;
    data.data.set(v>0?[255,250,214,Math.min(95,v*190)]:[12,30,40,Math.min(150,-v*230)],k);
  }
  g.putImageData(data,0,0);
  picture.save();picture.globalCompositeOperation='source-atop';
  picture.drawImage(shade,region.left,region.top,w*SHADE_CELL,h*SHADE_CELL);
  picture.restore();
}
// paintFlat(context) paints the flat ground in picture coordinates.
export function drawSculptSoftHillsV1(ctx,{terrain,tile,paintFlat,
  makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})}){
  if(!terrain?.softHills?.length)return 0;
  const matrix=ctx.getTransform?.();
  const scale=Math.min(2,Math.max(.5,Math.hypot(matrix?.a??1,matrix?.b??0)||1));
  const rise=tile.rise;
  const regions=sculptSoftHillRegionsV1(terrain,tile);
  for(const region of regions){
    const width=region.right-region.left,height=region.bottom-region.top;
    const flat=makeCanvas(Math.ceil(width*scale),Math.ceil(height*scale));
    const picture=flat.getContext('2d');
    picture.scale(scale,scale);picture.translate(-region.left,-region.top);
    paintFlat(picture);
    paintShade(picture,terrain,region,rise,makeCanvas);
    for(let x=region.left;x<region.right;x+=STRIP){
      const w=Math.min(STRIP,region.right-x);
      let from=region.top,at=from-sculptSoftPictureLiftAt(terrain,x+w/2,from,rise)*rise;
      while(from<region.bottom){
        const to=Math.min(region.bottom,from+SLICE);
        const next=to-sculptSoftPictureLiftAt(terrain,x+w/2,to,rise)*rise;
        if(next>at)ctx.drawImage(flat,(x-region.left)*scale,(from-region.top)*scale,w*scale,(to-from)*scale,
          x,at,w+.6,next-at+.6);
        from=to;at=next;
      }
    }
  }
  return regions.length;
}
