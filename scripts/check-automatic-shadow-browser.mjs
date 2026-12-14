// Native Canvas raster validation using three actual library assets.
export async function checkAutomaticShadowBrowser({run}){
 const result=await run(`(async()=>{
  const {resolveWorldObjectAsset}=await import('./src/assets/world-object-asset-adapter.js');
  const {normalizeWorldLightingV1}=await import('./src/world/world-lighting-v1.js');
  const {worldObjectShadowMaskV1}=await import('./src/render/world-object-shadow-silhouette-v1.js');
  const {drawWorldObjectContactShadowV1,worldObjectShadowAnchorV1}=await import('./src/render/world-object-renderer.js');
  const {sculptStaticVisualBoundsV1}=await import('./src/render/sculpt-static-visual-bounds-v1.js');
  const {paintSculptStaticObjectV1,createSculptStaticSpriteCacheV1}=await import('./src/render/sculpt-static-sprite-cache-v1.js');
  const manual={mode:'custom',widthPct:150,heightPct:130,offsetXPct:20,offsetYPct:10,opacityPct:20,rotationDeg:60};
  const ids=[['tree','object.tree.snow.spruce_dense_01'],['building','object.building.house.blue_cottage.01'],['rock','object.rock.gray.round_boulder.01']];
  const rows=[];
  const make=()=>{const canvas=document.createElement('canvas');canvas.width=800;canvas.height=800;
   const c=canvas.getContext('2d',{willReadFrequently:true});c.translate(400,400);return c;};
  const pixels=c=>c.getImageData(0,0,800,800).data;
  for(const [kind,id] of ids){
   const asset=resolveWorldObjectAsset(id);
   if(!asset)throw Error('Missing native shadow asset '+id);
   const image=new Image();image.src=asset.path;await image.decode();
   const mask=worldObjectShadowMaskV1(image,asset,'#1a1b3a');
   if(!mask)throw Error('Native alpha scan failed '+id);
   for(const directionDeg of [45,225])for(const [angle,flipX] of [[0,false],[.4,true]]){
    const lighting=normalizeWorldLightingV1({enabled:true,autoShadowAnchor:true,directionDeg,ambientOcclusionPct:0});
    const args={kind,image,asset,width:140,height:140*image.naturalHeight/image.naturalWidth,angle,objectAngle:angle,flipX,pitch:.7,footOffset:0,lighting,shadow:manual};
    const bounds=sculptStaticVisualBoundsV1(args);
    const shadow=make();shadow.rotate(angle);shadow.scale(flipX?-1:1,1);
    drawWorldObjectContactShadowV1(shadow,args);
    const raw=pixels(shadow);let count=0,clipped=0;
    for(let i=3;i<raw.length;i+=4)if(raw[i]>3){
     count++;const n=(i-3)/4,x=n%800-400,y=Math.floor(n/800)-400;
     if(x<bounds.minX-2||x>bounds.maxX+2||y<bounds.minY-2||y>bounds.maxY+2)clipped++;
    }
    const clean=make();clean.rotate(angle);clean.scale(flipX?-1:1,1);
    drawWorldObjectContactShadowV1(clean,{...args,shadow:null});
    const cleanPixels=pixels(clean);let overrideDiff=0;
    for(let i=0;i<raw.length;i++)if(raw[i]!==cleanPixels[i])overrideDiff++;
    const direct=make();paintSculptStaticObjectV1(direct,args);
    const cache=createSculptStaticSpriteCacheV1();cache.beginFrame();
    const sprite=cache.get(args,bounds,1);
    if(!sprite)throw Error('Automatic shadow cache rejected '+id+': '+JSON.stringify(cache.stats()));
    const cached=make();cached.drawImage(sprite.canvas,sprite.x,sprite.y,sprite.width,sprite.height);
    const a=pixels(direct),b=pixels(cached);let missing=0,visible=0,meanDelta=0;
    for(let i=0;i<a.length;i+=4){
     if(a[i+3]>16){visible++;if(b[i+3]<4)missing++;}
     meanDelta+=Math.abs(a[i+3]-b[i+3]);
    }
    rows.push({id,directionDeg,angle,flipX,foot:worldObjectShadowAnchorV1(mask,args),count,clipped,overrideDiff,visible,missing,meanAlphaDelta:meanDelta/(800*800)});
   }
  }
  return rows;
 })()`);
 if(result.length!==12||result.some(r=>r.count<20||r.clipped||r.overrideDiff||r.missing>Math.max(4,r.visible*.01)))
  throw Error('Native automatic shadow raster mismatch '+JSON.stringify(result));
 console.log('AUTOMATIC_SHADOW_NATIVE_PIXELS '+JSON.stringify(result));
}
