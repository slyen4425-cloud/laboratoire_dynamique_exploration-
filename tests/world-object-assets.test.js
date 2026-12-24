import {AQUATIC_PACK,aquaticObjectIdentity,aquaticObjectPath} from '../src/assets/aquatic-object-pack-v1.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

import {
  listWorldObjectAssets,
  resolveWorldObjectAsset
} from '../src/assets/world-object-asset-adapter.js';
import {
  createImageAssetLoader
} from '../src/assets/image-asset-loader.js';
import {
  bridgeVisualRect,
  buildingDoorAnchorWorld,
  buildingFootprintRect
} from '../src/world/world-object-model.js';
import {
  normalizeWorldObjectPlacements,
  resolveWorldObjectPlacement
} from '../src/world/world-object-placement-model.js';

const BRIDGE_EXPECTED = Object.freeze({
  'object.bridge.wood.rustic_bank.01':
    './assets/exploration/objects/bridges/bridge_wood_rustic_bank_01.webp',
  'object.bridge.stone.medieval_bank.01':
    './assets/exploration/objects/bridges/bridge_stone_medieval_bank_01.webp',
  'object.bridge.wood.rope_bank.01':
    './assets/exploration/objects/bridges/bridge_wood_rope_bank_01.webp',
  'object.bridge.stone.moss_bank.01':
    './assets/exploration/objects/bridges/bridge_stone_moss_bank_01.webp'
});

const BUILDING_EXPECTED = Object.freeze({
  'object.building.house.fantasy_wood_stone.01':
    './assets/exploration/objects/buildings/building_house_fantasy_wood_stone_01.webp'
});

function assertCompleteWebP(bytes, label) {
  assert.ok(bytes.length >= 12, `${label}: file too small`);
  assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.equal(
    bytes.length,
    bytes.readUInt32LE(4) + 8,
    `${label}: truncated WebP binary`
  );
}

test('World Object Asset Adapter preserves four legacy bridges and 28 new views', () => {
  const assets = listWorldObjectAssets()
    .filter((asset) => asset.kind === 'bridge-visual' && !asset.id.includes('.japan_'));

  assert.equal(assets.length, 32);

  for (const [id, path] of Object.entries(BRIDGE_EXPECTED)) {
    const asset = resolveWorldObjectAsset(id);

    assert.equal(asset?.id, id);
    assert.equal(asset?.kind, 'bridge-visual');
    assert.equal(asset?.path, path);
    assert.equal(asset?.render?.rotationOffsetDeg, -90);
    assert.ok(asset?.render?.lengthScale > 1);
    assert.ok(asset?.render?.widthScale > 1);
  }

  assert.equal(resolveWorldObjectAsset('object.bridge.unknown'), null);
});

test('World Object Asset Adapter exposes the first Building visual', () => {
  const id = 'object.building.house.fantasy_wood_stone.01';
  const asset = resolveWorldObjectAsset(id);

  assert.equal(asset?.id, id);
  assert.equal(asset?.kind, 'building-visual');
  assert.equal(asset?.path, BUILDING_EXPECTED[id]);
  assert.equal(asset?.render?.rotationOffsetDeg, 0);
  assert.ok(asset?.render?.widthScale > 0);
  assert.ok(asset?.render?.heightScale > 0);
});

test('every WorldObject visual adapter path exists in the repository', async () => {
  const paths = [
    ...Object.values(BRIDGE_EXPECTED),
    ...Object.values(BUILDING_EXPECTED)
  ];

  for (const path of paths) {
    const repositoryPath = path.replace(/^\.\//, '');
    await access(new URL(`../${repositoryPath}`, import.meta.url));
  }
});

test('bridge manifest and semantic asset adapter stay in sync', async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL(
        '../assets/exploration/objects/bridges/manifest.v1.json',
        import.meta.url
      ),
      'utf8'
    )
  );

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.packId, 'bridge-visual-assets-v1');

  const manifestIds = new Set(
    manifest.files.map((item) => item.assetId)
  );
  const adapterIds = new Set(
    listWorldObjectAssets()
      .filter((item) => item.kind === 'bridge-visual' && !item.id.includes('.japan_'))
      .map((item) => item.id)
  );

  assert.deepEqual(manifestIds, adapterIds);
});

