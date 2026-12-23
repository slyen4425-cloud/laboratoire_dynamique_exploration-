// First-time hints for the player, in Jouer and Tester. It only watches what is
// already on screen: it never changes the game, the save or the world.
//
// OFF BY DEFAULT while the author is still building the game: it shows only on
// a device where it was switched on (editor, « Tutoriel du joueur »).
import {tutorialTextV1} from '../world/tutorial-settings-v1.js';

export const TUTORIAL_DEVICE_KEY_V1='gensrpg.tutorial.device.v1';
export const TUTORIAL_SEEN_KEY_V1='gensrpg.tutorial.seen.v1';
const MOVED_PX=80;

export function createTutorialPrefsV1(storage){
 const read=key=>{try{return storage?.getItem(key)??null;}catch{return null;}};
 const write=(key,value)=>{try{value===null?storage.removeItem(key):storage.setItem(key,value);}catch{/* private browsing: the hints simply come back */}};
 return Object.freeze({
  enabled:()=>read(TUTORIAL_DEVICE_KEY_V1)==='on',
  // Switching it on replays every hint from the start.
  setEnabled(on){write(TUTORIAL_DEVICE_KEY_V1,on?'on':null);if(on)write(TUTORIAL_SEEN_KEY_V1,null);},
  seen(){try{return new Set(JSON.parse(read(TUTORIAL_SEEN_KEY_V1)??'[]'));}catch{return new Set();}},
  markSeen(step){write(TUTORIAL_SEEN_KEY_V1,JSON.stringify([...this.seen().add(step)]));}
 });
}

// Which hint fits what the player sees now; null when nothing should show.
export function createTutorialGuideV1(prefs){
 let shown=null,origin=null;
 const done=step=>{prefs.markSeen(step);if(shown===step)shown=null;};
 return Object.freeze({
  next({x,y,talkAvailable,dialogueOpen,encounterPending,combatActive,hasBag}){
   const seen=prefs.seen();
   if(encounterPending||combatActive){
    // Never draw over the fight itself: its controls fill a phone screen.
    if(combatActive){if(!seen.has('combat'))done('combat');return shown=null;}
    return shown=seen.has('combat')?null:'combat';
   }
   if(shown==='combat')done('combat');
   if(dialogueOpen){if(!seen.has('talk'))done('talk');return shown=null;}
   if(!seen.has('move')){
    origin??={x,y};
    if(Math.hypot(x-origin.x,y-origin.y)<MOVED_PX)return shown=talkAvailable&&!seen.has('talk')?'talk':'move';
    done('move');
   }
   if(talkAvailable&&!seen.has('talk'))return shown='talk';
   const after=prefs.seen();
   return shown=hasBag&&!after.has('team')&&after.has('combat')?'team':null;
  },
  dismiss(){if(shown)done(shown);},
  reset(){shown=null;origin=null;}
 });
}

export function mountPlayerTutorialV1({get,storage,now=()=>performance.now()}){
 const card=get('play-tutorial');
 if(!card)return null; // frozen legacy V80 markup
 const text=get('play-tutorial-text');
 const prefs=createTutorialPrefsV1(storage),guide=createTutorialGuideV1(prefs);
 let last=-Infinity;
 const hide=()=>{card.hidden=true;};
 get('play-tutorial-ok').addEventListener('click',()=>{guide.dismiss();hide();});
 get('play-tutorial-off').addEventListener('click',()=>{prefs.setEnabled(false);hide();});
 return Object.freeze({
  prefs,
  // Called on every frame; looks at the screen at most five times a second.
  update(state){
   const time=now();
   if(time-last<200)return;
   last=time;
   const {world,...view}=state();
   const step=world?.tutorial?.disabled!==true&&prefs.enabled()?guide.next(view):null;
   if(!step)return hide();
   const sentence=tutorialTextV1(world,step);
   if(text.textContent!==sentence)text.textContent=sentence;
   card.dataset.step=step;card.hidden=false;
  },
  hide(){hide();guide.reset();last=-Infinity;}
 });
}
