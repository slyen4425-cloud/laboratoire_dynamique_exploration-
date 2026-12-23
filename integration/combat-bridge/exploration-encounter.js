// Exploration owns only the Encounter and return address. Every attack,
// resource, effect, AI decision and fighter state belongs to current Combat main.
import { mountCombatDemo } from '../../src/ui/demo-app.js';
import { mountCoop2v2Test } from '../../src/ui/combat-2v2-test-ui.js';
import { ensureCombatCrowdSlotsV1 } from '../../src/ui/combat-crowd-slots-v1.js';
import { createCapturePreviewDisplayModeV1 } from '../../src/ui/capture-preview-display-mode-v1.js';
import { adaptCaptureExportToNativeVisualSourceV1 } from '../../src/adapters/input/capture/capture-export-to-native-visual-source-v1.js';
import { createGlobalPresentationAssetResolverV1 } from '../../src/assets/global-presentation-asset-resolver-v1.js';
import { createCaptureSkillPresentationAssetsV2 } from '../../src/adapters/renderer/capture-skill-presentation-assets-v2.js';
import * as encounterSources from '../../../src/capture/capture-showcase-encounter-source-v1.js';
import { demoPresentationAssets } from './demo-assets.js';
import { privateAudioRuntimeAssetV1 } from '../../src/assets/private-audio-runtime-library-v1.js';
import { soundtrackRuntimeAssetV1 } from '../../src/assets/soundtrack-runtime-library-v1.js';
import {
  SOUNDTRACK_STARTER_CATALOG_V1,
  SOUNDTRACK_STARTER_CAPTURE_PROJECT_V1
} from '../../src/assets/soundtrack-starter-catalog-v1.js';
import { createCombatSoundtrackPreviewBridgeV1 } from '../../src/adapters/audio/combat-soundtrack-preview-bridge-v1.js';
import { buildExplorationNativeCombatSourceV1,officialAdventureCombatRequestV1 } from './exploration-native-source-v1.js?rev=escort-guests-20261223-sounds-20261223';
import { readCombatHandoff, saveCombatHandoff } from '../../../src/encounters/combat-handoff-store.js';
import { createCaptureCombatResult,projectAdventureCombatEnergyV1,projectAdventureCombatMembersV1 } from '../../../src/encounters/capture-combat-result-contract.js';
import {createCombatOutcomeHoldV1} from '../../../src/encounters/combat-outcome-hold-v1.js';
import {captureEncounterVisualFilesV1} from '../../../src/encounters/capture-combat-warmup-v1.js';
import {applyNativeArenaPresentationAnchorsV1} from '../../../src/encounters/combat-arena-presentation-bridge-v1.js';

const $ = selector => document.querySelector(selector);
const host = $('[data-capture-preview-host]');
const status = $('[data-bridge-status]');
let mountedVisuals = null, mountedCombat = null, watchId = null, completed = false;
let personalArenaCatalog=null;
let personalVisualSession=null;
let soundtrack = null;
let announcedResultSoundtrack = null;
const fullButton = $('[data-encounter-fullscreen]');
const fleeButton = $('[data-encounter-flee]');
const displayMode = createCapturePreviewDisplayModeV1({
  documentRef: document, screenRef: globalThis.screen,
  fullscreenHost: document.documentElement, previewShell: $('[data-capture-preview-shell]')
});
function syncFullscreenButton() {
  fullButton.hidden = window.self !== window.top || Boolean(document.fullscreenElement);
}
fullButton.addEventListener('click', async () => {
  fullButton.disabled = true;
  try {await displayMode.enter({enabled:true});} catch(error) {message('Plein écran indisponible : ' + error.message,true);}
  finally {fullButton.disabled = false; syncFullscreenButton();}
});
document.addEventListener('fullscreenchange',syncFullscreenButton);
syncFullscreenButton();
const rootPath = new URL('../../', import.meta.url);
const resource = path => new URL(path, rootPath);
const encounterSessionId = new URL(document.URL).searchParams.get('adventureSession') ?? undefined;
const handoffScope = { sessionId: encounterSessionId };
const handoffStorage = encounterSessionId === undefined ? window.sessionStorage : window.localStorage;
const scopedReleaseLoadId=encounterSessionId===undefined?null:window.crypto.randomUUID();
const scopedRequest=url=>officialAdventureCombatRequestV1(
  new URL(url,document.baseURI),{
    sessionId:encounterSessionId??null,loadId:scopedReleaseLoadId
  });