test('building manifest and semantic asset adapter stay in sync', async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL(
        '../assets/exploration/objects/buildings/manifest.v1.json',
        import.meta.url
      ),
      'utf8'
    )
  );

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.packId, 'building-visual-assets-v1');
  assert.equal(manifest.runtimeProfile, 'mobile-webp-384x384-q82');

  // This pack is additive: both official manifests jointly describe every
  // native building visual; neither manifest can silently override the other.
  const winter = JSON.parse(
    await readFile(
      new URL('../assets/exploration/objects/buildings/manifest.snow-houses.v1.json', import.meta.url),
      'utf8'
    )
  );
  assert.equal(winter.schemaVersion, 1);
  assert.equal(winter.packId, 'winter-houses-2p5d-10x3-v1');
  assert.equal(winter.files.length, 30);
  const city = JSON.parse(await readFile(new URL('../scripts/city-assets-20261130.json', import.meta.url), 'utf8'));
  const cityBuildings = city.files.filter(item=>item.kind==='building-visual').map(item=>({assetId:item.assetId,path:item.dest}));
  const aquaticBuildings=AQUATIC_PACK.files.filter(item=>item.kind==='building').map(item=>({assetId:aquaticObjectIdentity(item),path:aquaticObjectPath(item)}));
  const japan = JSON.parse(await readFile(new URL('../assets/exploration/objects/manifest.japan-village.v1.json', import.meta.url), 'utf8'));
  const japanBuildings = japan.files.filter(item=>item.kind==='building-visual');
  assert.equal(japanBuildings.length, 10);
  const allEntries = [...manifest.files, ...winter.files, ...japanBuildings, ...cityBuildings, ...aquaticBuildings];
  const manifestIds = new Set(allEntries.map((entry) => entry.assetId));
  const manifestPaths = new Set(allEntries.map((entry) => entry.path));
  assert.equal(manifestIds.size, allEntries.length, 'duplicate building visual asset ID');
  assert.equal(manifestPaths.size, allEntries.length, 'duplicate building visual file');
  const adapters = listWorldObjectAssets().filter((item) => item.kind === 'building-visual');
  const adapterIds = new Set(adapters.map((entry) => entry.id));
  assert.deepEqual(manifestIds, adapterIds);
  for (const entry of allEntries) {
    assert.equal(resolveWorldObjectAsset(entry.assetId)?.path, './' + entry.path);
    await access(new URL('../'+entry.path,import.meta.url));
  }
});

test('shared image loader loads WorldObject visuals with explicit lifecycle', async () => {
  const images = [];
  const loader = createImageAssetLoader({
    resolveAsset: resolveWorldObjectAsset,
    imageFactory: () => {
      const image = { onload: null, onerror: null, src: '' };
      images.push(image);
      return image;
    }
  });

  const loading = loader.load(['object.building.house.fantasy_wood_stone.01']);

  assert.equal(loader.status().loading, 1);
  assert.equal(
    images[0].src,
    BUILDING_EXPECTED['object.building.house.fantasy_wood_stone.01']
  );

  images[0].onload();
  const loadedStatus = await loading;

  assert.equal(loadedStatus.ready, 1);
  assert.equal(
    loader.get('object.building.house.fantasy_wood_stone.01'),
    images[0]
  );

  loader.dispose();
  assert.equal(loader.status().disposed, true);
});

test('changing Bridge definition visual never changes placement-owned transform', () => {
  const make = (objectDefinitionId) =>
    resolveWorldObjectPlacement(
      normalizeWorldObjectPlacements([
        {
          id: 'bridge-visual-swap',
          objectDefinitionId,
          transform: {
            x: 100,
            y: 200,
            rotationDeg: 37,
            scaleX: 1.7,
            scaleY: 0.8
          },
          overrides: {
            traversalSurfaceFeatureIds: [
              'river-1'
            ]
          }
        }
      ])[0]
    );

  const wood = make(
    'objectdef.bridge.wood.rustic_bank.01'
  );
  const stone = make(
    'objectdef.bridge.stone.moss_bank.01'
  );

  assert.deepEqual(
    bridgeVisualRect(wood),
    bridgeVisualRect(stone)
  );
  assert.notEqual(
    wood.visual.assetId,
    stone.visual.assetId
  );
});

