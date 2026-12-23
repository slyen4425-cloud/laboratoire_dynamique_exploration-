// Player tutorial chosen by the world author. The field is stored only when the
// author changes something, so existing worlds stay byte-identical.
export const TUTORIAL_STEPS_V1=Object.freeze(['move','talk','combat','team']);
export const TUTORIAL_TEXT_MAX_V1=240;
export const TUTORIAL_DEFAULT_TEXTS_V1=Object.freeze({
 move:'Pour te déplacer, maintiens le joystick et pousse-le dans la direction voulue (au clavier : flèches ou ZQSD).',
 talk:'Quelqu’un est à côté de toi : touche le bouton qui vient d’apparaître pour lui parler.',
 combat:'Ton premier combat ! Lance-le, puis choisis les compétences de ton équipe. Celui qui n’a plus de PV est K.-O.',
 team:'Touche 🎒 Inventaire pour voir ton équipe, ses points de vie et les objets de ton sac.'
});
export function normalizeWorldTutorialV1(raw){
 const texts={};
 for(const step of TUTORIAL_STEPS_V1){
  const text=typeof raw?.texts?.[step]==='string'?raw.texts[step].trim().slice(0,TUTORIAL_TEXT_MAX_V1):'';
  if(text&&text!==TUTORIAL_DEFAULT_TEXTS_V1[step])texts[step]=text;
 }
 const custom=Object.keys(texts).length?{texts:Object.freeze(texts)}:null;
 const off=raw?.disabled===true?{disabled:true}:null;
 return custom||off?Object.freeze({...off,...custom}):null;
}
export const tutorialTextV1=(world,step)=>world?.tutorial?.texts?.[step]??TUTORIAL_DEFAULT_TEXTS_V1[step];
