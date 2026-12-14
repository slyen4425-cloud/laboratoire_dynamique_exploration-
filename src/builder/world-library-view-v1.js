// Presentation only: one immutable view of the existing native world library.
// No world writes, deletion, secondary index or new storage.
const normalize=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr').trim();
const byName=(a,b)=>a.id.localeCompare(b.id,'fr',{numeric:true,sensitivity:'base'})||a.id.localeCompare(b.id);
export function filterWorldLibraryV1(worlds,{query='',sort='name'}={}){
 const key=normalize(query);
 const result=worlds.filter(w=>normalize(w.id).includes(key));
 if(sort==='areas')result.sort((a,b)=>b.areaCount-a.areaCount||byName(a,b));
 else if(sort==='name-desc')result.sort((a,b)=>byName(b,a));
 else result.sort(byName);
 return result;
}