async function readJson(url) {
  const request=scopedRequest(url);
  const response = await fetch(request.url,request.init);
  if (!response.ok) throw new Error('Fichier Combat introuvable : ' + url.pathname + ' (HTTP ' + response.status + ')');
  return response.json();
}
function message(text, error = false) {
  status.textContent = text;
  status.dataset.error = String(error);
  status.dataset.ready = String(!error && text.startsWith('Combat réel'));
}
// The exact resolver chain used by the official Capture editor. Encounter
// never owns its own audio library or copies music into world documents.
function resolveOfficialAudioAsset(assetId) {
  return privateAudioRuntimeAssetV1(assetId) ??
    soundtrackRuntimeAssetV1(assetId) ??
    demoPresentationAssets.audioAsset(assetId);
}
// The first real battle touch/keyboard action authorizes music on Android.
// No second "Activer le son" button: the official Combat SoundtrackSession
// owns music, while DomCombatAudio continues to own each SFX.
function startSoundtrackOnGesture(sceneId='capture:combat:normal') {
  if(soundtrack)return;
  try {
    const bridge=createCombatSoundtrackPreviewBridgeV1({
      project:SOUNDTRACK_STARTER_CAPTURE_PROJECT_V1,
      catalog:SOUNDTRACK_STARTER_CATALOG_V1,
      resolveAudioAsset:resolveOfficialAudioAsset,
      onAudioError:error=>{
        console.warn('Musique Combat non disponible',error);
        // Autoplay may fail in a newly loaded iframe. Retry only on the
        // next actual gameplay gesture, never with a timer or fake click.
        if(error?.name==='NotAllowedError'){
          soundtrack?.dispose();
          soundtrack=null;
        }
      }
    });
    const result=bridge.transitionTo(sceneId);
    if(result.status!=='playing') {
      bridge.dispose();
      return;
    }
    soundtrack=bridge;
  }catch(error){console.warn('Lecture musique impossible',error);}
}
// Presentation-only callback: Combat decides the outcome and owns its clock.
// The same SoundtrackSession used by the editor switches to the result scene.
// Do not start another music player or infer the winner from DOM state.
function playOfficialCombatResultSoundtrack(outcome) {
  if(!['victory','defeat'].includes(outcome) || announcedResultSoundtrack!==null)return;
  announcedResultSoundtrack=outcome;
  const sceneId='capture:combat:'+outcome;
  try{
    if(soundtrack)soundtrack.transitionTo(sceneId);
    else startSoundtrackOnGesture(sceneId);
  }catch(error){console.warn('Jingle Combat indisponible',error);}
}
function startMusicWhenTouched(event){
  if(event.isTrusted===false)return;
  startSoundtrackOnGesture();
}
document.addEventListener('pointerdown',startMusicWhenTouched,{capture:true});
document.addEventListener('keydown',startMusicWhenTouched,{capture:true});

