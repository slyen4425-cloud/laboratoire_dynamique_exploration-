// One Exploration-owned soundtrack, independent from Combat's SoundtrackSession.
// Author-approved listening copies are deployed by the Exploration build;
// the original masters are retained only in the private audio repository.
export const EXPLORATION_TRACKS_V1=Object.freeze([
  Object.freeze({id:'exploration-1',file:'exploration-01.mp3'}),
  Object.freeze({id:'exploration-2',file:'exploration-02.mp3'}),
  Object.freeze({id:'exploration-3',file:'exploration-03.mp3'}),
  Object.freeze({id:'exploration-4',file:'exploration-04.mp3'}),
  ...[
  {
    "title": "Carte de l'Inconnu",
    "defaultEnabled": true
  },
  {
    "title": "Exploration Jungle",
    "defaultEnabled": true
  },
  {
    "title": "Exploration Silencieuse",
    "defaultEnabled": true
  },
  {
    "title": "Ancestral Prayer",
    "defaultEnabled": false
  },
  {
    "title": "Ancestral Prayer (1)",
    "defaultEnabled": false
  },
  {
    "title": "Guardians of the Forgotten",
    "defaultEnabled": false
  },
  {
    "title": "Hymn of the Mountain Guardians",
    "defaultEnabled": false
  },
  {
    "title": "Le peuple Ronso chante (Mashup)",
    "defaultEnabled": false
  },
  {
    "title": "Le peuple Ronso chante (Mashup) (1)",
    "defaultEnabled": false
  }
].map((track,i)=>Object.freeze({
    id:'exploration-'+(i+5),file:'exploration-'+String(i+5).padStart(2,'0')+'.mp3',...track
  }))
]);

// Read-only adapter to the official Combat SoundtrackProjectV1 Map scene.
// Exploration retains the ONLY player and physical MP3 files. No cloned
// playlist store, no external media URLs and no manually authored asset IDs.
export function explorationSoundtrackAssetIdV1(track){
 const match=/^exploration-(\d{1,2})$/.exec(track?.id??'');
 if(!match||Number(match[1])<1)throw new TypeError('Invalid Exploration registry track');
 return 'gensrpg:music:exploration:'+String(Number(match[1])).padStart(2,'0');
}
function approvedTrackMap(approved){
 if(!Array.isArray(approved)||approved.length<1||approved.length>99)
  throw new TypeError('Invalid Exploration music registry');
 const map=new Map();
 for(const track of approved){
  const assetId=explorationSoundtrackAssetIdV1(track);
  if(map.has(assetId)||track.file!=='exploration-'+assetId.slice(-2)+'.mp3')
   throw new TypeError('Invalid or duplicate Exploration registry file');
  map.set(assetId,track);
 }
 return map;
}
export function explorationSoundtrackSceneV1(scene,approved=EXPLORATION_TRACKS_V1){
 const registry=approvedTrackMap(approved);
 if(scene===null||scene===undefined)return Object.freeze({
  tracks:Object.freeze([...registry.values()].filter(track=>track.defaultEnabled!==false)),order:'shuffle',volume:.45,fadeMs:0,repeat:true
 });
 if(!scene||typeof scene!=='object'||Array.isArray(scene)||
   Object.keys(scene).some(k=>!['tracks','order','volume','fadeMs','repeat'].includes(k)))
   throw new TypeError('SoundtrackProject Map music scene invalid');
 if(!Array.isArray(scene.tracks)||scene.tracks.length>registry.size||
    new Set(scene.tracks).size!==scene.tracks.length)
   throw new RangeError('Map soundtrack must use unique registered official tracks');
 const tracks=scene.tracks.map(id=>{
  const track=registry.get(id);
  if(!track)throw new TypeError('Unknown Exploration music asset ID');
  return track;
 });
 if(!['sequence','shuffle'].includes(scene.order)||
   !Number.isFinite(scene.volume)||scene.volume<0||scene.volume>1||
   !Number.isInteger(scene.fadeMs)||scene.fadeMs<0||scene.fadeMs>10000||
   typeof scene.repeat!=='boolean')
   throw new TypeError('Invalid Map soundtrack options');
 return Object.freeze({tracks:Object.freeze(tracks),order:scene.order,
  volume:scene.volume,fadeMs:scene.fadeMs,repeat:scene.repeat});
}