test('Building intrinsic visual, footprint and anchors come from one catalog definition', () => {
  const placement =
    normalizeWorldObjectPlacements([
      {
        id: 'building-visual-source',
        objectDefinitionId:
          'objectdef.building.house.fantasy_wood_stone.01',
        transform: {
          x: 300,
          y: 400,
          rotationDeg: 22,
          scaleX: 1.2,
          scaleY: 0.9
        }
      }
    ])[0];

  const building =
    resolveWorldObjectPlacement(
      placement
    );

  assert.equal(
    'visual' in placement,
    false
  );
  assert.equal(
    building.visual.assetId,
    'object.building.house.fantasy_wood_stone.01'
  );
  assert.ok(
    buildingFootprintRect(building)
  );
  assert.ok(
    buildingDoorAnchorWorld(
      building,
      'main-door'
    )
  );
});

test('required WorldObject asset failure is explicit and never replaced by another visual', async () => {
  const loader = createImageAssetLoader({
    resolveAsset: resolveWorldObjectAsset,
    imageFactory: () => ({ onload: null, onerror: null, src: '' })
  });

  const status = await loader.load(['object.building.unknown']);

  assert.equal(status.missing, 1);
  assert.equal(status.ready, 0);
  assert.equal(loader.get('object.building.unknown'), null);
  assert.equal(loader.state('object.building.unknown'), 'missing');
});

test('all declared WorldObject WebP binaries are complete', async () => {
  const paths = [
    ...Object.values(BRIDGE_EXPECTED),
    ...Object.values(BUILDING_EXPECTED)
  ];

  for (const path of paths) {
    const repositoryPath = path.replace(/^\.\//, '');
    const bytes = await readFile(
      new URL(`../${repositoryPath}`, import.meta.url)
    );

    assertCompleteWebP(bytes, path);
  }
});

test('bridge manifest hashes and byte sizes match runtime binaries', async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL(
        '../assets/exploration/objects/bridges/manifest.v1.json',
        import.meta.url
      ),
      'utf8'
    )
  );

  for (const item of manifest.files) {
    const bytes = await readFile(
      new URL(`../${item.path}`, import.meta.url)
    );
    const sha256 = createHash('sha256').update(bytes).digest('hex');

    assert.equal(bytes.length, item.bytes, `${item.assetId}: byte size mismatch`);
    assert.equal(sha256, item.sha256, `${item.assetId}: sha256 mismatch`);
  }
});

test('building manifest hash and byte size match runtime binary', async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL(
        '../assets/exploration/objects/buildings/manifest.v1.json',
        import.meta.url
      ),
      'utf8'
    )
  );

  for (const item of manifest.files) {
    const bytes = await readFile(
      new URL(`../${item.path}`, import.meta.url)
    );
    const sha256 = createHash('sha256').update(bytes).digest('hex');

    assert.equal(bytes.length, item.bytes, `${item.assetId}: byte size mismatch`);
    assert.equal(sha256, item.sha256, `${item.assetId}: sha256 mismatch`);
  }
});

test('image loader can force cache revision without changing adapter authority', async () => {
  const images = [];
  const loader = createImageAssetLoader({
    resolveAsset: resolveWorldObjectAsset,
    cacheRevision: 'building-v1-assets-2026-10-02',
    imageFactory: () => {
      const image = { onload: null, onerror: null, src: '' };
      images.push(image);
      return image;
    }
  });

  const id = 'object.building.house.fantasy_wood_stone.01';
  const loading = loader.load([id]);

  assert.equal(
    images[0].src,
    BUILDING_EXPECTED[id] + '?rev=building-v1-assets-2026-10-02'
  );

  images[0].onload();
  const status = await loading;

  assert.equal(status.ready, 1);
  assert.equal(resolveWorldObjectAsset(id).path, BUILDING_EXPECTED[id]);
});


test('image loader never appends cache revision to data URLs', async () => {
  const dataUrl = 'data:image/png;base64,VEVTVA==';
  const images = [];
  const loader = createImageAssetLoader({
    resolveAsset: (assetId) =>
      assetId === 'actor.user.preview.01'
        ? {
            id: assetId,
            kind: 'map-actor-source',
            path: dataUrl
          }
        : null,
    cacheRevision: 'runtime-map-actor-v1',
    imageFactory: () => {
      const image = { onload: null, onerror: null, src: '' };
      images.push(image);
      return image;
    }
  });

  const loading = loader.load(['actor.user.preview.01']);

  assert.equal(images[0].src, dataUrl);

  images[0].onload();
  const status = await loading;

  assert.equal(status.ready, 1);
  assert.equal(status.errors, 0);
});
