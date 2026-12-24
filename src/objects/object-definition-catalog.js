import {aquaticObjectDefinitions} from '../assets/aquatic-object-pack-v1.js';
import {
  resolveObjectLibraryFolder
} from './object-library-taxonomy.js?rev=collision-boundary-worldobject-obstacles-v1';

export const OBJECT_DEFINITION_SCHEMA_VERSION = 1;

function frozen(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  for (const child of Object.values(value)) {
    frozen(child);
  }

  return Object.freeze(value);
}

function libraryMetadataForDefinition(definition) {
  const explicit = definition?.library;
  if (
    explicit?.categoryId &&
    explicit?.folderId
  ) {
    return Object.freeze({
      ...explicit
    });
  }

  const id = String(definition?.id ?? '');
  let folderId = 'decor/general';

  if (definition?.kind === 'bridge') {
    folderId = 'bridges/general';
  } else if (definition?.kind === 'building') {
    folderId = id.includes('.inn.')
      ? 'buildings/inns/temperate'
      : 'buildings/houses/temperate';
  } else if (definition?.kind === 'tree') {
    folderId = 'vegetation/trees';
  } else if (definition?.kind === 'rock') {
    folderId = 'rocks/general';
  } else if (definition?.kind === 'door') {
    folderId = 'doors/general';
  } else if (definition?.kind === 'stairs') {
    folderId = 'stairs/general';
  }

  const folder =
    resolveObjectLibraryFolder(folderId);

  return Object.freeze({
    categoryId:
      folder?.categoryId ?? 'decor',
    folderId,
    folderLabel:
      folder?.label ?? folderId,
    provenance: 'native'
  });
}

// Native ground decoration defaults. Plants, surface trims and suspended
// art do not occupy a ground footprint. Personal definitions keep their
// explicit collision choice; structural traversal keeps its own contract.
const PASSABLE_NATIVE_DECOR_FOLDERS_V1=new Set([
  'vegetation/bushes','vegetation/flowers-grass','decor/city/curbs','vegetation/aquatic'
]);
const PASSABLE_NATIVE_DECOR_IDS_V1=new Set([
  'objectdef.decor.city.buisson_blanc.01',
  'objectdef.decor.city.buisson_blanc_02.01',
  'objectdef.decor.city.haie.01',
  'objectdef.decor.genesis.flower_vase.01',
  'objectdef.decor.genesis.shop_wall_shelf.01',
  'objectdef.decor.genesis.shop_window.01',
  'objectdef.decor.genesis.hanging_plant.01',
  'objectdef.relief.waterfall.blue.01',
  // One walks through these gates.
  'objectdef.decor.japan.torii.01',
  'objectdef.decor.japan.gate_open.01'
]);
function nativeDecorNeedsObstacleV1(definition,library){
  return definition.kind==='decor'&&String(definition.id).startsWith('objectdef.')&&
    library.provenance!=='user-local'&&!definition.collision&&
    definition.footprint?.enabled!==true&&
    !PASSABLE_NATIVE_DECOR_FOLDERS_V1.has(library.folderId)&&
    !PASSABLE_NATIVE_DECOR_IDS_V1.has(definition.id)&&
    !definition.id.startsWith('objectdef.waterfall.');
}
function normalizeDefinition(definition) {
  if (!definition || typeof definition !== 'object') {
    return definition;
  }
  const library=libraryMetadataForDefinition(definition);
  return {
    ...definition,library,
    // Source-derived alpha profiles replace this conservative contact box
    // in the native Sculpt collision catalog. No per-frame pixel sampling.
    ...(nativeDecorNeedsObstacleV1(definition,library)?{
      collision:{role:'obstacle',shape:'box',widthRatio:.45,heightRatio:.18,offsetX:0,offsetY:-.09}
    }:{})
  };
}

// Japanese village: [name, label, width, height] of the drawings, cut to their edge.
const JAPAN_TREES = [
  ['wisteria_wide', 'Glycine large', 260, 235],
  ['wisteria_tall', 'Glycine haute', 262, 215],
  ['wisteria_twin', 'Glycine à deux troncs', 250, 234],
  ['wisteria_old', 'Vieille glycine', 260, 232],
  ['maple_red', 'Érable rouge', 262, 255],
  ['fir_green', 'Grand sapin', 200, 269],
  ['bamboo', 'Bambous', 196, 215]
].map(([name, label, width, height]) => ({
  schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
  id: `objectdef.tree.japan.${name}_01`,
  label: `${label} · 2,5D`,
  kind: 'tree',
  library: { categoryId: 'vegetation', folderId: 'vegetation/trees/japan', provenance: 'native' },
  visual: { assetId: `object.tree.japan.${name}_01` },
  baseSize: { width, height },
  collision: { role: 'obstacle', shape: 'box', widthRatio: name === 'bamboo' ? 0.55 : 0.28, heightRatio: 0.14, offsetX: 0, offsetY: 0.4 }
}));
const JAPAN_BUILDINGS = [
  ['temple', 'Temple japonais', 330, 294, -0.22],
  ['house', 'Maison japonaise', 315, 284, -0.2]
].map(([name, label, width, height, door]) => {
  const variant = (id, text) => ({ id, label: `${text} · trois-quarts`, assetId: `object.building.japan.${name}_2p5d.${id}.01` });
  return {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: `objectdef.building.japan.${name}_2p5d.01`,
    label,
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/japan', provenance: 'native' },
    visual: {
      assetId: `object.building.japan.${name}_2p5d.front.01`,
      defaultVariantId: 'front',
      variants: [variant('front', 'Face'), variant('side', 'Côté'), variant('back', 'Dos')]
    },
    baseSize: { width, height },
    footprint: { enabled: true, widthRatio: 0.86, heightRatio: 0.5, offsetX: 0, offsetY: 0.2 },
    doorAnchors: [{ id: 'main-door', x: door, y: 0.42 }]
  };
});

// One drawing each: [name, label, width, height, x and y of the door].
const JAPAN_TOWN = [
  ['shop', 'Boutique japonaise', 370, 322, 0.2, 0.27],
  ['inn', 'Auberge japonaise', 380, 339, -0.21, 0.36],
  ['bell_tower', 'Tour de la cloche', 290, 348],
  ['forge', 'Forge japonaise', 390, 292, -0.26, 0.28]
].map(([name, label, width, height, x, y]) => ({
  schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
  id: `objectdef.building.japan.${name}_2p5d.01`,
  label,
  kind: 'building',
  library: { categoryId: 'buildings', folderId: 'buildings/houses/japan', provenance: 'native' },
  visual: { assetId: `object.building.japan.${name}_2p5d.front.01` },
  baseSize: { width, height },
  footprint: { enabled: true, widthRatio: 0.86, heightRatio: 0.45, offsetX: 0, offsetY: 0.22 },
  ...(y ? { doorAnchors: [{ id: 'main-door', x, y }] } : {})
}));
const JAPAN_DECOR = [
  ['wall', 'Mur japonais', 155, 142],
  ['wall_corner', 'Angle de mur japonais', 190, 113],
  ['gate', 'Portail japonais fermé', 137, 157],
  ['gate_open', 'Portique japonais ouvert', 135, 153],
  ['gate_wall', 'Mur japonais avec portail', 236, 200],
  ['torii', 'Torii', 178, 234],
  ['stone_lantern', 'Lanterne de pierre', 72, 141],
  ['sushi_lantern', 'Lanterne à sushis', 74, 158],
  ['well', 'Puits japonais', 116, 144],
  ['fence', 'Clôture de bambou', 138, 163],
  ['screen_stand', 'Cloison japonaise sur pieds', 122, 159],
  ['screen_paper', 'Porte japonaise en papier', 122, 160],
  ['screen_painted', 'Porte japonaise peinte', 122, 162],
  ['door_iron', 'Porte japonaise à ferrures', 122, 162],
  ['screen_lattice', 'Cloison japonaise à claire-voie', 122, 160],
  ['moon_window', 'Fenêtre ronde japonaise', 122, 174],
  ['folding_screen', 'Paravent japonais', 160, 163],
  ['platform', 'Estrade japonaise à marches', 170, 120]
].map(([name, label, width, height]) => ({
  schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
  id: `objectdef.decor.japan.${name}.01`,
  label,
  kind: 'decor',
  library: { categoryId: 'decor', folderId: 'decor/japan', provenance: 'native' },
  visual: { assetId: `object.decor.japan_${name}_2p5d.front.01` },
  baseSize: { width, height }
}));
// The drawings are at an angle: [axis of the deck when it goes down to the right].
const JAPAN_BRIDGES = [
  ['arch', 'Pont arqué japonais', 304, 253, 'right', 27, 0.66, 0.2],
  ['pier', 'Ponton japonais', 304, 239, 'left', 23, 0.68, 0.21]
].map(([name, label, length, width, side, axis, lengthRatio, widthRatio]) => {
  const variant = (id, text) => ({ id: `diagonal_${id}`, label: text, assetId: `object.bridge.japan_${name}.diagonal_${id}.01` });
  return {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: `objectdef.bridge.japan_${name}.01`,
    label,
    kind: 'bridge',
    visual: {
      assetId: `object.bridge.japan_${name}.diagonal_${side}.01`,
      bridgeDeckAnchor: true,
      defaultVariantId: `diagonal_${side}`,
      variants: [variant('left', 'Diagonale gauche'), variant('right', 'Diagonale droite')]
    },
    baseSize: { length, width },
    traversal: { enabled: true, lengthRatio, widthRatio, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { diagonal_left: -axis, diagonal_right: axis } }
  };
});

