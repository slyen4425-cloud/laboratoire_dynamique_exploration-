// Mobile shell V1 for the sculptable map editor (portrait phones only).
// Presentation layer: it never edits terrain, objects or world documents.
// - the existing mode buttons become a bottom tool bar;
// - rare actions move into a "Plus" sheet whose entries click the ORIGINAL
//   buttons (no duplicated logic, every existing handler stays the owner);
// - only one side panel at a time (Atelier, Bibliothèque de cartes, Intérieur);
// - two fingers zoom and pan the editor camera, one finger keeps painting.

export const SCULPT_MOBILE_SHELL_QUERY='(max-width: 600px)';
// Rare actions moved into the "Plus" sheet on phones. Order = display order.
export const SCULPT_MOBILE_SHELL_MORE_IDS=Object.freeze([
  'base-ground-shortcut','mode-encounters','mode-quests','navigation-toggle',
  'new-map-toggle','sculpt-settings-toggle','fullscreen-toggle'
]);
const AUX_PANEL_IDS=['sculpt-settings','sculpt-map-preset-panel','interior-controls-details'];
const DRAWER_IDS=['object-palette','surface-palette','waypoints-palette','sculpt-encounter-editor'];
const BLOCKING_BODY_CLASSES=['navigation-testing','sculpt-play-mode'];

export function shellShouldBeActive({mediaMatches,bodyClasses}){
  if(!mediaMatches)return false;
  return !BLOCKING_BODY_CLASSES.some(name=>bodyClasses.contains(name));
}

// Pure pinch maths. The editor projects world→screen as screen=pan+world*zoom
// (same model as the existing wheel handler), so the world point under the
// starting midpoint stays under the fingers' current midpoint.
export function pinchView({startZoom,startPan,startMid,startDist,mid,dist,clampZoom}){
  const ratio=startDist>0&&dist>0?dist/startDist:1;
  const zoom=clampZoom(startZoom*ratio);
  const worldX=(startMid.x-startPan.x)/startZoom;
  const worldY=(startMid.y-startPan.y)/startZoom;
  return {zoom,pan:{x:mid.x-worldX*zoom,y:mid.y-worldY*zoom}};
}

function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function middle(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}

// Installs a capture-phase listener on the canvas parent so it sees every
// touch BEFORE the native brush handlers. It never blocks events itself: the
// native begin()/stroke() ask owns(event) and step aside during a pinch.
export function installSculptTouchCameraV1({canvas,isEnabled,getView,applyView,clampZoom,
  onFirstTouch=()=>{},onPinchEnd=()=>{}}){
  const root=canvas?.parentElement;
  if(!root)return null;
  const touches=new Map();
  let pinch=null;
  const reserved=new Set();
  const local=event=>{
    const r=canvas.getBoundingClientRect();
    return {x:event.clientX-r.left,y:event.clientY-r.top};
  };
  const startPinch=()=>{
    const [a,b]=[...touches.values()];
    const view=getView();
    pinch={startZoom:view.zoom,startPan:{x:view.pan.x,y:view.pan.y},
      startMid:middle(a,b),startDist:distance(a,b)};
    // End the first finger's brush gesture through its own native stop path
    // (lostpointercapture → stop()).
    for(const id of touches.keys()){
      reserved.add(id);
      try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}
    }
  };
  root.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||event.target!==canvas)return;
    touches.set(event.pointerId,local(event));
    if(!isEnabled())return;
    // Runs before the native brush: lets the editor remember the state the
    // first finger may alter, to roll it back if this becomes a pinch.
    if(touches.size===1)onFirstTouch();
    if(touches.size===2)startPinch();
    else if(touches.size>2||pinch)reserved.add(event.pointerId);
    if(reserved.has(event.pointerId))event.preventDefault();
  },{capture:true});
  root.addEventListener('pointermove',event=>{
    if(!touches.has(event.pointerId))return;
    touches.set(event.pointerId,local(event));
    if(pinch&&touches.size>=2){
      const [a,b]=[...touches.values()];
      const next=pinchView({...pinch,mid:middle(a,b),dist:distance(a,b),clampZoom});
      applyView(next.zoom,next.pan);
      event.preventDefault();
    }
  },{capture:true});
  const release=event=>{
    if(!touches.has(event.pointerId))return;
    touches.delete(event.pointerId);
    if(touches.size<2&&pinch){
      pinch=null;
      // After the native stop() of the first finger has committed its stroke.
      setTimeout(onPinchEnd,0);
    }
    // Keep the reservation until this exact event has passed the native
    // handlers, so a lifted pinch finger never paints on its way out.
    const id=event.pointerId;
    if(reserved.has(id))setTimeout(()=>reserved.delete(id),0);
  };
  for(const type of ['pointerup','pointercancel'])root.addEventListener(type,release,{capture:true});
  return {
    owns:event=>event?.pointerType==='touch'&&reserved.has(event.pointerId),
    get pinching(){return !!pinch;},get touchCount(){return touches.size;}
  };
}

