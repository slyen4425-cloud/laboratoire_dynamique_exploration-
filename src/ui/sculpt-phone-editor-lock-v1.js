// Phone lock V1 for the map editor (author decision, 20 December 2026):
// creating or editing a map on a phone is too complicated, so the editor is
// reserved for PC and tablets. Playing a map (?play=1) and the encounter test
// launched from the editor (?encounterTest=1) stay available everywhere.
// Presentation layer only: it never reads or writes a map, a world or a save.

// A phone = touch screen whose smaller side is under 600 CSS px, in portrait
// AND in landscape. Tablets (smaller side >= 600 px) and PC keep the editor.
export const SCULPT_PHONE_EDITOR_LOCK_QUERY=
  '(pointer: coarse) and (max-width: 599px), (pointer: coarse) and (max-height: 599px)';

export const SCULPT_PHONE_EDITOR_LOCK_MESSAGE=
  "L'éditeur de carte n'est pas disponible sur téléphone : créer une carte y est trop compliqué. "+
  "Ouvre-le sur un PC ou une tablette. Tes cartes restent jouables sur téléphone.";

export function sculptEditorRequestedFromSearch(search=''){
  const params=new URLSearchParams(search);
  return params.get('play')!=='1'&&params.get('encounterTest')!=='1';
}

// Developer/CI escape hatch only (never linked from the app): the historical
// phone-layout browser proofs of the editor keep running with ?phoneEditorLock=off.
export function sculptPhoneEditorLockDisabledFromSearch(search=''){
  return new URLSearchParams(search).get('phoneEditorLock')==='off';
}

export function shouldLockSculptEditorOnPhone({search,phoneMatches}){
  return Boolean(phoneMatches)&&sculptEditorRequestedFromSearch(search)&&
    !sculptPhoneEditorLockDisabledFromSearch(search);
}

function backTarget(win){
  // Inside the world assembler the map panel is an iframe: the parent page
  // stays the place to go back to, so only offer the Hub/lab home on top level.
  try{if(win.frameElement)return null;}catch{return null;}
  return './index.html';
}

// World editor (world-assembler.html) lock, same author decision: creating or
// editing a world on a phone is as complicated as a map. The world editor has
// no play mode (playing goes through Capture "Jouer" or ?play=1 maps), so only
// the developer/CI escape hatch keeps it open on a phone.
export const WORLD_PHONE_EDITOR_LOCK_MESSAGE=
  "L'éditeur de monde n'est pas disponible sur téléphone : créer un monde y est trop compliqué. "+
  "Ouvre-le sur un PC ou une tablette. Tes mondes restent jouables sur téléphone.";

export function shouldLockWorldEditorOnPhone({search,phoneMatches}){
  return Boolean(phoneMatches)&&!sculptPhoneEditorLockDisabledFromSearch(search);
}

export function attachSculptPhoneEditorLockV1(win=window){
  return attachPhoneEditorLockV1(win,{
    id:'sculpt-phone-editor-lock',
    title:'🖥️ Éditeur de carte réservé au PC',
    message:SCULPT_PHONE_EDITOR_LOCK_MESSAGE,
    shouldLock:shouldLockSculptEditorOnPhone
  });
}

export function attachWorldPhoneEditorLockV1(win=window){
  return attachPhoneEditorLockV1(win,{
    id:'world-phone-editor-lock',
    title:'🖥️ Éditeur de monde réservé au PC',
    message:WORLD_PHONE_EDITOR_LOCK_MESSAGE,
    shouldLock:shouldLockWorldEditorOnPhone
  });
}

function attachPhoneEditorLockV1(win,{id,title:titleText,message,shouldLock}){
  const doc=win.document;
  const media=win.matchMedia?.(SCULPT_PHONE_EDITOR_LOCK_QUERY);
  if(!media)return null;
  let overlay=null;
  const show=()=>{
    if(overlay)return;
    overlay=doc.createElement('section');
    overlay.id=id;
    overlay.setAttribute('role','alertdialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby',id+'-title');
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483000;display:flex;'+
      'align-items:center;justify-content:center;padding:24px;background:#0b1220;'+
      'color:#e8f0ff;font:16px/1.45 system-ui,sans-serif;text-align:center';
    const box=doc.createElement('div');
    box.style.cssText='max-width:420px';
    const title=doc.createElement('h1');
    title.id=id+'-title';
    title.textContent=titleText;
    title.style.cssText='font-size:1.3rem;margin:0 0 12px';
    const text=doc.createElement('p');
    text.textContent=message;
    text.style.cssText='margin:0 0 20px';
    box.append(title,text);
    const target=backTarget(win);
    if(target!==null){
      const back=doc.createElement('button');
      back.type='button';
      back.dataset.sculptPhoneLockBack='true';
      back.textContent='← Retour';
      back.style.cssText='min-height:48px;padding:0 24px;border-radius:12px;border:0;'+
        'background:#3b82f6;color:#fff;font-size:1rem';
      back.addEventListener('click',()=>{
        if(win.history.length>1)win.history.back();
        else win.location.href=target;
      });
      box.append(back);
    }
    overlay.append(box);
    doc.body.append(overlay);
    doc.body.classList.add('sculpt-phone-editor-locked');
  };
  const hide=()=>{
    overlay?.remove();
    overlay=null;
    doc.body.classList.remove('sculpt-phone-editor-locked');
  };
  const sync=()=>{
    if(shouldLock({search:win.location.search,phoneMatches:media.matches}))show();
    else hide();
  };
  sync();
  // Rotating a tablet never locks it; a desktop window narrowed with a mouse
  // is not "coarse". The listener only reacts to real device changes.
  media.addEventListener?.('change',sync);
  return {sync,dispose(){media.removeEventListener?.('change',sync);hide();}};
}
