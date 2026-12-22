// Native HUD presentation only. The client supplies confirmed read-only cards.
export function mountSculptQuestJournalV1({get,documentRef=document}){
 const button=get('quest-journal-button'),panel=get('quest-journal-panel');
 if(!button||!panel)return null; // frozen legacy V80 markup
 const current=get('quest-journal-current'),completed=get('quest-journal-completed');
 const count=get('quest-journal-completed-count');
 function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');}
 button.addEventListener('click',()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));});
 get('quest-journal-close').addEventListener('click',close);
 function card(q){
  const element=documentRef.createElement('article');
  const title=documentRef.createElement('strong');title.textContent=q.title;element.append(title);
  if(q.status==='ready'){
   const note=documentRef.createElement('p');note.textContent='Retourne voir le PNJ pour valider la quête.';element.append(note);
  }
  for(const objective of q.objectives){
   const line=documentRef.createElement('p');
   line.textContent=(objective.done?'✓ ':objective===q.currentObjective?'● ':'○ ')+objective.text+
     (objective.total>1?' · '+objective.current+'/'+objective.total:'');
   element.append(line);
  }
  if(q.rewards?.length){
   const reward=documentRef.createElement('p');
   reward.textContent='🎁 '+(q.status==='completed'?'Reçu : ':'Récompense : ')+q.rewards.join(', ');element.append(reward);
  }
  return element;
 }
 function render(journal){
  button.hidden=!journal;if(!journal){close();current.replaceChildren();completed.replaceChildren();return;}
  current.replaceChildren(...journal.current.map(card));
  if(!journal.current.length){const empty=documentRef.createElement('p');empty.textContent='Aucune quête en cours.';current.append(empty);}
  completed.replaceChildren(...journal.completed.map(card));
  count.textContent=String(journal.completed.length);
 }
 return Object.freeze({render,close});
}
