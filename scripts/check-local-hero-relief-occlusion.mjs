// Real Canvas pixel gate: the native terrain painter plus the actual
// hero-only clip must preserve the uncovered portion of a standing sprite.
export async function checkLocalHeroReliefOcclusion({run}){
 const result=await run(`(async()=>{
  const {drawOrganicPilot,organicHeroOcclusionGeometryV1}=await import('./src/render/sculpt-organic-relief-v1.js');
  const {clipSculptLocalHeroV1}=await import('./src/render/sculpt-local-hero-occlusion-v1.js');
  const {createSculptTerrain}=await import('./src/world/sculpt-height-model.js');
  const tile={width:28,height:21,rise:18},w=20,h=20,x=210,y=150;
  const rock=document.createElement('canvas');rock.width=rock.height=8;
  const rg=rock.getContext('2d');rg.fillStyle='#504030';rg.fillRect(0,0,8,8);
  const terrain=createSculptTerrain({width:w,height:h,levels:Array.from({length:w*h},(_,i)=>
   Math.floor(i/w)>=8&&Math.floor(i/w)<=11&&i%w>=5&&i%w<=10?4:0)});
  const before=JSON.stringify(terrain),out=[];
  for(const pitch of [.57,.82,1]){
   const shear=.1,c=document.createElement('canvas');c.width=640;c.height=520;
   const g=c.getContext('2d',{willReadFrequently:true});
   const options={surfaceColor:'#406020',rock,amount:.5,organic:.7,pinNorth:true};
   g.save();g.transform(1,shear,0,pitch,0,0);
   const p=drawOrganicPilot(g,terrain,options);g.restore();
   const organic=organicHeroOcclusionGeometryV1(p,options);
   const actor={x,y,radius:5},view={pitch,shear};
   const foot=shear*x+pitch*y;
   g.save();const clipped=clipSculptLocalHeroV1(g,{terrain,tile,organic,actor,level:0,view,visualHeight:80});
   g.fillStyle='#ff00ff';g.fillRect(x-9,foot-80,18,80);g.restore();
   const magenta=(wx,wy)=>{const a=g.getImageData(Math.floor(wx),Math.floor(shear*wx+pitch*wy),1,1).data;
    return a[0]>240&&a[1]<10&&a[2]>240;};
   const visibleHead=magenta(x,85),hiddenBody=!magenta(x,120);
   // Canvas state is restored: a new unoccluded sprite draws in front.
   g.fillStyle='#ff00ff';g.fillRect(x-9,shear*x+pitch*270-10,18,10);
   out.push({pitch,clipped,visibleHead,hiddenBody,front:magenta(x,265),unchanged:before===JSON.stringify(terrain)});
  }
  return out;
 })()`);
 if(result.some(r=>!r.clipped||!r.visibleHead||!r.hiddenBody||!r.front||!r.unchanged))
   throw Error('Hero relief occlusion pixel gate: '+JSON.stringify(result));
 console.log('GREEN native local hero partial occlusion at three camera pitches: '+JSON.stringify(result));
}
