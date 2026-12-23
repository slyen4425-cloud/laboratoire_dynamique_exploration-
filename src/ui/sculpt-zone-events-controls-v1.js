// Map editor panel for "walk into this zone and something happens". It edits
// the native WorldDocument.events through the World Builder draft commands.
import {addWorldEvent,updateWorldEvent,deleteWorldEvent} from '../builder/world-builder-draft.js?rev=preset-travel-encounters-v2';

export const ZONE_EVENT_RADIUS_V1=Object.freeze({min:16,max:240,initial:64});
const KINDS=Object.freeze({
  'wild-battle':'Combat contre une créature précise',
  'trainer-battle':'Duel contre un dresseur de cette carte',
  message:'Message'
});

export function zoneEventsOfAreaV1(world,areaId){
  return (world?.events??[]).filter(event=>event.sourceAreaId===areaId&&
    event.activation==='on-enter'&&event.trigger?.kind==='point');
}

// Builds the stored event from the form values; throws the reason shown to the author.
export function zoneEventFromFormV1(values){
  const text=String(values.text??'').trim();
  let action;
  if(values.kind==='message'){
    if(!text)throw Error('Écris le message à afficher.');
    action={kind:'message',text};
  }else if(values.kind==='wild-battle'){
    const level=Number(values.level);
    if(!values.creatureId)throw Error('Choisis la créature à combattre.');
    if(!Number.isSafeInteger(level)||level<1||level>9999)throw Error('Niveau entre 1 et 9999.');
    action={kind:'wild-battle',creatureId:values.creatureId,level};
  }else if(values.kind==='trainer-battle'){
    if(!values.actorId)throw Error('Choisis un dresseur placé sur cette carte.');
    action={kind:'trainer-battle',actorId:values.actorId};
  }else throw Error('Choisis ce qui se passe.');
  if(action.kind!=='message'){
    if(text)action.text=text;
    if(values.optional)action.optional=true;
  }
  const radius=Math.round(Number(values.radius));
  const label=String(values.label??'').trim();
  return {
    enabled:values.enabled!==false,sourceAreaId:values.areaId,activation:'on-enter',
    repeatPolicy:values.repeat==='repeatable'?'repeatable':'once',
    trigger:{kind:'point',x:Math.round(values.x),y:Math.round(values.y),
      radius:Math.max(ZONE_EVENT_RADIUS_V1.min,Math.min(ZONE_EVENT_RADIUS_V1.max,radius||ZONE_EVENT_RADIUS_V1.initial))},
    action,...(label?{label}:{})
  };
}

const MARKUP=`
<summary>⚡ Événements de zone · fermer</summary>
<div class="zone-events-content">
 <small>Quand le joueur entre dans la zone, l’événement se déclenche. Carte affichée uniquement.</small>
 <ul data-zone="list" aria-label="Zones de cette carte"></ul>
 <button type="button" data-zone="new" class="accent">＋ Nouvelle zone</button>
 <form data-zone="form" hidden>
  <strong data-zone="title"></strong>
  <label class="field">Nom (pour toi) <input data-zone="label" maxlength="80" placeholder="Embuscade du pont"></label>
  <label class="field">Il se passe quoi ? <select data-zone="kind"></select></label>
  <label class="field" data-zone="creature-row">Créature <select data-zone="creature"></select></label>
  <label class="field" data-zone="level-row">Niveau <input data-zone="level" type="number" min="1" max="9999" step="1" value="10"></label>
  <label class="field" data-zone="trainer-row">Dresseur <select data-zone="trainer"></select></label>
  <small data-zone="trainer-hint">Son équipe et ses récompenses se règlent sur sa fiche. Un dresseur déjà battu ne rejoue pas.</small>
  <label class="field"><span data-zone="text-title"></span> <textarea data-zone="text" rows="3" maxlength="500"></textarea></label>
  <label data-zone="optional-row"><input data-zone="optional" type="checkbox"> Le joueur peut éviter le combat</label>
  <label class="field">Taille de la zone <output data-zone="radius-value"></output><input data-zone="radius" type="range" min="16" max="240" step="8" value="64"></label>
  <label class="field">Déclenchement <select data-zone="repeat">
   <option value="once">Une seule fois (un combat : jusqu’à la victoire)</option>
   <option value="repeatable">À chaque entrée dans la zone</option>
  </select></label>
  <label><input data-zone="enabled" type="checkbox" checked> Zone active</label>
  <button type="button" data-zone="move">📍 Déplacer la zone</button>
  <button type="submit" class="accent">Enregistrer la zone</button>
  <button type="button" data-zone="delete">🗑 Supprimer la zone</button>
  <button type="button" data-zone="cancel">Annuler</button>
 </form>
 <output data-zone="status" role="status" aria-live="polite"></output>
</div>`;

