// Presentation-only boundary. Capture owns persisted theme and media; Sculpt
// owns its dialogue and notification DOM. No storage or gameplay authority.
export const SCULPT_GAME_WINDOW_THEME_SCHEMA_V1='gensrpg.exploration.game-window-theme.v1';
export function normalizeSculptGameWindowThemeV1(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw TypeError('Invalid window theme');
 const result={};
 if(raw.windowBg!==undefined){
  if(typeof raw.windowBg!=='string'||!/^#[0-9a-f]{6}$/i.test(raw.windowBg))throw TypeError('Invalid window color');
  result.windowBg=raw.windowBg;
 }
 if(raw.opacity!==undefined){
  if(!Number.isInteger(raw.opacity)||raw.opacity<40||raw.opacity>100)throw TypeError('Invalid window opacity');
  result.opacity=raw.opacity;
 }
 if(raw.windowImage!==undefined){
  const blob=raw.windowImage;
  if(!(blob instanceof Blob)||!['image/png','image/jpeg','image/webp'].includes(blob.type)||blob.size<1||blob.size>8*1024*1024)throw TypeError('Invalid window image');
  result.windowImage=blob;
 }
 return Object.freeze(result);
}
export function attachSculptGameWindowThemeV1(root=window){
 const target=root.document.documentElement;
 let imageUrl=null;
 const clear=()=>{
  for(const key of ['bg','opacity','image'])target.style.removeProperty('--sculpt-game-window-'+key);
  delete target.dataset.sculptGameWindowTheme;
  if(imageUrl){root.URL.revokeObjectURL(imageUrl);imageUrl=null;}
 };
 const receive=event=>{
  if(root.parent===root||event.source!==root.parent||event.origin!==root.location.origin||
   event.data?.schema!==SCULPT_GAME_WINDOW_THEME_SCHEMA_V1)return;
  let theme;
  try{theme=normalizeSculptGameWindowThemeV1(event.data.theme);}catch{return;}
  clear();
  if(theme.windowBg)target.style.setProperty('--sculpt-game-window-bg',theme.windowBg);
  if(theme.opacity!==undefined)target.style.setProperty('--sculpt-game-window-opacity',String(theme.opacity/100));
  if(theme.windowImage){
   imageUrl=root.URL.createObjectURL(theme.windowImage);
   target.style.setProperty('--sculpt-game-window-image','url('+JSON.stringify(imageUrl)+')');
  }
  if(Object.keys(theme).length)target.dataset.sculptGameWindowTheme='true';
 };
 const dispose=()=>{root.removeEventListener('message',receive);clear();delete target.dataset.sculptGameWindowThemeReady;};
 root.addEventListener('message',receive);
 target.dataset.sculptGameWindowThemeReady='true';
 root.addEventListener('pagehide',dispose,{once:true});
 return Object.freeze({dispose});
}
