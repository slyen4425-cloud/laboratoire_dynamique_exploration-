import {CONTACT_GRID_SIZE,CONTACT_PROFILE_VERSION,accumulateContactAlphaV1,contactProfileFromAlphaGridV1,normalizeContactProfileV1} from './contact-alpha-profile-v1.js';

export function normalizeSculptContactRecordV1(raw){
 if(raw?.version!==CONTACT_PROFILE_VERSION)return null;
 if(raw.profile===null)return Object.freeze({version:CONTACT_PROFILE_VERSION,profile:null});
 const profile=normalizeContactProfileV1(raw.profile);
 return profile?Object.freeze({version:CONTACT_PROFILE_VERSION,profile}):null;
}
export function needsSculptContactV1(record){
 return record?.collisionRole==='obstacle'&&!['stairs','bridge','ramp'].includes(record.kind);
}
// Called only when importing an image or migrating an old local library
// record. Never on a movement or rendering frame.
export async function deriveSculptContactRecordV1(record,{
 decode=globalThis.createImageBitmap,canvasFactory=()=>globalThis.document?.createElement('canvas')
}={}){
 if(!needsSculptContactV1(record))return null;
 const existing=normalizeSculptContactRecordV1(record.sculptContact);
 if(existing)return existing;
 if(typeof decode!=='function')return null;
 const canvas=canvasFactory();
 if(!canvas)return null;
 const bitmap=await decode(record.blob);
 try{
  if(bitmap.width!==record.width||bitmap.height!==record.height)throw Error('Dimensions du sprite différentes de la ressource.');
  const a=record.animation,fw=a?.frameWidth??bitmap.width,fh=a?.frameHeight??bitmap.height;
  canvas.width=fw;canvas.height=fh;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw Error('Analyse alpha indisponible.');
  const grid=new Uint8Array(CONTACT_GRID_SIZE*CONTACT_GRID_SIZE);
  for(let i=0;i<(a?.frames??1);i++){
   const x=(i%(a?.columns??1))*fw,y=Math.floor(i/(a?.columns??1))*fh;
   ctx.clearRect(0,0,fw,fh);ctx.drawImage(bitmap,x,y,fw,fh,0,0,fw,fh);
   accumulateContactAlphaV1(grid,ctx.getImageData(0,0,fw,fh).data,fw,fh);
  }
  return Object.freeze({version:CONTACT_PROFILE_VERSION,profile:contactProfileFromAlphaGridV1(grid,record.kind)});
 }finally{bitmap.close?.();canvas.width=0;canvas.height=0;}
}
