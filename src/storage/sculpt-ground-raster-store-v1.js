// Device-local memory of drawn map ground. Painting it is the long part of a
// zone arrival on phones; a later visit of an unchanged map reads it back.
// Purely a cache: one record per area, keyed by a digest of everything the
// painting depends on. Every failure means "paint it as usual".
export const SCULPT_GROUND_DB_NAME='gensrpg-sculpt-ground-v1';
export const SCULPT_GROUND_MAX_ENTRIES=8;
export const SCULPT_GROUND_MAX_BYTES=60*1024*1024;

// The code that paints the ground (relative to src/): a change to any of it
// repaints. A test keeps this list equal to the renderer's import graph. The
// publication date cannot serve here, GitHub Pages' servers disagree on it.
export const SCULPT_GROUND_DRAWING_FILES=Object.freeze([
  'actors/map-actor-npc-settings-v1.js',
  'actors/map-actor-visual-model.js',
  'actors/npc-combat-instance-transport-v1.js',
  'actors/user-npc-definition-v1.js',
  'assets/aquatic-object-pack-v1.js',
  'core/geometry.js',
  'core/sculpt-stair-traversal.js',
  'core/world-object-contact-mask-v1.js',
  'materials/road-border-catalog-v1.js',
  'objects/object-definition-catalog.js',
  'objects/object-library-layout-v1.js',
  'objects/object-library-taxonomy.js',
  'render/animated-surface-sprites-v1.js',
  'render/road-border-contour-v3.js',
  'render/road-border-renderer-v1.js',
  'render/sculpt-altitude-visual.js',
  'render/sculpt-camera-projection.js',
  'render/sculpt-cliff-atlas.js',
  'render/sculpt-cliff-hd.js',
  'render/sculpt-height-renderer.js',
  'render/sculpt-hill-region-contour.js',
  'render/sculpt-organic-relief-v1.js',
  'render/sculpt-organic-water-shore-v1.js',
  'render/sculpt-ramp-renderer.js',
  'render/sculpt-rock-detail.js',
  'render/sculpt-soft-hills-v1.js',
  'render/sculpt-sphere-mesh.js',
  'sculpt-lab-main.js',
  'world/champion-arena.js',
  'world/interior-material-catalog.js',
  'world/sculpt-height-model.js',
  'world/sculpt-soft-hills-v1.js',
  'world/sculpt-water-materials-v1.js',
  'world/surface-brush-geometry.js',
  'world/world-combat-arena-v1.js',
  'world/world-object-immersion-v1.js',
  'world/world-object-interaction-v1.js',
  'world/world-object-lift3d-v1.js',
  'world/world-object-model.js',
  'world/world-object-occlusion-mask-v1.js',
  'world/world-object-passage-profile-v1.js',
  'world/world-object-placement-model.js',
  'world/world-object-shadow-settings-v1.js',
  'world/world-organic-relief-v1.js'
]);
export async function sculptGroundDrawingVersionV1({base=new URL('../',import.meta.url),
  subtle=globalThis.crypto?.subtle,fetchFile=url=>fetch(url)}={}){
  if(!subtle)return null;
  try{
    const texts=await Promise.all(SCULPT_GROUND_DRAWING_FILES.map(async file=>{
      const response=await fetchFile(new URL(file,base));
      if(!response.ok)throw Error('illisible : '+file);
      return response.text();
    }));
    const digest=await subtle.digest('SHA-256',new TextEncoder().encode(texts.join('\0')));
    return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  }catch{return null;}
}

// Digest of the painting inputs, or null when they cannot be described
// faithfully. Images are identified by address and size; blob: addresses change
// every session, so their bytes are read instead. `version` is the drawing code.
export async function sculptGroundContentKeyV1(input,{version,subtle=globalThis.crypto?.subtle,
  readBytes=async url=>(await fetch(url)).arrayBuffer()}={}){
  if(!subtle)return null;
  const hex=async data=>[...new Uint8Array(await subtle.digest('SHA-256',data))]
    .map(byte=>byte.toString(16).padStart(2,'0')).join('');
  const blobs=new Set();
  try{
    const text=JSON.stringify([version,input],(_key,value)=>{
      if(!value||typeof value!=='object')return value;
      if(value instanceof Map||value instanceof Set)return [...value];
      if(typeof value.getContext==='function')return {canvas:value.toDataURL()};
      const src=value.currentSrc||value.src;
      if(typeof src==='string'&&('naturalWidth' in value)){
        if(src.startsWith('blob:'))blobs.add(src);
        return {image:src,width:value.naturalWidth,height:value.naturalHeight};
      }
      const tag=Object.prototype.toString.call(value);
      // An ImageBitmap has no identity to compare: do not guess.
      if(tag==='[object ImageBitmap]')throw Error('image sans identité');
      return value;
    });
    const contents=[];
    for(const url of blobs)contents.push(url,await hex(await readBytes(url)));
    let stable=text;
    for(let i=0;i<contents.length;i+=2)stable=stable.split(contents[i]).join('blob:'+contents[i+1]);
    return await hex(new TextEncoder().encode(stable));
  }catch{return null;}
}

export function createSculptGroundStoreV1({
  indexedDBFactory=typeof indexedDB==='undefined'?null:indexedDB,
  maxEntries=SCULPT_GROUND_MAX_ENTRIES,maxBytes=SCULPT_GROUND_MAX_BYTES,now=Date.now
}={}){
  let opening=null;
  function open(){
    opening??=new Promise((resolve,reject)=>{
      const request=indexedDBFactory.open(SCULPT_GROUND_DB_NAME,1);
      request.onupgradeneeded=()=>{
        request.result.createObjectStore('meta',{keyPath:'slot'});
        request.result.createObjectStore('ground');
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=request.onblocked=()=>reject(request.error??Error('stockage bloqué'));
    });
    return opening;
  }
  async function transaction(mode,work){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['meta','ground'],mode);
      let value;
      work(tx.objectStore('meta'),tx.objectStore('ground'),result=>{value=result;});
      tx.oncomplete=()=>resolve(value);
      tx.onerror=tx.onabort=()=>reject(tx.error??Error('stockage refusé'));
    });
  }
  const quiet=async(work,fallback)=>{
    if(!indexedDBFactory?.open)return fallback;
    try{return await work();}catch{return fallback;}
  };
  return Object.freeze({
    has:slot=>quiet(()=>transaction('readonly',(meta,_ground,done)=>{
      meta.count(slot).onsuccess=event=>done(event.target.result>0);
    }),false),
    load:(slot,key)=>quiet(()=>transaction('readwrite',(meta,ground,done)=>{
      meta.get(slot).onsuccess=event=>{
        const entry=event.target.result;
        if(entry?.key!==key)return;
        meta.put({...entry,used:now()});
        ground.get(slot).onsuccess=found=>done(found.target.result??null);
      };
    }),null),
    save:(slot,key,record)=>quiet(async()=>{
      const bytes=record.image.size+(record.waterMask?.size??0);
      if(bytes>maxBytes)return false;
      await transaction('readwrite',(meta,ground)=>{
        meta.getAll().onsuccess=event=>{
          // Newest first; the least recently played areas leave.
          const others=event.target.result.filter(e=>e.slot!==slot).sort((a,b)=>b.used-a.used);
          let total=bytes,count=1;
          for(const entry of others){
            total+=entry.bytes;count++;
            if(total>maxBytes||count>maxEntries){meta.delete(entry.slot);ground.delete(entry.slot);}
          }
          meta.put({slot,key,bytes,used:now()});
          ground.put(record,slot);
        };
      });
      return true;
    },false)
  });
}
