// Small in-play announcement for a zone event. It only displays authored text.
export function createSculptZoneEventDialogV1({document,onClose}){
  let dialog=null,open=false;
  function close(){
    if(!open)return;
    open=false;dialog.close?.();dialog.removeAttribute('open');
    onClose?.();
  }
  function build(){
    dialog=document.createElement('dialog');
    dialog.id='zone-event-dialog';
    dialog.style.cssText='max-width:min(420px,92vw);border:2px solid #78b7ab;border-radius:14px;background:#122d39;color:#eef8ff;padding:14px';
    const text=document.createElement('p');
    text.id='zone-event-text';
    text.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 12px';
    const button=document.createElement('button');
    button.type='button';button.id='zone-event-close';button.textContent='Continuer';
    button.addEventListener('click',close);
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.append(text,button);
    document.body.append(dialog);
  }
  return Object.freeze({
    show(value){
      if(!dialog)build();
      dialog.querySelector('#zone-event-text').textContent=value;
      open=true;
      if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    },
    close,
    get open(){return open;}
  });
}
