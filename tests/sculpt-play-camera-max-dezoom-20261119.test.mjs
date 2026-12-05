import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCULPT_PLAY_CAMERA_ZOOM,sculptPlayableCameraZoom}
 from '../src/render/sculpt-camera-projection.js';
const page=readFileSync(new URL('../src/sculpt-lab-main.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../sculpt-lab.html',import.meta.url),'utf8');

test('showcase player cannot zoom out farther than 200% while zoom in remains available',()=>{
 assert.equal(SCULPT_PLAY_CAMERA_ZOOM.min,.5);
 for(const desired of [-999,0,.1,.32,.49,.5])
  assert.equal(sculptPlayableCameraZoom(desired),.5);
 for(const desired of [.51,1,1.75,2,2.4])
  assert.equal(sculptPlayableCameraZoom(desired),desired);
 assert.equal(sculptPlayableCameraZoom(6),2.4);
 assert.equal(sculptPlayableCameraZoom(Number.NaN),SCULPT_PLAY_CAMERA_ZOOM.default);
});

test('both wheel and zoom slider clamp in native Tester and Adventure, not in the map editor',()=>{
 assert.match(page,/const requestedZoom=zoom\*\(event\.deltaY>0\?\.90:1\.1\)/);
 assert.match(page,/zoom=navigationTesting\?sculptPlayableCameraZoom\(requestedZoom,sculptMaxDezoom\):/);
 assert.match(page,/Math\.max\(\.32,Math\.min\(2\.4,requestedZoom\)\)/);
 assert.match(page,/zoom=navigationTesting\?sculptPlayableCameraZoom\(desiredZoom,sculptMaxDezoom\):desiredZoom/);
 assert.match(page,/if\(navigationTesting\)\$\('zoom'\)\.value=String\(Math\.round\(zoom\*100\)\)/);
 assert.match(page,/if\(navigationTesting\)centerNavigationCamera\(\)/);
 assert.match(page,/const old=zoom;/);
 assert.match(html,/id="zoom" type="range" min="32" max="240"/,
  'editor can still zoom out for authoring; gameplay clamp belongs only in native input');
});

test('fixed playable angle and creator initial zoom remain separate',()=>{
 assert.match(page,/const sculptCreatorCameraAngle=35;/);
 assert.match(page,/sculptCameraGameView\(sculptCreatorCameraAngle\)/);
 assert.match(page,/sculptCameraInteriorView\(navigationTesting\?sculptCreatorCameraAngle:Number/);
 assert.match(page,/navigationTesting=true;\s*\$\('navigation-camera-angle'\)\.value=String\(sculptCreatorCameraAngle\)/);
 assert.match(page,/\$\('navigation-camera-angle'\)\.disabled=true/);
 assert.match(page,/sculptCameraView\(\$\('camera-view'\)\.value\)/);
 assert.match(page,/cameraInitialZoomFromAdventurePlayUrlV1\(window\.location\.search\)/);
 assert.match(page,/function navigationCameraZoom\(\)/);
 assert.match(page,/navigation-camera-zoom'\)\.addEventListener\('input'/);
});

import {cameraMaxDezoomFromAdventurePlayUrlV1} from '../src/play/exploration-creator-camera-v1.js';
test('adventure limit is scoped, backwards compatible and enforced by native zoom',()=>{
 for(const limit of [100,150,200,250,300]){
  const query='?play=1&adventureSession=example&cameraMaxDezoom='+limit;
  assert.equal(cameraMaxDezoomFromAdventurePlayUrlV1(query),limit);
  assert.equal(sculptPlayableCameraZoom(.1,limit),100/limit);
  assert.equal(sculptPlayableCameraZoom(2.4,limit),2.4);
 }
 for(const query of ['','?play=1&cameraMaxDezoom=300','?adventureSession=example&cameraMaxDezoom=300','?play=1&adventureSession=example&cameraMaxDezoom=999','?play=1&adventureSession=example&cameraMaxDezoom=155'])assert.equal(cameraMaxDezoomFromAdventurePlayUrlV1(query),200);
 assert.match(page,/sculptPlayableCameraZoom\(Number\(\$\('navigation-camera-zoom'\)\.value\)\/100\|\|1\.75,sculptMaxDezoom\)/);
});
