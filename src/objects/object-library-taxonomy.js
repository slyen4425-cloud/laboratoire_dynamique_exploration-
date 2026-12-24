import {normalizeObjectLibraryLayout,objectLibraryCategoryPath} from './object-library-layout-v1.js';
const CATEGORIES = Object.freeze([
  Object.freeze({ id: 'buildings', label: 'Maisons / bâtiments' }),
  Object.freeze({ id: 'vegetation', label: 'Végétation' }),
  Object.freeze({ id: 'rocks', label: 'Rochers' }),
  Object.freeze({ id: 'doors', label: 'Portes / entrées' }),
  Object.freeze({ id: 'stairs', label: 'Escaliers' }),
  Object.freeze({ id: 'bridges', label: 'Ponts' }),
  Object.freeze({ id: 'decor', label: 'Décors' })
]);

const FOLDERS = Object.freeze([
  Object.freeze({"id":"rocks/aquatic","categoryId":"rocks","label":"Rochers aquatiques","defaultKind":"rock"}),
  Object.freeze({"id":"vegetation/aquatic","categoryId":"vegetation","label":"Végétation aquatique","defaultKind":"decor"}),
  Object.freeze({"id":"decor/water/wood","categoryId":"decor","label":"Bois et racines","defaultKind":"decor"}),
  Object.freeze({"id":"buildings/aquatic","categoryId":"buildings","label":"Bâtiments sur pilotis","defaultKind":"building"}),
  Object.freeze({"id":"decor/water/ruins","categoryId":"decor","label":"Ruines aquatiques","defaultKind":"decor"}),
  Object.freeze({"id":"decor/water/navigation","categoryId":"decor","label":"Navigation (décors)","defaultKind":"decor"}),
  Object.freeze({"id":"decor/water/piers","categoryId":"decor","label":"Pontons (décors)","defaultKind":"decor"}),
  Object.freeze({"id":"buildings/city/residential","categoryId":"buildings","label":"Ville · Résidentiel","defaultKind":"building"}),
  Object.freeze({"id":"buildings/city/services","categoryId":"buildings","label":"Ville · Commerces et services","defaultKind":"building"}),
  Object.freeze({"id":"vegetation/city","categoryId":"vegetation","label":"Ville · Végétation","defaultKind":"decor"}),
  Object.freeze({"id":"decor/city/street","categoryId":"decor","label":"Ville · Mobilier urbain","defaultKind":"decor"}),
  Object.freeze({"id":"decor/city/curbs","categoryId":"decor","label":"Ville · Bordures modulaires","defaultKind":"decor"}),
  Object.freeze({"id": "decor/fences", "categoryId": "decor", "label": "Clôtures / barrières", "defaultKind": "decor"}),
  Object.freeze({"id": "decor/storage", "categoryId": "decor", "label": "Caisses / tonneaux / stockage", "defaultKind": "decor"}),
  Object.freeze({"id": "decor/furniture", "categoryId": "decor", "label": "Mobilier intérieur", "defaultKind": "decor"}),
  Object.freeze({"id": "decor/shops", "categoryId": "decor", "label": "Boutiques / boulangeries", "defaultKind": "decor"}),
  Object.freeze({"id": "decor/health", "categoryId": "decor", "label": "Pharmacie / soins", "defaultKind": "decor"}),
  Object.freeze({ id: 'buildings/utility/wind', categoryId: 'buildings', label: 'Moulins / éoliennes animés', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/arenas/elemental', categoryId: 'buildings', label: 'Arènes élémentaires · Monster Capture', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/houses/temperate', categoryId: 'buildings', label: 'Maisons · Tempéré', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/houses/snow', categoryId: 'buildings', label: 'Maisons · Neige', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/houses/japan', categoryId: 'buildings', label: 'Maisons · Japon', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/houses/sand', categoryId: 'buildings', label: 'Maisons · Sable', defaultKind: 'building' }),
  Object.freeze({ id: 'buildings/inns/temperate', categoryId: 'buildings', label: 'Auberges · Tempéré', defaultKind: 'building' }),
  Object.freeze({ id: 'vegetation/trees', categoryId: 'vegetation', label: 'Arbres', defaultKind: 'tree' }),
  Object.freeze({ id: 'vegetation/trees/temperate', categoryId: 'vegetation', label: 'Arbres · Standard', defaultKind: 'tree' }),
  Object.freeze({ id: 'vegetation/trees/snow', categoryId: 'vegetation', label: 'Arbres · Neige', defaultKind: 'tree' }),
  Object.freeze({ id: 'vegetation/trees/japan', categoryId: 'vegetation', label: 'Arbres · Japon', defaultKind: 'tree' }),
  Object.freeze({ id: 'decor/water', categoryId: 'decor', label: 'Eau · Cascades et fontaines', defaultKind: 'decor' }),
  Object.freeze({ id: 'decor/urban', categoryId: 'decor', label: 'Décorations urbaines', defaultKind: 'decor' }),
  Object.freeze({ id: 'decor/japan', categoryId: 'decor', label: 'Village · Japon', defaultKind: 'decor' }),
  Object.freeze({ id: 'vegetation/bushes', categoryId: 'vegetation', label: 'Buissons', defaultKind: 'decor' }),
  Object.freeze({ id: 'vegetation/flowers-grass', categoryId: 'vegetation', label: 'Fleurs / herbes', defaultKind: 'decor' }),
  Object.freeze({ id: 'rocks/general', categoryId: 'rocks', label: 'Rochers', defaultKind: 'rock' }),
  Object.freeze({ id: 'doors/general', categoryId: 'doors', label: 'Portes / entrées', defaultKind: 'door' }),
  Object.freeze({ id: 'stairs/general', categoryId: 'stairs', label: 'Escaliers', defaultKind: 'stairs' }),
  Object.freeze({ id: 'bridges/general', categoryId: 'bridges', label: 'Ponts', defaultKind: 'bridge' }),
  Object.freeze({ id: 'decor/general', categoryId: 'decor', label: 'Décors divers', defaultKind: 'decor' })
]);

function safe(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function listObjectLibraryCategories() {
  return CATEGORIES;
}

export function listObjectLibraryFolders(categoryId = null) {
  const id = safe(categoryId);
  return id
    ? Object.freeze(FOLDERS.filter((folder) => folder.categoryId === id))
    : FOLDERS;
}

export function resolveObjectLibraryCategory(categoryId) {
  const id = safe(categoryId);
  return id
    ? CATEGORIES.find((item) => item.id === id) ?? null
    : null;
}

export function resolveObjectLibraryFolder(folderId) {
  const id = safe(folderId);
  return id
    ? FOLDERS.find((item) => item.id === id) ?? null
    : null;
}

export function categoryIdFromFolderId(folderId) {
  const id = safe(folderId);
  if (!id) return null;
  const known = resolveObjectLibraryFolder(id);
  if (known) return known.categoryId;
  const first = id.split('/')[0];
  return resolveObjectLibraryCategory(first)?.id ?? null;
}

// Default for NEW personal imports only. Existing records keep their own role.
// Mixed vegetation/water folders use the permissive option; the author can
// choose Obstacle for a potted tree or fountain, with the same alpha compiler.
export function defaultObjectCollisionRoleForFolder(folderId){
  const folder=resolveObjectLibraryFolder(folderId);
  if(!folder)return 'passable';
  if(['building','tree','rock'].includes(folder.defaultKind))return 'obstacle';
  if(folder.defaultKind!=='decor')return 'passable';
  return ['vegetation/bushes','vegetation/flowers-grass','vegetation/city','decor/city/curbs','decor/water','vegetation/aquatic'].includes(folder.id)
    ?'passable':'obstacle';
}

export function defaultObjectKindForFolder(folderId) {
  return resolveObjectLibraryFolder(folderId)?.defaultKind ?? 'decor';
}

export function createCustomObjectLibraryFolder({
  categoryId,
  parentFolderId,
  label,
  idToken
} = {}) {
  const category = resolveObjectLibraryCategory(categoryId);
  const parent = safe(parentFolderId);
  const safeLabel = safe(label);
  const token = safe(idToken)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!category || !safeLabel || !token) {
    throw new Error('Invalid custom object library folder');
  }

  const base =
    parent && categoryIdFromFolderId(parent) === category.id
      ? parent
      : category.id;

  return Object.freeze({
    id: `${base}/${token}`,
    categoryId: category.id,
    label: safeLabel,
    defaultKind: defaultObjectKindForFolder(parent)
  });
}

// One presentation hierarchy for native and personal definitions. Folder IDs
// stored in older worlds/records remain unchanged. These are presentation
// paths, never placement kinds or new asset identities.
const displayFolders=Object.freeze({
 "rocks/aquatic":["Rochers","Aquatiques","Rochers aquatiques"],
 "vegetation/aquatic":["Végétation","Aquatiques","Végétation aquatique"],
 "decor/water/wood":["Décorations","Aquatiques","Bois et racines"],
 "buildings/aquatic":["Bâtiments","Aquatiques","Bâtiments sur pilotis"],
 "decor/water/ruins":["Décorations","Aquatiques","Ruines aquatiques"],
 "decor/water/navigation":["Décorations","Aquatiques","Navigation (décors)"],
 "decor/water/piers":["Décorations","Aquatiques","Pontons (décors)"],
 "buildings/city/residential":["Bâtiments","Ville","Résidentiel"],
 "buildings/city/services":["Bâtiments","Ville","Commerces et services"],
 "vegetation/city":["Végétation","Ville","Végétation"],
 "decor/city/street":["Décorations","Ville","Mobilier urbain"],
 "decor/city/curbs":["Décorations","Ville","Bordures modulaires"],
 'buildings/houses/temperate':['Maisons','Standard'],
 'buildings/houses/snow':['Maisons','Neige'],
 'buildings/houses/sand':['Maisons','Sable'],
 'buildings/inns/temperate':['Bâtiments','Auberges','Standard'],
 'buildings/utility/wind':['Bâtiments','Moulins / éoliennes'],
 'buildings/arenas/elemental':['Arènes','Élémentaires'],
 'vegetation/trees':['Végétation','Arbres','Standard'],
 'vegetation/trees/temperate':['Végétation','Arbres','Standard'],
 'vegetation/trees/snow':['Végétation','Arbres','Neige'],
 'vegetation/bushes':['Végétation','Buissons'],
 'vegetation/flowers-grass':['Végétation','Fleurs / herbes'],
 'decor/fences':['Décorations','Urbain','Clôtures / barrières'],
 'decor/storage':['Décorations','Urbain','Caisses / tonneaux'],
 'decor/urban':['Décorations','Urbain'],
 'decor/water':['Décorations','Eau','Cascades / fontaines'],
 'decor/furniture':['Décorations','Intérieur','Mobilier'],
 'decor/shops':['Décorations','Intérieur','Boutiques'],
 'decor/health':['Décorations','Intérieur','Soins / pharmacie'],
 'decor/general':['Décorations','Divers'],
 'rocks/general':['Rochers'],
 'doors/general':['Portes / entrées'],
 'stairs/general':['Escaliers'],
 'bridges/general':['Ponts']
});
const rootOrder=['Maisons','Bâtiments','Arènes','Décorations','Végétation','Rochers','Portes / entrées','Escaliers','Ponts'];
export function objectLibraryDisplayPath(definition){
 const library=definition?.library??{},id=safe(definition?.id),folder=safe(library.folderId);
 // Historical native folder metadata is coarser than the actual asset type.
 // Only known native families get this read-only refinement; custom folders
 // always keep the author's chosen hierarchy.
 if(library.provenance!=='user-local'){
  if(id.startsWith('objectdef.waterfall.')||id.startsWith('objectdef.relief.waterfall.'))
   return [...displayFolders['decor/water']];
  if(definition?.kind==='tree'&&id.startsWith('objectdef.tree.snow.'))
   return [...displayFolders['vegetation/trees/snow']];
  if(definition?.kind==='building'&&id.startsWith('objectdef.building.house.snow_'))
   return [...displayFolders['buildings/houses/snow']];
 }
 if(displayFolders[folder])return [...displayFolders[folder]];
 const parent=Object.keys(displayFolders).filter(p=>folder.startsWith(p+'/')).sort((a,b)=>b.length-a.length)[0];
 if(parent){
  const rest=folder.slice(parent.length+1).split('/').filter(Boolean);
  return [...displayFolders[parent],...rest.map((s,i)=>i===rest.length-1?(safe(library.folderLabel)||s.replace(/-/g,' ')):s.replace(/-/g,' '))];
 }
 const category=safe(library.categoryId)||categoryIdFromFolderId(folder);
 const root=({buildings:'Bâtiments',vegetation:'Végétation',decor:'Décorations',rocks:'Rochers',doors:'Portes / entrées',stairs:'Escaliers',bridges:'Ponts'})[category]??'Divers';
 return [root,...(folder.includes('/')?[safe(library.folderLabel)||folder.split('/').at(-1)]:[])];
}
export function buildObjectLibraryTree(definitions=[],query='',layout=undefined){
 const personal=normalizeObjectLibraryLayout(layout);
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const search=normalize(safe(query)),root={children:new Map(),definitions:[]},seen=new Set();
 const matches=(label,path)=>!search||search.split(/\s+/).every(word=>normalize([label,...path].join(' ')).includes(word));
 function branch(path){
  let node=root;
  for(const part of path){
   if(!node.children.has(part.id))node.children.set(part.id,{...part,children:new Map(),definitions:[]});
   node=node.children.get(part.id);
  }
  return node;
 }
 const personalPath=id=>objectLibraryCategoryPath(personal,id).map(c=>({id:c.id,label:c.label,personal:true}));
 // Empty personal folders remain selectable and visible when not searching.
 for(const category of personal.categories){
  const path=personalPath(category.id);
  if(matches('',path.map(p=>p.label)))branch(path);
 }
 for(const def of definitions){
  if(!def?.id||seen.has(def.id))continue;seen.add(def.id);
  const assigned=personal.assignments[def.id];
  const native=objectLibraryDisplayPath(def);
  const path=assigned?personalPath(assigned):native.map((label,i)=>({id:'native:'+JSON.stringify(native.slice(0,i+1)),label}));
  if(!matches(def.label??'',path.map(p=>p.label)))continue;
  branch(path).definitions.push(def);
 }
 const collator=new Intl.Collator('fr',{numeric:true,sensitivity:'base'});
 const sort=(a,b)=>collator.compare(a.label,b.label);
 const positions=new Map(personal.categories.map((c,i)=>[c.id,i]));
 const freezeNode=(node,depth=0)=>{
  const children=[...node.children.values()].sort((a,b)=>{
   if(a.personal!==b.personal)return a.personal?1:b.personal?-1:0;
   if(a.personal&&b.personal)return positions.get(a.id)-positions.get(b.id);
   if(depth===0){
    const ai=rootOrder.indexOf(a.label),bi=rootOrder.indexOf(b.label);
    if(ai!==bi)return (ai<0?999:ai)-(bi<0?999:bi);
   }
   return sort(a,b);
  }).map(child=>freezeNode(child,depth+1));
  const definitions=[...node.definitions].sort(sort);
  return Object.freeze({id:node.id??'',label:node.label??'',personal:!!node.personal,children:Object.freeze(children),definitions:Object.freeze(definitions),
   count:definitions.length+children.reduce((sum,child)=>sum+child.count,0)});
 };
 return freezeNode(root);
}