// The same canonical transfer manifests and asset resolver as Combat Editor.
const assetCatalogUrl = new URL('../../../capture-assets/data/assets/catalog/global-visual-assets.v1.json',import.meta.url);
const assetBase = new URL('../../../capture-assets/assets/library/',import.meta.url);
const assetUrlForFile = file => new URL(file,assetBase).href;
function presentationAssetsForSource(source, assetCatalog) {
  const resolveFile=createGlobalPresentationAssetResolverV1({assetCatalog,assetUrlForFile});
  // Combat describes the timing and frames of manifest-backed effects. Serve
  // those same frames from the certified media packaged alongside this game.
  const sequences=new Set(assetCatalog.assets.filter(entry=>entry.resource?.manifest).map(entry=>entry.id));
  const ownerBase=assetCatalog.storage.rawBaseUrl;
  function stagedUrl(url){
    if(!url.startsWith(ownerBase))throw new Error('Séquence hors du catalogue officiel : '+url);
    return assetUrlForFile(url.slice(ownerBase.length));
  }
  function resolveAsset(id){
    // Creator images saved on this device (Combat personal library): local Blob URL only.
    const personal=personalVisualSession?.asset(id);
    if(personal)return Object.freeze({assetId:id,url:personal.resource.runtimeUrl,frameCount:1,playbackMode:'once'});
    const file=resolveFile(id);
    if(file||!sequences.has(id))return file;
    const sequence=demoPresentationAssets.asset(id);
    if(!sequence)return null;
    if(sequence.frames)return {...sequence,frames:sequence.frames.map(stagedUrl)};
    return sequence.url?{...sequence,url:stagedUrl(sequence.url)}:null;
  }
  const native=createCaptureSkillPresentationAssetsV2({
    skillPresentations:source.skillPresentations??{},
    assetForId:resolveAsset,
    audioAssetForId: resolveOfficialAudioAsset
  });
  return Object.freeze({
    asset:resolveAsset,
    presentationForArena(id) {
      // The existing Combat arena binding owns the choice/position/scale;
      // resolve ONLY its media ID through the same certified, already staged
      // Global Visual Catalog as every creature. Never fetch a moving remote
      // global-assets branch while the offline-capable PWA is starting.
      const personal=personalArenaCatalog?.presentationForArena(id);
      if(personal)return personal; // Already validated local Blob; never resolve through official remote catalog.
      const preset=demoPresentationAssets.presentationForArena(id);
      if(!preset?.background?.assetId)return preset;
      const background=resolveAsset(preset.background.assetId);
      if(!background)throw new Error('Arène absente du catalogue officiel : '+preset.background.assetId);
      return Object.freeze({...preset,background});
    },
    presentationForSkill(id,context={}) {
      return native.presentationForSkill(id,context) ??
        demoPresentationAssets.presentationForSkill(id,context);
    },
    statusPresentationFor: (id,context={})=>native.statusPresentationFor(id,context),
    audioAsset: id=>native.audioAsset(id)??resolveOfficialAudioAsset(id)
  });
}
// The native Combat arena uses a CSS background, which is not covered by the
// creature <img> load signals. It must decode before Combat emits READY.
async function waitForNativeCombatArenaArtV1(preset) {
  const uri=preset?.background?.url;
  if(!uri)return; // Official CSS fallback is a complete, non-image arena.
  if(new URL(uri,import.meta.url).origin!==window.location.origin)
    throw new Error('Arène doit être chargée depuis les médias certifiés de la PWA');
  const image=await new Promise((resolve,reject)=>{
    const asset=new Image();
    asset.decoding='async';
    asset.onload=()=>resolve(asset);
    asset.onerror=()=>reject(new Error('Arène officielle indisponible : '+uri));
    asset.src=uri;
  });
  if(typeof image.decode==='function')await image.decode();
}
function showOfficialCombatTemplate(source, templateResponse, arenaId, preset) {
  return Promise.resolve(templateResponse).then(async response => {
    if (!response.ok) throw new Error('Template du Labo Combat indisponible');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const template = page.querySelector('[data-capture-preview-template]');
    if (!template) throw new Error('Contrat visuel du Labo Combat incompatible');
    host.replaceChildren(template.content.cloneNode(true));
    const root = host.querySelector('[data-combat-demo]');
    if (!root || !root.querySelector('[data-combat-arena]')) throw new Error('Arène Combat absente');
    // Several fighters per side (universe setting): Combat adds the missing
    // slots and life cards before they are labelled and mounted.
    ensureCombatCrowdSlotsV1({root,teams:[source.battleFormat.teams['local-team'],source.battleFormat.teams['enemy-team']]});
    for (const element of root.querySelectorAll('[data-preview-actor-ui]')) {
      const actor = source.battleFormat.actors.find(x => x.actorId === element.dataset.previewActorUi);
      element.hidden = !actor;
      if (actor) {
        for (const title of element.querySelectorAll('[data-demo-label], strong')) title.textContent = actor.displayName;
      }
    }
    const arena = root.querySelector('[data-combat-arena]');
    await applyNativeArenaPresentationAnchorsV1(arena,preset,()=>import('../../src/assets/arena-ground-anchors-v1.js'));
    if (preset?.background?.url) {
      arena.dataset.arenaBackground = 'image';
      arena.dataset.arenaTheme = arenaId;
      arena.style.setProperty('--arena-background-image', 'url("' + preset.background.url + '")');
      arena.style.setProperty('--arena-background-position', preset.backgroundPosition ?? 'center');
      arena.style.setProperty('--arena-background-size', preset.backgroundSize ?? 'cover');
    }
    return root;
  });
}
// A scoped observer of the official Combat Session, NOT another HP/winner
// engine. Combat main currently exposes session.snapshot() but not onBattleEnd.
// Destroy this observer on unmount. Never infer victory from DOM/CSS.
function observeNativeBattleResult(combat, onResult) {
  function frame() {
    const state = combat.session.snapshot();
    const local = state.fighters['local-1'];
    const opponent = state.fighters['opponent-1'];
    if (local && opponent && (local.hp <= 0 || opponent.hp <= 0)) {
      onResult(local.hp <= 0 ? 'defeat' : 'victory');
      return;
    }
    watchId = requestAnimationFrame(frame);
  }
  watchId = requestAnimationFrame(frame);
}
// Combat already owns the authoritative KO; the result presentation is a
// time-only hold, not another battle engine or a fabricated reward screen.
const outcomeHold=createCombatOutcomeHoldV1({onRelease:completeBattle});
function showNativeCombatOutcome(outcome) {
  if(!outcomeHold.start(outcome))return;
  // Tester also uses this hold when no embedded Combat completion is present.
  playOfficialCombatResultSoundtrack(outcome);
  status.dataset.ending='true';
  message(outcome==='victory'?'Victoire ! · fin du combat':
    outcome==='defeat'?'Défaite · fin du combat':'Fuite · retour en exploration');
}
function recordCombatResult(handoff, outcome, hp, instanceId, nativePartyMembers=null, energy=null) {
  if(outcome==='fled'&&handoff.snapshot.context?.fleeAllowed===false)
    throw new Error('La fuite est interdite pour ce PNJ');
  const result = createCaptureCombatResult({
    encounterId: handoff.snapshot.encounterId,
    returnToken: handoff.snapshot.returnToken,
    outcome,
    partyState: {
      activeCreatureId: mountedCombat.format.actor('local-1').creatureId,
      hp,
      ...(energy??{}),
      ...(instanceId === undefined ? {} : {activeInstanceId:instanceId}),
      ...(nativePartyMembers===null?{}:{members:nativePartyMembers})
    }
  });
  return saveCombatHandoff(handoffStorage, {...handoff, result}, handoffScope).result;
}
function completeBattle(outcome) {
  if (completed) return;
  const handoff = readCombatHandoff(handoffStorage, handoffScope);
  if (!handoff) throw new Error('CombatResult : handoff absent');
  const result = handoff.result ?? recordCombatResult(
    handoff,outcome,mountedCombat.session.snapshot().fighters['local-1'].hp);
  if(result.outcome!==outcome)throw new Error('CombatResult : issue différente du résultat journalisé');
  completed = true;
  if (watchId !== null) cancelAnimationFrame(watchId);
  message(outcome==='victory'?'Victoire · retour en exploration':
    outcome==='defeat'?'Défaite · retour en exploration':'Fuite · retour en exploration');
  // Message is only a signal; the parent validates the persisted result.
  let notified = false;
  try {
    if (window.parent !== window && window.parent.location.origin === window.location.origin) {
      window.parent.postMessage({
        type:'gensrpg.capture.combat-complete.v1',
        encounterId:result.encounterId,returnToken:result.returnToken
      }, window.location.origin);
      notified = true;
    }
  } catch { /* Cross-origin parent is never an authorized target. */ }
  if (!notified) {
    const destination = new URL(handoff.returnState.returnUrl);
    if (destination.origin !== window.location.origin) throw new Error('Origine de retour invalide');
    window.location.assign(destination.href);
  }
}
async function readAdventureCombatParty(handoff,bundle,universeId){
  // Historical Tester previews package this bridge over older Exploration.
  // Load the scoped readers only when the launched battle belongs to Aventure.
  const [{resolveScopedPlayWorldV1},{createExplorationUniverseWorkspaceStorageV1},
    {readScopedAdventurePublishedEncountersV1},{readScopedAdventurePlayingPartyV1}]=await Promise.all([
    import('../../../src/play/exploration-play-world-resolution-v1.js'),
    import('../../../src/storage/exploration-universe-workspace-storage-v1.js'),
    import('../../../src/encounters/adventure-published-encounters-v1.js'),
    import('../../../src/encounters/adventure-playing-party-v1.js')
  ]);
  // Jouer has already bound the immutable revision before arming encounters.
  // Never authorize combat against the mutable active editor draft.
  // Missing/corrupt session bindings fail closed; no author fallback.
  const storage=universeId===null?window.localStorage:
    createExplorationUniverseWorkspaceStorageV1(window.localStorage,universeId);
  const world=await resolveScopedPlayWorldV1({
    storage,legacyStorage:window.localStorage,universeId,sessionId:encounterSessionId
  });
  const context={
    storage:window.sessionStorage,sessionId:encounterSessionId,worldId:world.id,
    authorSha:bundle.authorSha,engineSha:bundle.engineSha
  };
  const allowedCreatureIds=readScopedAdventurePublishedEncountersV1(context);
  if(!allowedCreatureIds||handoff.snapshot.opponents.some(member=>!allowedCreatureIds.includes(member.creatureId)))
    throw new Error('Adversaire absent du Bestiaire autorisé pour cette partie');
  const party=readScopedAdventurePlayingPartyV1({...context,allowedCreatureIds});
  if(!party||party.partyRef!==handoff.snapshot.player.partyRef||party.active.hp===0)
    throw new Error('Combattant Aventure absent ou hors combat');
  return party;
}
async function launch() {
  const handoff=readCombatHandoff(handoffStorage, handoffScope);
  if(!handoff||handoff.result)throw new Error('EncounterSnapshot v1 absent ou déjà terminé');
  const universeId=new URL(handoff.returnState.returnUrl,document.URL).searchParams.get('universe');
  // Start downloading the official HUD immediately; independent source data
  // resolves concurrently. Only one build-produced bundle supplies every
  // approved creature/skill, never 70+ independent cold-start requests.
  const templateRequest=scopedRequest('./capture-editor-v2.html');
  const templateResponse=fetch(templateRequest.url,
    encounterSessionId===undefined?{cache:'force-cache'}:templateRequest.init);
  const [testerParty,nativeSkillCatalog,showcaseStats,showcaseProgression,baseFighterRules,
    assetCatalog,...profilesAndBundle] = await Promise.all([
    encounterSessionId===undefined&&universeId===null?readJson('./party.preview.v1.json'):null,
    readJson(resource('data/combat/skills/catalog.v1.json')),
    universeId===null?readJson(resource('data/capture/monster-capture-stat-registry.v1.json')):null,
    universeId===null?readJson(resource('data/capture/monster-capture-progression-rules.v1.json')):null,
    readJson(resource('data/combat/fighters/maraileron.combat.json')),
    readJson(assetCatalogUrl),
    ...['biped','flying','massive','quadruped','serpentine'].map(id=>
      readJson(resource('data/profiles/'+id+'.profile.json'))),
    readJson(resource('data/capture/showcase/encounter-bundle.v1.json'))
  ]);
  const profiles=profilesAndBundle.slice(0,5);
  const authorBundle=universeId===null
    ?encounterSources.normalizeCaptureAuthorEncounterBundleV1(profilesAndBundle[5])
    :await encounterSources.selectCaptureEncounterBundleV1(profilesAndBundle[5],universeId);
  const statRegistry=universeId===null?showcaseStats:authorBundle.statRegistry;
  const progressionRules=universeId===null?showcaseProgression:authorBundle.progressionRules;
  const adventureParty=encounterSessionId===undefined?undefined:
    await readAdventureCombatParty(handoff,authorBundle,universeId);
  let party=testerParty;
  if(adventureParty){
    party={id:adventureParty.partyRef,activeCreatureId:adventureParty.active.speciesId};
  }else if(universeId!==null){
    const fighter=authorBundle.creatureTransfers.find(record=>record.loadout.slots.some(slot=>slot.skillId));
    if(!fighter)throw new Error('Équipe au moins une compétence sur une espèce de cet univers pour tester le combat.');
    party={id:handoff.snapshot.player.partyRef,activeCreatureId:fighter.draft.id};
  }
  const placedEncounterPreview=!adventureParty&&['npc-trainer','npc-wild'].includes(handoff.snapshot.source);
  const creatureTransfers=authorBundle.creatureTransfers;
  const skillTransfers=authorBundle.skillTransfers;
  // Personal creator images (Combat-owned device library) are read only when
  // this universe actually references one. Same AssetDefinitions as the
  // Combat editor; a missing library keeps the official catalog unchanged.
  if(JSON.stringify(authorBundle).includes('"user-visual:')){
    try{
      const [{createCreatorVisualAssetSessionV1},{createPersonalVisualLibraryV1}]=await Promise.all([
        import('../../src/assets/creator-visual-asset-session-v1.js'),
        import('../../src/assets/personal-creature-visual-library-v1.js')]);
      personalVisualSession=createCreatorVisualAssetSessionV1({library:createPersonalVisualLibraryV1()});
      const restored=await personalVisualSession.restore();
      if(restored.length)assetCatalog.assets=[...assetCatalog.assets,...restored];
    }catch(error){
      personalVisualSession?.dispose();personalVisualSession=null;
      console.warn('Images personnelles indisponibles : catalogue officiel seul',error);
    }
  }
  const {terrainFamilyId, combatArenaIds} = handoff.snapshot.context;
  const publishedArenas = new Set(demoPresentationAssets.arenaOptions().map(arena => arena.id));
  // Load the imported media only when the frozen encounter actually references it.
  // Missing module on an older Combat pin or missing local media leaves the
  // canonical fallback chain intact; never change the encounter snapshot.
  if(combatArenaIds?.some(id=>id.startsWith('user-arena:'))){
    try{
      const {createPersonalArenaCatalogV1}=await import('../../src/assets/personal-arena-catalog-v1.js');
      personalArenaCatalog=createPersonalArenaCatalogV1();
      await personalArenaCatalog.refresh();
      for(const entry of personalArenaCatalog.arenaOptions())publishedArenas.add(entry.id);
    }catch(error){
      personalArenaCatalog?.dispose();personalArenaCatalog=null;
      console.warn('Arène personnelle indisponible : décor de secours',error);
    }
  }
  const terrainArena = new Map([['snow','snow'], ['volcano','lava'], ['mountain','cave']]);
  const arenaId = combatArenaIds?.find(id => publishedArenas.has(id)) ?? terrainArena.get(terrainFamilyId) ?? 'forest';
  // Default sounds of the official creatures and skills. A universe keeps its
  // own authored sounds; an older Combat pin simply plays without the defaults.
  const showcaseAudio=universeId===null
    ?await import('../../src/catalogs/capture-showcase-audio-v1.js')
      .then(module=>module.applyCaptureShowcaseAudioV1)
      .catch(error=>{console.warn('Sons officiels indisponibles',error);return null;})
    :null;
  const nativeCombatSource=buildExplorationNativeCombatSourceV1({
    snapshot:handoff.snapshot,party,adventureParty,showcaseCreatureTransfers:creatureTransfers,
    showcaseSkillTransfers:skillTransfers,nativeSkillCatalog,statRegistry,
    progressionRules,baseFighterRules,arenaId,previewLevel:20,
    activeSlots:authorBundle.combatActiveSlots??1,
    combatOverride:authorBundle.combatOverride,
    showcaseAudio
  });
  // Combat has already applied the creator's HP percentage. An old saved
  // current HP must never exceed that REAL battle maximum on the first frame.
  const initialAdventureHp=adventureParty
    ?(await import('../../../src/encounters/adventure-initial-hp-v1.js'))
      .projectAdventureInitialCombatHpV1({
        savedHp:adventureParty.active.hp,
        maxHp:nativeCombatSource.fighters.find(f=>f.id==='local-1')?.maxHp
      })
    :null;
  const nativeVisualSource=adaptCaptureExportToNativeVisualSourceV1({
    exported:nativeCombatSource.exported,assetCatalog,profiles,assetUrlForFile
  });
  const nativePresentationAssets=presentationAssetsForSource(nativeCombatSource,assetCatalog);
  const nativeArenaPresentation=nativePresentationAssets.presentationForArena(nativeVisualSource.arenaId);
  // Real decoded image readiness, not an arbitrary delay or a fake sprite.
  // No battle HUD appears while its own creatures and equipped ability icons
  // are still downloading/decoding. Uses the exact authored catalog and IDs.
  const imageFiles=captureEncounterVisualFilesV1({
    bundle:authorBundle,assetCatalog,party,
    opponentId:handoff.snapshot.opponents[0].creatureId,
    firstPaintOnly:true
  });
  if(imageFiles.length){
    message('Chargement des textures du combat (0 / '+imageFiles.length+')…');
    let ready=0;
    await Promise.all(imageFiles.map(file=>new Promise((resolve,reject)=>{
      // onload is the native readiness signal for the rendered <img>.
      // Image.decode() may stall on some animated WebP/browser combinations;
      // the parent already schedules speculative decoding separately.
      const img=new Image();
      img.decoding='async';
      img.onload=()=>{
        ready++;
        message('Chargement des textures du combat ('+ready+' / '+imageFiles.length+')…');
        resolve();
      };
      img.onerror=()=>reject(new Error('Image officielle indisponible : '+file));
      img.src=assetUrlForFile(file);
    })));
  }
  // The battle Session must not start its timers before the arena backdrop
  // exists. Load it before mounting Combat, not merely before removing the veil.
  message('Chargement de l’image de l’arène…');
  await waitForNativeCombatArenaArtV1(nativeArenaPresentation);
  const root=await showOfficialCombatTemplate(nativeCombatSource,templateResponse,
    nativeVisualSource.arenaId,nativeArenaPresentation);
  // Per-universe combat style. « atb-side » (FF-like, side view) shows the
  // team with the same face-on art as the enemies, mirrored by Combat's CSS.
  const combatStyle=authorBundle.combatStyle??'realtime';
  if(combatStyle==='atb-side')for(const slot of root.querySelectorAll('.fighter--player[data-demo-slot],.fighter--ally[data-demo-slot]'))
  {
    slot.dataset.demoView='opponent';
    slot.dataset.demoSide='local';
  }
  // Creatures the universe gives their own left profile are not mirrored.
  mountedVisuals=await mountCombatDemo({root,nativeVisualSource,
    ...(combatStyle==='atb-side'?{sideSpriteMirror:true,
      sideViewSeparateCreatureIds:authorBundle.sideViewSeparateCreatureIds??[]}:{})});
  mountedCombat=await mountCoop2v2Test({
    root,visuals:mountedVisuals,nativeCombatSource,combatStyle,
    initiativeConfig:authorBundle.initiativeConfig,
    // Characters that play on their own even when the player commands the team.
    aiAllyCreatureIds:authorBundle.aiAllyCreatureIds??[],
    hudLayout:authorBundle.hudLayout,
    // Fighter positions authored for this arena (Combat editor), absent = automatic.
    ...(authorBundle.combatPlacements===undefined?{}:{combatPlacements:authorBundle.combatPlacements,
      arenaId:nativeVisualSource.arenaId}),
    // Per-universe name/icon of the skill resource (« Mana 🔮 »), absent = « Énergie ⚡ ».
    ...(authorBundle.combatResource===undefined?{}:{combatResource:authorBundle.combatResource}),
    onBattleOutcome:playOfficialCombatResultSoundtrack,
    ...(adventureParty||placedEncounterPreview?{embeddedBattle:{initialHpByActor:Object.fromEntries(
      nativeCombatSource.fighters.map(fighter=>[fighter.id,
        adventureParty&&fighter.id==='local-1'?initialAdventureHp:
        adventureParty&&nativeCombatSource.battleFormat.teams['local-team'].includes(fighter.id)
          ?(fighter.initialHp??fighter.maxHp):fighter.maxHp])),
      ...(adventureParty?.encourage?{encourage:adventureParty.encourage}:{})}}:{}),
    presentationAssets:nativePresentationAssets
  });
  if(adventureParty||placedEncounterPreview){
    const fleeAllowed=handoff.snapshot.context?.fleeAllowed!==false;
    fleeButton.hidden=!fleeAllowed;
    if(fleeAllowed)fleeButton.addEventListener('click',()=>mountedCombat.flee(),{once:true});
    void mountedCombat.completion.then(({outcome,state,roster})=>{
      if(!mountedCombat)return;
      const resolved=outcome==='flee'?'fled':outcome;
      // No second HP ledger: Combat's existing RosterSession supplies all
      // member HP after recalls and KO replacements, mapped to the immutable
      // instance IDs projected by the source builder.
      // « Conservée » universes: the energy left is saved with the party.
      const carryEnergy=Boolean(adventureParty)&&authorBundle.combatResource?.carryOver===true;
      const nativeMembers=projectAdventureCombatMembersV1({
        carryEnergy,
        // Every local slot's members (several fighters on screen per side).
        party:adventureParty,members:nativeCombatSource.battleFormat.teams['local-team']
          .flatMap(actorId=>roster?.[actorId]?.members??[]),
        instanceIds:nativeCombatSource.localInstanceIdsByMemberId
      });
      // Persist the native result immediately. Closing during presentation
      // must leave a recoverable outcome, not a replayable completed battle.
      recordCombatResult(handoff,resolved,state.fighters['local-1'].hp,
        adventureParty?.active.instanceId,nativeMembers,
        carryEnergy?projectAdventureCombatEnergyV1(state.fighters['local-1']):null);
      fleeButton.hidden=true;
      showNativeCombatOutcome(resolved);
    }).catch(error=>message('Résultat de combat non enregistré : '+error.message,true));
  }else{
    observeNativeBattleResult(mountedCombat,showNativeCombatOutcome);
  }
  // CSS arena art can finish after the fighters appear on slow mobile networks.
  // Keep Exploration's ONE existing veil until the official arena is decoded
  // and the mounted Combat canvas has completed actual browser paint frames.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  message('Combat réel · textures et capacités prêtes');
  // The actual native Combat renderer alone certifies mounted first-frame
  // readiness. Exploration owns the veil and never infers this from iframe load.
  if(window.parent!==window)window.parent.postMessage({
    type:'gensrpg.capture.combat-ready.v1',
    encounterId:handoff.snapshot.encounterId,
    returnToken:handoff.snapshot.returnToken
  },window.location.origin);
  // Chrome/PWA may allow play after the parent "Tester" gesture. Try once,
  // and fall back to the first battle gesture if autoplay is rejected.
  startSoundtrackOnGesture();
}
function dispose() {
  document.removeEventListener('pointerdown',startMusicWhenTouched,{capture:true});
  document.removeEventListener('keydown',startMusicWhenTouched,{capture:true});
  soundtrack?.dispose(); soundtrack=null;
  window.removeEventListener('message',stopSoundtrackAfterResult);
  outcomeHold.dispose();
  if (watchId !== null) { cancelAnimationFrame(watchId); watchId = null; }
  mountedCombat?.dispose(); mountedCombat = null;
  mountedVisuals?.dispose(); mountedVisuals = null;
  personalArenaCatalog?.dispose(); personalArenaCatalog=null;
  personalVisualSession?.dispose(); personalVisualSession=null;
}
// The parent Aventure result dialog is the only owner of its dismissal.
function stopSoundtrackAfterResult(event) {
 if(event.origin!==window.location.origin||event.source!==window.parent||
    event.data?.type!=='gensrpg.capture.combat-stop-audio.v1'||!completed)return;
 soundtrack?.dispose();soundtrack=null;
}
window.addEventListener('message',stopSoundtrackAfterResult);
window.addEventListener('pagehide', dispose, {once:true});
launch().catch(error => {
 dispose();message('Combat indisponible : '+error.message,true);
 try{
   const handoff=readCombatHandoff(handoffStorage,handoffScope);
   if(handoff?.snapshot&&window.parent!==window)window.parent.postMessage({
     type:'gensrpg.capture.combat-failed.v1',
     encounterId:handoff.snapshot.encounterId,
     returnToken:handoff.snapshot.returnToken,message:error.message
   },window.location.origin);
 }catch{ /* Encounter journal remains unchanged for retry. */ }
 console.error(error);
});
