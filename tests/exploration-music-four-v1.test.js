import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createExplorationSoundtrackV1,EXPLORATION_TRACKS_V1,explorationSoundtrackSceneV1,explorationSoundtrackAssetIdV1} from '../src/audio/exploration-soundtrack-v1.js';

const expected=[
  {file:'exploration-01.mp3',size:2601992,sha:'c3a0cfffa5f022c4f1c23b8eaa7673a61781669f400c7a38bbeb9572c64a3657'},
  {file:'exploration-02.mp3',size:2614951,sha:'5a10067b885ab5c1fa99ec9b8337679903bd294679b636991d9a1fd4e98868d7'},
  {file:'exploration-03.mp3',size:2367277,sha:'ec94c86e82861899dd1f6771794acfa6c0645a4e8d6f545338f3875f06ee8ad8'},
  {file:'exploration-04.mp3',size:2199373,sha:'2b9374c98e41a2343fe01027101f48e3443b87ee0043d107f585be7ffe657ce6'},
  {file:'exploration-05.mp3',size:1531916,sha:'b76dee447f05d5a6c5fb6b2f1b52cecc4004ac3d6ecb0ab649044a1cd75b4360'},
  {file:'exploration-06.mp3',size:2487212,sha:'160be860c34a63ecb6cee0f19c1182157ba8c5c008bcbb8592b101e9fc095c08'},
  {file:'exploration-07.mp3',size:2386412,sha:'5f16eb51eef00104f9cf8e993810616eb390e8831578dc5d033419daa7dbaedf'},
  {file:'exploration-08.mp3',size:2031020,sha:'fff9c93efeec3940a09472123e4295fa0ad074c8419710b29d9c6af0c6f3990f'},
  {file:'exploration-09.mp3',size:1296620,sha:'20b39862dd768060928886c21135f0edda8236953a091ee85bb9f9a1a1d49d84'},
  {file:'exploration-10.mp3',size:2280140,sha:'930410fb84fc1613d5336471d3ad67fb9908ea9102b78efa3e9a735f24967ef6'},
  {file:'exploration-11.mp3',size:2444012,sha:'931fa2abd6fa5d5e37cd9df97cedf84fdd2afbfe3bc2af69de26a0dadc2e3931'},
  {file:'exploration-12.mp3',size:3053420,sha:'6370f7f3be3f22e4d99860649afaede556d030afa9a083c894c3b8581dc08786'},
  {file:'exploration-13.mp3',size:3051692,sha:'f00e3cf6e230ff52924e40140cac167aaa0ef249071dc450cead192e623323bd'}
];

test('thirteen distinct playable public listening copies, verified against the private transcode manifest',()=>{
  assert.deepEqual(EXPLORATION_TRACKS_V1.map(t=>t.file),expected.map(t=>t.file));
  for(const x of expected){
    const bytes=readFileSync(new URL('../assets/runtime/audio/exploration-v1/'+x.file,import.meta.url));
    assert.equal(bytes.length,x.size,'missing or truncated '+x.file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),x.sha,'modified audio '+x.file);
    assert.equal(bytes.toString('ascii',0,3),'ID3');
  }
});

test('shuffle plays all default adventure tracks without an immediate repeat; pause and resume preserve current song',async()=>{
  let player;
  class FakeAudio {
    constructor(){this.listeners=new Map();this.plays=[];this.currentTime=0;player=this;}
    addEventListener(name,fn){this.listeners.set(name,fn);}
    removeEventListener(name){this.listeners.delete(name);}
    load(){}
    play(){this.plays.push(this.src);return Promise.resolve();}
    pause(){this.paused=true;}
    removeAttribute(name){if(name==='src')this.src='';}
    fire(name){this.listeners.get(name)?.();}
  }
  const session=createExplorationSoundtrackV1({
    AudioCtor:FakeAudio,random:()=>0,assetUrl:file=>'https://example.org/audio/'+file
  });
  assert.equal(session.state,'stopped');
  assert.equal(session.start(),true);
  assert.equal(session.start(),false);
  const heard=[session.currentTrackId];
  const count=explorationSoundtrackSceneV1(null).tracks.length;
  assert.equal(count,7);
  for(let i=0;i<count*3-1;i++){player.fire('ended');heard.push(session.currentTrackId);}
  for(let i=0;i<3;i++)assert.equal(new Set(heard.slice(i*count,(i+1)*count)).size,count);
  assert.ok(heard.every((id,i)=>!i||id!==heard[i-1]),'no adjacent repeated tracks');
  const before=session.currentTrackId;
  assert.equal(session.pause(),true);assert.equal(session.state,'paused');
  assert.equal(session.resume(),true);assert.equal(session.currentTrackId,before);
  assert.equal(session.stop(),true);assert.equal(session.state,'stopped');
  assert.equal(session.currentTrackId,null);
  session.dispose();
  assert.equal(player.listeners.has('ended'),false);
  assert.equal(session.start(),false,'disposed music cannot restart');
});