export function attachSculptMobileShellV1(win=window){
  const doc=win.document,body=doc.body,$=id=>doc.getElementById(id);
  const bar=doc.querySelector('.editor-switch');
  if(!bar||body.dataset.mobileShell)return null;
  body.dataset.mobileShell='v1';
  const media=win.matchMedia(SCULPT_MOBILE_SHELL_QUERY);
  // CSS owns the play/test exclusion (body:not(.navigation-testing,...)), so
  // no observer is needed: this live check mirrors it for the JS behaviours.
  const active=()=>shellShouldBeActive({mediaMatches:media.matches,bodyClasses:body.classList});

  const more=doc.createElement('button');
  more.type='button';more.id='mobile-shell-more-toggle';
  more.className='mobile-shell-only';more.textContent='⋯ Plus';
  more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','mobile-shell-more');
  // Visible only while a mode palette is shown (CSS :has), collapses it.
  const drawerToggle=doc.createElement('button');
  drawerToggle.type='button';drawerToggle.id='mobile-shell-drawer-toggle';
  drawerToggle.className='mobile-shell-only';
  bar.append(drawerToggle,more);

  const sheet=doc.createElement('section');
  sheet.id='mobile-shell-more';sheet.hidden=true;
  sheet.setAttribute('aria-label','Autres actions de l’éditeur');
  body.appendChild(sheet);

  const mapLibrary=()=>{
    const panel=$('sculpt-map-preset-panel');
    return panel&&panel.parentElement?.classList.contains('canvas-wrap')?panel:null;
  };
  const closeSheet=()=>{sheet.hidden=true;more.setAttribute('aria-expanded','false');};
  const renderSheet=()=>{
    sheet.replaceChildren();
    const add=(label,onClick)=>{
      const b=doc.createElement('button');b.type='button';b.textContent=label;
      b.addEventListener('click',()=>{closeSheet();onClick();});
      sheet.appendChild(b);
    };
    for(const id of SCULPT_MOBILE_SHELL_MORE_IDS){
      const original=$(id);
      if(!original||original.hidden)continue;
      const label=(original.textContent||'').trim()||original.getAttribute('aria-label')||id;
      add(id==='sculpt-settings-toggle'?'⚙ Réglages avancés':label,()=>original.click());
    }
    const library=mapLibrary();
    if(library)add('🗺 Bibliothèque de cartes',()=>{library.open=true;});
  };
  more.addEventListener('click',()=>{
    if(!sheet.hidden){closeSheet();return;}
    renderSheet();sheet.hidden=false;more.setAttribute('aria-expanded','true');
  });
  doc.addEventListener('pointerdown',event=>{
    if(sheet.hidden||sheet.contains(event.target)||more.contains(event.target))return;
    closeSheet();
  },{capture:true});

  // One side panel at a time. Mode palettes are already exclusive between
  // themselves; the auxiliary <details> close each other, and CSS hides the
  // mode palette while one of them is open.
  for(const id of AUX_PANEL_IDS){
    $(id)?.addEventListener('toggle',event=>{
      const el=event.currentTarget;
      if(!active()||!el.open)return;
      closeSheet();
      for(const other of AUX_PANEL_IDS){
        const o=$(other);
        if(o&&o!==el&&o.open&&(other!=='sculpt-map-preset-panel'||mapLibrary()))o.open=false;
      }
    });
  }
  const setDrawerMin=min=>{
    body.classList.toggle('mobile-shell-drawer-min',min);
    drawerToggle.textContent=min?'▴':'▾';
    drawerToggle.setAttribute('aria-pressed',String(min));
    drawerToggle.setAttribute('aria-label',min?'Agrandir le panneau':'Réduire le panneau');
  };
  setDrawerMin(false);
  drawerToggle.addEventListener('click',()=>setDrawerMin(!body.classList.contains('mobile-shell-drawer-min')));
  for(const button of bar.querySelectorAll('button[id^="mode-"]')){
    button.addEventListener('click',()=>{
      if(!active())return;
      const settings=$('sculpt-settings');if(settings?.open)settings.open=false;
      const library=mapLibrary();if(library?.open)library.open=false;
      setDrawerMin(false);
    });
  }

  const syncBarHeight=()=>{
    if(!active())return;
    doc.documentElement.style.setProperty('--mobile-shell-bar-h',Math.ceil(bar.getBoundingClientRect().height)+'px');
  };
  if(win.ResizeObserver)new win.ResizeObserver(syncBarHeight).observe(bar);
  // Canvas = remaining viewport between the top tools and the bottom bar.
  // Measured on activation/resize only (not per mode) so switching modes never
  // resizes the canvas or resets the author's zoom.
  let canvasSized=false;
  const syncCanvasHeight=()=>{
    const canvas=$('sculpt-canvas');
    if(!active()||!canvas||body.classList.contains('sculpt-immersive'))return;
    const barHeight=Math.ceil(bar.getBoundingClientRect().height);
    const top=canvas.getBoundingClientRect().top+win.scrollY;
    const height=Math.max(300,Math.floor(win.innerHeight-barHeight-top-6));
    doc.documentElement.style.setProperty('--mobile-shell-canvas-h',height+'px');
    if(!canvasSized){canvasSized=true;win.requestAnimationFrame(()=>win.dispatchEvent(new win.Event('resize')));}
  };
  const sync=()=>{
    body.classList.toggle('mobile-shell-on',media.matches);
    if(!active())closeSheet();
    syncBarHeight();if(!canvasSized)syncCanvasHeight();
  };
  media.addEventListener?.('change',sync);
  win.addEventListener('resize',()=>win.requestAnimationFrame(()=>{syncBarHeight();syncCanvasHeight();}));
  sync();
  win.__sculptMobileShellProbe=()=>Object.freeze({
    active:active(),moreOpen:!sheet.hidden,
    moreEntries:[...sheet.querySelectorAll('button')].map(b=>b.textContent),
    auxOpen:AUX_PANEL_IDS.some(id=>$(id)?.open&&(id!=='sculpt-map-preset-panel'||mapLibrary())),
    drawerToggleVisible:drawerToggle.getClientRects().length>0,
    drawerMinimized:body.classList.contains('mobile-shell-drawer-min')
  });
  return {sync,renderSheet};
}
