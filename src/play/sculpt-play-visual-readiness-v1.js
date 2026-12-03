// Read-only synchronization on assets already owned by the Sculpt renderer.
// No new image cache, material registry, world state, timer or loading UI.
export function waitForSculptVisualImageV1(image,{optional=false}={}){
 if(!image)return Promise.resolve();
 // Legacy bridge preparation returns a finished canvas, not a loading
 // HTMLImageElement. Such a raster never emits an image load event.
 if(typeof image.getContext==='function'&&image.width>0&&image.height>0)
   return Promise.resolve();
 const finish=()=>{
   if(!optional && image.naturalWidth===0)
     throw new Error('Une image de la carte ne peut pas être décodée : '+(image.src??''));
   // decode() waits for painting readiness even when image.onload already ran.
   return typeof image.decode==='function'
    ?Promise.resolve(image.decode()).catch(error=>{
       if(!optional)throw error;
     }):Promise.resolve();
 };
 if(image.complete===true)return Promise.resolve().then(finish);
 return new Promise((resolve,reject)=>{
   const cleanup=()=>{image.removeEventListener('load',loaded);image.removeEventListener('error',failed);};
   const loaded=()=>{cleanup();Promise.resolve().then(finish).then(resolve,reject);};
   const failed=()=>{cleanup();if(optional)resolve();else reject(new Error('Texture non disponible : '+(image.src??'')));};
   image.addEventListener('load',loaded);
   image.addEventListener('error',failed);
   // The image can finish in the interval between .complete and listeners.
   if(image.complete===true)loaded();
 });
}
export async function waitForSculptVisualSetV1(images){
 await Promise.all(images.map(image=>waitForSculptVisualImageV1(image)));
}

// A single bounded readiness operation, never a global repair timer. Late
// work receives an aborted signal and cannot commit or paint another area.
export async function withSculptReadinessDeadlineV1(operation,{timeoutMs=60000}={}){
 const controller=new AbortController();
 let timer;
 const deadline=new Promise((_,reject)=>{
   timer=setTimeout(()=>{
     const error=new Error('Chargement interrompu : délai dépassé. Réessaie le passage.');
     controller.abort(error);reject(error);
   },timeoutMs);
 });
 try{return await Promise.race([Promise.resolve().then(()=>operation(controller.signal)),deadline]);}
 finally{clearTimeout(timer);}
}
