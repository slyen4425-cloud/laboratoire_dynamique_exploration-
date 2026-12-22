// An own universe is not a creature-capture game: the PNJ editor names its
// sheets « personnage », like the Combat editor. Monster InvoC keeps its words.
const PHRASES=Object.freeze([
 ['Créature errante officielle','Personnage errant'],
 ['Créature errante','Personnage errant'],
 ['Créatures et objets du catalogue officiel.','Personnages et objets de l’univers.'],
 ['Fragments de créatures','Fragments de personnages'],
 ['Créature publiée','Personnage de l’univers'],
 ['Choisir une créature officielle…','Choisir un personnage…'],
 ['Choisir une créature…','Choisir un personnage…'],
 ['Sélectionne une créature publiée','Sélectionne un personnage'],
 ['Aucune créature : ajoute une espèce officielle.','Aucun personnage : ajoutes-en un.'],
 ['créatures publiées, sans catalogue de secours.','personnages dans cet univers.'],
 ['Espèce publiée','Personnage']
].map(Object.freeze));
export function npcOwnUniverseTextV1(text){
 return PHRASES.reduce((out,[from,to])=>out.replaceAll(from,to),String(text));
}
// Returns the translator for later strings and rewrites the static page once.
export function mountNpcOwnUniverseWordsV1({document,search=''}){
 if(!new URLSearchParams(search).get('universe'))return text=>text;
 const apply=node=>{
  if(node.nodeType===3){
   const next=npcOwnUniverseTextV1(node.data);
   if(next!==node.data)node.data=next;
  }else node.childNodes.forEach(apply);
 };
 apply(document.body);
 return npcOwnUniverseTextV1;
}