// V71: the authentic 2.5D bridge has raised border rails on BOTH sides.
// Only the centered 35% of its short dimension is walkable; the actor's full
// collision radius must fit inside that strip. Outside it, the existing
// Collision World bridge-edge gate blocks lateral moves as a solid rail.
// No independent rail obstacle/alpha collider: one authored WorldObject truth.
// Preserve full length, variant rotation, scale and historical bridge styles.
const DEFINITIONS = frozen([
  ...JAPAN_BUILDINGS,
  ...JAPAN_TOWN,
  ...JAPAN_TREES,
  ...JAPAN_DECOR,
  ...JAPAN_BRIDGES,
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.japan.flower_rock.01',
    label: 'Rocher fleuri · Japon',
    kind: 'rock',
    visual: { assetId: 'object.rock.japan.flower_rock.01' },
    baseSize: { width: 200, height: 163 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.8, heightRatio: 0.45, offsetX: 0, offsetY: 0.22 }
  },
  ...aquaticObjectDefinitions(OBJECT_DEFINITION_SCHEMA_VERSION),
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.boutique_dresseurs.face.01","label":"Boutique de dresseurs · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.boutique_dresseurs.face.01"},"baseSize":{"width":310,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.boutique_dresseurs.profil.01","label":"Boutique de dresseurs · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.boutique_dresseurs.profil.01"},"baseSize":{"width":310,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.boutique_dresseurs.trois_quarts.01","label":"Boutique de dresseurs · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.boutique_dresseurs.trois_quarts.01"},"baseSize":{"width":310,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.clinique_moderne.face.01","label":"Clinique moderne · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.clinique_moderne.face.01"},"baseSize":{"width":330,"height":330},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.clinique_moderne.profil.01","label":"Clinique moderne · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.clinique_moderne.profil.01"},"baseSize":{"width":330,"height":330},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.clinique_moderne.trois_quarts.01","label":"Clinique moderne · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.clinique_moderne.trois_quarts.01"},"baseSize":{"width":330,"height":330},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_residence_rose.face.01","label":"Résidence rose · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.01_residence_rose.face.01"},"baseSize":{"width":232,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_residence_rose.profil.01","label":"Résidence rose · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.01_residence_rose.profil.01"},"baseSize":{"width":217,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_residence_rose.trois_quarts.01","label":"Résidence rose · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.01_residence_rose.trois_quarts.01"},"baseSize":{"width":299,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_immeuble_gris.face.01","label":"Immeuble gris · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.02_immeuble_gris.face.01"},"baseSize":{"width":270,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_immeuble_gris.profil.01","label":"Immeuble gris · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.02_immeuble_gris.profil.01"},"baseSize":{"width":218,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_immeuble_gris.trois_quarts.01","label":"Immeuble gris · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.02_immeuble_gris.trois_quarts.01"},"baseSize":{"width":313,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_maison_moderne.face.01","label":"Maison moderne · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.03_maison_moderne.face.01"},"baseSize":{"width":207,"height":220},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_maison_moderne.profil.01","label":"Maison moderne · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.03_maison_moderne.profil.01"},"baseSize":{"width":199,"height":220},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_maison_moderne.trois_quarts.01","label":"Maison moderne · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.03_maison_moderne.trois_quarts.01"},"baseSize":{"width":220,"height":180},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_residence_turquoise.face.01","label":"Résidence turquoise · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.04_residence_turquoise.face.01"},"baseSize":{"width":298,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_residence_turquoise.profil.01","label":"Résidence turquoise · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.04_residence_turquoise.profil.01"},"baseSize":{"width":217,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_residence_turquoise.trois_quarts.01","label":"Résidence turquoise · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.04_residence_turquoise.trois_quarts.01"},"baseSize":{"width":302,"height":310},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_immeuble_brique.face.01","label":"Immeuble brique · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.05_immeuble_brique.face.01"},"baseSize":{"width":323,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_immeuble_brique.profil.01","label":"Immeuble brique · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.05_immeuble_brique.profil.01"},"baseSize":{"width":242,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_immeuble_brique.trois_quarts.01","label":"Immeuble brique · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.05_immeuble_brique.trois_quarts.01"},"baseSize":{"width":306,"height":365},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.06_residence_arrondie.face.01","label":"Résidence arrondie · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.06_residence_arrondie.face.01"},"baseSize":{"width":269,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.06_residence_arrondie.profil.01","label":"Résidence arrondie · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.06_residence_arrondie.profil.01"},"baseSize":{"width":180,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.06_residence_arrondie.trois_quarts.01","label":"Résidence arrondie · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.06_residence_arrondie.trois_quarts.01"},"baseSize":{"width":236,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.07_residence_toit_ardoise.face.01","label":"Résidence toit ardoise · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.07_residence_toit_ardoise.face.01"},"baseSize":{"width":282,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.07_residence_toit_ardoise.profil.01","label":"Résidence toit ardoise · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.07_residence_toit_ardoise.profil.01"},"baseSize":{"width":195,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.07_residence_toit_ardoise.trois_quarts.01","label":"Résidence toit ardoise · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.07_residence_toit_ardoise.trois_quarts.01"},"baseSize":{"width":235,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_residence_pierre.face.01","label":"Résidence pierre · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.08_residence_pierre.face.01"},"baseSize":{"width":271,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_residence_pierre.profil.01","label":"Résidence pierre · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.08_residence_pierre.profil.01"},"baseSize":{"width":169,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_residence_pierre.trois_quarts.01","label":"Résidence pierre · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.08_residence_pierre.trois_quarts.01"},"baseSize":{"width":228,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_maison_toit_cyan.face.01","label":"Maison toit cyan · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.09_maison_toit_cyan.face.01"},"baseSize":{"width":247,"height":260},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_maison_toit_cyan.profil.01","label":"Maison toit cyan · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.09_maison_toit_cyan.profil.01"},"baseSize":{"width":154,"height":260},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_maison_toit_cyan.trois_quarts.01","label":"Maison toit cyan · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.09_maison_toit_cyan.trois_quarts.01"},"baseSize":{"width":214,"height":260},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_residence_violette.face.01","label":"Résidence violette · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.10_residence_violette.face.01"},"baseSize":{"width":260,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_residence_violette.profil.01","label":"Résidence violette · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.10_residence_violette.profil.01"},"baseSize":{"width":182,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_residence_violette.trois_quarts.01","label":"Résidence violette · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/residential","provenance":"native"},"visual":{"assetId":"object.building.city.10_residence_violette.trois_quarts.01"},"baseSize":{"width":221,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_hopital.face.01","label":"Hôpital · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.01_hopital.face.01"},"baseSize":{"width":313,"height":340},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_hopital.profil.01","label":"Hôpital · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.01_hopital.profil.01"},"baseSize":{"width":168,"height":340},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.01_hopital.trois_quarts.01","label":"Hôpital · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.01_hopital.trois_quarts.01"},"baseSize":{"width":255,"height":340},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_batiment_civique.face.01","label":"Bâtiment civique · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.02_batiment_civique.face.01"},"baseSize":{"width":285,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_batiment_civique.profil.01","label":"Bâtiment civique · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.02_batiment_civique.profil.01"},"baseSize":{"width":175,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.02_batiment_civique.trois_quarts.01","label":"Bâtiment civique · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.02_batiment_civique.trois_quarts.01"},"baseSize":{"width":227,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_commerce.face.01","label":"Commerce · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.03_commerce.face.01"},"baseSize":{"width":269,"height":280},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_commerce.profil.01","label":"Commerce · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.03_commerce.profil.01"},"baseSize":{"width":159,"height":280},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.03_commerce.trois_quarts.01","label":"Commerce · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.03_commerce.trois_quarts.01"},"baseSize":{"width":202,"height":280},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_banque.face.01","label":"Banque · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.04_banque.face.01"},"baseSize":{"width":293,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_banque.profil.01","label":"Banque · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.04_banque.profil.01"},"baseSize":{"width":171,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.04_banque.trois_quarts.01","label":"Banque · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.04_banque.trois_quarts.01"},"baseSize":{"width":240,"height":300},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_bureau_communications.face.01","label":"Bureau communications · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.05_bureau_communications.face.01"},"baseSize":{"width":260,"height":320},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_bureau_communications.profil.01","label":"Bureau communications · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.05_bureau_communications.profil.01"},"baseSize":{"width":131,"height":320},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.05_bureau_communications.trois_quarts.01","label":"Bureau communications · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.05_bureau_communications.trois_quarts.01"},"baseSize":{"width":219,"height":320},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_boulangerie.face.01","label":"Boulangerie · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.08_boulangerie.face.01"},"baseSize":{"width":190,"height":163},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_boulangerie.profil.01","label":"Boulangerie · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.08_boulangerie.profil.01"},"baseSize":{"width":138,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.08_boulangerie.trois_quarts.01","label":"Boulangerie · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.08_boulangerie.trois_quarts.01"},"baseSize":{"width":158,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_cafe.face.01","label":"Café · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.09_cafe.face.01"},"baseSize":{"width":190,"height":163},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_cafe.profil.01","label":"Café · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.09_cafe.profil.01"},"baseSize":{"width":127,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.09_cafe.trois_quarts.01","label":"Café · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.09_cafe.trois_quarts.01"},"baseSize":{"width":160,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_pharmacie.face.01","label":"Pharmacie · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.10_pharmacie.face.01"},"baseSize":{"width":190,"height":165},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_pharmacie.profil.01","label":"Pharmacie · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.10_pharmacie.profil.01"},"baseSize":{"width":138,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.10_pharmacie.trois_quarts.01","label":"Pharmacie · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.10_pharmacie.trois_quarts.01"},"baseSize":{"width":150,"height":190},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.11_supermarche.face.01","label":"Supermarché · Face","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.11_supermarche.face.01"},"baseSize":{"width":220,"height":166},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.11_supermarche.profil.01","label":"Supermarché · Côté","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.11_supermarche.profil.01"},"baseSize":{"width":145,"height":220},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.building.city.11_supermarche.trois_quarts.01","label":"Supermarché · Trois quarts","kind":"building","library":{"categoryId":"buildings","folderId":"buildings/city/services","provenance":"native"},"visual":{"assetId":"object.building.city.11_supermarche.trois_quarts.01"},"baseSize":{"width":200,"height":220},"footprint":{"enabled":false},"doorAnchors":[]} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.abribus.01","label":"abribus","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.abribus.01"},"baseSize":{"width":108,"height":110},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.arbre_etroit.01","label":"arbre etroit","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.arbre_etroit.01"},"baseSize":{"width":91,"height":140},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.arbre_rose.01","label":"arbre rose","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.arbre_rose.01"},"baseSize":{"width":102,"height":145},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.arbre_vert.01","label":"arbre vert","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.arbre_vert.01"},"baseSize":{"width":120,"height":145},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.arceau_velo.01","label":"arceau velo","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.arceau_velo.01"},"baseSize":{"width":25,"height":35},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.arche_fleurie.01","label":"arche fleurie","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.arche_fleurie.01"},"baseSize":{"width":141,"height":150},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.banc.01","label":"banc","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.banc.01"},"baseSize":{"width":70,"height":51},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.barriere_metal.01","label":"barriere metal","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.barriere_metal.01"},"baseSize":{"width":95,"height":50},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.barriere_mobile.01","label":"barriere mobile","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.barriere_mobile.01"},"baseSize":{"width":85,"height":55},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.boite_lettres.01","label":"boite lettres","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.boite_lettres.01"},"baseSize":{"width":33,"height":48},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.borne.01","label":"borne","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.borne.01"},"baseSize":{"width":16,"height":32},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.borne_incendie.01","label":"borne incendie","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.borne_incendie.01"},"baseSize":{"width":28,"height":42},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.buisson_blanc.01","label":"buisson blanc","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.buisson_blanc.01"},"baseSize":{"width":65,"height":47},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.buisson_blanc_02.01","label":"buisson blanc 02","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.buisson_blanc_02.01"},"baseSize":{"width":65,"height":44},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.feu_tricolore.01","label":"feu tricolore","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.feu_tricolore.01"},"baseSize":{"width":46,"height":135},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.fontaine.01","label":"fontaine","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.fontaine.01"},"baseSize":{"width":135,"height":123},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.grille_pierre.01","label":"grille pierre","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.grille_pierre.01"},"baseSize":{"width":115,"height":60},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.haie.01","label":"haie","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.haie.01"},"baseSize":{"width":105,"height":49},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.jardiniere_fleurs.01","label":"jardiniere fleurs","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.jardiniere_fleurs.01"},"baseSize":{"width":75,"height":50},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.jardiniere_multicolore.01","label":"jardiniere multicolore","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.jardiniere_multicolore.01"},"baseSize":{"width":90,"height":47},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.jardiniere_ronde.01","label":"jardiniere ronde","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.jardiniere_ronde.01"},"baseSize":{"width":65,"height":53},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.jardiniere_rose.01","label":"jardiniere rose","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.jardiniere_rose.01"},"baseSize":{"width":65,"height":55},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.jardiniere_verte.01","label":"jardiniere verte","kind":"decor","library":{"categoryId":"vegetation","folderId":"vegetation/city","provenance":"native"},"visual":{"assetId":"object.decor.city.jardiniere_verte.01"},"baseSize":{"width":75,"height":47},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.lampadaire_courbe.01","label":"lampadaire courbe","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.lampadaire_courbe.01"},"baseSize":{"width":69,"height":135},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.lampadaire_cyan.01","label":"lampadaire cyan","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.lampadaire_cyan.01"},"baseSize":{"width":59,"height":135},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.lampadaire_droit.01","label":"lampadaire droit","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.lampadaire_droit.01"},"baseSize":{"width":51,"height":135},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.lampadaire_rond.01","label":"lampadaire rond","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.lampadaire_rond.01"},"baseSize":{"width":56,"height":135},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.panneau_direction.01","label":"panneau direction","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.panneau_direction.01"},"baseSize":{"width":67,"height":110},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.poubelle_bleue.01","label":"poubelle bleue","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.poubelle_bleue.01"},"baseSize":{"width":36,"height":48},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.poubelle_grise.01","label":"poubelle grise","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.poubelle_grise.01"},"baseSize":{"width":34,"height":48},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.poubelle_verte.01","label":"poubelle verte","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.poubelle_verte.01"},"baseSize":{"width":36,"height":48},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.statue.01","label":"statue","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/street","provenance":"native"},"visual":{"assetId":"object.decor.city.statue.01"},"baseSize":{"width":83,"height":120},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_droite_horizontale.01","label":"bordure droite horizontale","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_droite_horizontale.01"},"baseSize":{"width":110,"height":29},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_droite_verticale.01","label":"bordure droite verticale","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_droite_verticale.01"},"baseSize":{"width":34,"height":110},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_angle_droit.01","label":"bordure angle droit","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_angle_droit.01"},"baseSize":{"width":90,"height":86},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_angle_arrondi.01","label":"bordure angle arrondi","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_angle_arrondi.01"},"baseSize":{"width":90,"height":89},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_jonction_t.01","label":"bordure jonction t","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_jonction_t.01"},"baseSize":{"width":110,"height":71},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.bordure_extremite.01","label":"bordure extremite","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.bordure_extremite.01"},"baseSize":{"width":55,"height":31},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, ...{"id":"objectdef.decor.city.trottoir_angle_lumineux.01","label":"trottoir angle lumineux","kind":"decor","library":{"categoryId":"decor","folderId":"decor/city/curbs","provenance":"native"},"visual":{"assetId":"object.decor.city.trottoir_angle_lumineux.01"},"baseSize":{"width":123,"height":125},"footprint":{"enabled":false}} },
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.farm_grassy_front.01", "label": "Clôture de ferme · face herbe", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.farm_grassy_front.01"}, "baseSize": {"width": 150, "height": 47}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.farm_front.01", "label": "Clôture de ferme · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.farm_front.01"}, "baseSize": {"width": 150, "height": 47}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.farm_oblique.01", "label": "Clôture de ferme · diagonale", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.farm_oblique.01"}, "baseSize": {"width": 150, "height": 82}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.farm_vertical.01", "label": "Clôture de ferme · axe nord-sud", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.farm_vertical.01"}, "baseSize": {"width": 30, "height": 150}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ornate_front.01", "label": "Barrière ornée · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ornate_front.01"}, "baseSize": {"width": 125, "height": 78}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ornate_oblique_left.01", "label": "Barrière ornée · trois-quarts gauche", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ornate_oblique_left.01"}, "baseSize": {"width": 125, "height": 111}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ornate_oblique_right.01", "label": "Barrière ornée · trois-quarts droite", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ornate_oblique_right.01"}, "baseSize": {"width": 103, "height": 125}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.rustic_gate.01", "label": "Portillon rustique", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.rustic_gate.01"}, "baseSize": {"width": 115, "height": 75}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.farm_rail_top.01", "label": "Clôture de ferme · dessus", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/fences", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.farm_rail_top.01"}, "baseSize": {"width": 150, "height": 20}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.82, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.crate_moss.01", "label": "Caisse en bois · mousse", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.crate_moss.01"}, "baseSize": {"width": 55, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.crate_open.01", "label": "Caisse ouverte", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.crate_open.01"}, "baseSize": {"width": 65, "height": 59}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.crate_reinforced.01", "label": "Caisse renforcée", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.crate_reinforced.01"}, "baseSize": {"width": 70, "height": 64}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.barrel_small.01", "label": "Petit tonneau", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.barrel_small.01"}, "baseSize": {"width": 49, "height": 60}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.barrel_wood.01", "label": "Tonneau en bois", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.barrel_wood.01"}, "baseSize": {"width": 52, "height": 70}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.barrel_rope.01", "label": "Tonneau à poignée", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.barrel_rope.01"}, "baseSize": {"width": 51, "height": 70}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.crate_braced.01", "label": "Caisse à croisillons", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.crate_braced.01"}, "baseSize": {"width": 62, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.barrel_banded.01", "label": "Tonneau cerclé", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.barrel_banded.01"}, "baseSize": {"width": 52, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.barrel_cloth.01", "label": "Tonneau couvert", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.barrel_cloth.01"}, "baseSize": {"width": 57, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.chest_iron.01", "label": "Coffre ferré", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.chest_iron.01"}, "baseSize": {"width": 75, "height": 64}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.sack.01", "label": "Sac de toile", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.sack.01"}, "baseSize": {"width": 50, "height": 55}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.hay_bale.01", "label": "Botte de foin", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.hay_bale.01"}, "baseSize": {"width": 85, "height": 58}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.apple_basket.01", "label": "Panier de pommes", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/storage", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.apple_basket.01"}, "baseSize": {"width": 44, "height": 50}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.meadow_red.01", "label": "Massif naturel · fleurs rouges", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.meadow_red.01"}, "baseSize": {"width": 130, "height": 74}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.meadow_purple.01", "label": "Massif naturel · fleurs violettes", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.meadow_purple.01"}, "baseSize": {"width": 130, "height": 74}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.meadow_mixed.01", "label": "Massif naturel · fleurs variées", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.meadow_mixed.01"}, "baseSize": {"width": 130, "height": 76}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.meadow_orange.01", "label": "Massif naturel · fleurs orangées", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.meadow_orange.01"}, "baseSize": {"width": 130, "height": 82}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bush_green.01", "label": "Buisson vert", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bush_green.01"}, "baseSize": {"width": 75, "height": 65}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bush_pink.01", "label": "Buisson discret fleuri", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bush_pink.01"}, "baseSize": {"width": 75, "height": 58}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bush_blossom.01", "label": "Buisson fleuri rose", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bush_blossom.01"}, "baseSize": {"width": 85, "height": 80}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bush_multicolor.01", "label": "Buisson multicolore", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/bushes", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bush_multicolor.01"}, "baseSize": {"width": 85, "height": 77}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ground_leaves.01", "label": "Feuillage bas", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ground_leaves.01"}, "baseSize": {"width": 75, "height": 34}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.purple_spikes.01", "label": "Touffe violette", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.purple_spikes.01"}, "baseSize": {"width": 54, "height": 65}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.grass_bloom.01", "label": "Graminée fleurie", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.grass_bloom.01"}, "baseSize": {"width": 60, "height": 59}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ground_wildflowers.01", "label": "Parterre sauvage bas", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ground_wildflowers.01"}, "baseSize": {"width": 80, "height": 34}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.ground_pastel.01", "label": "Parterre pastel", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.ground_pastel.01"}, "baseSize": {"width": 80, "height": 47}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.grass_tuft.01", "label": "Touffe d’herbe", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.grass_tuft.01"}, "baseSize": {"width": 65, "height": 37}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.daisy_bush.01", "label": "Touffe de marguerites", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.daisy_bush.01"}, "baseSize": {"width": 70, "height": 52}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.grass_tall.01", "label": "Herbes hautes décoratives", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.grass_tall.01"}, "baseSize": {"width": 52, "height": 65}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_mixed.01", "label": "Fleurs champêtres mélangées", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_mixed.01"}, "baseSize": {"width": 50, "height": 36}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_blue.01", "label": "Bleuets", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_blue.01"}, "baseSize": {"width": 50, "height": 37}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_poppy.01", "label": "Coquelicots", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_poppy.01"}, "baseSize": {"width": 42, "height": 50}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_cosmos.01", "label": "Cosmos roses", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_cosmos.01"}, "baseSize": {"width": 48, "height": 50}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_lily.01", "label": "Lys orange", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_lily.01"}, "baseSize": {"width": 42, "height": 50}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_yellow.01", "label": "Fleurs dorées", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_yellow.01"}, "baseSize": {"width": 50, "height": 42}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_lavender.01", "label": "Lavande", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_lavender.01"}, "baseSize": {"width": 43, "height": 50}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_daisy.01", "label": "Marguerites", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_daisy.01"}, "baseSize": {"width": 50, "height": 37}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_bluebell.01", "label": "Campanules bleues", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_bluebell.01"}, "baseSize": {"width": 51, "height": 55}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_white_cluster.01", "label": "Petites fleurs blanches", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_white_cluster.01"}, "baseSize": {"width": 54, "height": 55}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_lily_valley.01", "label": "Muguet", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_lily_valley.01"}, "baseSize": {"width": 55, "height": 55}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_clover.01", "label": "Trèfle rose", "kind": "decor", "library": {"categoryId": "vegetation", "folderId": "vegetation/flowers-grass", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_clover.01"}, "baseSize": {"width": 55, "height": 55}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.wardrobe_fantasy.01", "label": "Armoire fantasy", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.wardrobe_fantasy.01"}, "baseSize": {"width": 81, "height": 125}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bookcase_fantasy.01", "label": "Bibliothèque fantasy", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bookcase_fantasy.01"}, "baseSize": {"width": 85, "height": 125}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.dresser_fantasy.01", "label": "Commode fantasy", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.dresser_fantasy.01"}, "baseSize": {"width": 84, "height": 100}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bed_fantasy.01", "label": "Lit d’auberge", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bed_fantasy.01"}, "baseSize": {"width": 124, "height": 125}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.nightstand_fantasy.01", "label": "Table de chevet", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.nightstand_fantasy.01"}, "baseSize": {"width": 55, "height": 75}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.round_table_fantasy.01", "label": "Table ronde fantasy", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/furniture", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.round_table_fantasy.01"}, "baseSize": {"width": 78, "height": 85}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pastry_case_front.01", "label": "Vitrine pâtisserie · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pastry_case_front.01"}, "baseSize": {"width": 150, "height": 107}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bread_rack_front.01", "label": "Présentoir pain · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bread_rack_front.01"}, "baseSize": {"width": 150, "height": 149}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pastry_case_oblique.01", "label": "Vitrine pâtisserie · oblique", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pastry_case_oblique.01"}, "baseSize": {"width": 150, "height": 127}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bread_rack_oblique.01", "label": "Présentoir pain · oblique", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bread_rack_oblique.01"}, "baseSize": {"width": 131, "height": 140}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.fridge_double.01", "label": "Réfrigérateur vitré", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.fridge_double.01"}, "baseSize": {"width": 96, "height": 135}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.checkout.01", "label": "Comptoir de caisse", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.checkout.01"}, "baseSize": {"width": 150, "height": 122}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_shelf_jars.01", "label": "Rayon · bocaux", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_shelf_jars.01"}, "baseSize": {"width": 75, "height": 110}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_shelf_boxes.01", "label": "Rayon · boîtes", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_shelf_boxes.01"}, "baseSize": {"width": 75, "height": 110}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pastry_stand.01", "label": "Présentoir à étages", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pastry_stand.01"}, "baseSize": {"width": 46, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.bread_basket.01", "label": "Panier de baguettes", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.bread_basket.01"}, "baseSize": {"width": 38, "height": 50}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_plant.01", "label": "Plante en pot", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_plant.01"}, "baseSize": {"width": 48, "height": 65}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.flower_vase.01", "label": "Vase fleuri", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.flower_vase.01"}, "baseSize": {"width": 32, "height": 55}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_wall_shelf.01", "label": "Étagère murale végétale", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_wall_shelf.01"}, "baseSize": {"width": 70, "height": 70}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_sign.01", "label": "Ardoise de boutique", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_sign.01"}, "baseSize": {"width": 58, "height": 70}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_window.01", "label": "Fenêtre contemporaine", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_window.01"}, "baseSize": {"width": 100, "height": 72}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.hanging_plant.01", "label": "Plante suspendue", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.hanging_plant.01"}, "baseSize": {"width": 40, "height": 65}, "footprint": {"enabled": false}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.shop_island.01", "label": "Présentoir fruits et produits", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/shops", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.shop_island.01"}, "baseSize": {"width": 130, "height": 108}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.clinic_reception.01", "label": "Accueil médical · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.clinic_reception.01"}, "baseSize": {"width": 160, "height": 91}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pharmacy_cabinet.01", "label": "Grande armoire pharmacie", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pharmacy_cabinet.01"}, "baseSize": {"width": 170, "height": 128}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.clinic_chair.01", "label": "Chaise médicale seule", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.clinic_chair.01"}, "baseSize": {"width": 57, "height": 70}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pharmacy_counter_oblique.01", "label": "Comptoir pharmacie · oblique", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pharmacy_counter_oblique.01"}, "baseSize": {"width": 150, "height": 83}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pharmacy_counter_front.01", "label": "Comptoir pharmacie · face", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pharmacy_counter_front.01"}, "baseSize": {"width": 150, "height": 67}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pharmacy_shelf.01", "label": "Rayon pharmacie", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pharmacy_shelf.01"}, "baseSize": {"width": 102, "height": 135}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.pharmacy_glass.01", "label": "Armoire médicale vitrée", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.pharmacy_glass.01"}, "baseSize": {"width": 81, "height": 135}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.clinic_plant.01", "label": "Plante de salle d’attente", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.clinic_plant.01"}, "baseSize": {"width": 52, "height": 75}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.sanitizer_station.01", "label": "Borne de désinfection", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.sanitizer_station.01"}, "baseSize": {"width": 42, "height": 90}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.waiting_bench.01", "label": "Banquette de salle d’attente", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.waiting_bench.01"}, "baseSize": {"width": 105, "height": 73}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.privacy_screen.01", "label": "Paravent médical", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.privacy_screen.01"}, "baseSize": {"width": 125, "height": 130}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  { schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION, "id": "objectdef.decor.genesis.health_terminal.01", "label": "Borne médicale", "kind": "decor", "library": {"categoryId": "decor", "folderId": "decor/health", "provenance": "native"}, "visual": {"assetId": "object.decor.genesis.health_terminal.01"}, "baseSize": {"width": 55, "height": 95}, "collision": {"role": "obstacle", "shape": "box", "widthRatio": 0.74, "heightRatio": 0.22, "offsetX": 0, "offsetY": 0.32}},
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.windmill.01',
    label: '2,5D · Moulin animé · 12 frames',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/utility/wind', provenance: 'native' },
    visual: {
      assetId: 'object.animation.windmill.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.animation.windmill.front.01' },
        { id: 'three_quarters_left', label: 'Trois-quarts gauche', assetId: 'object.animation.windmill.three_quarters_left.01' },
        { id: 'three_quarters_right', label: 'Trois-quarts droite', assetId: 'object.animation.windmill.three_quarters_right.01' }
      ]
    },
    baseSize: { width: 300, height: 320 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.wind_turbine.01',
    label: '2,5D · Éolienne animée · 12 frames',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/utility/wind', provenance: 'native' },
    visual: {
      assetId: 'object.animation.wind_turbine.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.animation.wind_turbine.front.01' },
        { id: 'three_quarters_left', label: 'Trois-quarts gauche', assetId: 'object.animation.wind_turbine.three_quarters_left.01' },
        { id: 'three_quarters_right', label: 'Trois-quarts droite', assetId: 'object.animation.wind_turbine.three_quarters_right.01' }
      ]
    },
    baseSize: { width: 280, height: 340 },
    // Visual only: do not synthesize a portal or obstacle shape from alpha sprites.
    footprint: { enabled: false },
    doorAnchors: []
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.nature.01',
    label: 'Arène élémentaire · Sanctuaire de l’Arbre-Monde',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.nature.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.feu.01',
    label: 'Arène élémentaire · Forge magmatique',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.feu.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.eau.01',
    label: 'Arène élémentaire · Palais des marées',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.eau.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.air.01',
    label: 'Arène élémentaire · Citadelle suspendue',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.air.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.terre.01',
    label: 'Arène élémentaire · Bastion des falaises',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.terre.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.foudre.01',
    label: 'Arène élémentaire · Tour des orages',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.foudre.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.glace.01',
    label: 'Arène élémentaire · Crypte du givre',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.glace.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.lumiere.01',
    label: 'Arène élémentaire · Sanctuaire du zénith',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.lumiere.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.tenebres.01',
    label: 'Arène élémentaire · Forteresse de l’éclipse',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.tenebres.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.arena.element.arcane.01',
    label: 'Arène élémentaire · Observatoire arcanique',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/arenas/elemental', provenance: 'native' },
    visual: { assetId: 'object.building.arena.element.arcane.01' },
    baseSize: { width: 370, height: 360 },
    // Authorable entrance: no portal is created until the editor explicitly links an interior.
    // Initial front anchor can be refined with the existing canonical door waypoint.
    footprint: { enabled: false },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.broadleaf_oak_01',
    label: 'Chêne enneigé large · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.broadleaf_oak_01' },
    baseSize: { width: 240, height: 230 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.3, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.broadleaf_round_02',
    label: 'Feuillu enneigé rond · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.broadleaf_round_02' },
    baseSize: { width: 220, height: 210 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.27, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.fir_tiered_01',
    label: 'Sapin enneigé à étages · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.fir_tiered_01' },
    baseSize: { width: 175, height: 245 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.25, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.fir_wide_02',
    label: 'Sapin enneigé large · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.fir_wide_02' },
    baseSize: { width: 205, height: 225 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.26, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.oak_bare_01',
    label: 'Chêne dénudé givré · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.oak_bare_01' },
    baseSize: { width: 215, height: 245 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.27, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.birch_multi_01',
    label: 'Bouleaux enneigés multiples · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.birch_multi_01' },
    baseSize: { width: 215, height: 230 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.26, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.broadleaf_cluster_01',
    label: 'Feuillu enneigé en bouquets · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.broadleaf_cluster_01' },
    baseSize: { width: 245, height: 225 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.29, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.bonsai_01',
    label: 'Pin enneigé tortueux · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.bonsai_01' },
    baseSize: { width: 225, height: 205 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.28, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.fir_tall_03',
    label: 'Sapin enneigé élancé · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.fir_tall_03' },
    baseSize: { width: 165, height: 260 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.25, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.thicket_01',
    label: 'Bosquet enneigé · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.thicket_01' },
    baseSize: { width: 215, height: 195 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.32, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.spruce_dense_01',
    label: 'Épicéa enneigé dense · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.spruce_dense_01' },
    baseSize: { width: 205, height: 245 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.27, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.spruce_slender_01',
    label: 'Épicéa enneigé fin · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.spruce_slender_01' },
    baseSize: { width: 175, height: 265 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.25, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.ancient_oak_01',
    label: 'Chêne ancien enneigé · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.ancient_oak_01' },
    baseSize: { width: 270, height: 255 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.32, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.birch_bare_01',
    label: 'Bouleau givré sans feuilles · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.birch_bare_01' },
    baseSize: { width: 185, height: 255 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.25, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.pine_windswept_01',
    label: 'Pin de montagne sous la neige · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.pine_windswept_01' },
    baseSize: { width: 240, height: 225 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.3, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.broadleaf_massive_01',
    label: 'Grand feuillu enneigé · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.broadleaf_massive_01' },
    baseSize: { width: 265, height: 240 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.32, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.cedar_layered_01',
    label: 'Cèdre enneigé en terrasses · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.cedar_layered_01' },
    baseSize: { width: 255, height: 230 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.3, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.sapling_01',
    label: 'Jeune sapin enneigé · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.sapling_01' },
    baseSize: { width: 145, height: 185 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.24, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.willow_frosted_01',
    label: 'Saule pleureur givré · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.willow_frosted_01' },
    baseSize: { width: 245, height: 245 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.29, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.snow.ancient_twisted_01',
    label: 'Arbre ancien noueux givré · 2,5D',
    kind: 'tree',
    visual: { assetId: 'object.tree.snow.ancient_twisted_01' },
    baseSize: { width: 275, height: 245 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.33, heightRatio: 0.22, offsetX: 0, offsetY: 0.29 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.waterfall.front_wide.01',
    label: '2,5D · Cascade animée · Large de face',
    kind: 'decor',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    visual: {
      assetId: 'object.waterfall.front_wide.forest_stream.flow.01',
      defaultVariantId: 'forest_stream',
      variants: [
        { id: 'forest_stream', label: 'Ruisseau', assetId: 'object.waterfall.front_wide.forest_stream.flow.01' },
        { id: 'clear_blue', label: 'Bleu clair', assetId: 'object.waterfall.front_wide.clear_blue.flow.01' },
        { id: 'turquoise', label: 'Turquoise', assetId: 'object.waterfall.front_wide.turquoise.flow.01' },
        { id: 'canyon_turquoise', label: 'Canyon', assetId: 'object.waterfall.front_wide.canyon_turquoise.flow.01' },
        { id: 'swamp', label: 'Marais', assetId: 'object.waterfall.front_wide.swamp.flow.01' }
      ]
    },
    baseSize: { width: 260, height: 350 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.waterfall.side_narrow.01',
    label: '2,5D · Cascade animée · Étroite de côté',
    kind: 'decor',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    visual: {
      assetId: 'object.waterfall.side_narrow.forest_stream.flow.01',
      defaultVariantId: 'forest_stream',
      variants: [
        { id: 'forest_stream', label: 'Ruisseau', assetId: 'object.waterfall.side_narrow.forest_stream.flow.01' },
        { id: 'clear_blue', label: 'Bleu clair', assetId: 'object.waterfall.side_narrow.clear_blue.flow.01' },
        { id: 'turquoise', label: 'Turquoise', assetId: 'object.waterfall.side_narrow.turquoise.flow.01' },
        { id: 'canyon_turquoise', label: 'Canyon', assetId: 'object.waterfall.side_narrow.canyon_turquoise.flow.01' },
        { id: 'swamp', label: 'Marais', assetId: 'object.waterfall.side_narrow.swamp.flow.01' }
      ]
    },
    baseSize: { width: 170, height: 355 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.waterfall.three_quarter.01',
    label: '2,5D · Cascade animée · Trois-quarts',
    kind: 'decor',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    visual: {
      assetId: 'object.waterfall.three_quarter.forest_stream.flow.01',
      defaultVariantId: 'forest_stream',
      variants: [
        { id: 'forest_stream', label: 'Ruisseau', assetId: 'object.waterfall.three_quarter.forest_stream.flow.01' },
        { id: 'clear_blue', label: 'Bleu clair', assetId: 'object.waterfall.three_quarter.clear_blue.flow.01' },
        { id: 'turquoise', label: 'Turquoise', assetId: 'object.waterfall.three_quarter.turquoise.flow.01' },
        { id: 'canyon_turquoise', label: 'Canyon', assetId: 'object.waterfall.three_quarter.canyon_turquoise.flow.01' },
        { id: 'swamp', label: 'Marais', assetId: 'object.waterfall.three_quarter.swamp.flow.01' }
      ]
    },
    baseSize: { width: 280, height: 340 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.waterfall.tiered.01',
    label: '2,5D · Cascade animée · Paliers',
    kind: 'decor',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    visual: {
      assetId: 'object.waterfall.tiered.forest_stream.flow.01',
      defaultVariantId: 'forest_stream',
      variants: [
        { id: 'forest_stream', label: 'Ruisseau', assetId: 'object.waterfall.tiered.forest_stream.flow.01' },
        { id: 'clear_blue', label: 'Bleu clair', assetId: 'object.waterfall.tiered.clear_blue.flow.01' },
        { id: 'turquoise', label: 'Turquoise', assetId: 'object.waterfall.tiered.turquoise.flow.01' },
        { id: 'canyon_turquoise', label: 'Canyon', assetId: 'object.waterfall.tiered.canyon_turquoise.flow.01' },
        { id: 'swamp', label: 'Marais', assetId: 'object.waterfall.tiered.swamp.flow.01' }
      ]
    },
    baseSize: { width: 310, height: 340 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.wood_rustic_2p5d.01',
    label: 'Pont en bois rustique 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.wood_rustic_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.wood_rustic_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.wood_rustic_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.wood_rustic_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.wood_rustic_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.stone_arch_2p5d.01',
    label: 'Pont en pierre voûté 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.stone_arch_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.stone_arch_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.stone_arch_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.stone_arch_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.stone_arch_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.old_wood_2p5d.01',
    label: 'Vieux pont en bois 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.old_wood_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.old_wood_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.old_wood_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.old_wood_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.old_wood_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.elegant_2p5d.01',
    label: 'Pont élégant 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.elegant_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.elegant_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.elegant_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.elegant_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.elegant_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.castle_2p5d.01',
    label: 'Pont de château 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.castle_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.castle_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.castle_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.castle_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.castle_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.cobblestone_2p5d.01',
    label: 'Pont pavé 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.cobblestone_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.cobblestone_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.cobblestone_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.cobblestone_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.cobblestone_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.earth_crossing_2p5d.01',
    label: 'Passage de terre 2,5D',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.earth_crossing_2p5d.horizontal.01',
      defaultVariantId: 'horizontal',
      variants: [
        { id: 'horizontal', label: 'Horizontal', assetId: 'object.bridge.earth_crossing_2p5d.horizontal.01' },
        { id: 'vertical', label: 'Vertical', assetId: 'object.bridge.earth_crossing_2p5d.vertical.01' },
        { id: 'diagonal_left', label: 'Diagonale gauche', assetId: 'object.bridge.earth_crossing_2p5d.diagonal_left.01' },
        { id: 'diagonal_right', label: 'Diagonale droite', assetId: 'object.bridge.earth_crossing_2p5d.diagonal_right.01' }
      ]
    },
    baseSize: { length: 170, width: 96 },
    traversal: { enabled: true, lengthRatio: 0.92, widthRatio: 0.35, edgeAssistRatio: 0.15, traversalRuleId: 'terrain.bridge',
      viewAxesDeg: { horizontal: 0, vertical: 90, diagonal_left: -45, diagonal_right: 45 } }
  },

  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.wood.rustic_bank.01',
    label: 'Pont bois rustique',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.wood.rustic_bank.01'
    },
    baseSize: {
      length: 170,
      width: 96
    },
    traversal: {
      enabled: true,
      lengthRatio: 0.92,
      widthRatio: 0.82,
      edgeAssistRatio: 0.15,
      traversalRuleId: 'terrain.bridge'
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.stone.medieval_bank.01',
    label: 'Pont pierre médiéval',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.stone.medieval_bank.01'
    },
    baseSize: {
      length: 170,
      width: 96
    },
    traversal: {
      enabled: true,
      lengthRatio: 0.92,
      widthRatio: 0.82,
      edgeAssistRatio: 0.15,
      traversalRuleId: 'terrain.bridge'
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.wood.rope_bank.01',
    label: 'Pont suspendu bois',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.wood.rope_bank.01'
    },
    baseSize: {
      length: 170,
      width: 96
    },
    traversal: {
      enabled: true,
      lengthRatio: 0.92,
      widthRatio: 0.82,
      edgeAssistRatio: 0.15,
      traversalRuleId: 'terrain.bridge'
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.bridge.stone.moss_bank.01',
    label: 'Pont pierre moussu',
    kind: 'bridge',
    visual: {
      assetId: 'object.bridge.stone.moss_bank.01'
    },
    baseSize: {
      length: 170,
      width: 96
    },
    traversal: {
      enabled: true,
      lengthRatio: 0.92,
      widthRatio: 0.82,
      edgeAssistRatio: 0.15,
      traversalRuleId: 'terrain.bridge'
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.fantasy_wood_stone.01',
    label: 'Maison bois et pierre',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.fantasy_wood_stone.01'
    },
    baseSize: {
      width: 300,
      height: 300
    },
    footprint: {
      enabled: true,
      widthRatio: 0.78,
      heightRatio: 0.62,
      offsetX: 0,
      offsetY: -0.08
    },
    doorAnchors: [
      {
        id: 'main-door',
        x: 0,
        y: 0.38
      }
    ]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.blue_cottage.01',
    label: 'Chaumière au toit bleu',
    kind: 'building',
    visual: {
      assetId:
        'object.building.house.blue_cottage.01',
      defaultVariantId: 'front',
      variants: [
        {
          id: 'front',
          label: 'Avant',
          assetId:
            'object.building.house.blue_cottage.01'
        },
        {
          id: 'side',
          label: 'Côté',
          assetId:
            'object.building.house.blue_cottage.side.01'
        },
        {
          id: 'back',
          label: 'Arrière',
          assetId:
            'object.building.house.blue_cottage.back.01'
        }
      ]
    },
    baseSize: { width: 260, height: 240 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.red_tile.01',
    label: 'Maison au toit rouge',
    kind: 'building',
    visual: {
      assetId:
        'object.building.house.red_tile.01',
      defaultVariantId: 'front',
      variants: [
        {
          id: 'front',
          label: 'Avant',
          assetId:
            'object.building.house.red_tile.01'
        },
        {
          id: 'side',
          label: 'Côté',
          assetId:
            'object.building.house.red_tile.side.01'
        },
        {
          id: 'back',
          label: 'Arrière',
          assetId:
            'object.building.house.red_tile.back.01'
        }
      ]
    },
    baseSize: { width: 330, height: 280 },
    footprint: { enabled: true, widthRatio: 0.78, heightRatio: 0.7, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.inn.golden_thatch.01',
    label: 'Grande auberge au toit doré',
    kind: 'building',
    visual: {
      assetId:
        'object.building.inn.golden_thatch.01',
      defaultVariantId: 'front',
      variants: [
        {
          id: 'front',
          label: 'Avant',
          assetId:
            'object.building.inn.golden_thatch.01'
        },
        {
          id: 'side',
          label: 'Côté',
          assetId:
            'object.building.inn.golden_thatch.side.01'
        },
        {
          id: 'back',
          label: 'Arrière',
          assetId:
            'object.building.inn.golden_thatch.back.01'
        }
      ]
    },
    baseSize: { width: 440, height: 330 },
    footprint: { enabled: true, widthRatio: 0.82, heightRatio: 0.72, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.blue_cottage_2p5d.01',
    label: 'Maison 2,5D · Toit bleu',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.blue_cottage_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Avant 2,5D', assetId: 'object.building.house.blue_cottage_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.house.blue_cottage_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.house.blue_cottage_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.house.blue_cottage_2p5d.back.01' }
      ]
    },
    baseSize: { width: 260, height: 240 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.red_tile_2p5d.01',
    label: 'Maison 2,5D · Toit rouge',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.red_tile_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Avant 2,5D', assetId: 'object.building.house.red_tile_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.house.red_tile_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.house.red_tile_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.house.red_tile_2p5d.back.01' }
      ]
    },
    baseSize: { width: 280, height: 250 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.green_moss_2p5d.01',
    label: 'Maison 2,5D · Toit vert',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.green_moss_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Avant 2,5D', assetId: 'object.building.house.green_moss_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.house.green_moss_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.house.green_moss_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.house.green_moss_2p5d.back.01' }
      ]
    },
    baseSize: { width: 270, height: 245 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.inn.golden_thatch_2p5d.01',
    label: 'Auberge 2,5D · Chaume doré',
    kind: 'building',
    visual: {
      assetId: 'object.building.inn.golden_thatch_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Avant 2,5D', assetId: 'object.building.inn.golden_thatch_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.inn.golden_thatch_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.inn.golden_thatch_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.inn.golden_thatch_2p5d.back.01' }
      ]
    },
    baseSize: { width: 440, height: 330 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.purple_ivy_2p5d.01',
    label: 'Maison 2,5D · Toit violet',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.purple_ivy_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Avant 2,5D', assetId: 'object.building.house.purple_ivy_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.house.purple_ivy_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.house.purple_ivy_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.house.purple_ivy_2p5d.back.01' }
      ]
    },
    baseSize: { width: 275, height: 245 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.terracotta_2p5d.01',
    label: 'Maison 2,5D · Terre cuite',
    kind: 'building',
    visual: {
      assetId: 'object.building.house.terracotta_2p5d.oblique.01',
      defaultVariantId: 'oblique',
      variants: [
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.building.house.terracotta_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.building.house.terracotta_2p5d.side.01' },
        { id: 'back', label: 'Arrière', assetId: 'object.building.house.terracotta_2p5d.back.01' }
      ]
    },
    baseSize: { width: 270, height: 240 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_alpine_timber_2p5d.01',
    label: 'Maison enneigée 2,5D · Chalet alpin bois-pierre',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_alpine_timber_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_alpine_timber_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_alpine_timber_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_alpine_timber_2p5d.back.01' }
      ]
    },
    baseSize: { width: 290, height: 270 },
    footprint: { enabled: true, widthRatio: 0.78, heightRatio: 0.67, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_stone_cottage_2p5d.01',
    label: 'Maison enneigée 2,5D · Petite maison de pierre',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_stone_cottage_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_stone_cottage_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_stone_cottage_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_stone_cottage_2p5d.back.01' }
      ]
    },
    baseSize: { width: 255, height: 245 },
    footprint: { enabled: true, widthRatio: 0.76, heightRatio: 0.69, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_banner_lodge_2p5d.01',
    label: 'Maison enneigée 2,5D · Chalet des bannières',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_banner_lodge_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_banner_lodge_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_banner_lodge_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_banner_lodge_2p5d.back.01' }
      ]
    },
    baseSize: { width: 295, height: 260 },
    footprint: { enabled: true, widthRatio: 0.78, heightRatio: 0.67, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_round_earth_2p5d.01',
    label: 'Maison enneigée 2,5D · Maison ronde des bois',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_round_earth_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_round_earth_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_round_earth_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_round_earth_2p5d.back.01' }
      ]
    },
    baseSize: { width: 250, height: 235 },
    footprint: { enabled: true, widthRatio: 0.74, heightRatio: 0.66, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_ice_crystal_2p5d.01',
    label: 'Maison enneigée 2,5D · Pavillon aux cristaux de glace',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_ice_crystal_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_ice_crystal_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_ice_crystal_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_ice_crystal_2p5d.back.01' }
      ]
    },
    baseSize: { width: 310, height: 280 },
    footprint: { enabled: true, widthRatio: 0.8, heightRatio: 0.67, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_mushroom_round_2p5d.01',
    label: 'Maison enneigée 2,5D · Maison au toit bombé',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_mushroom_round_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_mushroom_round_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_mushroom_round_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_mushroom_round_2p5d.back.01' }
      ]
    },
    baseSize: { width: 270, height: 245 },
    footprint: { enabled: true, widthRatio: 0.8, heightRatio: 0.66, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_east_pagoda_2p5d.01',
    label: 'Maison enneigée 2,5D · Maison aux avant-toits courbes',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_east_pagoda_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_east_pagoda_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_east_pagoda_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_east_pagoda_2p5d.back.01' }
      ]
    },
    baseSize: { width: 315, height: 255 },
    footprint: { enabled: true, widthRatio: 0.82, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_watchtower_2p5d.01',
    label: 'Maison enneigée 2,5D · Maison à tour de guet',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_watchtower_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_watchtower_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_watchtower_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_watchtower_2p5d.back.01' }
      ]
    },
    baseSize: { width: 310, height: 335 },
    footprint: { enabled: true, widthRatio: 0.78, heightRatio: 0.69, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_nordic_tent_2p5d.01',
    label: 'Maison enneigée 2,5D · Habitation nordique en toile',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_nordic_tent_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_nordic_tent_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_nordic_tent_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_nordic_tent_2p5d.back.01' }
      ]
    },
    baseSize: { width: 280, height: 240 },
    footprint: { enabled: true, widthRatio: 0.78, heightRatio: 0.66, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.building.house.snow_elven_crystal_2p5d.01',
    label: 'Maison enneigée 2,5D · Maison féérique aux cristaux',
    kind: 'building',
    library: { categoryId: 'buildings', folderId: 'buildings/houses/snow', provenance: 'native' },
    visual: {
      assetId: 'object.building.house.snow_elven_crystal_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face · trois-quarts', assetId: 'object.building.house.snow_elven_crystal_2p5d.front.01' },
        { id: 'side', label: 'Côté · trois-quarts', assetId: 'object.building.house.snow_elven_crystal_2p5d.side.01' },
        { id: 'back', label: 'Dos · trois-quarts', assetId: 'object.building.house.snow_elven_crystal_2p5d.back.01' }
      ]
    },
    baseSize: { width: 330, height: 275 },
    footprint: { enabled: true, widthRatio: 0.81, heightRatio: 0.68, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.forest.pine_dense.01', label: 'Pin dense 2,5D', kind: 'tree',
    visual: { assetId: 'object.tree.forest.pine_dense.01' },
    baseSize: { width: 180, height: 230 },
    collision: {role:'obstacle',shape:'box',widthRatio:0.28,heightRatio:0.22,offsetX:0,offsetY:0.3}
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.forest.spruce_tall.01', label: 'Sapin élancé 2,5D', kind: 'tree',
    visual: { assetId: 'object.tree.forest.spruce_tall.01' },
    baseSize: { width: 170, height: 250 },
    collision: {role:'obstacle',shape:'box',widthRatio:0.28,heightRatio:0.22,offsetX:0,offsetY:0.3}
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.forest.broadleaf.01', label: 'Chêne feuillu 2,5D', kind: 'tree',
    visual: { assetId: 'object.tree.forest.broadleaf.01' },
    baseSize: { width: 220, height: 210 },
    collision: {role:'obstacle',shape:'box',widthRatio:0.3,heightRatio:0.24,offsetX:0,offsetY:0.28}
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.fantasy.blossom.01', label: 'Arbre fleuri rose 2,5D', kind: 'tree',
    visual: { assetId: 'object.tree.fantasy.blossom.01' },
    baseSize: { width: 240, height: 225 },
    collision: {role:'obstacle',shape:'box',widthRatio:0.32,heightRatio:0.24,offsetX:0,offsetY:0.28}
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.fantasy.ancient_twist.01', label: 'Vieil arbre noueux 2,5D', kind: 'tree',
    visual: { assetId: 'object.tree.fantasy.ancient_twist.01' },
    baseSize: { width: 240, height: 230 },
    collision: {role:'obstacle',shape:'box',widthRatio:0.32,heightRatio:0.24,offsetX:0,offsetY:0.28}
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.forest.oak.01',
    label: 'Chêne forestier',
    kind: 'tree',
    visual: { assetId: 'object.tree.forest.oak.01' },
    baseSize: { width: 190, height: 190 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.3,
      heightRatio: 0.24,
      offsetX: 0,
      offsetY: 0.28
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.forest.pine.01',
    label: 'Sapin forestier',
    kind: 'tree',
    visual: { assetId: 'object.tree.forest.pine.01' },
    baseSize: { width: 170, height: 210 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.28,
      heightRatio: 0.22,
      offsetX: 0,
      offsetY: 0.3
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.tree.fantasy.ancient_blossom.01',
    label: 'Arbre ancien fleuri',
    kind: 'tree',
    visual: { assetId: 'object.tree.fantasy.ancient_blossom.01' },
    baseSize: { width: 210, height: 200 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.32,
      heightRatio: 0.24,
      offsetX: 0,
      offsetY: 0.28
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.desert.layered_plateau.01',
    label: 'Roche désertique · Strates',
    kind: 'rock',
    visual: { assetId: 'object.rock.desert.layered_plateau.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.desert.tall_spire.01',
    label: 'Roche désertique · Monolithe',
    kind: 'rock',
    visual: { assetId: 'object.rock.desert.tall_spire.01' },
    baseSize: { width: 150, height: 225 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.62, heightRatio: 0.38, offsetX: 0, offsetY: 0.16
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.desert.cracked_cluster.01',
    label: 'Roche désertique · Fractures',
    kind: 'rock',
    visual: { assetId: 'object.rock.desert.cracked_cluster.01' },
    baseSize: { width: 185, height: 175 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.desert.rounded_sandstone.01',
    label: 'Roche désertique · Galet massif',
    kind: 'rock',
    visual: { assetId: 'object.rock.desert.rounded_sandstone.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.gray.round_boulder.01',
    label: 'Roche grise · Bloc arrondi',
    kind: 'rock',
    visual: { assetId: 'object.rock.gray.round_boulder.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.gray.tall_spire.01',
    label: 'Roche grise · Pic',
    kind: 'rock',
    visual: { assetId: 'object.rock.gray.tall_spire.01' },
    baseSize: { width: 150, height: 225 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.62, heightRatio: 0.38, offsetX: 0, offsetY: 0.16
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.gray.layered_slab.01',
    label: 'Roche grise · Dalles',
    kind: 'rock',
    visual: { assetId: 'object.rock.gray.layered_slab.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.gray.block_cluster.01',
    label: 'Roche grise · Blocs',
    kind: 'rock',
    visual: { assetId: 'object.rock.gray.block_cluster.01' },
    baseSize: { width: 185, height: 175 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.moss.wide_boulder.01',
    label: 'Roche moussue · Large',
    kind: 'rock',
    visual: { assetId: 'object.rock.moss.wide_boulder.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.moss.tall_monolith.01',
    label: 'Roche moussue · Monolithe',
    kind: 'rock',
    visual: { assetId: 'object.rock.moss.tall_monolith.01' },
    baseSize: { width: 150, height: 225 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.62, heightRatio: 0.38, offsetX: 0, offsetY: 0.16
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.moss.split_cluster.01',
    label: 'Roche moussue · Double',
    kind: 'rock',
    visual: { assetId: 'object.rock.moss.split_cluster.01' },
    baseSize: { width: 185, height: 175 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.moss.layered_stack.01',
    label: 'Roche moussue · Empilée',
    kind: 'rock',
    visual: { assetId: 'object.rock.moss.layered_stack.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.volcanic.dark_spire.01',
    label: 'Roche volcanique · Pic noir',
    kind: 'rock',
    visual: { assetId: 'object.rock.volcanic.dark_spire.01' },
    baseSize: { width: 150, height: 225 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.62, heightRatio: 0.38, offsetX: 0, offsetY: 0.16
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.volcanic.lava_plateau.01',
    label: 'Roche volcanique · Lave fissurée',
    kind: 'rock',
    visual: { assetId: 'object.rock.volcanic.lava_plateau.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.volcanic.stacked_blocks.01',
    label: 'Roche volcanique · Blocs empilés',
    kind: 'rock',
    visual: { assetId: 'object.rock.volcanic.stacked_blocks.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.volcanic.lava_block.01',
    label: 'Roche volcanique · Bloc incandescent',
    kind: 'rock',
    visual: { assetId: 'object.rock.volcanic.lava_block.01' },
    baseSize: { width: 185, height: 175 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.fantasy.crystal_spire.01',
    label: 'Roche fantastique · Cristal bleu',
    kind: 'rock',
    visual: { assetId: 'object.rock.fantasy.crystal_spire.01' },
    baseSize: { width: 150, height: 225 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.62, heightRatio: 0.38, offsetX: 0, offsetY: 0.16
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.fantasy.violet_moss_boulder.01',
    label: 'Roche fantastique · Violet moussu',
    kind: 'rock',
    visual: { assetId: 'object.rock.fantasy.violet_moss_boulder.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.fantasy.turquoise_layered.01',
    label: 'Roche fantastique · Turquoise',
    kind: 'rock',
    visual: { assetId: 'object.rock.fantasy.turquoise_layered.01' },
    baseSize: { width: 220, height: 155 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.fantasy.pale_lichen_block.01',
    label: 'Roche fantastique · Lichen doré',
    kind: 'rock',
    visual: { assetId: 'object.rock.fantasy.pale_lichen_block.01' },
    baseSize: { width: 185, height: 175 },
    collision: {
      role: 'obstacle', shape: 'box',
      widthRatio: 0.78, heightRatio: 0.6, offsetX: 0, offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.forest.boulder.01',
    label: 'Rochers moussus',
    kind: 'rock',
    visual: { assetId: 'object.rock.forest.boulder.01' },
    baseSize: { width: 170, height: 160 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.78,
      heightRatio: 0.58,
      offsetX: 0,
      offsetY: 0.1
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.forest.spires.01',
    label: 'Aiguilles rocheuses',
    kind: 'rock',
    visual: { assetId: 'object.rock.forest.spires.01' },
    baseSize: { width: 160, height: 190 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.66,
      heightRatio: 0.58,
      offsetX: 0,
      offsetY: 0.12
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.rock.forest.plateau.01',
    label: 'Plateau rocheux',
    kind: 'rock',
    visual: { assetId: 'object.rock.forest.plateau.01' },
    baseSize: { width: 230, height: 150 },
    collision: {
      role: 'obstacle',
      shape: 'box',
      widthRatio: 0.82,
      heightRatio: 0.62,
      offsetX: 0,
      offsetY: 0.08
    }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.door.fantasy.wood.01',
    label: 'Entrée bois au toit bleu',
    kind: 'building',
    visual: { assetId: 'object.door.fantasy.wood.01' },
    baseSize: { width: 150, height: 140 },
    footprint: { enabled: true, widthRatio: 0.72, heightRatio: 0.5, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.door.fantasy.stone_redroof.01',
    label: 'Entrée pierre au toit rouge',
    kind: 'building',
    visual: { assetId: 'object.door.fantasy.stone_redroof.01' },
    baseSize: { width: 180, height: 155 },
    footprint: { enabled: true, widthRatio: 0.72, heightRatio: 0.5, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.door.fantasy.tavern_golden.01',
    label: 'Entrée auberge au toit doré',
    kind: 'building',
    visual: { assetId: 'object.door.fantasy.tavern_golden.01' },
    baseSize: { width: 220, height: 170 },
    footprint: { enabled: true, widthRatio: 0.72, heightRatio: 0.5, offsetX: 0, offsetY: 0.02 },
    doorAnchors: [{ id: 'main-door', x: 0, y: 0.46 }]
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_rustic_2p5d.01',
    label: 'Escalier 2,5D · Pierre rustique',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_rustic_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_rustic_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_rustic_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_rustic_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_temple_2p5d.01',
    label: 'Escalier 2,5D · Pierre de temple',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_temple_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_temple_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_temple_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_temple_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.wood_rustic_2p5d.01',
    label: 'Escalier 2,5D · Bois rustique',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.wood_rustic_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.wood_rustic_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.wood_rustic_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.wood_rustic_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_ruins_moss_2p5d.01',
    label: 'Escalier 2,5D · Ruines moussues',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_ruins_moss_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_ruins_moss_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_ruins_moss_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_ruins_moss_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.marble_palace_2p5d.01',
    label: 'Escalier 2,5D · Marbre noble',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.marble_palace_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.marble_palace_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.marble_palace_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.marble_palace_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.timber_stone_village_2p5d.01',
    label: 'Escalier 2,5D · Bois et pierre village',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.timber_stone_village_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.timber_stone_village_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.timber_stone_village_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.timber_stone_village_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_fortress_dark_2p5d.01',
    label: 'Escalier 2,5D · Forteresse sombre',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_fortress_dark_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_fortress_dark_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_fortress_dark_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_fortress_dark_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.earth_log_path_2p5d.01',
    label: 'Escalier 2,5D · Terre et rondins',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.earth_log_path_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.earth_log_path_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.earth_log_path_2p5d.oblique.01' },
        { id: 'side', label: 'Côté · Profil B', assetId: 'object.stairs.earth_log_path_2p5d.side.01' },
        { id: 'side_alt', label: 'Côté · Profil A', assetId: 'object.stairs.earth_log_path_2p5d.side_alt.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_cobble_town_2p5d.01',
    label: 'Escalier 2,5D · Pavés de village',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_cobble_town_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_cobble_town_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_cobble_town_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_cobble_town_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone_cliff_moss_2p5d.01',
    label: 'Escalier 2,5D · Falaise moussue',
    kind: 'stairs',
    visual: {
      assetId: 'object.stairs.stone_cliff_moss_2p5d.front.01',
      defaultVariantId: 'front',
      variants: [
        { id: 'front', label: 'Face', assetId: 'object.stairs.stone_cliff_moss_2p5d.front.01' },
        { id: 'oblique', label: 'Trois-quarts', assetId: 'object.stairs.stone_cliff_moss_2p5d.oblique.01' },
        { id: 'side', label: 'Côté', assetId: 'object.stairs.stone_cliff_moss_2p5d.side.01' }
      ]
    },
    baseSize: { width: 210, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone.simple.01',
    label: 'Escalier pierre simple',
    kind: 'stairs',
    visual: { assetId: 'object.stairs.stone.simple.01' },
    baseSize: { width: 150, height: 120 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.wood.porch.01',
    label: 'Escalier bois',
    kind: 'stairs',
    visual: { assetId: 'object.stairs.wood.porch.01' },
    baseSize: { width: 180, height: 135 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.stairs.stone.grand.01',
    label: 'Grand escalier pierre',
    kind: 'stairs',
    visual: { assetId: 'object.stairs.stone.grand.01' },
    baseSize: { width: 230, height: 170 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.ramp.grass.01',
    label: 'Pente naturelle · Herbe',
    kind: 'ramp',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    // Procedural landscape mesh; no external bitmap or second asset registry.
    baseSize: { width: 120, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.ramp.earth.01',
    label: 'Pente naturelle · Terre',
    kind: 'ramp',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    // Procedural landscape mesh; no external bitmap or second asset registry.
    baseSize: { width: 120, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.ramp.stone.01',
    label: 'Pente naturelle · Roche',
    kind: 'ramp',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'native' },
    // Procedural landscape mesh; no external bitmap or second asset registry.
    baseSize: { width: 120, height: 190 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.relief.cliff.grassy_edge.01',
    label: '2,5D · Falaise herbeuse longue',
    kind: 'rock',
    library: { categoryId: 'rocks', folderId: 'rocks/general', provenance: 'pilot' },
    visual: { assetId: 'object.relief.cliff.grassy_edge.01' },
    baseSize: { width: 768, height: 384 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.90,
      heightRatio: 0.66, offsetX: 0, offsetY: 0.08 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.relief.cliff.broken_ledge.02',
    label: '2,5D · Falaise herbeuse, arête irrégulière',
    kind: 'rock',
    library: { categoryId: 'rocks', folderId: 'rocks/general', provenance: 'pilot' },
    visual: { assetId: 'object.relief.cliff.broken_ledge.02' },
    baseSize: { width: 768, height: 384 },
    // Inherit exactly the same footprint as the approved long cliff.
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.90,
      heightRatio: 0.66, offsetX: 0, offsetY: 0.08 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.relief.cliff.corner.01',
    label: '2,5D · Angle de falaise',
    kind: 'rock',
    library: { categoryId: 'rocks', folderId: 'rocks/general', provenance: 'pilot' },
    visual: { assetId: 'object.relief.cliff.corner.01' },
    baseSize: { width: 420, height: 405 },
    collision: { role: 'obstacle', shape: 'box', widthRatio: 0.82,
      heightRatio: 0.60, offsetX: 0, offsetY: 0.08 }
  },
  {
    schemaVersion: OBJECT_DEFINITION_SCHEMA_VERSION,
    id: 'objectdef.relief.waterfall.blue.01',
    label: '2,5D · Cascade bleue décorative',
    kind: 'decor',
    library: { categoryId: 'decor', folderId: 'decor/general', provenance: 'pilot' },
    visual: { assetId: 'object.relief.waterfall.blue.01' },
    baseSize: { width: 280, height: 440 }
  }

]);

export function createObjectDefinitionCatalog(
  definitions = DEFINITIONS
) {
  const entries = Array.isArray(definitions)
    ? definitions
    : [];
  const byId = new Map();

  for (const definition of entries) {
    if (
      !definition ||
      typeof definition.id !== 'string' ||
      !definition.id.trim() ||
      byId.has(definition.id.trim())
    ) {
      continue;
    }

    byId.set(
      definition.id.trim(),
      frozen(
        structuredClone(
          normalizeDefinition(definition)
        )
      )
    );
  }

  const list = Object.freeze([...byId.values()]);

  return Object.freeze({
    list() {
      return list;
    },

    get(id) {
      const key =
        typeof id === 'string'
          ? id.trim()
          : '';

      return key
        ? byId.get(key) ?? null
        : null;
    },

    require(id) {
      const definition = this.get(id);

      if (!definition) {
        throw new Error(
          `Unknown WorldObject definition: ${id}`
        );
      }

      return definition;
    }
  });
}

export function listNativeObjectDefinitions() {
  return Object.freeze(
    DEFINITIONS.map((definition) =>
      frozen(
        structuredClone(
          normalizeDefinition(definition)
        )
      )
    )
  );
}

export function createComposedObjectDefinitionCatalog(
  userDefinitions = []
) {
  return createObjectDefinitionCatalog([
    ...listNativeObjectDefinitions(),
    ...(Array.isArray(userDefinitions)
      ? userDefinitions
      : [])
  ]);
}

export const objectDefinitionCatalogV1 =
  createObjectDefinitionCatalog();