test('music resume only follows battle; no additional sound activation button',()=>{
  const code=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
  assert.match(code,/explorationSoundtrack\.start\(\)/);
  assert.match(code,/explorationSoundtrack\.pause\(\)/);
  assert.match(code,/explorationSoundtrack\.resume\(\)/);
  assert.match(code,/explorationSoundtrack\.stop\(\)/);
  assert.match(code,/if\(navigationTesting\)explorationSoundtrack\.resume\(\)/);
  assert.match(code,/window\.addEventListener\('pagehide',\(\)=>explorationSoundtrack\.dispose\(\)/);
});

test('Android media rejection remains observable and retries with the next trusted gesture',async()=>{
  let player,playCount=0;
  const errors=[];
  class PolicyAudio {
    constructor(){player=this;this.events=new Map();this.currentTime=0;}
    addEventListener(name,callback){this.events.set(name,callback);}
    removeEventListener(name){this.events.delete(name);}
    play(){
      playCount++;
      if(playCount===1)return Promise.reject(Object.assign(new Error('gesture required'),{name:'NotAllowedError'}));
      return Promise.resolve();
    }
    pause(){}
    removeAttribute(){}
  }
  const session=createExplorationSoundtrackV1({
    AudioCtor:PolicyAudio,assetUrl:file=>'https://example.org/'+file,onError:e=>errors.push(e.name)
  });
  assert.equal(session.start(),true);
  await Promise.resolve();await Promise.resolve();
  assert.equal(session.state,'blocked','a rejected play must not be reported as audible');
  assert.equal(session.lastError,'NotAllowedError');
  assert.deepEqual(errors,['NotAllowedError']);
  const song=session.currentTrackId;
  assert.equal(session.start(),true,'the next real gesture may re-attempt this exact song');
  await Promise.resolve();await Promise.resolve();
  assert.equal(session.state,'playing');
  assert.equal(session.currentTrackId,song);
  assert.equal(playCount,2);
  session.dispose();
  assert.equal(player.events.has('error'),false);
});

test('Tester starts audio before native confirmation and first-paint module URLs are versioned',()=>{
  const code=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
  
  // The real handler is wired through the project's canonical $ helper.
  const handler=code.slice(code.indexOf("$('navigation-toggle').addEventListener('click'"));
  assert.ok(handler.indexOf('explorationSoundtrack.start()') < handler.indexOf('setNavigationTesting(!navigationTesting)'), 'music activation must precede consent dialog');
  assert.match(code,/retryExplorationAudioFromGesture/);
  assert.match(code,/document.addEventListener\('pointerdown',retryExplorationAudioFromGesture/);
  const html=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');
  assert.match(html,/exploration-mobile-real-play-r2/);
});

test('registry accepts additional app tracks while default adventure can exclude optional titles',()=>{
 const tracks=[...EXPLORATION_TRACKS_V1.slice(0,4),
  {id:'exploration-5',file:'exploration-05.mp3'},
  {id:'exploration-6',file:'exploration-06.mp3',defaultEnabled:false}];
 const defaultScene=explorationSoundtrackSceneV1(null,tracks);
 assert.equal(defaultScene.tracks.length,5);
 assert.equal(defaultScene.tracks.at(-1).id,'exploration-5');
 const id=explorationSoundtrackAssetIdV1(tracks.at(-1));
 const selected={tracks:[id,'gensrpg:music:exploration:01'],order:'sequence',volume:.5,fadeMs:0,repeat:true};
 assert.deepEqual(explorationSoundtrackSceneV1(selected,tracks).tracks.map(x=>x.id),['exploration-6','exploration-1']);
 assert.throws(()=>explorationSoundtrackSceneV1({...selected,tracks:['gensrpg:music:exploration:99']},tracks),/Unknown/);
 assert.throws(()=>explorationSoundtrackSceneV1({...selected,tracks:[id,id]},tracks),/unique/);
 assert.throws(()=>explorationSoundtrackSceneV1(null,[...tracks,tracks[0]]),/duplicate/);
});

test('all nine new titles are selectable; only the three exploration titles join default adventure',()=>{
 const newTracks=EXPLORATION_TRACKS_V1.slice(4);
 assert.equal(newTracks.length,9);
 assert.deepEqual(explorationSoundtrackSceneV1(null).tracks.map(x=>x.id),Array.from({length:7},(_,i)=>'exploration-'+(i+1)));
 const ids=newTracks.map(explorationSoundtrackAssetIdV1);
 assert.deepEqual(explorationSoundtrackSceneV1({tracks:ids,order:'sequence',volume:.45,fadeMs:0,repeat:true}).tracks,newTracks);
});

import {normalizeAreaMusicV1,resolveAreaMusicSceneV1} from '../src/audio/exploration-soundtrack-v1.js';
import {normalizeWorldArea} from '../src/world/world-area-model.js';
import {setAreaMusicV1} from '../src/builder/world-builder-draft.js';
test('WorldArea music is additive, scoped and uses only approved IDs',()=>{
 const one='gensrpg:music:exploration:05',two='gensrpg:music:exploration:11';
 const music={mode:'local',tracks:[one,two],order:'sequence'};
 const raw={id:'area-a',kind:'exterior',width:1200,height:800};
 const draft={areas:[raw,{...raw,id:'area-b'}]};
 const next=setAreaMusicV1(draft,'area-a',music);
 assert.deepEqual(normalizeWorldArea(next.areas[0]).music,music);
 assert.equal(normalizeWorldArea(next.areas[1]).music,undefined);
 assert.equal(draft.areas[0].music,undefined);
 assert.deepEqual(normalizeWorldArea(JSON.parse(JSON.stringify(next.areas[0]))).music,music);
 assert.equal(setAreaMusicV1(next,'area-a',{mode:'default'}).areas[0].music,undefined);
 assert.deepEqual(resolveAreaMusicSceneV1(music,null).tracks.map(t=>t.id),['exploration-5','exploration-11']);
 assert.equal(resolveAreaMusicSceneV1({mode:'silent'},null).tracks.length,0);
 assert.throws(()=>normalizeAreaMusicV1({...music,tracks:[one,one]}));
 assert.throws(()=>normalizeAreaMusicV1({...music,tracks:['https://example.org/a.mp3']}));
 assert.throws(()=>normalizeAreaMusicV1({...music,tracks:[]}));
});
test('one player retains unchanged playlist, loops local tracks, restores default and silence',async()=>{
 class AudioStub{
  constructor(){this.listeners={};this.currentTime=0;this.volume=1;this.calls=0;}
  addEventListener(k,fn){this.listeners[k]=fn;}removeEventListener(k){delete this.listeners[k];}
  play(){this.calls++;return Promise.resolve();}pause(){}removeAttribute(){}load(){}
 }
 let instance;class Audio extends AudioStub{constructor(){super();instance=this;}}
 const s=createExplorationSoundtrackV1({AudioCtor:Audio,random:()=>0});
 const a={mode:'local',tracks:['gensrpg:music:exploration:05','gensrpg:music:exploration:11'],order:'sequence'};
 s.setAreaMusic(a,{fadeMs:0});s.start();await Promise.resolve();
 assert.equal(s.currentTrackId,'exploration-5');
 instance.currentTime=12;const calls=instance.calls;
 assert.equal(s.setAreaMusic({...a,tracks:[...a.tracks]},{fadeMs:0}),false);
 assert.equal(instance.calls,calls);assert.equal(instance.currentTime,12);
 instance.listeners.ended();await Promise.resolve();assert.equal(s.currentTrackId,'exploration-11');
 s.pause();s.resume();await Promise.resolve();assert.equal(s.currentTrackId,'exploration-11');
 instance.listeners.ended();await Promise.resolve();assert.equal(s.currentTrackId,'exploration-5');
 s.setAreaMusic({mode:'silent'},{fadeMs:0});assert.equal(s.currentTrackId,null);assert.equal(s.start(),false);
 s.setAreaMusic(undefined,{fadeMs:0});s.start();await Promise.resolve();
 assert.ok(s.currentTrackId);assert.notEqual(s.currentTrackId,'exploration-11');s.dispose();
});

test('transition fade cannot resurrect music during combat pause or disposal',async()=>{
 class AudioStub{
  constructor(){this.listeners={};this.currentTime=0;this.volume=1;this.calls=0;}
  addEventListener(k,fn){this.listeners[k]=fn;}removeEventListener(k){delete this.listeners[k];}
  play(){this.calls++;return Promise.resolve();}pause(){}removeAttribute(){}load(){}
 }
 let instance;class Audio extends AudioStub{constructor(){super();instance=this;}}
 const s=createExplorationSoundtrackV1({AudioCtor:Audio});
 const local=id=>({mode:'local',tracks:['gensrpg:music:exploration:'+id],order:'sequence'});
 s.setAreaMusic(local('05'),{fadeMs:0});s.start();await Promise.resolve();
 s.setAreaMusic(local('11'),{fadeMs:100});s.pause();
 const calls=instance.calls;await new Promise(r=>setTimeout(r,150));
 assert.equal(instance.calls,calls);assert.equal(s.state,'paused');
 s.resume();await Promise.resolve();assert.equal(s.currentTrackId,'exploration-11');
 s.setAreaMusic(local('05'),{fadeMs:100});
 await new Promise(r=>setTimeout(r,150));assert.equal(s.currentTrackId,'exploration-5');assert.equal(instance.volume,.45);
 s.setAreaMusic(local('11'),{fadeMs:100});s.dispose();
 const disposedCalls=instance.calls;await new Promise(r=>setTimeout(r,150));assert.equal(instance.calls,disposedCalls);
});

test('portal loading keeps source low until arrival, resumes same song or fades in destination',async()=>{
 class AudioStub{
  constructor(){this.listeners={};this.currentTime=0;this.volume=1;this.calls=0;}
  addEventListener(k,fn){this.listeners[k]=fn;}removeEventListener(k){delete this.listeners[k];}
  play(){this.calls++;return Promise.resolve();}pause(){}removeAttribute(){}load(){}
 }
 let instance;class Audio extends AudioStub{constructor(){super();instance=this;}}
 const s=createExplorationSoundtrackV1({AudioCtor:Audio});
 const local=id=>({mode:'local',tracks:['gensrpg:music:exploration:'+id],order:'sequence'});
 s.setAreaMusic(local('05'),{fadeMs:0});s.start();await Promise.resolve();
 instance.currentTime=15;const calls=instance.calls;
 s.beginAreaTransition({fadeMs:0});
 assert.equal(s.areaTransition,true);assert.ok(instance.volume<.11&&instance.volume>0);
 assert.equal(s.currentTrackId,'exploration-5');assert.equal(s.start(),false);
 s.finishAreaTransition(local('05'),{fadeMs:0});
 assert.equal(s.areaTransition,false);assert.equal(instance.currentTime,15);assert.equal(instance.calls,calls);assert.equal(instance.volume,.45);
 s.beginAreaTransition({fadeMs:0});s.finishAreaTransition(local('11'),{fadeMs:0});await Promise.resolve();
 assert.equal(s.currentTrackId,'exploration-11');assert.equal(instance.volume,.45);
 s.beginAreaTransition({fadeMs:0});s.finishAreaTransition({mode:'silent'},{fadeMs:0});
 assert.equal(s.currentTrackId,null);assert.equal(s.start(),false);
 s.beginAreaTransition({fadeMs:0});s.finishAreaTransition(local('05'),{fadeMs:0,allowPlayback:false});
 assert.equal(s.state,'paused');assert.equal(s.currentTrackId,null);
 s.resume();await Promise.resolve();assert.equal(s.currentTrackId,'exploration-5');
 s.beginAreaTransition({fadeMs:100});s.stop();await new Promise(r=>setTimeout(r,150));
 assert.equal(s.areaTransition,false);assert.equal(instance.volume,.45);assert.equal(s.state,'stopped');s.dispose();
});

test('destination fade begins after actual play promise, not during decoding',async()=>{
 let player,resolvePlay;
 class AudioStub{
  constructor(){player=this;this.volume=1;this.listeners={};this.currentTime=0;}
  addEventListener(k,v){this.listeners[k]=v;}removeEventListener(k){delete this.listeners[k];}
  play(){return new Promise(resolve=>{resolvePlay=resolve;});}
  pause(){}removeAttribute(){}load(){}
 }
 const s=createExplorationSoundtrackV1({AudioCtor:AudioStub});
 s.start();resolvePlay();await Promise.resolve();
 s.beginAreaTransition({fadeMs:0});
 s.finishAreaTransition({mode:'local',tracks:['gensrpg:music:exploration:11'],order:'sequence'},{fadeMs:90});
 await new Promise(r=>setTimeout(r,140));
 assert.equal(s.state,'starting');assert.equal(player.volume,0);
 resolvePlay();await Promise.resolve();assert.equal(player.volume,0);
 await new Promise(r=>setTimeout(r,150));assert.equal(s.state,'playing');assert.equal(player.volume,.45);
 s.dispose();
});

test('Ronso variants resolve independently in local maps and are never default-enabled',()=>{
 const ids=EXPLORATION_TRACKS_V1.slice(-2).map(explorationSoundtrackAssetIdV1);
 assert.deepEqual(EXPLORATION_TRACKS_V1.slice(-2).map(t=>t.title),['Le peuple Ronso chante (Mashup)','Le peuple Ronso chante (Mashup) (1)']);
 assert.ok(EXPLORATION_TRACKS_V1.slice(-2).every(t=>t.defaultEnabled===false));
 for(const id of ids){
  const scene=resolveAreaMusicSceneV1({mode:'local',tracks:[id],order:'sequence'},null);
  assert.deepEqual(scene.tracks.map(explorationSoundtrackAssetIdV1),[id]);
 }
 assert.deepEqual(resolveAreaMusicSceneV1({mode:'local',tracks:ids,order:'sequence'},null).tracks.map(explorationSoundtrackAssetIdV1),ids);
});