export function mountSculptZoneEventsV1({root,readWorld,readAreaId,apply,listCreatures,listTrainers,
  redraw=()=>{},notify=()=>{},confirmAction=message=>window.confirm(message)}){
  root.innerHTML=MARKUP;
  const el=id=>root.querySelector('[data-zone="'+id+'"]');
  const document=root.ownerDocument;
  // selectedId null + point = a new zone not saved yet.
  let selectedId=null,point=null,placing=false,busy=false,areaId=null;
  const fill=(select,choices,placeholder,value)=>{
    select.replaceChildren(new document.defaultView.Option(placeholder,''),
      ...choices.map(x=>new document.defaultView.Option(x.label,x.id)));
    if(value&&!choices.some(x=>x.id===value))
      select.add(new document.defaultView.Option('Enregistré mais indisponible',value));
    select.value=value??'';
  };
  fill(el('kind'),Object.entries(KINDS).map(([id,label])=>({id,label})),'Choisir','wild-battle');
  el('kind').options[0].remove();
  const events=()=>zoneEventsOfAreaV1(readWorld(),readAreaId());
  const titleOf=event=>event.label||KINDS[event.action.kind]||'Événement';
  function syncKind(){
    const kind=el('kind').value;
    el('creature-row').hidden=el('level-row').hidden=kind!=='wild-battle';
    el('trainer-row').hidden=el('trainer-hint').hidden=kind!=='trainer-battle';
    el('optional-row').hidden=kind==='message';
    el('text-title').textContent=kind==='message'?'Message':'Annonce avant le combat (facultative)';
    el('radius-value').textContent=el('radius').value;
  }
  function choices(creatureId,actorId){
    fill(el('creature'),listCreatures().map(c=>({id:c.id,label:c.name})),'Choisir une créature',creatureId);
    fill(el('trainer'),listTrainers(),'Choisir un dresseur',actorId);
  }
  function renderList(){
    el('list').replaceChildren(...events().map(event=>{
      const item=document.createElement('li'),button=document.createElement('button');
      button.type='button';
      button.textContent=(event.enabled?'⚡ ':'⏸ ')+titleOf(event);
      button.setAttribute('aria-pressed',String(event.id===selectedId));
      button.addEventListener('click',()=>edit(event.id));
      item.append(button);return item;
    }));
  }
  function showForm(event){
    el('form').hidden=false;el('new').hidden=true;
    el('title').textContent=event?'Modifier la zone':'Nouvelle zone';
    el('label').value=event?.label??'';
    el('kind').value=event?.action.kind??'wild-battle';
    el('level').value=event?.action.level??10;
    el('text').value=event?.action.text??'';
    el('optional').checked=event?.action.optional===true;
    el('radius').value=event?.trigger.radius??ZONE_EVENT_RADIUS_V1.initial;
    el('repeat').value=event?.repeatPolicy??'once';
    el('enabled').checked=event?.enabled!==false;
    el('delete').hidden=!event;
    choices(event?.action.creatureId,event?.action.actorId);
    syncKind();
  }
  function closeForm(){
    selectedId=null;point=null;
    el('form').hidden=true;el('new').hidden=false;
    renderList();redraw();
  }
  function edit(id){
    const event=events().find(e=>e.id===id);if(!event)return;
    selectedId=id;point={x:event.trigger.x,y:event.trigger.y};
    el('status').textContent='';showForm(event);renderList();redraw();
  }
  function startPlacing(){
    placing=true;root.hidden=true;
    notify('Touche la carte à l’endroit de la zone.');redraw();
  }
  function stopPlacing(){
    if(!placing)return;
    placing=false;root.hidden=!root.open;redraw();
  }
  async function commit(command,done){
    if(busy)return;busy=true;el('status').textContent='Enregistrement…';
    try{
      await apply(command);
      closeForm();el('status').textContent=done;
    }catch(error){el('status').textContent=error.message;}
    finally{busy=false;}
  }
  el('new').addEventListener('click',()=>{selectedId=null;point=null;el('status').textContent='';startPlacing();});
  el('move').addEventListener('click',startPlacing);
  el('cancel').addEventListener('click',closeForm);
  el('kind').addEventListener('change',syncKind);
  el('radius').addEventListener('input',()=>{syncKind();redraw();});
  el('form').addEventListener('submit',event=>{
    event.preventDefault();
    let next;
    try{
      next=zoneEventFromFormV1({areaId:readAreaId(),x:point?.x,y:point?.y,label:el('label').value,
        kind:el('kind').value,creatureId:el('creature').value,level:el('level').value,
        actorId:el('trainer').value,text:el('text').value,optional:el('optional').checked,
        radius:el('radius').value,repeat:el('repeat').value,enabled:el('enabled').checked});
    }catch(error){el('status').textContent=error.message;return;}
    const id=selectedId;
    commit(world=>id
      ?updateWorldEvent(world,id,stored=>{delete stored.label;Object.assign(stored,next);})
      :addWorldEvent(world,next),'Zone enregistrée.');
  });
  el('delete').addEventListener('click',()=>{
    const id=selectedId;
    if(!id||!confirmAction('Supprimer cette zone et son événement ?'))return;
    commit(world=>deleteWorldEvent(world,id),'Zone supprimée.');
  });
  function refresh(){
    if(areaId!==readAreaId()){areaId=readAreaId();stopPlacing();closeForm();return;}
    renderList();
  }
  root.addEventListener('toggle',()=>{
    if(root.open){refresh();if(!el('form').hidden)choices(el('creature').value,el('trainer').value);}
    else{placing=false;closeForm();}
    redraw();
  });
  return Object.freeze({
    refresh,
    get placing(){return placing;},
    place(world){
      if(!placing)return;
      point={x:world.x,y:world.y};
      const creating=el('form').hidden;
      stopPlacing();
      if(creating)showForm(null);
      redraw();
    },
    // Circles to paint on the map while the panel is in use.
    zones(){
      if(!root.open)return [];
      refreshIfAreaChanged();
      const editing=!el('form').hidden&&point;
      const saved=events().filter(e=>!editing||e.id!==selectedId).map(e=>({...e.trigger,selected:false}));
      return editing?[...saved,{...point,radius:Number(el('radius').value),selected:true}]:saved;
    }
  });
  function refreshIfAreaChanged(){if(areaId!==readAreaId())refresh();}
}