// Optional WorldArea music. Absence preserves the existing global Map scene.
export function normalizeAreaMusicV1(raw,approved=EXPLORATION_TRACKS_V1){
 if(raw==null)return undefined;
 if(typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['mode','tracks','order'].includes(k)))throw TypeError('Ambiance musicale invalide');
 if(raw.mode==='default'&&Object.keys(raw).length===1)return undefined;
 if(raw.mode==='silent'&&Object.keys(raw).length===1)return Object.freeze({mode:'silent'});
 const registry=approvedTrackMap(approved);
 if(raw.mode!=='local'||!Array.isArray(raw.tracks)||!raw.tracks.length||raw.tracks.length>registry.size||
    new Set(raw.tracks).size!==raw.tracks.length||raw.tracks.some(id=>!registry.has(id))||!['sequence','shuffle'].includes(raw.order))
  throw TypeError('Choisis au moins une musique officielle et un ordre de lecture');
 return Object.freeze({mode:'local',tracks:Object.freeze([...raw.tracks]),order:raw.order});
}
export function resolveAreaMusicSceneV1(areaMusic,sceneMusic,approved=EXPLORATION_TRACKS_V1){
 const local=normalizeAreaMusicV1(areaMusic,approved),base=explorationSoundtrackSceneV1(sceneMusic,approved);
 if(!local)return base;
 return explorationSoundtrackSceneV1({tracks:local.mode==='silent'?[]:local.tracks,
  order:local.mode==='silent'?base.order:local.order,volume:base.volume,fadeMs:base.fadeMs,repeat:true},approved);
}
export function createExplorationSoundtrackV1({
  AudioCtor=globalThis.Audio,
  tracks=EXPLORATION_TRACKS_V1,
  sceneMusic=null,
  assetUrl=file=>new URL('../../assets/runtime/audio/exploration-v1/'+file,import.meta.url).href,
  random=Math.random,
  volume=0.45,
  onError=error=>console.warn('Musique Exploration indisponible',error)
}={}) {
  if(typeof AudioCtor!=='function'||!Array.isArray(tracks)||
     typeof assetUrl!=='function'||typeof random!=='function')
    throw new TypeError('Exploration soundtrack requires approved tracks');
  let settings=explorationSoundtrackSceneV1(sceneMusic,tracks);
  let activeTracks=settings.tracks;
  const audio=new AudioCtor();
  audio.volume=sceneMusic===null?volume:settings.volume;
  audio.preload='metadata';
  audio.loop=false;
  let state='stopped',current=-1,bag=[],disposed=false,sequence=0,lastError=null;
  let fadeTimer=null,pendingSettings=null,areaTransition=false,fadeInAfterPlay=0;
  const targetVolume=()=>sceneMusic===null?volume:settings.volume;
  const sceneKey=s=>JSON.stringify([s.tracks.map(t=>t.id),s.order,s.volume,s.repeat]);
  function cancelFade(){if(fadeTimer!==null){clearTimeout(fadeTimer);fadeTimer=null;}}
  function ramp(to,ms,done){
    cancelFade();
    if(ms<=0){audio.volume=to;done?.();return;}
    const from=audio.volume,start=Date.now();
    // A bounded, owner-local animation; one scheduled callback at a time.
    // Stop/pause/dispose and another transition cancel it immediately.
    function step(){
      fadeTimer=null;
      if(disposed)return;
      const f=Math.min(1,(Date.now()-start)/ms);
      audio.volume=from+(to-from)*f;
      if(f>=1)done?.();else fadeTimer=setTimeout(step,Math.min(25,Math.max(1,ms-(Date.now()-start))));
    }
    fadeTimer=setTimeout(step,Math.min(25,ms));
  }
  function installPending(autoplay=false,paused=false,fadeMs=0){
    if(!pendingSettings)return;
    cancelFade();++sequence;audio.pause();
    settings=pendingSettings;pendingSettings=null;activeTracks=settings.tracks;
    current=-1;bag=[];lastError=null;state=paused&&activeTracks.length?'paused':'stopped';
    audio.volume=targetVolume();
    if(autoplay&&activeTracks.length){
      fadeInAfterPlay=fadeMs;
      if(fadeMs>0)audio.volume=0;
      next();
    }
  }
  function draw() {
    if(!bag.length) {
      if(current>=0&&!settings.repeat)return -1;
      bag=activeTracks.map((_,i)=>i);
      for(let i=bag.length-1;settings.order==='shuffle'&&i>0;i--) {
        const r=random();
        const j=Math.min(i,Math.max(0,Math.floor((Number.isFinite(r)?r:0)* (i+1))));
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if(bag.length>1&&bag[0]===current) [bag[0],bag[1]]=[bag[1],bag[0]];
    }
    return bag.length?bag.shift():-1;
  }
  function failed(error,version) {
    if(disposed||sequence!==version||state!=='starting')return;
    lastError=error?.name??'MediaError';
    state=lastError==='NotAllowedError'?'blocked':'error';
    onError(error);
  }
  function play() {
    const version=++sequence;
    state='starting';lastError=null;
    try {
      // A fulfilled play() Promise, not an attempted call, proves playback.
      // Android can reject this after a legacy encounter confirmation dialog.
      Promise.resolve(audio.play()).then(()=>{
        if(!disposed&&sequence===version&&state==='starting'){
          state='playing';
          if(fadeInAfterPlay>0){const duration=fadeInAfterPlay;fadeInAfterPlay=0;
            if(!areaTransition)ramp(targetVolume(),duration);
          }
        }
      },error=>failed(error,version));
    }catch(error){failed(error,version);}
  }
  function next() {
    current=draw();
    if(current<0){state='stopped';return;}
    audio.src=assetUrl(activeTracks[current].file);
    // Assigning src and play() is sufficient; load() would restart the
    // resource and can interrupt a pending mobile media play request.
    play();
  }
  function ended() {
    if(!disposed&&(state==='playing'||state==='starting')){
      if(pendingSettings)installPending(true,false,300);else next();
    }
  }
  function mediaError() {
    const error=new Error('Exploration MP3 non decodable ou indisponible : '+audio.src);
    error.name='MediaError';
    failed(error,sequence);
  }
  audio.addEventListener('ended',ended);
  audio.addEventListener('error',mediaError);
  return Object.freeze({
    // Keep source audio audible at reduced volume while the real Portal owner
    // loads; never change the playlist before the destination is committed.
    beginAreaTransition({fadeMs=450,relativeVolume=.15}={}){
      if(disposed||areaTransition)return false;
      areaTransition=true;pendingSettings=null;fadeInAfterPlay=0;cancelFade();
      if(state==='playing'||state==='starting'){
        const low=targetVolume()*Math.max(0,Math.min(1,relativeVolume));
        ramp(Math.min(audio.volume,low),Math.max(0,Math.min(2000,fadeMs)));
      }
      return true;
    },
    finishAreaTransition(areaMusic,{allowPlayback=true,fadeMs=900}={}){
      if(disposed||!areaTransition)return false;
      areaTransition=false;cancelFade();
      const chosen=resolveAreaMusicSceneV1(areaMusic,sceneMusic,tracks);
      const duration=Number.isFinite(fadeMs)?Math.max(0,Math.min(2000,fadeMs)):900;
      if(sceneKey(chosen)===sceneKey(settings)){
        pendingSettings=null;
        if(!allowPlayback){++sequence;audio.pause();state=activeTracks.length?'paused':'stopped';audio.volume=targetVolume();return true;}
        if(activeTracks.length){
          if(state!=='playing'&&state!=='starting'){
            if(duration>0){audio.volume=0;fadeInAfterPlay=duration;}
            if(current<0)next();else play();
          }else ramp(targetVolume(),duration);
        }
        return true;
      }
      pendingSettings=chosen;
      if(!allowPlayback){installPending(false,true);return true;}
      if(state==='playing'||state==='starting'){
        // Fast loading still gets a brief fade down, not a hard cut.
        ramp(0,Math.min(450,duration/2),()=>installPending(true,false,duration));
      }else installPending(true,false,duration);
      return true;
    },
    setAreaMusic(areaMusic,{fadeMs=600}={}){
      if(disposed||areaTransition)return false;
      const chosen=resolveAreaMusicSceneV1(areaMusic,sceneMusic,tracks);
      if(sceneKey(chosen)===sceneKey(pendingSettings??settings))return false;
      if(sceneKey(chosen)===sceneKey(settings)){
        pendingSettings=null;cancelFade();audio.volume=targetVolume();return false;
      }
      pendingSettings=chosen;
      const playing=state==='playing'||state==='starting',paused=state==='paused';
      const duration=Number.isFinite(fadeMs)?Math.max(0,Math.min(2000,fadeMs)):600;
      if(playing&&duration>0)ramp(0,duration/2,()=>installPending(true,false,duration/2));
      else installPending(playing,paused,0);
      return true;
    },
    start() {
      if(disposed||areaTransition||!activeTracks.length||state==='playing'||state==='starting')return false;
      if(current<0) next();
      else play();
      return true;
    },
    pause() {
      if(disposed||state==='stopped'||state==='paused'||state==='blocked'||state==='error')return false;
      if(pendingSettings){installPending(false,true);return true;}
      cancelFade();fadeInAfterPlay=0;audio.volume=targetVolume();
      ++sequence;
      audio.pause();
      state='paused';
      return true;
    },
    resume() {
      if(disposed||areaTransition||!activeTracks.length||state==='playing'||state==='starting'||state==='stopped')return false;
      if(current<0)next();else play();
      return true;
    },
    stop() {
      if(disposed)return false;
      areaTransition=false;
      if(pendingSettings)installPending(false,false);
      cancelFade();fadeInAfterPlay=0;audio.volume=targetVolume();
      ++sequence;
      audio.pause();
      audio.currentTime=0;
      state='stopped';
      current=-1;
      bag=[];
      lastError=null;
      return true;
    },
    dispose() {
      if(disposed)return;
      cancelFade();pendingSettings=null;areaTransition=false;fadeInAfterPlay=0;
      ++sequence;
      audio.pause();
      audio.removeEventListener('ended',ended);
      audio.removeEventListener('error',mediaError);
      audio.removeAttribute?.('src');
      audio.load?.();
      current=-1;
      state='stopped';
      disposed=true;
    },
    get state(){return state;},
    get mediaVolume(){return audio.volume;},
    get areaTransition(){return areaTransition;},
    get lastError(){return lastError;},
    get mediaReadyState(){return audio.readyState??null;},
    get mediaCurrentTime(){return audio.currentTime??null;},
    get currentTrackId(){return current<0?null:activeTracks[current].id;}
  });
}
