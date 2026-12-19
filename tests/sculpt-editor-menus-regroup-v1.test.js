import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../sculpt-lab.html',import.meta.url),'utf8');
const main=await readFile(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
const css=await readFile(new URL('../src/ui/sculpt-mobile-shell-v1.css',import.meta.url),'utf8');

test('Personnages tab reuses the Objets actor submode and opens encounters',()=>{
  assert.match(html,/id="mode-characters"[^>]*>🧑 Personnages<\/button>/);
  assert.match(html,/id="actor-encounters-open"/);
  assert.match(main,/function syncCharacterTab\(\)/);
  assert.match(main,/\$\('mode-characters'\)\?\.addEventListener\('click',\(\)=>\{/);
  assert.match(main,/setActorSubmode\(true\);\n\}\);/);
  assert.match(main,/\$\('actor-encounters-open'\)\?\.addEventListener\('click',\(\)=>\$\('mode-encounters'\)\?\.click\(\)\)/);
  // Original buttons keep their ids and handlers, only hidden from the bar.
  for(const id of ['actor-open','mode-encounters','base-ground-shortcut'])assert.match(html,new RegExp(`id="${id}"`));
  assert.match(css,/\.editor-switch #base-ground-shortcut,\n\.editor-switch #mode-encounters,\n#object-controls>#actor-open\{display:none!important\}/);
});

test('Réglages de la carte: three sections in a clear order, Zones praticables renamed',()=>{
  const settings=html.slice(html.indexOf('<details id="sculpt-settings">'),html.indexOf('<footer>'));
  assert.match(settings,/<summary>⚙ Réglages de la carte<\/summary>/);
  const order=['⛰ Terrain</h3>','🖌 Précision du pinceau','🧭 Zones praticables','🖥 Affichage</h3>','☀ Éclairage et ambiance','💾 Fichiers</h3>','id="sculpt-files-group"']
    .map(text=>settings.indexOf(text));
  assert.ok(order.every(i=>i>0),JSON.stringify(order));
  assert.deepEqual([...order].sort((a,b)=>a-b),order);
  assert.doesNotMatch(html,/Navigation · Zones de passage/);
});

test('Header and selected-object inspector title',()=>{
  assert.match(html,/<h1>🗺 Éditeur de carte<\/h1>/);
  assert.match(html,/<h4 class="object-inspector-title">🔎 Objet sélectionné<\/h4>\n <details id="object-stair-path" hidden>/);
  assert.match(css,/header:has\(#world-workspace-tabs:not\(\[hidden\]\)\) \.world-entry-links\{display:none\}/);
});
