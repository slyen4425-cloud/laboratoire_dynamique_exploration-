import {mountChampionArenaControls} from './ui/champion-arena-controls.js';
import {championArenaIdentityV1} from './world/champion-arena.js';
import {createSculptObjectInteractionControlsV1} from './ui/sculpt-object-interaction-controls-v1.js';
import {mountWorldQuickQuestV1} from './builder/world-quick-quest-ui-v1.js';
import {mountSculptZoneEventsV1} from './ui/sculpt-zone-events-controls-v1.js';
import {createSculptZoneEventDialogV1} from './ui/sculpt-zone-event-dialog-v1.js';
import {createSculptZoneEventsV1} from './play/sculpt-zone-events-v1.js';
import {QUEST_CATCH_RANGE_V1} from './play/world-quest-progression-runtime-v1.js';
import {createQuestProgressionClientV1} from './play/quest-progression-client-v1.js';
import {assetQuestItemIdV1} from './world/quest-progression-v1.js';
import {worldProgressionPlacementRefV1,dialogueGiftQuestIdV1} from './world/world-quest-progression-v1.js';
import {mountNpcDialogueChoicesEditorV1} from './ui/npc-dialogue-choices-editor-v1.js';
import {createTesterQuestLocksV1,testerGateHintV1} from './play/tester-quest-locks-v1.js';
import {mountSculptQuestJournalV1} from './ui/sculpt-quest-journal-v1.js';
import {mountSculptPlayCompassV1} from './ui/sculpt-play-compass-v1.js';
import {mountPlayerTutorialV1} from './play/player-tutorial-v1.js';
import {normalizeWorldTutorialV1,TUTORIAL_STEPS_V1,TUTORIAL_DEFAULT_TEXTS_V1} from './world/tutorial-settings-v1.js';
import {normalizeExplorationHudV1,explorationHudShowsV1} from './world/exploration-hud-settings-v1.js';
import {explorationOutskirtsNeutralV1} from './play/exploration-outskirts-neutral-v1.js';
import {normalizeExplorationRenderV1} from './world/exploration-render-settings-v1.js';
import {createExploration3DControllerV1} from './play/exploration-3d-controller-v1.js';
import {roadBorderField} from './render/road-border-renderer-v1.js';
import {roadBorderLines} from './render/road-border-contour-v3.js';
import {createExploration3DSnapshotV1} from './play/exploration-3d-snapshot-v1.js';
import {nearestSculptObjectInteractionV1,objectInteractionDescriptorV1,objectInteractionPreviewV1,objectInteractionKeyV1,createObjectInteractionStateQueryV1,EXPLORATION_OBJECT_INTERACTION_COMMITTED_V1} from './play/sculpt-object-interaction-runtime-v1.js';
import {mountNpcWildBehaviorControlsV1} from './actors/npc-wild-behavior-controls-v1.js';
import {projectDefeatedPlacedWildV1} from './actors/npc-wild-defeat-projection-v1.js';
import {projectRecruitedNpcsV1} from './actors/npc-recruited-projection-v1.js';
// Self-contained optional heightfield experiment. Never changes the live 2D Builder.
import {createMaterialRegistry} from './materials/material-registry.js';
import {materialPackV1} from './materials/material-pack-v1.js';
import {resolveMaterialAsset} from './assets/material-asset-adapter.js';
import {sculptSoftLiftAt,sculptSoftPictureLiftAt,sculptSoftUnlift,sculptSoftHillAt,appendSculptSoftHill,removeSculptSoftHillAt,sculptSoftHillMinRadius,SCULPT_SOFT_HILL_MAX_HEIGHT,SCULPT_SOFT_HILL_MAX_DEPTH,SCULPT_SOFT_HILL_MAX_RADIUS,SCULPT_SOFT_HILL_LIMIT} from './world/sculpt-soft-hills-v1.js';
import {reliefPersonalMaterials,sculptNavigationWaterSupports,SCULPT_TERRAIN_MAX_LEVEL,createSculptTerrain,sculptDemo,applySculptStroke,applySculptWaterStroke,setSculptWaterAnimation,sculptBrushFootprint,applySculptNavigationBlockStroke,applySculptOcclusionStroke,appendSculptNavigationAllowedCorridor,removeSculptNavigationAllowedCorridorAt,sculptWaterAt,serializeSculptTerrain,importSculptTerrain,sculptHeightAt,sculptFaces,appendSculptSphere,removeSculptSphereAt,sculptSphereAt,sculptSphereDisplacementAt,sculptTerrainRampProjections,appendSculptTerrainRamp,removeSculptTerrainRampAt} from './world/sculpt-height-model.js?rev=terrain-sixteen-author-maps-three-v1-repaired-20261115-living-water-author-atlas-v1-nav-brush-20261130-map-occlusion-20261204-soft-hills-v1';
import {clipSculptLocalHeroV1,interiorWallSlices} from './render/sculpt-local-hero-occlusion-v1.js?rev=room-partition-20261212';
import {drawSculptLivingWaterLayer,drawSculptWaterSupport,SCULPT_TILE,drawSculptTerrain,drawSculptBrushPreview,SCULPT_PREVIEW_RIBBONS,SCULPT_ROCK_PALETTES} from './render/sculpt-height-renderer.js?rev=sculpt-whole-hill-v61-sphere-v76-volume-r2-frustum-r9-depth-r11-altitude-r12-grass-corners-hero-r13-square-corners-r14-cliff-occlusion-20261115-living-water-author-atlas-v1-seamless-20261128-organic-preview-r5-foreground-water-c4-status-north-c5-depth-c6-plane-c7-multi-c8-core-boundary-c9-existing-maps-c10-organic-water-shore-20261130-editor-brush-perf-20261130-painted-snow-path-cache-base-ground-ux-hero-occlusion-20261202-soft-hills-v1';
import {RELIEF_PRESETS,normalizeReliefSettings,normalizeWorldOrganicReliefV1} from './world/world-organic-relief-v1.js?rev=per-area-v1';
import {loadAnimatedSurfaceAtlas,SURFACE_RENDER_FPS,SURFACE_TILE,animatedSurfaceSprite,surfaceMaterialFrame} from './render/animated-surface-sprites-v1.js';
import {SCULPT_WATER_MATERIAL_IDS,DEFAULT_SCULPT_WATER_MATERIAL,sculptWaterMaterialCells} from './world/sculpt-water-materials-v1.js';
import {drawSculptSphereCursor,drawSculptSphereGround,sculptSphereVisualContact} from './render/sculpt-sphere-mesh.js?rev=real-spherical-v76-volume-r2-frustum-r9-depth-r11-altitude-r12';
import {resolveSculptCliffAtlasUrl,cliffAtlasTheme} from './render/sculpt-cliff-atlas.js';
import {resolveSculptCliffHDUrl,sculptCliffHDReady,sculptCliffHDLayers} from './render/sculpt-cliff-hd.js';
import {shouldPaintSculptNavigationFrame} from './render/sculpt-navigation-frame-pacing.js';
import {sculptCameraView,sculptCameraProject,sculptCameraProjectBridgeFoot,sculptCameraProjectBridgeCorridor,sculptCameraWorldInput,sculptCameraBounds,sculptCameraScreenToWorld,sculptCameraGameView,sculptCameraInteriorView,sculptInteriorBillboardKindV1,sculptCameraFollowActor,sculptPlayableCameraZoom} from './render/sculpt-camera-projection.js?rev=interior-v79-r3d-actor-follow';
import {cameraInitialZoomFromAdventurePlayUrlV1,cameraMaxDezoomFromAdventurePlayUrlV1} from './play/exploration-creator-camera-v1.js';
import {readCaptureLoadingArtSceneV1,createCaptureLoadingArtCycleV1,mountCaptureLoadingArtCrossfadeV1} from './play/exploration-loading-art-v1.js';
import {clampSculptNavigationCameraToTerrainV1,sculptExteriorFringeCameraBoundsV1,sculptExteriorSouthEdgeAtActorV1} from './render/sculpt-navigation-camera-clamp-v1.js';
import {sculptPlayableBoundaryOutlineV1} from './render/sculpt-playable-boundary-outline-v1.js';
import {sculptFringeResolvedPaintSurfaceV1} from './render/sculpt-fringe-visual-surface-v1.js';
import {sculptNpcScreenUiPositionV1} from './render/sculpt-npc-screen-ui-position-v1.js';
import {
  createSculptDecorativeFringeV1,normalizeSculptDecorativeFringeV1,
  paintSculptDecorativeFringeV1,paintSculptDecorativeFringeSurfaceV1,
  sculptDecorativeFringeCellIsOuterV1
} from './world/sculpt-decorative-fringe-v1.js';
import {createSculptPlaySceneReadinessCacheV1} from './play/sculpt-play-scene-readiness-cache-v1.js';
import {createSculptNeighborWarmupV1,freezeSculptPlayWorldV1} from './play/sculpt-neighbor-warmup-v1.js';
import {waitForSculptVisualImageV1,waitForSculptVisualSetV1,withSculptReadinessDeadlineV1} from './play/sculpt-play-visual-readiness-v1.js';
import {drawSculptSkyBackdrop,drawSculptInteriorBackdrop} from './render/sculpt-sky-backdrop.js';
import {normalizeSculptBorderPreview,resolveSculptBorderBiome,
  drawSculptBorderExtension,drawSculptDistantBorders
} from './render/sculpt-border-scenery-v1.js';
import {stepMovement} from './core/movement.js?rev=bridge-grade-v69-deck-v70-rails-v71-north-r2-sphere-v76-stairs-v78-ramp-v77-hero-occlusion-20261202';
import {SCULPT_NAVIGATION_PROBE_DEFAULTS,sculptNavigationSample,sculptNavigationCellAllowed,sculptNavigationBlockDetail,sculptSphereProjectionBlock,sculptBridgeDeckAt,sculptBridgeDeckHeight} from './core/sculpt-navigation-collision.js?rev=sculpt-stairs-dynamic-height-v78-ramp-v77-nav-brush-20261130-hero-occlusion-20261202-bridge-rails-20261204';
import {sculptStairHeightAt,sculptStairCorridor} from './core/sculpt-stair-traversal.js?rev=natural-ramp-v77';
import {sculptRampVisualMesh} from './render/sculpt-ramp-renderer.js?rev=terrain-native-v77-r2';
import {normalizeWorldArea} from './world/world-area-model.js?rev=interior-r3c-wall-materials';
import {INTERIOR_DOOR_ASSETS,INTERIOR_CONNECTOR_ASSETS,INTERIOR_WALL_MATERIALS} from './world/interior-material-catalog.js';
import {circleFitsWorldAreaBoundary,worldAreaBoundaryPoints,pointInWorldAreaBoundary,clampInteriorDoorPoint,interiorDoorArtworkAnchor,interiorDoorDragPoint,INTERIOR_DOOR_CLEARANCE,INTERIOR_DOOR_MAX_ART_OFFSET,INTERIOR_DOOR_SOUTH_EXTENSION} from './world/world-area-geometry.js';
import {sculptInteriorShapeId,sculptInteriorBoundary,resizeSculptInterior} from './world/sculpt-interior-layout.js?rev=interior-r3c-shapes';
import {appendInteriorWall,removeInteriorWallNear,INTERIOR_WALL_LIMIT,snapInteriorWallPoint} from './world/interior-wall-model.js';
import {clipRoomSurface,interiorEnvelopeEdges,drawSculptInteriorWalls,interiorWallTile,interiorWallDecorationGeometry,interiorWallDecorationContains,moveInteriorWallDecoration} from './render/sculpt-interior-walls.js?rev=interior-envelope-depth-20261212-wall-placement-20261212-direct-placement-20261213';
import {SCULPT_EXTERIOR_AREA_ID,SCULPT_INTERIOR_LIMIT,
 SCULPT_INTERIOR_TEMPLATE_LIMIT,SCULPT_INTERIOR_FLOOR_LIMIT,createSculptInteriorArea,createSculptUpperFloor,updateSculptInterior,updateSculptInteriorDoor,updateSculptFloorConnector,
 serializeSculptInteriors,importSculptInteriors,sculptInteriorTransition,sculptInteriorAvailablePortal,
 normalizeSculptInteriorTemplates,createSculptInteriorTemplate,
 applySculptInteriorTemplate} from './world/sculpt-interior-area-link.js?rev=interior-v79-r3d-connector-rotation-wall-placement-20261212';
import {sculptPreviewCollisionCatalog} from './core/sculpt-preview-object-collisions.js?rev=sculpt-bridge-crossing-v55-deck-v70-rails-v71-ramp-v77-contact-library-20261202';
import {sculptNavigationFrameSteps} from './core/sculpt-navigation-frame-clock.js';
import {sculptVisualHeightStep} from './core/sculpt-visual-height-step.js';
import {sculptAltitudeVisualState} from './render/sculpt-altitude-visual.js?rev=hero-depth-v76-r13-base100-restored-20261214';
import {createVirtualStick} from './input/virtual-stick.js';
import {resolveMapActorAsset,createMapActorAssetResolver} from './assets/map-actor-asset-adapter.js';
import {createImageAssetLoader} from './assets/image-asset-loader.js';
import {createCaptureActorPreviewProviderV1} from './capture/capture-actor-preview-loader-v1.js';
import {createPlacedMapActorView} from './actors/placed-map-actor-view.js';
import {nearestAggressiveTrainerV1,nearestDialogNpcV1,NPC_TRAINER_ROSTER_LIMIT_V1,NPC_PATROL_MODES_V1,normalizeNpcMovementV1,npcFragmentRewardChoicesV1} from './actors/map-actor-npc-settings-v1.js?rev=dialogue-choices-v1';
import {createNpcWanderRuntimeV1} from './actors/npc-wander-runtime-v1.js';
import {loadCaptureShowcaseEncounterSourceV1} from './capture/capture-showcase-encounter-source-v1.js';
import {createMapActorVisualPreparer} from './assets/map-actor-visual-preparer.js';
import {createMapActorRenderer} from './render/map-actor-renderer.js';
import {normalizeMapActorVisual} from './actors/map-actor-visual-model.js';
import {createUserHeroStoreV1} from './storage/user-hero-store-v1.js';
import {createUserNpcStoreV1} from './storage/user-npc-store-v1.js';
import {createSculptGroundStoreV1,sculptGroundContentKeyV1,sculptGroundDrawingVersionV1} from './storage/sculpt-ground-raster-store-v1.js';
import {createUserNpcAssetResolverV1,resolvePlacedNpcDefinitionsV1} from './actors/user-npc-definition-v1.js';
import {createExplorationUniverseWorkspaceStorageV1} from './storage/exploration-universe-workspace-storage-v1.js';
import {createUserHeroAssetResolverV1} from './actors/user-hero-definition-v1.js';
import {createDefaultAdventureHeroLoaderV1} from './actors/default-adventure-hero-v1.js';
import {readScopedAdventureHeroSelectionV1,readScopedAdventureHeroDisplayNameV1} from './actors/scoped-adventure-hero-v1.js';
import {resolveWorldObjectAsset} from './assets/world-object-asset-adapter.js?rev=waterfalls-v3';
import {worldObjectSupportsLift3DV1} from './world/world-object-lift3d-v1.js';
import {WORLD_OBJECT_IMMERSION_DEFAULT_V1,worldObjectSupportsImmersionV1,sculptObjectWaterImmersionV1} from './world/world-object-immersion-v1.js';
import {drawImmersedWorldObjectV1,worldObjectImmersionOffsetV1} from './render/world-object-immersion-renderer-v1.js';
import {drawWorldObjectSprite} from './render/world-object-frame-selector.js?rev=waterfalls-v3';
import {createSculptNeighborGroundCacheV1} from './render/sculpt-neighbor-ground-cache-v1.js';
import {createSculptMaterialFrameCacheV1} from './render/sculpt-material-frame-cache-v1.js';
import {drawWorldObjectContactShadowV1} from './render/world-object-renderer.js';
import {createSculptStaticVisualBoundsCacheV1,sculptStaticVisualOutsideV1} from './render/sculpt-static-visual-bounds-v1.js';
import {createSculptStaticSpriteCacheV1} from './render/sculpt-static-sprite-cache-v1.js';
import {worldObjectDrawDepthV1} from './render/world-object-depth-v1.js';
import {solidDecorBehindHeroV1} from './render/sculpt-solid-contact-depth-v1.js';
import {worldObjectObstacleRect} from './world/world-object-model.js';
import {createSculptDecorPortionCacheV1,sculptDecorPortionsActiveV1} from './render/sculpt-decor-portion-cache-v1.js?rev=object-depth-20261202';
import {normalizeWorldLightingV1,normalizeAreaLightingV1,resolveAreaLightingV1,WORLD_LIGHTING_DEFAULT_V1,WORLD_FOG_DEFAULT_V1,WORLD_WEATHER_DEFAULT_V1} from './world/world-lighting-v1.js';
import {drawSculptWeatherV1} from './render/sculpt-weather-v1.js';
import {drawSculptWarmLightV1,drawSculptWorldCloudShadowsV1,drawSculptAtmosphericFogV1} from './render/sculpt-world-lighting-v1.js';
import {normalizeWorldObjectShadowSettingsV1,WORLD_OBJECT_SHADOW_DEFAULT_V1,normalizeWorldObjectShadowProfilesV1,worldObjectShadowProfileForAssetV1,setWorldObjectShadowProfileV1} from './world/world-object-shadow-settings-v1.js?rev=shadow-model-profiles-20261115';
import {createSculptPlayObjectDrawCacheV1,createSculptPlayVisualRectCacheV1,createSculptFringeObjectDrawCacheV1} from './render/sculpt-play-object-draw-cache-v1.js?rev=object-depth-20261202';
import {prepareSculptBridgeImage} from './assets/sculpt-bridge-alpha.js?rev=sculpt-bridge-foot-clean-v58';
import {objectDefinitionCatalogV1} from './objects/object-definition-catalog.js?rev=sculpt-bridge-crossing-v55-deck-v70-rails-v71-waterfalls-v3-ramp-v77';
import {createObjectLibraryPicker} from './objects/object-library-picker-v1.js';
import {mountSculptGraphicImport} from './assets/sculpt-graphic-import-controls-v1.js?rev=contact-library-20261202';
import {loadSculptGraphicCatalog,assertSculptWorldGraphicsAvailableV1} from './assets/sculpt-graphic-catalog-v1.js?rev=contact-library-20261202';
import {createObjectLibraryLayoutControls} from './objects/object-library-layout-controls-v1.js';
import {mountSculptObjectOcclusionControlsV1} from './ui/sculpt-object-occlusion-controls-v1.js';
import {replaceObjectOcclusionMaskV1,objectOcclusionMaskRegionsV1} from './world/world-object-occlusion-mask-v1.js';
import {resolveWorldObjectPlacement,resolveWorldObjectPlacements,worldObjectDefaultDepthZV1,normalizeWorldObjectPlacements,normalizeWorldObjectPlacement} from './world/world-object-placement-model.js?rev=sculpt-bridge-crossing-v55-deck-v70-rails-v71-waterfalls-v3-ramp-v77-contact-library-20261202-object-defaults-map-occlusion-20261204-sprite-atelier';
import {sculptObjectVisualRect,findSculptVisualObjectAtPoint,sculptObjectSurfaceLevel,sculptObjectSurfaceCellAtPoint} from './render/sculpt-object-picking.js?rev=sculpt-bridge-deck-anchor-v67-deck-v70-rails-v71-directions-v72-stairs-dynamic-v78-ramp-v77-object-depth-20261202-soft-hills-v1';
import {sculptBridgeForegroundRegions,sculptBridgeDiagonalForegroundPolygon,sculptBridgeVisualFootLift,sculptBridgeDeckArtShift} from './render/sculpt-bridge-deck-layers.js?rev=sculpt-bridge-deck-anchor-v67-mask-v68-vertical-v73-diagonal-20261204';
import {isBlocked,createWorldObjectCollisionCacheV1} from './core/collision.js?rev=sculpt-bridge-crossing-v60-deck-v70-rails-v71-north-r2-sphere-v76-stairs-v78-hero-occlusion-20261202-contact-library-20261202';
import {SCULPT_OBJECT_LIMIT,sculptObjectCanOccupyCell,listSculptPlaceableDefinitions,appendSculptPreviewObject,
  updateSculptPreviewObject,sculptPreviewVariants,
  removeSculptPreviewObject,findSculptPreviewObjectNear,serializeSculptPreviewScene,updateSculptPreviewObjectDepthGroupV1,updateSculptPreviewObjectLift3DV1,
  importSculptPreviewScene,createBlankSculptPreviewScene,
  appendSculptPreviewActor,removeSculptPreviewActorAt,
  findSculptPreviewActorNear,updateSculptPreviewActor} from './world/sculpt-scene-preview.js?rev=sculpt-bridge-tactile-v64-deck-v70-rails-v71-axes-v72-waterfalls-v3-stairs-visible-r15-ramp-v77-dense-forest-20261115-object-depth-20261202-sprite-atelier';
import {isVegetationDefinition,variedObjectScale} from './objects/object-size-variation-v1.js?rev=vegetation-size-v1';
import {createRoadEditControls} from './builder/road-edit-controls-v1.js';
import {ROAD_BORDER_ASSETS} from './render/road-border-renderer-v1.js';
import {routeKnotsFromPoints} from './world/road-edit-geometry-v1.js';
import {resolveSculptSurfaceMaterial,createSculptSurface,normalizeSculptSurface,appendSculptSurfaceStroke,removeSculptSurfaceAt,eraseSculptSurfaceStroke,
  SCULPT_SURFACE_MATERIALS,sculptEncounterFamilyForMaterial,alignSculptSurfaceEncounterFamilies} from './world/sculpt-surface-paint.js';
import {terrainFamilyRegistry} from './world/terrain-family-registry.js';
import {drawSquareSurfaceStrokePath} from './world/surface-brush-geometry.js';

import {createCaptureCreatureCatalogProvider} from './capture/capture-creature-catalog-provider.js';
import {
  loadCaptureAuthorEncounterBundleV1,
  projectCaptureShowcaseEncounterSourceV1
} from './capture/capture-showcase-encounter-source-v1.js';
import {readScopedAdventurePlayingPartyV1} from './encounters/adventure-playing-party-v1.js';
import {acquireAdventureEncounterLeaseV1,requestAdventureCombatHostV1} from './encounters/adventure-combat-host-client-v1.js';
import {consumeCombatResult,readCombatHandoff} from './encounters/combat-handoff-store.js';
import {readScopedAdventurePublishedEncountersV1} from './encounters/adventure-published-encounters-v1.js';
import {createEncounterController} from './encounters/encounter-controller.js';
import {resolveTerrainFamilyAtPoint} from './encounters/terrain-family-resolver.js';
import {normalizeAreaEncounterLocalRules} from './encounters/area-encounter-local-rules.js';
import {terrainEncounterStrokeContainsPoint} from './encounters/terrain-family-resolver.js';
import {normalizeTerrainFamilyEncounterConfig} from './encounters/terrain-family-encounter-config.js';
import {setAreaEncounterRandomEnabled,updateTerrainFamilyEncounterProfile,
  setTerrainFamilyEncounterElementEnabled} from './builder/world-builder-draft.js?rev=preset-travel-encounters-v2';
import {createSculptEncounterArea,sculptPreviewEncounterConfig} from './encounters/sculpt-encounter-area-adapter.js';
import {snapshotFromEncounterIntent} from './encounters/encounter-bridge.js';
import {createCaptureEncounterSnapshot} from './encounters/capture-encounter-contract.js';
import {resolveEncounterCombatArenaIdsV1} from './encounters/encounter-combat-arena-v1.js';
import {loadCombatArenaOptionsV1} from './capture/combat-arena-options-v1.js';
import {mountAreaCombatArenaControlsV1} from './ui/area-combat-arena-controls-v1.js';
import {editAreaCombatArenaSelectionV1} from './world/world-combat-arena-v1.js';
import {launchCombatHandoffNavigation} from './encounters/combat-handoff-navigation.js';
import {resolveExplorationCombatReturn} from './encounters/combat-return.js';
import {createImmersiveEncounterHostV1} from './encounters/immersive-encounter-host-v1.js';
import {createCaptureCombatWarmupV1} from './encounters/capture-combat-warmup-v1.js';
import {createExplorationSoundtrackV1} from './audio/exploration-soundtrack-v1.js?rev=area-music-portal-v1';
import {findTriggeredPortal,findPortalEnteredDuringMove,applyPortalTransition,resolvePortalTriggerPoint,buildingDoorCounterpart,isManualBuildingPortal,resolvePortalWaypoint} from './world/portal-model.js';
import {createSculptMapPreset,saveSculptMapPreset,readSculptMapPresets,
  addImportedSculptMapPreset,importSculptMapPreset,
  deleteSculptMapPreset,clearPersonalSculptMapPresets} from './builder/sculpt-map-preset-library.js?rev=author-maps-three-v1';
import {sculptWorldAreaScene,saveSculptWorldArea,snapshotSculptWorldAreaForRecovery,
  placeSculptWorldPortal,placeSculptWorldSpawn,setSculptWorldPortalLabel,setSculptWorldPortalAppearance,
  ensureFreeWorldInitialSpawnV1,linkSculptWorldBuildingInteriorV1,growSculptWorldInteriorV1,SCULPT_WORLD_TILE,SCULPT_WORLD_LIMIT} from './builder/sculpt-world-area-link.js';
import {markersForSculptWorldArea,pickSculptWorldEditorMarkerV1} from './builder/sculpt-world-portal-markers.js';
import {describeWorldAreaSpawnsForEditorV1,describeWorldAreaIncomingPortalsForEditorV1} from './builder/sculpt-world-spawn-controls-v1.js';
import {openWorldDocumentReleaseAccessV1} from './storage/world-document-release-access-v1.js';
import {installWorldExternalBackupPanelV1} from './storage/world-document-external-backup-panel-v1.js';
import {createSculptWorldPersistenceV1,installSculptWorldAutosaveV1} from './storage/sculpt-world-persistence-v1.js';
import {readExplorationPlay,createExplorationPlayProgressWriter,playWorldFingerprint,explorationPlayNavigationKey} from './play/exploration-play-session.js';
import {resolveScopedPlayWorldV1} from './play/exploration-play-world-resolution-v1.js';
import {emitExplorationPlayNavigationCommittedV1
} from './play/exploration-play-events-v1.js';
import {createExplorationPeerVisualProjectionV1,EXPLORATION_PEER_SNAPSHOT_EVENT_V1,
 EXPLORATION_PEER_RECEIVER_READY_EVENT_V1,
 explorationPeerOverlapVisualOffsetV1
} from './play/exploration-peer-visual-projection-v1.js';
import {listAvailableSculptMapPresets,builtinSculptMapPresets} from './builder/sculpt-builtin-map-presets.js?rev=author-maps-three-v1';
import {renderSculptMapPresetChoicesV1} from './builder/sculpt-map-preset-choices-ui-v1.js?rev=library-ux-20261118';
import {createWorldBuilderDraft,addTerrainFamilyDefinition,updateTerrainFamilyElementChance,connectWorldAreas,ensureWorldPortalIndependentArrivalV1,initializeWorldPresetEncounters,validateWorldBuilderDraft} from './builder/world-builder-draft.js?rev=preset-travel-encounters-v2';
import {worldInteriorHouseDoors,worldInteriorFloors,worldInteriorFloorPortals,worldInteriorHouseExit,
  addWorldInteriorFloor,changeWorldInteriorConnector,changeWorldInteriorDoor}
  from './builder/sculpt-world-interior-floors-v1.js?rev=restore-world-interior-tools-20261115';
import {makePlayableZoneRoute,playableExteriorArea} from './builder/sculpt-playable-zone-route.js?rev=preset-travel-encounters-v2';
import {encounterConfigNeedsExplicitInitialization} from './builder/preset-encounter-defaults.js';
import {installSculptTouchCameraV1} from './ui/sculpt-mobile-shell-v1.js?rev=mobile-shell-v1';

const $=id=>document.getElementById(id);

// One visible toolbar entry opens the EXISTING atelier accordion; no duplicate
// controls or secondary settings state is stored outside the HTML details.
const sculptSettingsPanel=$('sculpt-settings');
const sculptSettingsToggle=$('sculpt-settings-toggle');
if(sculptSettingsPanel&&sculptSettingsToggle){
  const syncSculptSettingsToggle=()=>{
    const open=sculptSettingsPanel.open;
    sculptSettingsToggle.setAttribute('aria-expanded',String(open));
    sculptSettingsToggle.textContent=open?'✕ Réglages':'⚙ Réglages';
  };
  sculptSettingsToggle.addEventListener('click',()=>{
    sculptSettingsPanel.open=!sculptSettingsPanel.open;
    syncSculptSettingsToggle();
  });
  sculptSettingsPanel.addEventListener('toggle',syncSculptSettingsToggle);
  syncSculptSettingsToggle();
}

const interiorToolsToggle=$('interior-tools-toggle');
const interiorToolsDetails=$('interior-controls-details');
function setInteriorInspectorOpen(open){
  if(!interiorToolsToggle||!interiorToolsDetails)return; // V80 frozen markup has no contextual toggle.
  interiorToolsDetails.open=Boolean(open&&!$('interior-area-bar').hidden);
  interiorToolsToggle.setAttribute('aria-expanded',String(interiorToolsDetails.open));
}
if(interiorToolsToggle&&interiorToolsDetails){
interiorToolsToggle.addEventListener('click',()=>{
  if(sculptSettingsPanel)sculptSettingsPanel.open=false;
  setInteriorInspectorOpen(!interiorToolsDetails.open);
});
interiorToolsDetails.addEventListener('toggle',()=>{
  interiorToolsToggle.setAttribute('aria-expanded',String(interiorToolsDetails.open));
});
for(const id of ['mode-ground','mode-water','mode-objects','mode-waypoints','mode-characters','mode-surface','mode-encounters','navigation-toggle','sculpt-settings-toggle','new-map-toggle']){
  $(id)?.addEventListener('click',()=>setInteriorInspectorOpen(false));
}
}

const sculptUniverseId=new URLSearchParams(window.location.search).get('universe');
const scopedPlayBoot=new URLSearchParams(window.location.search);
const canOpenPlayRevisionFirst=scopedPlayBoot.get('play')==='1'&&
 scopedPlayBoot.has('adventureSession')&&scopedPlayBoot.get('worldAssembler')!=='1';
// Existing immutable revisions must remain playable even when the editor's
// mutable archive cannot open. Only legacy recovery needs its native owner.
const openSculptAuthoringAccess=async()=>await openWorldDocumentReleaseAccessV1({
 storage:window.localStorage,sessionStorage:window.sessionStorage,universeId:sculptUniverseId});
const sculptWorldAccess=canOpenPlayRevisionFirst?null:await openSculptAuthoringAccess();
const worldStorage=sculptUniverseId===null?window.localStorage:
 createExplorationUniverseWorkspaceStorageV1(window.localStorage,sculptUniverseId);
// Only the official Capture host may supply a SoundtrackProject Map scene;
 // the native Explorer still owns all decoding and playback.
let captureMapMusicScene=null;
const soundtrackParam=new URLSearchParams(window.location.search).get('soundtrackMusic');
if(soundtrackParam!==null){
  try {
    if(soundtrackParam.length>2000)throw new Error('Map soundtrack config too large');
    captureMapMusicScene=JSON.parse(soundtrackParam);
  }catch(error){
    console.warn('Configuration musicale Capture ignorée :',error);
  }
}
let explorationSoundtrack;
try{explorationSoundtrack=createExplorationSoundtrackV1({sceneMusic:captureMapMusicScene});}
catch(error){
 console.warn('Configuration Map non reconnue : lecture Exploration historique maintenue',error);
 explorationSoundtrack=createExplorationSoundtrackV1();
}
window.__sculptExplorationSoundProbe=()=>Object.freeze({
  state:explorationSoundtrack.state,track:explorationSoundtrack.currentTrackId,
  lastError:explorationSoundtrack.lastError,
  mediaReadyState:explorationSoundtrack.mediaReadyState,
  mediaCurrentTime:explorationSoundtrack.mediaCurrentTime,
  volume:explorationSoundtrack.mediaVolume,transitioning:explorationSoundtrack.areaTransition
});
window.addEventListener('pagehide',()=>explorationSoundtrack.dispose(),{once:true});
// If Chrome Android rejects the first attempt (for instance after a native
// confirmation dialog), the next actual movement or keyboard gesture resumes
// the SAME player. No fake clicks, timers, or extra audio button.
function retryExplorationAudioFromGesture(event) {
  if(event.isTrusted===false||!navigationTesting||
      (explorationSoundtrack.state!=='blocked'&&explorationSoundtrack.state!=='error'))return;
  explorationSoundtrack.start();
}
document.addEventListener('pointerdown',retryExplorationAudioFromGesture,{capture:true});
document.addEventListener('keydown',retryExplorationAudioFromGesture,{capture:true});
const canvas=$('sculpt-canvas'),ctx=canvas.getContext('2d',{alpha:false});
const registry=createMaterialRegistry(materialPackV1);
let sculptGraphics=null;
const activeSculptObjectCatalog=()=>sculptGraphics?.catalog??objectDefinitionCatalogV1;
const activeSculptCollisionCatalog=()=>sculptGraphics?.collisionCatalog??sculptPreviewCollisionCatalog;
const activeSculptMaterialRegistry=()=>sculptGraphics?.materialRegistry??registry;
const sculptGraphicContext=()=>({catalog:activeSculptObjectCatalog(),materialRegistry:activeSculptMaterialRegistry()});
const sculptMaterialAsset=id=>sculptGraphics?.resolveMaterialAsset(id)??resolveMaterialAsset(id);
const sculptObjectAsset=id=>sculptGraphics?.resolveObjectAsset(id)??resolveWorldObjectAsset(id);
// Local assets use the canonical WorldArea serializer. Keep personal placement
// out of standalone interiors and frange until those codecs are migrated.
const localGraphicPlacementEnabled=()=>!sculptPlayRequested&&!activeInteriorId&&!sculptWorldCurrentInterior();
let terrain=sculptDemo(),selectedMode='dig',drawing=false,strokeUndo=null;
// V79: one active area at a time. Detached exterior snapshot is a temporary
// editor view of the SAME scene while an interior is open, not a second terrain.
let sculptInteriors=Object.freeze([]),outsideAreaSnapshot=null,activeInteriorId=null;
// World-linked authoring uses exactly one world document. Active terrain is
// transient editor state until committed back to its own WorldArea.
let sculptWorldDraft=null,sculptWorldAreaId=null,sculptWorldPortalPlacement=null;
let sculptWorldPersistence=null;
let sculptWorldAreaMounted=false; // derived from a successful canonical 2.5D WorldArea mount
let sculptInteriorTemplates=Object.freeze([]);
let interiorWallMode=null,interiorWallStart=null,interiorWallPreview=null;
let interiorWallGesture=null,interiorDoorMoving=false,interiorDoorGesture=null,interiorDoorPreview=null;
let interiorArtGesture=null,interiorArtSelection=null;
let interiorWallHistory=[],interiorWallRedo=[];
let interiorConnectorMode=false,interiorConnectorGesture=null,interiorConnectorPreview=null;
const SCULPT_INTERIOR_TEMPLATE_STORAGE='gensrpg-exploration-sculpt-room-templates-v1';
let rampStart=null,rampEnd=null,rampGesture=null;
// Editor-only state: mask remains saved on the ONE SculptTerrain, never in this UI.
let navigationMaskEditing=null,navMaskGesture=null,navAllowStart=null;
let lastCell='',strokePoints=[],history=[],redoHistory=[],currentTexture=null,zoom=1,pan={x:0,y:0};
let hoverCell=null,previewSummary=null,lastRenderStats=null;
let spherePreviewDismissed=false;
let editorKind='ground',lastGroundMode='dig',lastWaterMode='water-fill';
let precisionCell=null,precisionDragging=false;
let nativeFullscreenEntered=false;
let objectEditing=false,waypointsEditing=false,placedObjects=Object.freeze([]),objectHistory=[],objectRedo=[];
let stairTraceMode=false,stairTraceOwnerId=null,stairTraceStart=null,stairTraceGesture=null;
 // A standalone Sculpt preview can export the same official profile format;
 // the WorldBuilder path instead edits its ONE canonical world record.
 let sculptStandaloneShadowProfiles=Object.freeze([]);
 let sculptStandaloneLighting=null,sculptLightingPreview=undefined;
 let shadowProfileHistory=[],shadowProfileRedo=[];
let actorSubmode=false,placedActors=Object.freeze([]),actorHistory=[],actorRedo=[];
// A single transient runtime projection; WorldArea.actors is never advanced by gameplay.
const npcWanderRuntime=createNpcWanderRuntimeV1({move:stepMovement});
let npcWanderElapsed=0,npcWanderAggressiveNearId=null;
function npcActorsWithDefinitions(){
  const authored=resolvePlacedNpcDefinitionsV1(placedActors,
    captureActorProvider?.resolveDefinition??(()=>null));
  // Victory is a Capture-owned receipt; hide only defeated wild actors in
  // this authenticated game/area, never in the author's editable WorldArea.
  const remaining=projectDefeatedPlacedWildV1(authored,
    scopedEncounter?.party?.wildVictories??[],
    activeInteriorId??sculptWorldAreaId);
  // A character NPC who joined the team (same name as a team member) leaves
  // the map in this saved game only; the authored WorldArea is unchanged.
  return projectRecruitedNpcsV1(remaining,scopedEncounter?.party??null,
    id=>sculptEncounterCatalog?.resolveCreature?.(id)?.name??null);
}
function gameplayPlacedActors(){
  const actors=npcActorsWithDefinitions();
  return navigationTesting?npcWanderRuntime.project(actors).concat(escortFollowerActors()):actors;
}
// Escorted characters walk a short step behind the player, on every map.
const ESCORT_GAP=46,escortTrail=new Map();
function escortFollowerActors(){
  if(!sculptPlayActive||!navActor||!sculptWorldAreaId||!questProgressionClient?.ready())return [];
  const now=performance.now();
  return questProgressionClient.followers().flatMap((row,index)=>{
    const [placed]=resolvePlacedNpcDefinitionsV1([row.placement],captureActorProvider?.resolveDefinition??(()=>null));
    if(!placed?.npc)return [];
    const key=row.questId,gap=ESCORT_GAP*(index+1);
    let at=escortTrail.get(key);
    if(!at||at.areaId!==sculptWorldAreaId||Math.hypot(at.x-navActor.x,at.y-navActor.y)>gap*6)
      escortTrail.set(key,at={areaId:sculptWorldAreaId,x:navActor.x,y:navActor.y+gap,directionX:0,directionY:1,movedAt:-Infinity});
    const dx=navActor.x-at.x,dy=navActor.y-at.y,distance=Math.hypot(dx,dy);
    if(distance>gap+.5){
      at.x+=dx/distance*(distance-gap);at.y+=dy/distance*(distance-gap);
      at.directionX=dx/distance;at.directionY=dy/distance;at.movedAt=now;
    }
    return [{...placed,id:'escort:'+row.homeAreaId+':'+placed.id,escort:true,x:at.x,y:at.y,
      directionX:at.directionX,directionY:at.directionY,moving:now-at.movedAt<150}];
  });
}
// Reaching the destination is reported once; the save owner checks it again.
let escortArrivalRetryAt=0;
function reportEscortArrival(){
  if(!sculptPlayActive||!navActor||!questProgressionClient?.ready()||performance.now()<escortArrivalRetryAt)return;
  const row=questProgressionClient.arrivedFollower(sculptWorldAreaId,navActor.x,navActor.y);
  if(row&&requestQuestCommand({kind:'escort',targetId:row.targetId}))escortArrivalRetryAt=performance.now()+3000;
}
let actorSelectedId=null,npcRouteDraft=null,npcRouteGesture=null,actorDrag=null;
let captureActorProvider=null,captureActorRenderer=null,captureActorImageLoader=null;
let captureActorPreparer=null,npcMediaResolver=null;
const authoredNpcStore=createUserNpcStoreV1();
let authoredNpcRecords=Object.freeze([]),npcCatalogRefreshPending=false;
let npcOfficialCreatures=Object.freeze([]);
let npcCatalogLoading=false;
let npcMerchantEditorContext=null;
let npcRewardChoices=Object.freeze([]),npcRewardRequestId=null;
let surface=createSculptSurface(),surfaceEditing=false,surfaceDrawing=false;
// Same WorldArea authoring data; fringe cells are never passed to Collision World.
let decorativeFringe=null,fringeEditing=false,fringeGesture=null;
let fringeSurfaceGesture=null,fringeObjectDrag=null;
// Unsaved visual fallback is derived from the authoritative WorldArea terrain;
// painting the ring explicitly still creates the only persistent fringe.
let visualFringeTerrain=null,visualFringeAreaId=null,visualFringeCache=null;
let fringeHistory=[],fringeRedo=[];
const fringeRasterCache=new Map();
window.__sculptFringeProbe=()=>Object.freeze({
  available:false,mounted:!!sculptWorldDraft&&sculptWorldAreaMounted&&!activeInteriorId,
  visible:false,
  editing:fringeEditing,active:!!decorativeFringe,
  chunks:decorativeFringe?.chunks.length??0,
  objects:decorativeFringe?.objects.length??0,
  levelSum:decorativeFringe?.chunks.reduce((sum,c)=>
    sum+c.terrain.levels.reduce((a,b)=>a+b,0),0)??0,
  initialWidth:terrain.width,initialHeight:terrain.height,
  margin:0,pan:{...pan},zoom,
  bounds:cameraBounds(),
  navigationTesting
});
// The frozen V80 HTML lacks the newer semantic palette. The shared module
// supports its existing WorldSurface authoring without a second control path.
const surfaceBaseFamilySelect=$('surface-base-family');
const surfacePaintFamilySelect=$('surface-family');
if(Boolean(surfaceBaseFamilySelect)!==Boolean(surfacePaintFamilySelect))
  throw Error('Incomplete terrain family palette in sculpt editor HTML');
// In World Builder, the canonical WorldDocument defines custom families.
// Standalone Sculpt / V80 continue to use the historical defaults.
const sculptTerrainFamilies=()=>sculptWorldDraft?.terrainFamilies?.length
  ?sculptWorldDraft.terrainFamilies:terrainFamilyRegistry.list();
let sculptPaintFamilyManuallyChosen=false;
function refreshSculptTerrainFamilySelectors(){
  if(!surfaceBaseFamilySelect)return;
  const families=sculptTerrainFamilies();
  const ids=new Set(families.map(f=>f.id));
  const preferredPaint=surfacePaintFamilySelect.value;
  for(const selector of [surfaceBaseFamilySelect,surfacePaintFamilySelect]){
    const desired=selector===surfaceBaseFamilySelect
      ?surface.baseTerrainFamilyId:preferredPaint;
    selector.replaceChildren(...families.map(f=>new Option(f.label,f.id)));
    selector.value=ids.has(desired)?desired:
      (ids.has(surface.baseTerrainFamilyId)?surface.baseTerrainFamilyId:families[0]?.id??'');
  }
}
if(surfaceBaseFamilySelect){
  refreshSculptTerrainFamilySelectors();
  surfacePaintFamilySelect.value=sculptEncounterFamilyForMaterial($('surface-material').value,activeSculptMaterialRegistry())??surface.baseTerrainFamilyId;
  surfacePaintFamilySelect.addEventListener('change',()=>{sculptPaintFamilyManuallyChosen=true;});
}
let surfaceStrokePoints=[],surfaceLastCell='',surfaceHistory=[],surfaceRedo=[];
let surfaceGesture=null,roadEditControls=null;
const roadBorderImagePromises=new Map();
const surfacePaintImages=new Map();
let objectSelectedId=null,objectDrag=null;
let shadowControlsOwnerId=null; // UI identity only; WorldObject owns the settings.
const objectImages=new Map(),availableObjects=[...listSculptPlaceableDefinitions()];
let objectLibraryPicker=null,objectLibraryLayoutControls=null,objectOcclusionControls=null;
// Frame state is owned once before image callbacks register. Decoding can
// finish while this ES module is suspended at top-level await; never queue a
// draw until all canvas/WorldArea/camera dependencies have initialized.
let framePending=false;
let sculptBootReady=false;
let initialRibbonImagesReady=Promise.resolve(),initialSphereImagesReady=Promise.resolve();
const interiorVisualImages=new Map();
for(const visual of [...INTERIOR_DOOR_ASSETS,...INTERIOR_CONNECTOR_ASSETS]){
  if(!visual.path)continue;
  const pic=new Image();pic.onload=()=>scheduleDraw();
  pic.onerror=()=>scheduleDraw();pic.src=visual.path;
  interiorVisualImages.set(visual.id,pic);
}
function objectImage(assetId){
  if(objectImages.has(assetId))return objectImages.get(assetId);
  const resolved=sculptObjectAsset(assetId);
  if(!resolved)return null;
  const picture=new Image();
  const sourceCleaned2p5d=resolved.kind==='bridge-visual'&&
    resolved.path.includes('_2p5d_');
  picture.onload=()=>{
    // V74: 28 native 2.5D WebPs have already been cleaned AT SOURCE.
    // Do not alpha-erase their legitimate pale stones/rails a second time.
    // Historic bridge assets retain the existing V56 runtime fallback.
    if(resolved.kind==='bridge-visual'&&!sourceCleaned2p5d)
      objectImages.set(assetId,prepareSculptBridgeImage(picture));
    scheduleDraw();
  };
  picture.onerror=()=>status('Impossible de charger le visuel '+assetId);
  // Image-cache revision ONLY; the asset resolver and IDs remain unchanged.
  picture.src=sourceCleaned2p5d?resolved.path+'?source-clean-v75':resolved.path;
  objectImages.set(assetId,picture);
  return picture;
}
let navigationTesting=false,navActor=null,navFrame=0,navPreviousTime=null,navStick=null;
// The Adventure host chooses ONLY the angle. The authoritative camera
// projection remains here, and each player keeps the native zoom slider.
const sculptCreatorCameraAngle=35; // Fixed playable perspective; editor views remain independent.
if(sculptCreatorCameraAngle!==null){
  $('navigation-camera-angle').value=String(sculptCreatorCameraAngle);
  $('navigation-camera-angle').disabled=true;
  $('navigation-camera-angle-value').textContent=sculptCreatorCameraAngle+'° · jeu';
}
const sculptPlayRequested=new URL(document.URL).searchParams.get('play')==='1';
const sculptMaxDezoom=cameraMaxDezoomFromAdventurePlayUrlV1(window.location.search);
if(sculptPlayRequested&&window.frameElement){
  // The host Capture document owns browser fullscreen and the Sac/Équipe HUD.
  // Never allow its nested Exploration editor to replace this top layer.
  $('fullscreen-toggle').hidden=true;
}
if(sculptPlayRequested){
  // Same camera and zoom slider as the native Tester. Apply a creator-chosen
  // starting distance without locking later player pinch/slider zoom.
  const initialZoom=cameraInitialZoomFromAdventurePlayUrlV1(window.location.search);
  if(initialZoom!==null){
    $('navigation-camera-zoom').value=String(initialZoom);
    $('navigation-camera-zoom-value').textContent=initialZoom+' % · départ';
  }
}
// GenSRPG only supplies a creator preference. Native Exploration still owns
// the actual movement speed, collision and simulation clock.
if(sculptPlayRequested){
  const requested=new URL(document.URL).searchParams.get('moveSpeed');
  const parsed=requested===null?90:Number(requested);
  const speed=Number.isSafeInteger(parsed)&&parsed>=90&&parsed<=360&&
    (parsed-90)%10===0?parsed:90;
  $('navigation-speed').value=String(speed);
  $('navigation-speed-value').textContent=String(speed);
}
const adventureSessionId=new URL(document.URL).searchParams.get('adventureSession');
const playOptions=adventureSessionId===null?undefined:{sessionId:adventureSessionId};
const sculptCombatSessionId=sculptPlayRequested?playOptions?.sessionId:undefined;
const sculptCombatStorage=sculptCombatSessionId===undefined?window.sessionStorage:window.localStorage;
const sculptPreviewPartyRef='capture-party-player-v1';
let sculptPlayActive=false,playLastCheckpointAt=0,playPositionWriter=null;

const sculptEncounterDialog=$('sculpt-encounter-preview');
// The frozen V80 page intentionally exposes no encounter UI; the editor's
// new 2.5D Tester reuses exactly the same runtime Encounter Controller class,
// catalog and bridge as the 2D Exploration game.
const sculptCombatWarmup=createCaptureCombatWarmupV1({
  documentUrl:document.URL,
  fetchImpl:(url,opts)=>window.fetch(url,opts),
  schedule:callback=>typeof window.requestIdleCallback==='function'
    ?window.requestIdleCallback(callback,{timeout:3000})
    :window.setTimeout(callback,300),
  saveData:window.navigator?.connection?.saveData===true
});
const sculptEncounterTest=!sculptPlayRequested&&new URL(document.URL).searchParams.get('encounterTest')==='1';
const newSculptEncounterIds=()=>({
  encounterId:'encounter-'+window.crypto.randomUUID(),
  returnToken:'return-'+window.crypto.randomUUID()
});
const sculptEncounterController=sculptEncounterDialog?createEncounterController({
  checkDistance:sculptEncounterTest?80:160,
  // Only a GenSRPG-owned AdventureSession needs stable uniqueness across
  // page reloads. The official Tester keeps deterministic sequential IDs.
  // This does not grant permission to spawn unpublished creatures in Jouer.
  createCorrelationIds:sculptPlayRequested&&adventureSessionId!==null
    ?newSculptEncounterIds
    :undefined
}):null;
// Combat's official Showcase is required for encounters, NOT for drawing the
// WorldArea. Fail encounters closed with the real error, while the terrain,
// editor, collision and camera keep their original independent owners.
let sculptEncounterCatalog=null,sculptEncounterSourceError=null;
let sculptEncounterSource=null,sculptEncounterSourceBundle=null;
let sculptPlayPublishedCount=0,scopedEncounter=null;
if(sculptEncounterController){
  try{
    sculptEncounterSourceBundle=await loadCaptureAuthorEncounterBundleV1(
      sculptPlayRequested&&playOptions
        ?{releaseLoadId:window.crypto.randomUUID()}
        : {}
    );
    sculptEncounterSource=projectCaptureShowcaseEncounterSourceV1(
      sculptEncounterSourceBundle.creatureTransfers);
    sculptEncounterCatalog=createCaptureCreatureCatalogProvider(sculptEncounterSource);
  }catch(error){
    sculptEncounterSourceError=error;
    console.error('Rencontres Capture indisponibles : source Combat officielle requise',error);
  }
}
const sculptEncounterRandom=sculptEncounterTest?()=>0:Math.random;
// Load only catalog metadata from the same authoritative Combat module as the assembler.
// A missing optional backdrop catalog never disables navigation or encounters.
const sculptAvailableArenaIds=sculptEncounterController ? await loadCombatArenaOptionsV1()
  .then(options=>new Set(options.map(entry=>entry.id)))
  .catch(()=>null) : null;
const sculptArenaRandom=sculptEncounterTest?()=>0:Math.random;
let sculptPendingEncounter=null;
let sculptEncounterSetupOffered=false;
let sculptEncounterAreaCache=null;

/* The Builder is the ONE authoring owner of EncounterConfig v1 and Area
 * encounters.randomEnabled. This panel invokes its existing commands and
 * edits the same objects that Scene export serializes and Tester consumes.
 * No separate spawn map, material table or Capture rarity authority. */
let sculptEncounterConfig=sculptPreviewEncounterConfig;
let sculptExteriorEncounters=Object.freeze({randomEnabled:true});
const sculptEncounterEditor=$('sculpt-encounter-editor');
let selectedSculptEncounterFamilyId=surface.baseTerrainFamilyId;

let localEncounterGesture=null,localEncounterDraft={encounterChancePercent:25};
let localEncounterUndo=[],localEncounterRedo=[],localEncounterHistoryOwner=null;
const emptyLocalEncounterRules=()=>({version:1,textures:[],zones:[]});
function currentLocalEncounterSettings(){
 return activeInteriorId?sculptInteriors.find(e=>e.area.id===activeInteriorId)?.area.encounters:sculptExteriorEncounters;
}
function currentLocalEncounterRules(){return currentLocalEncounterSettings()?.localRules??emptyLocalEncounterRules();}
function localEncounterScope(){return $('local-encounter-scope')?.value??'map';}
function localEncounterTexture(){return $('local-encounter-texture').value;}
function localEncounterProfile(){
 const rules=currentLocalEncounterRules();
 return localEncounterScope()==='zone'?localEncounterDraft:
  localEncounterScope()==='texture'?rules.textures.find(t=>t.materialId===localEncounterTexture())?.profile??{}:rules.map??{};
}
function syncLocalEncounterHistory(){
 const owner=currentLocalEncounterSettings();
 if(localEncounterHistoryOwner!==owner){localEncounterUndo=[];localEncounterRedo=[];localEncounterHistoryOwner=owner;}
}
function setLocalEncounterRules(raw,{record=true}={}){
 syncLocalEncounterHistory();
 const before=currentLocalEncounterRules(),rules=normalizeAreaEncounterLocalRules(raw);
 if(JSON.stringify(before)===JSON.stringify(rules))return;
 const next={...currentLocalEncounterSettings(),localRules:rules};
 if(activeInteriorId){
  const entry=sculptInteriors.find(e=>e.area.id===activeInteriorId);
  if(!entry)return;
  const area=normalizeWorldArea({...entry.area,encounters:next});
  sculptInteriors=Object.freeze(sculptInteriors.map(e=>e===entry?updateSculptInterior(e,{area}):e));
 }else sculptExteriorEncounters=Object.freeze(next);
 if(record){localEncounterUndo.push(before);if(localEncounterUndo.length>40)localEncounterUndo.shift();localEncounterRedo=[];}
 localEncounterHistoryOwner=currentLocalEncounterSettings();
 sculptEncounterAreaCache=null;
 refreshLocalEncounterControls();scheduleDraw();
}
function editLocalEncounterProfile(patch){
 const next={...localEncounterProfile(),...patch};
 for(const key of Object.keys(next))if(next[key]===undefined)delete next[key];
 const scope=localEncounterScope(),rules=currentLocalEncounterRules();
 if(scope==='zone'){localEncounterDraft=next;refreshLocalEncounterControls();scheduleDraw();return;}
 if(scope==='map'){setLocalEncounterRules({...rules,map:next});return;}
 const materialId=localEncounterTexture();if(!materialId)return;
 const textures=rules.textures.filter(t=>t.materialId!==materialId);
 if(Object.keys(next).length)textures.push({materialId,profile:next});
 setLocalEncounterRules({...rules,textures});
}
function refreshLocalEncounterControls(){
 if(!$('local-encounter-scope'))return;
 syncLocalEncounterHistory();
 const scope=localEncounterScope(),rules=currentLocalEncounterRules();
 const select=$('local-encounter-texture'),old=select.value;
 const ids=new Set([surface.baseMaterialId,...surface.routes.map(x=>x.materialId),...surface.zones.map(x=>x.materialId),...rules.textures.map(x=>x.materialId),...SCULPT_SURFACE_MATERIALS.map(x=>x.id),...personalSurfaceChoices().map(x=>x.id)]);
 select.replaceChildren(...[...ids].filter(Boolean).map(id=>new Option(resolveSculptSurfaceMaterial(id,activeSculptMaterialRegistry())?.label??id,id)));
 select.value=ids.has(old)?old:surface.baseMaterialId;
 $('local-encounter-texture-row').hidden=scope!=='texture';
 $('local-encounter-zone-tools').hidden=scope!=='zone';
 const profile=localEncounterProfile();
 $('local-encounter-chance-override').checked=Object.hasOwn(profile,'encounterChancePercent');
 $('local-encounter-chance').disabled=!Object.hasOwn(profile,'encounterChancePercent');
 $('local-encounter-chance').value=String(profile.encounterChancePercent??25);
 $('local-encounter-elements-override').checked=Object.hasOwn(profile,'elementIds');
 const elements=$('local-encounter-elements');elements.replaceChildren();
 for(const e of sculptEncounterCatalog?.listElements()??[]){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=profile.elementIds?.includes(e.id)??false;
  input.disabled=!Object.hasOwn(profile,'elementIds');
  input.addEventListener('change',()=>{
   const ids=new Set(localEncounterProfile().elementIds??[]);
   if(input.checked)ids.add(e.id);else ids.delete(e.id);
   editLocalEncounterProfile({elementIds:[...ids]});
  });
  label.append(input,document.createTextNode(e.label));elements.append(label);
 }
 $('local-encounter-undo').disabled=!localEncounterUndo.length;
 $('local-encounter-redo').disabled=!localEncounterRedo.length;
 $('local-encounter-zone-count').textContent=rules.zones.length+' tracé(s) · '+rules.textures.length+' texture(s) configurée(s)';
}
function localEncounterBrushActive(){return sculptEncounterEditor&&!sculptEncounterEditor.hidden&&localEncounterScope()==='zone'&&!navigationTesting;}
function localEncounterBrushPoint(event){
 const cell=screenToCell(event);return cell?surfacePointFromEvent(event,cell):null;
}
function drawLocalEncounterZones(){
 if(!localEncounterBrushActive())return;
 const zones=[...currentLocalEncounterRules().zones];
 const g=localEncounterGesture;
 if(g&&!g.erase&&g.points.length)zones.push({points:g.points,width:g.width,profile:g.profile});
 ctx.save();
 for(const z of zones){
  const points=z.points.map(projectSurfacePoint);if(!points.length)continue;
  ctx.strokeStyle=z.profile.encounterChancePercent===0?'rgba(246,90,90,.5)':'rgba(173,115,255,.48)';
  ctx.lineWidth=z.width;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(const p of points.slice(1))ctx.lineTo(p.x,p.y);
  if(points.length===1)ctx.lineTo(points[0].x+.01,points[0].y+.01);
  ctx.stroke();
 }
 ctx.restore();
}
function bindLocalEncounterControls(){
 $('local-encounter-scope').addEventListener('change',()=>{localEncounterGesture=null;refreshLocalEncounterControls();scheduleDraw();});
 $('local-encounter-texture').addEventListener('change',refreshLocalEncounterControls);
 $('local-encounter-chance-override').addEventListener('change',e=>editLocalEncounterProfile({encounterChancePercent:e.target.checked?Number($('local-encounter-chance').value):undefined}));
 $('local-encounter-chance').addEventListener('change',e=>editLocalEncounterProfile({encounterChancePercent:Math.max(0,Math.min(100,Number(e.target.value)||0))}));
 $('local-encounter-elements-override').addEventListener('change',e=>editLocalEncounterProfile({elementIds:e.target.checked?(sculptEncounterCatalog?.listElements()??[]).map(x=>x.id):undefined}));
 $('local-encounter-undo').addEventListener('click',()=>{syncLocalEncounterHistory();if(!localEncounterUndo.length)return;localEncounterRedo.push(currentLocalEncounterRules());setLocalEncounterRules(localEncounterUndo.pop(),{record:false});});
 $('local-encounter-redo').addEventListener('click',()=>{syncLocalEncounterHistory();if(!localEncounterRedo.length)return;localEncounterUndo.push(currentLocalEncounterRules());setLocalEncounterRules(localEncounterRedo.pop(),{record:false});});
}

function sculptEncounterProfile(){
  return sculptEncounterConfig.families.find(
    f=>f.terrainFamilyId===selectedSculptEncounterFamilyId)??null;
}
function sculptEncounterAreaEnabled(){
  return activeInteriorId
    ?sculptInteriors.find(e=>e.area.id===activeInteriorId)?.area.encounters.randomEnabled===true
    :sculptExteriorEncounters.randomEnabled;
}
function refreshSculptEncounterAuthoringStatus(){
  if(!sculptEncounterEditor)return;
  const profile=sculptEncounterProfile();
  const elementCount=profile?.elementChances.filter(x=>x.chancePercent>0).length??0;
  const invalid=!!profile&&profile.encounterChancePercent>0&&elementCount===0;
  const statusOutput=$('sculpt-encounter-authoring-status');
  statusOutput.dataset.invalid=String(invalid);
  statusOutput.textContent=invalid
    ?'Choisis au moins un élément, sinon cette famille ne pourra pas générer de créature.'
    :profile?.encounterChancePercent===0
      ?'0 % : aucune rencontre aléatoire pour cette famille.'
      :elementCount+' élément(s) sélectionné(s). La rareté des créatures reste celle de Capture.';
}
function refreshSculptEncounterEditor(){
  if(!sculptEncounterEditor)return;
  refreshLocalEncounterControls();
  const families=sculptTerrainFamilies();
  const ids=new Set(families.map(x=>x.id));
  if(!ids.has(selectedSculptEncounterFamilyId))
    selectedSculptEncounterFamilyId=ids.has(surface.baseTerrainFamilyId)
      ?surface.baseTerrainFamilyId:families[0]?.id??'';
  const select=$('sculpt-encounter-family');
  // Labels can change in the official World Builder; do not rely only on length.
  if(select.options.length!==families.length||
      [...select.options].some((option,i)=>option.value!==families[i].id||option.text!==families[i].label))
    select.replaceChildren(...families.map(x=>new Option(x.label,x.id)));
  select.value=selectedSculptEncounterFamilyId;
  const familyTemplate=$('sculpt-family-template');
  if(familyTemplate){
    const before=familyTemplate.value||'forest';
    familyTemplate.replaceChildren(...families.map(x=>new Option(x.label,x.id)));
    familyTemplate.value=ids.has(before)?before:(ids.has('forest')?'forest':families[0]?.id??'');
    const createButton=$('sculpt-family-create');
    if(createButton)createButton.disabled=!sculptWorldDraft||!sculptWorldAreaMounted;
    $('sculpt-family-create-status').textContent=!sculptWorldDraft
      ?'Crée ou ouvre une carte dans World Builder pour enregistrer une nouvelle famille.'
      :!sculptWorldAreaMounted
        ?'Aucune carte 2,5D chargée : création indisponible.'
        :'Les familles appartiennent au monde actuel, pas à une image.';
  }
  const enabled=sculptEncounterAreaEnabled();
  $('sculpt-encounter-area-enabled').checked=enabled;
  $('sculpt-encounter-area-status').textContent=
    (activeInteriorId?'Pièce / étage actuel':'Extérieur')+' · '+(enabled
      ?'rencontres autorisées':'rencontres désactivées')+
    ' (règle de cette WorldArea, pas de la texture)';
  const familyName=families.find(x=>x.id===selectedSculptEncounterFamilyId)?.label??'';
  const baseName=families.find(x=>x.id===surface.baseTerrainFamilyId)?.label??'';
  $('sculpt-encounter-family-hint').textContent=
    surface.baseTerrainFamilyId===selectedSculptEncounterFamilyId
      ?'Cette famille est le sol de base : aucune peinture nécessaire.'
      :'Sol de base : '+baseName+'. '+familyName+' s’applique sur les zones et routes de cette famille.';
  const profile=sculptEncounterProfile();
  $('sculpt-encounter-chance').value=String(profile?.encounterChancePercent??0);
  $('sculpt-encounter-chance-value').textContent=
    String(Math.round(profile?.encounterChancePercent??0))+' %';
  const container=$('sculpt-encounter-elements');
  container.replaceChildren();
  if(!sculptEncounterCatalog){
    $('sculpt-encounter-catalog-summary').textContent=sculptEncounterSourceError
      ?'Rencontres indisponibles (Combat officiel requis) : '+sculptEncounterSourceError.message
      :'Rencontres indisponibles : source Combat non chargée';
    refreshSculptEncounterAuthoringStatus();
    return;
  }
  const checked=new Set((profile?.elementChances??[])
    .filter(x=>x.chancePercent>0).map(x=>x.elementId));
  for(const element of sculptEncounterCatalog.listElements()){
    const line=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.checked=checked.has(element.id);
    input.dataset.elementId=element.id;
    input.setAttribute('aria-label','Autoriser '+element.label);
    const count=sculptEncounterCatalog.findByElement(element.id)
      .filter(x=>x.spawnChance>0).length;
    const name=document.createElement('span');
    name.textContent=element.label+' · '+count+' créature(s)';
    input.addEventListener('change',()=>{
      const updated=setTerrainFamilyEncounterElementEnabled(
        {encounterConfig:sculptEncounterConfig},
        selectedSculptEncounterFamilyId,element.id,input.checked
      );
      sculptEncounterConfig=normalizeTerrainFamilyEncounterConfig(updated.encounterConfig,sculptTerrainFamilies().map(f=>f.id));
      refreshSculptEncounterAuthoringStatus();
    });
    line.append(input,name);container.append(line);
  }
  $('sculpt-encounter-catalog-summary').textContent=
    'Capture · '+sculptEncounterCatalog.listCreatures().length+
    ' créatures · '+sculptEncounterCatalog.listElements().length+
    ' éléments · rareté individuelle conservée';
  refreshSculptEncounterAuthoringStatus();
}
function setSculptEncounterEditorOpen(on){
  if(on&&navigationMaskEditing)setNavigationMaskEditing(null);
  if(!sculptEncounterEditor)return;
  if(on&&sculptSettingsPanel)sculptSettingsPanel.open=false;
  if(on&&sculptPendingEncounter)return;
  if(on){
    if(navigationTesting)setNavigationTesting(false);
    if(surfaceEditing)setSurfaceEditing(false);
    if(objectEditing)setObjectEditing(false);
  }
  sculptEncounterEditor.hidden=!on;
  document.body.classList.toggle('sculpt-encounter-editing',on);
  $('mode-encounters').classList.toggle('active',on);
  $('mode-encounters').setAttribute('aria-pressed',String(on));
  if(on)refreshSculptEncounterEditor();else localEncounterGesture=null;
  scheduleDraw();
}
if(sculptEncounterEditor){
  bindLocalEncounterControls();
  $('sculpt-family-create')?.addEventListener('click',()=>{
    if(!sculptWorldDraft||!sculptWorldAreaMounted){
      status('Ouvre d’abord une carte 2,5D dans le World Builder.');return;
    }
    const name=$('sculpt-family-name').value.trim();
    const feedback=$('sculpt-family-create-status');
    if(!name){feedback.textContent='Indique un nom de famille.';return;}
    if(sculptTerrainFamilies().some(f=>f.label.toLocaleLowerCase()===name.toLocaleLowerCase())){
      feedback.textContent='Cette famille existe déjà. Sélectionne-la dans la liste.';return;
    }
    if(sculptTerrainFamilies().length>=64){
      feedback.textContent='Limite de 64 familles dans ce monde.';return;
    }
    const oldIds=new Set(sculptTerrainFamilies().map(f=>f.id));
    const sourceId=$('sculpt-family-template').value;
    const source=sculptEncounterConfig.families.find(f=>f.terrainFamilyId===sourceId);
    const chance=Math.max(0,Math.min(100,Number($('sculpt-family-chance').value)||0));
    // The encounter pane may contain unsaved edits to existing families.
    // Apply the Builder command to the current canonical encounter draft,
    // never overwrite those edits with sculptWorldDraft's older snapshot.
    let next=addTerrainFamilyDefinition({
      ...sculptWorldDraft,encounterConfig:sculptEncounterConfig
    },{label:name,paintKind:$('sculpt-family-kind').value});
    const created=next.terrainFamilies.find(f=>!oldIds.has(f.id));
    if(!created){feedback.textContent='Création impossible, aucune famille ajoutée.';return;}
    // Reuse the canonical Builder commands: no parallel encounter table.
    for(const element of source?.elementChances??[])
      next=updateTerrainFamilyElementChance(next,created.id,element.elementId,element.chancePercent);
    // Preserve the entered percentage. Without elements, the existing
    // validator asks for a selection instead of silently setting it to 0.
    next=updateTerrainFamilyEncounterProfile(next,created.id,{
      encounterChancePercent:chance
    });
    sculptWorldDraft=next;
    sculptEncounterConfig=normalizeTerrainFamilyEncounterConfig(
      next.encounterConfig,next.terrainFamilies.map(f=>f.id));
    selectedSculptEncounterFamilyId=created.id;
    refreshSculptTerrainFamilySelectors();
    if(surfacePaintFamilySelect){
      surfacePaintFamilySelect.value=created.id;
      sculptPaintFamilyManuallyChosen=true;
    }
    refreshSculptEncounterEditor();
    $('sculpt-family-name').value='';
    feedback.textContent='Famille « '+created.label+' » ajoutée.'+
      (source?.elementChances?.some(e=>e.chancePercent>0)
        ?' Éléments du modèle repris.':' Choisis au moins un élément pour activer les rencontres.')+
      ' Elle est disponible dans le monde actuel.';
    status('Famille '+created.label+' ajoutée au World Builder · configure les rencontres puis enregistre le monde.');
  });
  $('mode-encounters').addEventListener('click',
    ()=>setSculptEncounterEditorOpen(sculptEncounterEditor.hidden));
  $('sculpt-encounter-close').addEventListener('click',
    ()=>setSculptEncounterEditorOpen(false));
  for(const id of ['mode-ground','mode-water','mode-objects','mode-surface','mode-characters']){
    $(id)?.addEventListener('click',()=>setSculptEncounterEditorOpen(false));
  }
  $('sculpt-encounter-family').addEventListener('change',()=>{
    selectedSculptEncounterFamilyId=$('sculpt-encounter-family').value;
    refreshSculptEncounterEditor();
  });
  $('sculpt-encounter-chance').addEventListener('input',()=>{
    const chance=Number($('sculpt-encounter-chance').value);
    const updated=updateTerrainFamilyEncounterProfile(
      {encounterConfig:sculptEncounterConfig},selectedSculptEncounterFamilyId,
      {encounterChancePercent:chance}
    );
    sculptEncounterConfig=normalizeTerrainFamilyEncounterConfig(updated.encounterConfig,sculptTerrainFamilies().map(f=>f.id));
    $('sculpt-encounter-chance-value').textContent=Math.round(chance)+' %';
    refreshSculptEncounterAuthoringStatus();
  });
  $('sculpt-encounter-area-enabled').addEventListener('change',()=>{
    const area=navigationEncounterArea();
    const changed=setAreaEncounterRandomEnabled(
      {areas:[area]},area.id,$('sculpt-encounter-area-enabled').checked
    );
    const encounters=Object.freeze({...changed.areas[0].encounters});
    if(activeInteriorId){
      const entry=sculptInteriors.find(e=>e.area.id===activeInteriorId);
      if(!entry)throw Error('WorldArea intérieure absente');
      const nextArea=normalizeWorldArea({...entry.area,encounters});
      sculptInteriors=Object.freeze(sculptInteriors.map(e=>
        e.area.id===entry.area.id?updateSculptInterior(e,{area:nextArea}):e
      ));
    }else{
      sculptExteriorEncounters=encounters;
    }
    sculptEncounterAreaCache=null;
    refreshSculptEncounterEditor();
  });
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!sculptEncounterEditor.hidden)
      setSculptEncounterEditorOpen(false);
  });
}
window.__sculptEncounterEditorProbe=()=>Object.freeze({
  available:!!sculptEncounterEditor,open:!!sculptEncounterEditor&&!sculptEncounterEditor.hidden,
  familyId:selectedSculptEncounterFamilyId,
  chance:sculptEncounterProfile()?.encounterChancePercent??null,
  enabledElementIds:(sculptEncounterProfile()?.elementChances??[])
    .filter(x=>x.chancePercent>0).map(x=>x.elementId),
  allowedInArea:sculptEncounterAreaEnabled(),
  areaId:activeInteriorId??sculptWorldAreaId??SCULPT_EXTERIOR_AREA_ID,
  configFamilyCount:sculptEncounterConfig.families.length
});

function navigationEncounterArea(){
  const areaId=activeInteriorId??sculptWorldAreaId??SCULPT_EXTERIOR_AREA_ID;
  const interior=activeInteriorId?sculptInteriors.find(e=>e.area.id===activeInteriorId):null;
  const worldArea=sculptWorldDraft?.areas.find(e=>e.id===sculptWorldAreaId)??null;
  if(activeInteriorId&&!interior)throw Error('WorldArea intérieure introuvable pour rencontre');
  if(sculptEncounterAreaCache?.areaId===areaId&&
     sculptEncounterAreaCache.surface===surface&&
     sculptEncounterAreaCache.terrain===terrain&&
     sculptEncounterAreaCache.existingArea===(interior?.area??worldArea)&&
     sculptEncounterAreaCache.exteriorEncounters===sculptExteriorEncounters)
    return sculptEncounterAreaCache.projected;
  const projected=createSculptEncounterArea({
    areaId,existingArea:interior?.area??worldArea??null,surface,
    exteriorEncounters:activeInteriorId?undefined:sculptExteriorEncounters,
    width:terrain.width*SCULPT_TILE.width,height:terrain.height*SCULPT_TILE.height
  });
  sculptEncounterAreaCache={
    areaId,surface,terrain,existingArea:interior?.area??worldArea,
    exteriorEncounters:sculptExteriorEncounters,projected
  };
  return projected;
}
// Zone events: one memory per play session; the editor Tester forgets on exit.
let zoneEventRuntime=null,zoneEventDialog=null,sculptMapZoneEditor=null;
function zoneEvents(){
  return zoneEventRuntime??=createSculptZoneEventsV1(sculptPlayActive
    ?{storage:worldStorage,sessionId:playOptions?.sessionId??null}:{});
}
function showZoneEventMessage(text){
  zoneEventDialog??=createSculptZoneEventDialogV1({document,onClose:()=>{navPreviousTime=null;scheduleDraw();}});
  navKeys.clear();navStick?.reset();if(navActor)navActor.moving=false;
  zoneEventDialog.show(text);
}
function zoneEventStep(){
  if(!navigationTesting||!navActor||!sculptWorldDraft||sculptPendingEncounter||sculptPortalLoading||
     zoneEventDialog?.open)return false;
  const event=zoneEvents().step({world:sculptWorldDraft,
    areaId:activeInteriorId??sculptWorldAreaId,entity:navActor});
  if(!event)return false;
  const action=event.action;
  if(action.kind==='message'){showZoneEventMessage(action.text);return true;}
  try{return startZoneEventBattle(event);}
  catch(error){
    console.warn('Événement de zone ignoré',event.id,error);
    status('Événement de zone indisponible : '+error.message);
    return false;
  }
}
function startZoneEventBattle(event){
  // Same gate as any other fight: Jouer needs the armed Aventure host.
  if(!sculptEncounterController||!sculptEncounterCatalog||
     (sculptPlayRequested&&(!scopedEncounter?.armed||scopedEncounter.party.active.hp===0)))return false;
  const action=event.action,area=navigationEncounterArea();
  let trainer=null;
  if(action.kind==='trainer-battle'){
    trainer=gameplayPlacedActors().find(actor=>actor.id===action.actorId);
    if(!trainer||!canChallengeSculptTrainer(trainer))return false;
  }
  const opponents=trainer?trainer.npc.trainerRoster:[{creatureId:action.creatureId,level:action.level}];
  const creature=sculptEncounterCatalog.resolveCreature(opponents[0].creatureId);
  if(!creature)throw Error('créature absente du Bestiaire autorisé');
  const terrainHere=resolveTerrainFamilyAtPoint(area.surface,navActor.x,navActor.y);
  const snapshot=createCaptureEncounterSnapshot({
    ...newSculptEncounterIds(),
    ...(trainer?{source:'npc-trainer',trainerActorId:trainer.id,opponents,
        ...(trainer.npc.trainerReward?{trainerReward:trainer.npc.trainerReward}:{}),
        fleeAllowed:action.optional===true&&trainer.npc.allowFlee!==false}
      :{source:'terrain-random',opponentCreatureId:action.creatureId,opponentLevel:action.level}),
    playerPartyRef:scopedEncounter?.party.partyRef??sculptPreviewPartyRef,areaId:area.id,
    terrainFamilyId:terrainHere.terrainFamilyId??area.surface.baseTerrainFamilyId,
    elementId:creature.elements[0]??'neutral',rulesetId:'capture.standard.1v1',
    combatArenaIds:sculptBattleArenaIds(area)
  });
  if(!sculptEncounterController.restore(snapshot.encounterId))return false;
  zoneEvents().battleStarted(event.id,snapshot.encounterId);
  presentSculptEncounter(snapshot);
  $('sculpt-encounter-continue').hidden=action.optional!==true;
  $('sculpt-encounter-title').textContent='Événement !';
  sculptEncounterDialog.setAttribute('aria-label','Événement !');
  if(action.text)$('sculpt-encounter-summary').textContent=action.text;
  return true;
}
function drawZoneEventAreas(){
  if(navigationTesting)return;
  const zones=sculptMapZoneEditor?.zones()??[];
  if(!zones.length)return;
  ctx.save();
  for(const zone of zones){
    ctx.beginPath();
    for(let i=0;i<=40;i++){
      const angle=i/40*Math.PI*2;
      const p=projectSurfacePoint({x:zone.x+Math.cos(angle)*zone.radius,y:zone.y+Math.sin(angle)*zone.radius});
      if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    }
    ctx.fillStyle=zone.selected?'rgba(255,196,60,.34)':'rgba(190,110,255,.24)';ctx.fill();
    ctx.lineWidth=3/Math.max(.32,zoom);ctx.strokeStyle=zone.selected?'#ffe39c':'#d9b3ff';ctx.stroke();
  }
  ctx.restore();
}
function sculptEncounterStep(){
  // Jouer may only spawn from the scoped Bestiary with an active Core host.
  if(sculptPlayRequested&&(!scopedEncounter?.armed||scopedEncounter.party.active.hp===0))return null;
  if(!sculptEncounterController||!sculptEncounterCatalog||!navigationTesting||!navActor||sculptPendingEncounter)
    return null;
  const area=navigationEncounterArea();
  const intent=sculptEncounterController.step({
    area,player:{currentAreaId:area.id,x:navActor.x,y:navActor.y},
    encounterConfig:sculptEncounterConfig,
    captureCatalog:sculptEncounterCatalog,
    playerPartyRef:scopedEncounter?.party.partyRef??sculptPreviewPartyRef,rulesetId:'capture.standard.1v1',
    random:sculptEncounterRandom
  });
  if(!intent)return null;
  return presentSculptEncounter(snapshotFromEncounterIntent(intent, {
    combatArenaIds:sculptBattleArenaIds(area)
  }));
}
function sculptBattleArenaIds(area){
  const interior = activeInteriorId && sculptInteriors.find(entry => entry.area.id === area.id);
  const host = interior ? {
    building: outsideAreaSnapshot?.objects.find(object => object.id === interior.buildingId),
    exteriorArea: {encounters:sculptExteriorEncounters}
  } : undefined;
  return resolveEncounterCombatArenaIdsV1(sculptWorldDraft,area,host,{
    x:navActor?.x,y:navActor?.y,availableIds:sculptAvailableArenaIds,random:sculptArenaRandom
  });
}
function presentSculptEncounter(snapshot,recovered=false){
  sculptPendingEncounter=snapshot;
  $('sculpt-encounter-continue').hidden=recovered;
  navActor.moving=false;
  navKeys.clear();navStick?.reset();
  const creatureId=sculptPendingEncounter.opponents[0].creatureId;
  // Prewarm only the two real author-selected creature portraits while the
  // player reads the encounter dialog. No gameplay change or visual fallback.
  void sculptCombatWarmup.warmCreature(creatureId,scopedEncounter?.party?.active?.speciesId??null);
  const creature=sculptEncounterCatalog.resolveCreature(creatureId);
  const trainerId=snapshot.context.trainerActorId;
  const champion=trainerId&&currentChampionIdentity()?.guardianId===trainerId?currentChampionIdentity():null;
  const title=champion?'Défi du champion — '+champion.name:trainerId?'Combat de dresseur':'Rencontre sauvage !';
  if($('champion-arena-identity'))$('champion-arena-identity').hidden=true;
  if($('sculpt-encounter-title'))$('sculpt-encounter-title').textContent=title;
  sculptEncounterDialog.setAttribute('aria-label',title);
  $('sculpt-encounter-summary').textContent=trainerId
    ?((champion?.ownTitle?champion.name:null)||placedActors.find(actor=>actor.id===trainerId)?.npc?.name||'Dresseur')+
      ' · '+snapshot.opponents.length+' créature(s)'
    :(snapshot.opponents[0]?.npcInstance?.displayName??creature?.name??creatureId)+' · '+snapshot.context.terrainFamilyId+
      ' · élément '+snapshot.context.elementId;
  if($('sculpt-encounter-wild-hint'))$('sculpt-encounter-wild-hint').hidden=Boolean(trainerId);
  sculptEncounterDialog.hidden=false;
  scheduleDraw();
  return sculptPendingEncounter;
}
function releaseSculptEncounter(){
  if(!sculptPendingEncounter)return false;
  if(!sculptEncounterController.release(sculptPendingEncounter.encounterId))return false;
  sculptPendingEncounter=null;
  sculptEncounterDialog.hidden=true;
  $('sculpt-encounter-summary').textContent='';
  navKeys.clear();navStick?.reset();
  return true;
}
function restoreSculptEncounterPosition(envelope){
  const area=navigationEncounterArea();
  const restored=resolveExplorationCombatReturn({
    envelope,worldDocument:{areas:[area]}
  });
  const point={...navActor,x:restored.x,y:restored.y};
  if(sculptPlayActive&&isBlocked(navigationWorld(),point,point.x,point.y,undefined,navigationContext({restoring:true})))
    throw Error('Position de retour du combat bloquée');
  navActor.x=restored.x;navActor.y=restored.y;navActor.moving=false;
  navVisualLevel=navHeight();
  zoom=navigationCameraZoom();
  $('zoom').value=String(Math.round(zoom*100));
  centerNavigationCamera();updateNavigationInfo(true);scheduleDraw();
}
function finishSculptEncounter(envelope){
  zoneEventRuntime?.battleEnded(sculptWorldDraft,envelope);
  const released=releaseSculptEncounter();
  if(scopedEncounter?.terminal){
    setNavigationTesting(false);
    scopedEncounter.release();
    status('Partie terminée.');
    return;
  }
  if(!released)return;
  if(!sculptPlayRequested&&sculptWorldDraft&&!activeInteriorId&&envelope?.result?.outcome==='victory'){
    const snap=envelope.snapshot,actorId=snap?.source==='npc-trainer'?snap.context?.trainerActorId:
      snap?.source==='npc-wild'?snap.context?.wildActorId:null;
    if(actorId&&testerQuestLocks.victory(sculptWorldDraft,sculptWorldAreaId,actorId)&&
       testerQuestLocks.openedGateIds().length)status('Gardien vaincu : les verrous liés sont ouverts pour ce test.');
  }
  if(questProgressionClient?.enabled)requestObjectInteractionState();
  updateNpcInteraction();
  queueMicrotask(()=>{if(navigationTesting)explorationSoundtrack.resume();});
  status('Combat terminé : '+envelope.result.outcome+' · exploration reprise');
}
async function commitScopedSculptEncounter(envelope){
  const response=await requestAdventureCombatHostV1(window.frameElement,sculptCombatSessionId,'commit');
  const receipt=response?.receipt;
  const key=envelope.snapshot.encounterId+':'+envelope.snapshot.returnToken;
  if(receipt?.persisted!==true||receipt.session?.sessionId!==sculptCombatSessionId||
     !receipt.session.processedEncounterKeys?.includes(key))
    throw Error('Le Core Aventure n’a pas confirmé ce combat');
  if(response.gameOver===true){
    scopedEncounter.armed=false;
    scopedEncounter.terminal=true;
    return receipt;
  }
  const party=readScopedAdventurePlayingPartyV1(scopedEncounter.context);
  if(!party)throw Error('Équipe Aventure non actualisée');
  zoneEvents().battleEnded(sculptWorldDraft,envelope);
  restoreSculptEncounterPosition(envelope);
  if(!persistPlayNavigationCheckpoint())throw Error('Position de retour non enregistrée');
  scopedEncounter.party=party;
  return receipt;
}
const sculptEncounterHost=sculptEncounterController?createImmersiveEncounterHostV1({
  windowRef:window,documentRef:document,storage:sculptCombatStorage,
  sessionId:sculptCombatSessionId,
  onCompleted(envelope){
    if(!sculptPendingEncounter||
       envelope.snapshot.encounterId!==sculptPendingEncounter.encounterId||
       envelope.snapshot.returnToken!==sculptPendingEncounter.returnToken)return false;
    if(scopedEncounter)return commitScopedSculptEncounter(envelope);
    restoreSculptEncounterPosition(envelope);
    return true;
  },
  onAcknowledged:finishSculptEncounter,
  onFailure(error){status('Combat conservé pour la reprise : '+error.message);}
}):null;

// Escorted characters given a bestiary sheet join the fight as guests. A sheet
// absent from the authorised Bestiary is ignored rather than blocking the fight.
function withEscortGuests(snapshot){
  const guests=(questProgressionClient?.ready()?questProgressionClient.followers():[]).flatMap(row=>{
    if(!row.fighter||!sculptEncounterCatalog?.resolveCreature(row.fighter))return [];
    const [placed]=resolvePlacedNpcDefinitionsV1([row.placement],captureActorProvider?.resolveDefinition??(()=>null));
    const name=placed?.npc?.name??placed?.name;
    return [{creatureId:row.fighter,...(typeof name==='string'&&name.trim()?{name}:{})}];
  }).slice(0,3);
  return guests.length?Object.freeze({...snapshot,
    context:Object.freeze({...snapshot.context,guests:Object.freeze(guests)})}):snapshot;
}
function launchSculptEncounter(){
  if(!sculptPendingEncounter||sculptEncounterHost.active)return;
  if(scopedEncounter&&!persistPlayNavigationCheckpoint())return;
  explorationSoundtrack.pause(); // Battle owns the music while its iframe is active.
  const player={currentAreaId:navigationEncounterArea().id,x:navActor.x,y:navActor.y};
  try{
    sculptPendingEncounter=withEscortGuests(sculptPendingEncounter);
    launchCombatHandoffNavigation({
      snapshot:sculptPendingEncounter,player,
      storage:sculptCombatStorage,documentUrl:document.URL,sessionId:sculptCombatSessionId,
      navigate(url){
        if(scopedEncounter)$('sculpt-encounter-continue').hidden=true;
        sculptEncounterHost.open({url,snapshot:sculptPendingEncounter});
      }
    });
  }catch(error){
    explorationSoundtrack.resume();
    status('Combat indisponible : '+error.message);
  }
}
if(sculptEncounterDialog){
  $('sculpt-encounter-combat').addEventListener('click',launchSculptEncounter);
  $('sculpt-encounter-continue').addEventListener('click',()=>{
    if(!sculptEncounterHost.active&&!$('sculpt-encounter-continue').hidden)releaseSculptEncounter();
  });
}
window.__sculptEncounterProbe=()=>Object.freeze({
  supported:!!sculptEncounterController,
  testing:navigationTesting,
  playPublishedCount:sculptPlayPublishedCount,
  areaId:activeInteriorId??SCULPT_EXTERIOR_AREA_ID,
  terrainFamilyId:navActor?(
    navigationEncounterArea().surface&&
    // Diagnostic reads the original Encounter resolver, not renderer pixels.
    resolveTerrainFamilyAtPoint(navigationEncounterArea().surface,navActor.x,navActor.y).terrainFamilyId
  ):null,
  pending:!!sculptPendingEncounter,
  encounterId:sculptPendingEncounter?.encounterId??null,
  creatureId:sculptPendingEncounter?.opponents[0]?.creatureId??null,
  elementId:sculptPendingEncounter?.context.elementId??null,
  overlayVisible:sculptEncounterDialog?!sculptEncounterDialog.hidden:false,
  combatActive:sculptEncounterHost?.active??false
});

let navHeroRenderTransform=null; // diagnostic only: actual Canvas matrix at sprite draw
// Display-only altitude, separate from native Collision World coordinates.
let navVisualLevel=null;
const navKeys=new Set();
// Preview-only navigation speed; authoritative runtime movement remains unchanged.
const navSpeed=()=>Math.max(90,Math.min(360,Number($('navigation-speed').value)||
  (sculptPlayRequested?90:220)));
let navViewport=null,navLastState='',navBlocked=false,navBlockReason=null;
let navFps=0,navRenderFps=0,navStepSpeed=0,navMetricLast=0;
let navMetricFrames=0,navPaintFrames=0,navMetricDistance=0;
// Passive real-RAF diagnostic: how much simulation time truly processed input.
// Does not influence movement, encounter cadence, collisions or camera.
let navInputElapsedMs=0;
let navTerrainCache=null,navSkyCache=null,terrainRasterBuilds=0;
// A single speculative raster, sized for the native 80x64 map at DPR 1.5.
 // Keep a strict byte ceiling; never retain all neighboring maps as rasters.
const sculptNeighborGround=createSculptNeighborGroundCacheV1({maxBytes:40*1024*1024,maxCells:80*64});
const sculptNeighborGroundAssets=new WeakMap();
let sculptNeighborGroundDiagnostic=null;
let cliffAtlasImage=null,cliffAtlasReady=false,cliffAtlasError=false;
const cliffAtlasLoader=new Image();
cliffAtlasLoader.onload=()=>{
  cliffAtlasImage=cliffAtlasLoader;cliffAtlasReady=true;
  navTerrainCache=null;scheduleDraw();
};
cliffAtlasLoader.onerror=()=>{
  cliffAtlasError=true;
  status('Texture de roche absente : rendu classique conservé');
};
cliffAtlasLoader.src=resolveSculptCliffAtlasUrl();
let cliffHDImage=null,cliffHDLoaded=false;
const cliffHDLoader=new Image();
cliffHDLoader.onload=()=>{
  if(!sculptCliffHDReady(cliffHDLoader)){
    status('Asset roche HD non conforme : rendu V48 conservé');return;
  }
  cliffHDImage=cliffHDLoader;cliffHDLoaded=true;
  navTerrainCache=null;scheduleDraw();
};
cliffHDLoader.onerror=()=>status('Base HD absente : roches V48 conservées');
cliffHDLoader.src=resolveSculptCliffHDUrl();
// V1 preview owns only disposable visual options. Canonical WorldArea geometry,
// encounters, collisions, and saves remain unchanged until separately validated.
const sculptBorderPreviewByArea=new Map();
const sculptBorderControlsAvailable=!!$('scenery-border-enabled')&&
  !!$('scenery-border-biome')&&!!$('scenery-border-side')&&
  !!$('scenery-border-style')&&!!$('scenery-border-density')&&
  !!$('scenery-border-density-value')&&!!$('scenery-border-regenerate');
let sculptBorderUiAreaKey=null;
function sculptBorderAreaKey(){return sculptWorldAreaId??'unlinked-preview';}
function sculptBorderConfig(){
  const key=sculptBorderAreaKey();
  if(!sculptBorderPreviewByArea.has(key))
    sculptBorderPreviewByArea.set(key,normalizeSculptBorderPreview());
  const settings=sculptBorderPreviewByArea.get(key);
  const biome=resolveSculptBorderBiome(settings.biome,surface?.baseTerrainFamilyId);
  const terrainSignature=terrain.width+'x'+terrain.height+'-'+terrain.levels.slice(0,8).join(',');
  return {...settings,biome,mapKey:key==='unlinked-preview'?terrainSignature:key};
}
function updateSculptBorderPreview(update){
  const key=sculptBorderAreaKey();
  const original=sculptBorderPreviewByArea.get(key)??normalizeSculptBorderPreview();
  sculptBorderPreviewByArea.set(key,normalizeSculptBorderPreview(update(original)));
  navSkyCache=null;
  scheduleDraw();
}
function syncSculptBorderControls(){
  if(!sculptBorderControlsAvailable)return;
  const key=sculptBorderAreaKey(),settings=sculptBorderPreviewByArea.get(key)??normalizeSculptBorderPreview();
  const side=$('scenery-border-side').value||'front';
  const selected=settings.sides[side]??settings.sides.front;
  $('scenery-border-enabled').checked=settings.enabled;
  $('scenery-border-biome').value=settings.biome;
  $('scenery-border-style').value=selected.style;
  $('scenery-border-density').value=String(selected.density);
  $('scenery-border-density-value').textContent=selected.density+' %';
  sculptBorderUiAreaKey=key;
}
window.__sculptBorderPreviewProbe=()=>Object.freeze({
  areaKey:sculptBorderAreaKey(),config:sculptBorderConfig(),
  editorOnly:true,visualOnly:true,available:sculptBorderControlsAvailable
});
// Background only. Cache by actual viewport + sky options, not by character
// position or frame: stars/clouds never allocate a new canvas each movement.
function navigationSkyBackdrop(width,height){
  const time=$('navigation-sky-time').value;
  const clouds=$('navigation-sky-clouds').checked;
  const mist=$('navigation-sky-mist').checked;
  const stars=$('navigation-sky-stars').checked;
  const border=sculptBorderConfig();
  const interior=Boolean(activeInteriorId||sculptWorldCurrentInterior());
  const isExterior=sculptBorderControlsAvailable&&!interior;
  // Interior cannot share a cache entry with an exterior without decorations.
  const key=interior?[Math.ceil(width),Math.ceil(height),'interior'].join('|'):
    [Math.ceil(width),Math.ceil(height),time,clouds,mist,stars,
    isExterior,border.mapKey,JSON.stringify(border)].join('|');
  if(navSkyCache?.key===key)return navSkyCache;
  const scale=Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
  const image=document.createElement('canvas');
  image.width=Math.ceil(width*scale);image.height=Math.ceil(height*scale);
  const imageCtx=image.getContext('2d',{alpha:false});
  imageCtx.setTransform(scale,0,0,scale,0,0);
  const stats=drawSculptSkyBackdrop(imageCtx,{width,height,time,clouds,mist,stars,interior});
  if(isExterior)drawSculptDistantBorders(imageCtx,{width,height,config:border,mapKey:border.mapKey});
  return navSkyCache={key,image,stats};
}
function navigationCameraZoom(){return sculptPlayableCameraZoom(Number($('navigation-camera-zoom').value)/100||1.75,sculptMaxDezoom);}
/* Only the static sculpt raster is cached. Actor, objects, collision, input,
   camera and height data retain their existing owners and update separately. */
const organicReliefKeys=['amount','organic','ambient','shadowWidth','contrast','rearWidth','rearOpacity','frontWidth','frontOpacity','lip'];
const organicReliefPercent=new Set(['amount','organic','ambient','contrast','rearOpacity','frontOpacity']);
// The mounted area's editable presentation draft; the canonical save owner
// is captureSculptArea -> saveSculptWorldArea -> existing world persistence.
let sculptOrganicRelief=null;
function currentOrganicReliefPreview(){
  // Jouer uses the mounted immutable WorldArea's presentation settings too.
  if(!sculptOrganicRelief?.enabled)return null;
  return sculptOrganicRelief.settings;
}
function refreshOrganicReliefStatus(result){
  const el=$('organic-relief-status');if(!el)return;
  const message=!sculptOrganicRelief?.enabled?'Filtre désactivé — rendu d’origine':
    !currentOrganicReliefPreview()?'Filtre disponible uniquement en extérieur':
    result?.organicReliefMode==='native'&&result?.organicReliefActive?'Filtre partiel (géométrie native)'+(result.organicReliefFallbackReason?' — '+result.organicReliefFallbackReason:'')+' · '+(result.organicReliefDryCornerCount??0)+' angles secs, '+(result.organicReliefNativeEdgeCount??0)+' crêtes, '+(result.organicReliefWetContactCount??0)+' bords eau/lave — sans superposition de terrain':
    result?.organicReliefMultiPlaneWater?'Filtre R5 complet — eau/lave à plusieurs niveaux':
    result?.organicReliefPlaneWater?'Filtre R5 complet — eau/lave au niveau du relief':
    result?.organicReliefDepthOrderedWater?'Filtre R5 complet — eau/lave en profondeur':
    result?.organicReliefForegroundWater?'Filtre R5 complet — eau/lave devant les reliefs':
    result?.organicReliefSeparatedWater?'Filtre R5 complet — eau/lave éloignée conservée':
    result?.organicReliefMode==='full'?'Filtre R5 complet — contours et roche organiques':
    result?.organicReliefBlocked||'Préparation de l’aperçu';
  if(el.textContent!==message)el.textContent=message;
}
function syncOrganicReliefControls(){
  if(!$('organic-relief-enabled'))return;
  const values=sculptOrganicRelief?.settings??RELIEF_PRESETS.natural;
  $('organic-relief-enabled').checked=!!sculptOrganicRelief?.enabled;
  const preset=Object.entries(RELIEF_PRESETS).find(([,p])=>organicReliefKeys.every(k=>p[k]===values[k]));
  $('organic-relief-preset').value=preset?.[0]??'custom';
  for(const k of organicReliefKeys){
    const el=$('organic-relief-'+k);
    el.value=String(organicReliefPercent.has(k)?Math.round(values[k]*100):values[k]);
    $('organic-relief-'+k+'-value').textContent=el.value+(organicReliefPercent.has(k)?' %':' px');
    el.disabled=!sculptOrganicRelief?.enabled;
  }
  navTerrainCache=null;scheduleDraw();
}
function mountOrganicReliefControls(){
  if(!$('organic-relief-enabled'))return;
  const update=()=>{
    if(sculptPlayActive){syncOrganicReliefControls();return;}
    sculptOrganicRelief=normalizeWorldOrganicReliefV1({version:1,enabled:$('organic-relief-enabled').checked,
      settings:Object.fromEntries(organicReliefKeys.map(k=>[k,Number($('organic-relief-'+k).value)/(organicReliefPercent.has(k)?100:1)]))});
    syncOrganicReliefControls();
  };
  for(const k of organicReliefKeys)$('organic-relief-'+k).addEventListener('input',update);
  $('organic-relief-enabled').addEventListener('change',update);
  $('organic-relief-preset').addEventListener('change',()=>{
    const p=RELIEF_PRESETS[$('organic-relief-preset').value];if(!p)return;
    for(const k of organicReliefKeys)$('organic-relief-'+k).value=String(p[k]*(organicReliefPercent.has(k)?100:1));
    update();
  });
  syncOrganicReliefControls();
}
function sculptGroundInputs(visualTerrain,visualSurface,texture,materialId,organicReliefPreview,fringePresent){
  const rockPalette=$('rock').value;
  const signature=[JSON.stringify(organicReliefPreview),rockPalette,materialId,currentSculptLighting()?.ambientOcclusionPct??'legacy',
    cliffAtlasReady,cliffHDLoaded,!!$('rock-moss')?.checked,
     sphereTexturesLoaded,
    ribbonTextures.water?.visible,ribbonTextures.road?.visible,
    ribbonTextures.water?.material?.id,ribbonTextures.road?.material?.id].join('|');
  const scale=Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
  return {visualTerrain,visualSurface,texture,materialId,organicReliefPreview,fringePresent,rockPalette,signature,scale};
}
function sculptGroundExactKey(input){
  const paintRefs=sculptGroundPaintIds(input.visualSurface).map(id=>surfacePaintImages.get(id));
  const keys=[input.visualTerrain,input.visualSurface,input.texture,input.signature,input.scale,input.fringePresent,activeSculptMaterialRegistry(),cliffAtlasImage,cliffHDImage,
    ribbonTextures.water?.texture,ribbonTextures.road?.texture,sphereWallImages.grass,sphereWallImages.earth,...paintRefs];
  return {keys,paintRefs};
}
function navigationBackground(){
  const materialId=displayedBaseMaterialId();
  const texture=displayedGroundTexture(materialId);
  const inputs=sculptGroundInputs(terrain,surface,texture,materialId,currentOrganicReliefPreview(),Boolean(decorativeFringe));
  const {signature,scale}=inputs;
  const same=navTerrainCache&&navTerrainCache.terrain===terrain&&
    navTerrainCache.texture===texture&&navTerrainCache.signature===signature&&
    navTerrainCache.waterTexture===ribbonTextures.water?.texture&&
    navTerrainCache.roadTexture===ribbonTextures.road?.texture&&
    navTerrainCache.paintSurface===surface&&
    navTerrainCache.fringePresent===Boolean(decorativeFringe)&&navTerrainCache.scale===scale;
  if(same)return navTerrainCache;
  const prepared=sculptPlayActive?sculptNeighborGround.take(sculptGroundExactKey(inputs).keys):null;
  if(prepared){navTerrainCache={...prepared,preloaded:true};return navTerrainCache;}
  terrainRasterBuilds++;
  navTerrainCache=buildSculptGroundRaster(inputs);
  return navTerrainCache;
}
// Remembered ground (Jouer only). Remove this block, its three call sites and
// the store module to drop the feature.
const sculptGroundStore=createSculptGroundStoreV1();
let sculptGroundDrawingVersion=null;
// True from the mount of a remembered area until the readiness gate, so that
// nothing is painted under the loading cover before the stored ground is tried.
let sculptGroundHeld=false;
const sculptGroundSlot=areaId=>[sculptUniverseId??'',sculptWorldDraft?.id??'',areaId].join('/');
function releaseSculptGround(){
  if(sculptGroundHeld){sculptGroundHeld=false;scheduleDraw();}
}
async function restoreSculptGround(){
  const materialId=displayedBaseMaterialId(),texture=displayedGroundTexture(materialId);
  const inputs=sculptGroundInputs(terrain,surface,texture,materialId,currentOrganicReliefPreview(),Boolean(decorativeFringe));
  const paintIds=sculptGroundPaintIds(surface);
  const version=await (sculptGroundDrawingVersion??=sculptGroundDrawingVersionV1());
  if(!version)return null;
  const slot=sculptGroundSlot(sculptWorldAreaId);
  const key=await sculptGroundContentKeyV1({
    terrain:inputs.visualTerrain,surface:inputs.visualSurface,texture,
    material:activeSculptMaterialRegistry().require(materialId,'surface'),
    relief:inputs.organicReliefPreview,fringe:inputs.fringePresent,scale:inputs.scale,
    rock:inputs.rockPalette,moss:!!$('rock-moss')?.checked,
    ambient:currentSculptLighting()?.ambientOcclusionPct??null,
    cliffs:[cliffAtlasReady&&cliffAtlasImage,cliffHDLoaded&&cliffHDImage],
    ribbons:ribbonTextures,spheres:sphereWallImages,
    paints:paintIds.map(id=>[id,surfacePaintImages.get(id)??null])
  },{version});
  if(!key)return null;
  const stored=await sculptGroundStore.load(slot,key);
  if(!stored)return {slot,key,restored:false};
  try{
    const canvasOf=async blob=>{
      if(!blob)return null;
      const bitmap=await createImageBitmap(blob);
      const copy=window.document.createElement('canvas');
      copy.width=bitmap.width;copy.height=bitmap.height;
      copy.getContext('2d').drawImage(bitmap,0,0);
      bitmap.close();
      return copy;
    };
    const [image,waterMask]=await Promise.all([canvasOf(stored.image),canvasOf(stored.waterMask)]);
    if(terrain!==inputs.visualTerrain)return null;
    navTerrainCache={terrain,texture,signature:inputs.signature,
      waterTexture:ribbonTextures.water?.texture,roadTexture:ribbonTextures.road?.texture,
      paintSurface:surface,fringePresent:inputs.fringePresent,image,scale:inputs.scale,
      paddingX:stored.paddingX,paddingY:stored.paddingY,result:stored.result,waterMask,
      organicReliefPreview:inputs.organicReliefPreview};
    return {slot,key,restored:true};
  }catch{return {slot,key,restored:false};}
}
// Encoding happens once the zone is playable; the player never waits for it.
function rememberSculptGround({slot,key},snapshot){
  setTimeout(async()=>{
    const blobOf=canvas=>new Promise(resolve=>canvas?canvas.toBlob(resolve,'image/webp',1):resolve(null));
    try{
      const [image,waterMask]=await Promise.all([blobOf(snapshot.image),blobOf(snapshot.waterMask)]);
      if(!image||(snapshot.waterMask&&!waterMask))return;
      await sculptGroundStore.save(slot,key,{image,waterMask,result:snapshot.result,
        paddingX:snapshot.paddingX,paddingY:snapshot.paddingY});
    }catch(error){console.warn('Sol de carte non mémorisé',error);}
  },1500);
}
function buildSculptGroundRaster(inputs){
  const {visualTerrain:terrain,visualSurface:surface,texture:currentTexture,materialId,organicReliefPreview,fringePresent,rockPalette,signature,scale}=inputs;
  const maxLevel=Math.max(SCULPT_TERRAIN_MAX_LEVEL,...(terrain.spheres??[]).map(s=>s.baseLevel+s.height));
  const paddingX=18,paddingY=SCULPT_TERRAIN_MAX_LEVEL*SCULPT_TILE.rise+18+
    (maxLevel-SCULPT_TERRAIN_MAX_LEVEL)*SCULPT_TILE.rise;
  const raster=document.createElement('canvas');
  raster.width=Math.ceil((terrain.width*SCULPT_TILE.width+paddingX*2)*scale);
  raster.height=Math.ceil((terrain.height*SCULPT_TILE.height+paddingY+20)*scale);
  const imageContext=raster.getContext('2d',{alpha:true});
  imageContext.scale(scale,scale);
  imageContext.translate(paddingX,paddingY);
  const material=activeSculptMaterialRegistry().require(materialId,'surface');
  const waterMask=livingWaterControls&&ribbonTextures.water?.living&&ribbonTextures.water.visible&&terrainHasWater(terrain)?document.createElement('canvas'):null;
  if(waterMask){waterMask.width=Math.ceil(raster.width/scale);waterMask.height=Math.ceil(raster.height/scale);}
  const waterMaskContext=waterMask?.getContext('2d');
  waterMaskContext?.translate(paddingX,paddingY);
  const result=drawSculptTerrain(imageContext,{terrain,material,texture:currentTexture,
    rockPalette,cliffAtlas:cliffAtlasImage,cliffHD:cliffHDImage,
    cliffMoss:$('rock-moss')?.checked,
    overlays:ribbonTextures,
     sphereWallImages,
    paintSurface:surface,paintImages:surfacePaintImages,
    ambientOcclusionPct:currentSculptLighting()?.ambientOcclusionPct??null,
    waterMask:waterMaskContext,drawOuterSouthRim:false,organicReliefPreview,captureHeroOcclusion:true});
  // Pre-#468 paint order: cache one native terrain raster, then draw
  // objects/actors normally. Never build an extra cliff alpha overlay.
  return {terrain,texture:currentTexture,signature,
    waterTexture:ribbonTextures.water?.texture,roadTexture:ribbonTextures.road?.texture,
    paintSurface:surface,fringePresent,image:raster,scale,paddingX,paddingY,result,waterMask,organicReliefPreview};
}
// Reuse one CSS-pixel viewport canvas; never rebuild terrain to animate water.
let waterLayerCanvas=null,waterLayerKey='',waterLayerSnapshot=null;
// The 2.5D view repaints every sprite on each frame. On phones in Jouer it does
// so at 1.5 pixels per point at most: the ground raster has no finer detail.
function sculptViewDpr(){
  const phone=sculptPlayRequested&&window.matchMedia?.('(pointer:coarse)').matches;
  return Math.min(phone?1.5:2,window.devicePixelRatio||1);
}
function compositeLivingWater(snapshot){
  if(!snapshot.waterMask){waterLayerSnapshot=null;waterLayerKey='';return;}
  const dpr=sculptViewDpr();
  const width=Math.ceil(canvas.width/dpr),height=Math.ceil(canvas.height/dpr);
  if(!waterLayerCanvas)waterLayerCanvas=document.createElement('canvas');
  if(waterLayerCanvas.width!==width||waterLayerCanvas.height!==height){waterLayerCanvas.width=width;waterLayerCanvas.height=height;waterLayerKey='';}
  const transform=ctx.getTransform(),fps=terrain.waterAnimationFps??8,foamPct=terrain.waterFoamPct??60;
  const tick=Math.floor(performance.now()*SURFACE_RENDER_FPS/1000),timeSeconds=tick/SURFACE_RENDER_FPS;
  const key=[tick,fps,transform.a,transform.b,transform.c,transform.d,transform.e,transform.f,width,height,foamPct].join('|');
  if(key!==waterLayerKey||waterLayerSnapshot!==snapshot){
    const layer=waterLayerCanvas.getContext('2d');layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,width,height);
    layer.setTransform(transform.a/dpr,transform.b/dpr,transform.c/dpr,transform.d/dpr,transform.e/dpr,transform.f/dpr);
    // Conservative visible world bounds under the actual affine camera.
    const inverse=layer.getTransform().inverse();
    const corners=[[0,0],[width,0],[0,height],[width,height]].map(([x,y])=>inverse.transformPoint({x,y}));
    const viewport={minX:Math.min(...corners.map(p=>p.x))-28,maxX:Math.max(...corners.map(p=>p.x))+28,
      minY:Math.min(...corners.map(p=>p.y))-21,maxY:Math.max(...corners.map(p=>p.y))+21};
    drawSculptLivingWaterLayer(layer,{terrain,timeSeconds,fps,viewport,foamPct,
      organicReliefPreview:snapshot.result.organicWaterShore?snapshot.organicReliefPreview:null});
    layer.globalCompositeOperation='destination-in';
    layer.drawImage(snapshot.waterMask,-snapshot.paddingX,-snapshot.paddingY);
    layer.globalCompositeOperation='source-over';
    waterLayerKey=key;waterLayerSnapshot=snapshot;
  }
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.drawImage(waterLayerCanvas,0,0);ctx.restore();
}
const demoActorImage=new Image(),demoActorAsset=resolveMapActorAsset('actor.demo.hero.traveler.01');
let navigationActorVisual=normalizeMapActorVisual({
  assetId:'actor.demo.hero.traveler.01',role:'hero',targetHeight:37,
  motion:{idleAmplitude:.55,idleFrequency:.8,walkAmplitude:2.0,walkFrequency:3.8}
});
const demoNavigationActorPreparer=createMapActorVisualPreparer({imageLoader:{
  get:id=>id===demoActorAsset?.id?demoActorImage:null
}});
let navigationActorPreparer=demoNavigationActorPreparer;
let navigationActorRenderer=createMapActorRenderer({preparedVisuals:navigationActorPreparer});
let authoredHeroMedia=null,sculptPlayHeroDefinitionId=null,sculptPlayHeroDisplayName=null;
// Remote participants use the SAME official MapActorRenderer, purely in
// memory. Their poses never enter local navigation, collisions or saves.
const explorationPeerRenderer=createMapActorRenderer({
 preparedVisuals:demoNavigationActorPreparer
});
const explorationPeerVisual=normalizeMapActorVisual({
 assetId:demoActorAsset?.id??null,role:'hero',targetHeight:37,
 motion:{idleAmplitude:.55,idleFrequency:.8,walkAmplitude:2,walkFrequency:3.8}
});
let sculptPeerProjection=null,explorationPeerPaints=0;
function acceptExplorationPeerSnapshot(event){
 if(!sculptPlayActive||!playOptions||!sculptPeerProjection)return;
 if(sculptPeerProjection.apply(event?.detail)){
  if(!defaultHeroVisual)ensureDefaultHeroMapActor({forPeers:true});
  updatePeerInteraction();scheduleDraw();
 }
}


// The canonical UserHeroStore owns all image bytes. This adapter only
// switches the existing Map Actor Visual/Preparer/Renderer once every asset
// has been decoded. It never writes actor coordinates, locomotion or camera.
async function prepareHeroMapVisual(definition){
 const resolver=createUserHeroAssetResolverV1(definition);
 const loader=createImageAssetLoader({resolveAsset:resolver.resolve});
 let preparer=null;
 try{
  const ids=resolver.list().map(entry=>entry.id);
  const loaded=await loader.load(ids);
  if(loaded.ready!==ids.length)
   throw new Error('Images du héros sélectionné indisponibles : '+loaded.ready+'/'+ids.length);
  preparer=createMapActorVisualPreparer({imageLoader:loader});
  const prepared=preparer.prepare(ids,{
   preserveCanvas:definition.mapVisual.animation.mode==='frames'
  });
  if(prepared.ready!==ids.length)
   throw new Error('Sprites du héros non préparés : '+prepared.ready+'/'+ids.length);
  return {visual:definition.mapVisual,preparer,loader,resolver,
   renderer:createMapActorRenderer({preparedVisuals:preparer})};
 }catch(error){
  preparer?.dispose();
  loader.dispose();
  resolver.dispose();
  throw error;
 }
}
// The switch is atomic.
function useHeroMapVisual(prepared){
 navigationActorVisual=prepared.visual;
 navigationActorPreparer=prepared.preparer;
 navigationActorRenderer=prepared.renderer;
 scheduleDraw();
}
async function installAuthoredHeroMapActor(heroDefinitionId){
 const store=createUserHeroStoreV1();
 const definition=await store.get(heroDefinitionId);
 if(!definition)
  throw new Error('Héros sélectionné introuvable dans la bibliothèque locale : '+heroDefinitionId);
 // No fallback to a default actor after selection.
 const prepared=await prepareHeroMapVisual(definition);
 useHeroMapVisual(prepared);
 sculptPlayHeroDefinitionId=definition.id;
 authoredHeroMedia=prepared;
}
// No chosen hero (editor Tester, or a game started without one): show a real
// model, the universe author's one first. The demo figure only remains when no
// model at all can be loaded.
const defaultAdventureHero=createDefaultAdventureHeroLoaderV1({
 universeId:sculptUniverseId,prepare:prepareHeroMapVisual
});
let defaultHeroVisual=null,defaultHeroPending=false,defaultHeroRequest=null,defaultHeroFailed=false;
function ensureDefaultHeroMapActor({forPeers=false}={}){
 if(sculptPlayHeroDefinitionId&&!forPeers)return Promise.resolve();
 if(defaultHeroRequest)return defaultHeroRequest;
 defaultHeroPending=!defaultHeroVisual;
 defaultHeroRequest=defaultAdventureHero.load().then(prepared=>{
  defaultHeroVisual=prepared;
  if(!sculptPlayHeroDefinitionId)useHeroMapVisual(prepared);
 }).catch(error=>{
  defaultHeroFailed=true;
  console.warn('Modèle de héros par défaut indisponible',error);
 }).finally(()=>{
  defaultHeroPending=false;defaultHeroRequest=null;scheduleDraw();
 });
 return defaultHeroRequest;
}
window.addEventListener('pagehide',()=>{
 const owned=authoredHeroMedia;
 authoredHeroMedia=null;
 if(owned){
  owned.preparer.dispose();
  owned.loader.dispose();
  owned.resolver.dispose();
 }
 defaultHeroVisual=null;
 defaultAdventureHero.dispose();
}, {once:true});
let navVisualTime=0,navLastVisualPaint=-Infinity;
if(demoActorAsset){
  demoActorImage.onload=()=>{
    demoNavigationActorPreparer.prepare([demoActorAsset.id]);scheduleDraw();
  };
  demoActorImage.src=demoActorAsset.path;
}

const ribbonTextures={water:null,road:null};
// The legacy visual road belongs to the example only, not blank scene data.
let exampleRoadEnabled=true;
let waterMaterialRevision=0,groundMaterialRevision=0;
let resolvedGroundMaterialId=null,groundLoadPending=null;
// V76 R5: source material artwork from the existing Material Registry.
const sphereWallImages={grass:null,earth:null,...Object.fromEntries(INTERIOR_WALL_MATERIALS.map(({id})=>[id,interiorWallTile(id)]))};
let sphereTexturesLoaded=0;
// Ground theme choices are projected from the authoritative Material Registry.
// Include valid solid-colour ground, which can be the saved base of a new Area.
const sculptGroundMaterials=Object.freeze(registry.list()
  .filter(material=>material.kind==='surface'
    &&!material.id.startsWith('floor.')&&!['ground.sea','ground.road'].includes(material.id))
  .map(material=>material.id));
const sculptWaterMaterials=SCULPT_WATER_MATERIAL_IDS;
const livingWaterControls=Boolean($('water-fps'));
const waterBrushMaterial=()=>livingWaterControls?$('water-material').value:null;
const terrainHasWater=(()=>{let last=null,wet=false;return t=>{
 if(last!==t){last=t;wet=t.waterLevels.some((v,i)=>v>t.levels[i]);}return wet;
};})();
const images=new Map();
const themes=[...sculptGroundMaterials];
const groundMaterialSelect=$('material');
const listedGroundMaterials=new Set([...groundMaterialSelect.options].map(option=>option.value));
for(const id of sculptGroundMaterials){
  const material=registry.require(id,'surface');
  if(!material.assets?.base&&!listedGroundMaterials.has(id))
    groundMaterialSelect.add(new Option(material.label+' · couleur unie',id));
}
const materialFrames=createSculptMaterialFrameCacheV1();
function personalSurfaceChoices(){return sculptGraphics?.personalSurfaceChoices??[];}
// Project configured native paint choices from the material pack, not a list
// duplicated in HTML. Frozen V80 has no modern road editor.
function refreshConfiguredTextureOptions(){
  if(!$('road-style-controls'))return;
  const configured=SCULPT_SURFACE_MATERIALS.filter(m=>m.group);
  for(const id of ['material','surface-material']){
    const select=$(id),old=select.value;
    select.querySelectorAll('[data-configured-textures]').forEach(g=>g.remove());
    const groups=new Map();
    for(const m of configured){
      if(id==='material'&&m.assetKind!=='surface')continue;
      if([...select.options].some(o=>o.value===m.id))continue;
      const label=m.assetKind==='path'?'Routes · '+m.group:'Sols · '+m.group;
      if(!groups.has(label)){const g=document.createElement('optgroup');g.label=label;g.dataset.configuredTextures='';groups.set(label,g);}
      groups.get(label).append(new Option(m.label,m.id));
    }
    select.append(...groups.values());
    if([...select.options].some(o=>o.value===old))select.value=old;
  }
}
refreshConfiguredTextureOptions();
function refreshPersonalTextureOptions(){
  const personal=personalSurfaceChoices().filter(m=>m.assetKind==='surface');
  for(const key of ['sphere-wall-material','sphere-top-material','room-top','room-flank']){
    const el=$(key);if(!el)continue;
    const value=el.value;
    if(!el.options.length)el.append(...[...$('sphere-wall-material').options].filter(o=>!o.value.startsWith('user.')).map(o=>o.cloneNode(true)));
    if(key.includes('top')&&el.options[0]?.value!=='')el.prepend(new Option('Sol de la pièce',''));
    for(const o of [...el.options])if(o.value.startsWith('user.'))o.remove();
    el.append(...personal.map(m=>new Option(m.label,m.id)));
    el.value=[...el.options].some(o=>o.value===value)?value:el.options[0].value;
  }
  const choices=localGraphicPlacementEnabled()?personalSurfaceChoices():[];
  themes.splice(0,themes.length,...sculptGroundMaterials,...personalSurfaceChoices().filter(m=>m.assetKind==='surface').map(m=>m.id));
  for(const [id,items] of [['material',choices.filter(m=>m.assetKind==='surface')],['surface-material',choices]]){
    const select=$(id),old=select.value;
    select.querySelector('[data-personal-textures]')?.remove();
    if(items.length){const group=document.createElement('optgroup');group.label='Mes textures';group.dataset.personalTextures='';
      group.append(...items.map(m=>new Option(m.label,m.id)));select.append(group);}
    if([...select.options].some(o=>o.value===old))select.value=old;
  }
}
const interiorFloorMaterials=Object.freeze(SCULPT_SURFACE_MATERIALS.filter(meta=>
  meta.id.startsWith('floor.')||meta.id==='ground.mountain_rock').map(meta=>meta.id));
const sculptWorldCurrentInterior=()=>sculptWorldDraft?.areas.find(a=>a.id===sculptWorldAreaId)?.kind==='interior';
// The two mutually exclusive views project ONE canonical material catalog.
const worldInteriorFloorBase=$('world-interior-floor-base');
// Frozen V80 ships the same Sculpt source without this new DOM node.
if(worldInteriorFloorBase)worldInteriorFloorBase.replaceChildren(...[...$('interior-floor-base').options]
  .map(option=>option.cloneNode(true)));
const displayedBaseMaterialId=()=>activeInteriorId||sculptWorldCurrentInterior()?
  $('interior-floor-base').value:surface.baseMaterialId;
function displayedGroundTexture(id=displayedBaseMaterialId()){
  return resolvedGroundMaterialId===id?currentTexture:null;
}
function imageFor(materialId,kind='surface'){
  const material=activeSculptMaterialRegistry().require(materialId,kind);
  const id=kind==='surface' ? material.assets?.base : material.assets?.center;
  const asset=sculptMaterialAsset(id),path=asset?.path;
  if(!path)return Promise.resolve(null);
  if(images.has(id))return images.get(id);
  const load=()=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>{
      // Reuse the native atlas descriptor; one mutable frame canvas per
      // loaded material, never tile the entire atlas across the terrain.
      try{resolve(asset.animation&&id.startsWith('user.texture.')?
        materialFrames.create(img,asset,performance.now()/1000):img);}
      catch(error){console.warn('Texture animée indisponible :',error);resolve(null);}
    };img.onerror=()=>resolve(null);
    img.src=path;
  });
  // Share concurrent requests, but never permanently memoize an error.
  const promise=load().then(image=>image??load()).then(image=>{
    if(!image&&images.get(id)===promise)images.delete(id);
    return image;
  });
  images.set(id,promise);return promise;
}
async function loadSphereWallImages(){
  // Already-authored forest surface assets; no duplicate material authority.
  for(const [kind,id] of [['grass','grass.forest'],['earth','ground.forest_floor']]){
    const texture=await imageFor(id);
    if(texture){sphereWallImages[kind]=texture;sphereTexturesLoaded++;
      navTerrainCache=null;scheduleDraw();}
  }
}
async function setWaterMaterial(){
  if(livingWaterControls){
    if(ribbonTextures.water?.living){const id=$('water-material').value;status('Texture du pinceau d’eau : '+$('water-material').selectedOptions[0]?.textContent);await loadAnimatedSurfaceAtlas(id);waterLayerKey='';scheduleDraw();return;}
    const materials=new Map(sculptWaterMaterials.map(id=>[id,{material:registry.require(id,'water'),texture:null}]));
    const previous=ribbonTextures.water;
    ribbonTextures.water={...materials.get(DEFAULT_SCULPT_WATER_MATERIAL),visible:previous?.visible??$('show-water').checked,living:true,materials};
    await Promise.all([loadAnimatedSurfaceAtlas(DEFAULT_SCULPT_WATER_MATERIAL),...sculptWaterMaterials.map(async id=>{materials.get(id).texture=await imageFor(id,'water');})]);
    navTerrainCache=null;scheduleDraw();return;
  }
  const id=$('water-material').value;
  if(!sculptWaterMaterials.includes(id))return;
  const revision=++waterMaterialRevision;
  // This is an existing Material Registry item, never a new texture owner.
  const material=registry.require(id,'water');
  const previous=ribbonTextures.water;
  ribbonTextures.water={visible:previous?.visible??$('show-water').checked,
    material,texture:null};
  scheduleDraw();
  const texture=await imageFor(id,'water');
  if(revision!==waterMaterialRevision)return; // late image cannot overwrite current choice
  ribbonTextures.water={...ribbonTextures.water,texture};
  scheduleDraw();
}
async function setupRibbons(){
  const road=SCULPT_PREVIEW_RIBBONS.road;
  const material=registry.require(road.materialId,road.kind);
  ribbonTextures.road={visible:exampleRoadEnabled&&$('show-road').checked,material,texture:null};
  ribbonTextures.road.texture=await imageFor(road.materialId,road.kind);
  scheduleDraw();
  await setWaterMaterial();
}
function toggleRibbon(kind){
  if(ribbonTextures[kind]){
    ribbonTextures[kind].visible=(kind!=='road'||exampleRoadEnabled)&&$('show-'+kind).checked;scheduleDraw();
  }
}
async function setTheme(){
  const id=displayedBaseMaterialId();
  syncBaseGroundShortcut();
  // The saved WorldSurface determines the base in both the editor and Jouer.
  const materialRegistry=activeSculptMaterialRegistry();
  const material=materialRegistry.resolve(id);
  if(material?.kind!=='surface')return;
  if(groundLoadPending?.id===id&&groundLoadPending.registry===materialRegistry)return groundLoadPending.promise;
  const revision=++groundMaterialRevision;
  const promise=(async()=>{
    const texture=await imageFor(id);
    if(revision!==groundMaterialRevision||displayedBaseMaterialId()!==id||activeSculptMaterialRegistry()!==materialRegistry)return null;
    currentTexture=texture;
    resolvedGroundMaterialId=id;
    if(material.assets?.base&&!texture)console.warn('Texture de base non chargée :',id,material.assets.base);
    scheduleDraw();
    return texture;
  })();
  groundLoadPending={id,registry:materialRegistry,promise};
  try{return await promise;}finally{if(groundLoadPending?.promise===promise)groundLoadPending=null;}
}
function dimensions(){
  const bounds=canvas.getBoundingClientRect();
  return {width:Math.max(1,bounds.width),height:Math.max(1,bounds.height)};
}
function cameraView(){
  if(activeInteriorId||sculptWorldCurrentInterior())return sculptCameraInteriorView(navigationTesting?sculptCreatorCameraAngle:Number($('interior-camera-angle').value));
  return navigationTesting
    ?sculptCameraGameView(sculptCreatorCameraAngle)
    :sculptCameraView($('camera-view').value);
}
function cameraBounds(){
  const view=cameraView(),coreW=terrain.width*SCULPT_TILE.width,
    coreH=terrain.height*SCULPT_TILE.height;
  const room=currentInteriorArea();
  const maxZ=room?Math.max(16,(room.wallLevels??6)/view.pitch+terrain.levels[0],
    ...terrain.spheres.map(s=>s.baseLevel+s.height)):16;
  const coreBounds=sculptCameraBounds(view,coreW,coreH+(room&&!navigationTesting?INTERIOR_DOOR_SOUTH_EXTENSION:0),maxZ*SCULPT_TILE.rise);
  // The playable WorldArea is now the only visible and editable map.
  return navigationTesting&&navActor&&!activeInteriorId&&!sculptWorldCurrentInterior()
    ?sculptExteriorSouthEdgeAtActorV1({bounds:coreBounds,view,coreWidth:coreW,coreHeight:coreH,actorX:navActor.x})
    :coreBounds;
}
function clampSculptEditorCamera(){
 if(navigationTesting||activeInteriorId||sculptWorldCurrentInterior())return;
 const {width,height}=dimensions();
 const next=clampSculptNavigationCameraToTerrainV1({
   pan,bounds:cameraBounds(),zoom,width,height
 });
 pan.x=next.x;pan.y=next.y;
}
function fit(){
  // One viewport owner: fullscreenchange, requestAnimationFrame(fit),
  // window.resize and the editor's Fit action all pass through here.
  // Editor fit-to-map must NEVER overwrite the Navigation camera's 100–240%.
  if(navigationTesting){
    zoom=navigationCameraZoom();
    $('zoom').value=String(Math.round(zoom*100));
    centerNavigationCamera();scheduleDraw();return;
  }
  const {width,height}=dimensions();
  const bounds=cameraBounds();
  zoom=Math.max(.32,Math.min(1.6,Math.min((width-30)/bounds.width,(height-20)/bounds.height)));
  $('zoom').value=String(Math.round(zoom*100));
  center();scheduleDraw();
}
function center(){
  const {width,height}=dimensions(),bounds=cameraBounds();
  pan={x:Math.round((width-bounds.width*zoom)/2-bounds.minX*zoom),
    y:Math.round((height-bounds.height*zoom)/2-bounds.minY*zoom)};
}
// Render with the existing Sculpt terrain renderer. Chunk rasters cache static
// background relief; no extra per-frame terrain engine or gameplay collision.
function decorativeFringeRaster(chunk){
  const key=chunk.col+':'+chunk.row;
  const materialId=displayedBaseMaterialId(),texture=displayedGroundTexture(materialId);
  const signature=[$('rock').value,materialId,
    cliffAtlasReady,cliffHDLoaded,!!$('rock-moss')?.checked].join('|');
  const previous=fringeRasterCache.get(key);
  if(previous?.terrain===chunk.terrain&&previous.paintSurface===chunk.surface&&
     previous.sourceSurface===surface&&previous.texture===texture&&
     previous.signature===signature)return previous;
  // Only an unpainted decorative chunk inherits the nearest saved WorldSurface
  // texture visually. Explicit authored fringe texture is never overwritten.
  const fringePaintSurface=sculptFringeResolvedPaintSurfaceV1(chunk.surface,surface,{
    col:chunk.col,row:chunk.row,columns:terrain.width,rows:terrain.height,
    tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height
  });
  const paddingX=18,paddingY=16*SCULPT_TILE.rise+18;
  const scale=Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
  const image=document.createElement('canvas');
  image.width=Math.ceil((8*SCULPT_TILE.width+2*paddingX)*scale);
  image.height=Math.ceil((8*SCULPT_TILE.height+paddingY+48)*scale);
  const context=image.getContext('2d',{alpha:true});
  context.setTransform(scale,0,0,scale,0,0);
  context.translate(paddingX,paddingY);
  drawSculptTerrain(context,{terrain:chunk.terrain,
    material:activeSculptMaterialRegistry().require(materialId,'surface'),
    texture,rockPalette:$('rock').value,
    cliffAtlas:cliffAtlasImage,cliffHD:cliffHDImage,
    cliffMoss:$('rock-moss')?.checked,
    sphereWallImages,overlays:ribbonTextures,
    paintSurface:fringePaintSurface,paintImages:surfacePaintImages,
    drawOuterSouthRim:false});
  const raster={terrain:chunk.terrain,paintSurface:chunk.surface,sourceSurface:surface,
    texture,signature,
    image,scale,paddingX,paddingY};
  fringeRasterCache.set(key,raster);
  return raster;
}
function drawEditorPlayableLimit(){
  // Projection-only marker: no second boundary, no changes to saved terrain,
  // encounter placement, hero collisions or runtime overlays.
  if(navigationTesting||!decorativeFringe||!fringeEditing||activeInteriorId||
     sculptWorldCurrentInterior())return;
  const outline=sculptPlayableBoundaryOutlineV1(terrain,{
    tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,
    rise:SCULPT_TILE.rise,heightAt:sculptHeightAt
  });
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.beginPath();
  outline.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
  ctx.closePath();
  // Strong dark underlay remains legible on snow and light textures.
  ctx.setLineDash([]);
  ctx.strokeStyle='rgba(18,34,44,.92)';
  ctx.lineWidth=5/Math.max(.32,zoom);ctx.stroke();
  ctx.setLineDash([9/Math.max(.32,zoom),6/Math.max(.32,zoom)]);
  ctx.strokeStyle='#ffe39c';
  ctx.lineWidth=2.8/Math.max(.32,zoom);ctx.stroke();
  ctx.restore();
}
function drawDecorativeFringeTerrain(){
  const fringe=visualDecorativeFringe();
  if(!fringe)return;
  const view=cameraView(),margin=8;
  ctx.save();
  // Show both north and south skirts, using the SAME saved decorative chunks.
  // Clip before rendering: side chunks and overlap with playable terrain
  // never paint over the canonical ground, even on non-8-aligned maps.
  if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
  ctx.beginPath();
  ctx.rect(0,-margin*SCULPT_TILE.height,
    terrain.width*SCULPT_TILE.width,margin*SCULPT_TILE.height);
  ctx.rect(0,terrain.height*SCULPT_TILE.height,
    terrain.width*SCULPT_TILE.width,margin*SCULPT_TILE.height);
  ctx.clip();
  for(const chunk of fringe.chunks){
    if(chunk.col<0||chunk.col>=terrain.width||
       !(chunk.row<0||chunk.row+8>terrain.height))continue;
    const raster=decorativeFringeRaster(chunk);
    ctx.drawImage(raster.image,
      chunk.col*SCULPT_TILE.width-raster.paddingX,
      chunk.row*SCULPT_TILE.height-raster.paddingY,
      raster.image.width/raster.scale,raster.image.height/raster.scale);
  }
  ctx.restore();
}
const sculptFringeObjectDrawCache=createSculptFringeObjectDrawCacheV1(resolveWorldObjectPlacements);
function drawDecorativeFringeObjects(layer='back'){
  const fringe=visualDecorativeFringe();
  if(!fringe)return;
  const view=cameraView();
  const entries=sculptFringeObjectDrawCache.get(fringe,{
    width:terrain.width*SCULPT_TILE.width,height:terrain.height*SCULPT_TILE.height,
    catalog:activeSculptObjectCatalog(),tileWidth:SCULPT_TILE.width,
    tileHeight:SCULPT_TILE.height,playing:navigationTesting
  })[layer];
  for(const {local,chunk,x,y} of entries){
    ctx.save();
    const origin=navigationTesting?sculptCameraProject(view,x,y):{x,y};
    ctx.translate(origin.x,origin.y);
    drawPreviewObject(local,{visualTerrain:chunk.terrain,decorative:true,projection:view,globalOffset:origin});
    ctx.restore();
  }
}
let previewObjectViewport=null;
const sculptStaticVisualBoundsCache=createSculptStaticVisualBoundsCacheV1();
const sculptStaticSpriteCache=createSculptStaticSpriteCacheV1();
// Diagnostic A/B switch only; never stored in a WorldDocument.
const sculptStaticSpriteCacheEnabled=new URL(document.URL).searchParams.get('auditStaticSpriteCache')==='on';
let sculptDecorPortionsOverride=new URL(document.URL).searchParams.get('auditDecorPortions');
// Audit-only fixed budgets; production stays at the conservative 48 MiB.
// No automatic allocation of desktop-sized caches on mobile.
const sculptDecorAuditParams=new URL(document.URL).searchParams;
const sculptDecorAuditMiB=Number(sculptDecorAuditParams.get('auditDecorBudget'));
const sculptDecorBudgetMiB=[48,96,128,256].includes(sculptDecorAuditMiB)?sculptDecorAuditMiB:48;
const sculptDecorPortions=createSculptDecorPortionCacheV1({
 maxBytes:sculptDecorBudgetMiB*1024*1024,
 maxEntries:Math.floor(96*sculptDecorBudgetMiB/48),
 protectVisible:sculptDecorAuditParams.get('auditDecorEviction')!=='legacy'
});
function sculptDecorPortionsEnabled(){
 return sculptDecorPortionsActiveV1({navigation:navigationTesting,worldMounted:sculptWorldAreaMounted,
  playing:sculptPlayActive,interior:!!activeInteriorId||!!sculptWorldCurrentInterior(),
  editing:objectEditing,override:sculptDecorPortionsOverride});
}
function syncSculptDecorPortionsControl(){
 const control=$('navigation-decor-portions');
 if(control)control.checked=sculptDecorPortionsEnabled();
}
$('navigation-decor-portions')?.addEventListener('change',()=>{
 sculptDecorPortionsOverride=$('navigation-decor-portions').checked?'on':'off';
 sculptDecorPortions.clear();syncSculptDecorPortionsControl();scheduleDraw();
});
let sculptObjectPaintCounts={drawn:0,culled:0,tightCulled:0,cacheCandidates:0,cacheMatrixRejected:0};
// Optional 3D picture of the running session (world setting or player choice).
// Interiors, loading and the editor keep the native 2.5D painting below.
const sculpt3DSnapshot=createExploration3DSnapshotV1({tile:SCULPT_TILE,drawTerrain:drawSculptTerrain,borderLines:routes=>roadBorderLines(roadBorderField(routes)),
  rockPalettes:SCULPT_ROCK_PALETTES,rockPicture:(image,palette)=>sculptCliffHDLayers(image)?.[cliffAtlasTheme(palette)]??null,paintHills:drawSculptSphereGround,hillTop:sculptSphereVisualContact,createTerrain:createSculptTerrain,sphereLift:(t,x,y)=>sculptSphereDisplacementAt(t,x,y)+sculptSoftLiftAt(t,x,y),heightAt:sculptHeightAt,
  water:t=>({materials:sculptWaterMaterialCells(t),pattern:SURFACE_TILE,foamPct:t.waterFoamPct??60,
    picture:(id,time)=>animatedSurfaceSprite(id,surfaceMaterialFrame(id,Math.floor(time*SURFACE_RENDER_FPS)/SURFACE_RENDER_FPS,t.waterAnimationFps??8))})});
const sculpt3D=createExploration3DControllerV1({host:canvas.parentElement,storage:window.localStorage,universeId:sculptUniverseId,
  // In an adventure, the menu of the game owns the choice; only the camera stays on screen.
  menuOwned:!!playOptions&&window.parent!==window,
  getWorld:()=>sculptWorldDraft,requestDraw:()=>scheduleDraw(),notify:message=>status(message),
  isShown:()=>({navigating:navigationTesting&&!!navActor,
    held:sculptPortalLoading&&!sculptPlayActive,
    ready:sculptBootReady&&!activeInteriorId&&!sculptWorldCurrentInterior()&&(sculpt3DArriving||
      !sculptPortalLoading&&!document.documentElement.classList.contains('sculpt-play-booting'))})});
// Under a loading cover, prepare the 3D view of the map before showing it.
let sculpt3DArriving=false;
async function arriveInSculpt3D(patience){
  sculpt3DArriving=true; // until the caller opens the cover
  try{await sculpt3D.arrive({patience});}catch(error){console.warn('Vue 3D non préparée',error);}
}
function sculpt3DActorLevel(x,y){
  return sculptGroundLevelAt(x,y)+sculptSphereDisplacementAt(terrain,x,y);
}
// A bridge raised or lowered for the 3D view carries the hero with its deck,
// but never below the bank its ends rest on.
function sculpt3DHeroLift(){
  // The slope of a 2.5D stair runs under its eight 3D steps: stand on the step.
  const stair=navActor?.sculptStairId?resolvedSculptStairs().find(s=>s.id===navActor.sculptStairId):null;
  if(stair&&/_2p5d\./.test(stair.visual?.assetId??'')){
    const slope=sculptStairCorridor(terrain,stair,{cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
    if(slope){
      const at=((navActor.x-slope.foot.x)*slope.ux+(navActor.y-slope.foot.y)*slope.uy)/slope.length*8;
      if(at>0&&at<8)return (Math.floor(at)+1-at)/8*(slope.topLevel-slope.bottomLevel)+.05;
    }
  }
  const id=navActor?.sculptBridgeId;
  const bridge=id?resolvedSculptBridges().find(b=>b.id===id):null;
  let lift=(bridge?.lift3d??0)/100;
  const arch=/\.japan_arch\./.test(bridge?.visual?.assetId??'')?sculptBridgeDeckAt([bridge],navActor.x,navActor.y,0):null;
  if(arch){
    // The planks of an arched bridge rise towards its middle: .2 of its length.
    const at=((navActor.x-arch.x)*Math.cos(arch.rotation)+(navActor.y-arch.y)*Math.sin(arch.rotation))*2/arch.length;
    lift+=Math.max(0,1-at*at)*.2*arch.length/20;
  }
  return lift<0?Math.max(lift,Math.min(0,sculpt3DActorLevel(navActor.x,navActor.y)-navHeight())):lift;
}
function sculpt3DActors(yaw){
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  // Sprites have authored compass views: choose the one seen by the camera.
  const seen=actor=>{
    const x=actor.directionX??0,y=actor.directionY??1,right=x*cos-y*sin;
    return {...actor,directionX:right,directionY:x*sin+y*cos,
      facingX:Math.abs(right)>.01?Math.sign(right):actor.facingX};
  };
  const entries=[];
  if(captureActorProvider&&captureActorRenderer)for(const placed of gameplayPlacedActors()){
    const actor=createPlacedMapActorView(placed,captureActorProvider.resolveDefinition);
    if(!actor?.mapVisual?.assetId)continue;
    const guardian=navigationActorPreparer.get(navigationActorVisual.assetId)&&ownArenaChampionForActor(actor);
    entries.push({id:'npc:'+placed.id,x:actor.x,y:actor.y,level:sculpt3DActorLevel(actor.x,actor.y),
      renderer:guardian?navigationActorRenderer:captureActorRenderer,
      actor:guardian?seen({...actor,mapVisual:navigationActorVisual,moving:false,directionX:0,directionY:1}):
        seen({...actor,moving:placed.moving===true})});
  }
  if(sculptPlayActive&&sculptPeerProjection&&defaultHeroVisual)for(const peer of sculptPeerProjection.sampleForArea(sculptWorldAreaId))
    entries.push({id:'peer:'+peer.actorId,x:peer.x,y:peer.y,level:sculpt3DActorLevel(peer.x,peer.y),
      renderer:defaultHeroVisual.renderer,actor:seen({...peer,mapVisual:defaultHeroVisual.visual}),name:peer.displayName??null});
  if(!defaultHeroPending&&navigationActorPreparer.get(navigationActorVisual.assetId))
    entries.push({id:'hero',x:navActor.x,y:navActor.y,level:navVisualLevel??navHeight(),lift:sculpt3DHeroLift(),renderer:navigationActorRenderer,
      actor:seen({...navActor,mapVisual:navigationActorVisual}),name:sculptPlayHeroDisplayName});
  return sculpt3DSnapshot.actors(entries,navVisualTime);
}
function sculpt3DFrame(){
  const {width,height}=dimensions(),materialId=displayedBaseMaterialId();
  navigationBackground(); // Collision World reads the same relief in both views.
  const cell={cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height};
  const slopes=[...resolvedSculptStairs(),...resolvedSculptTerrainRamps().filter(r=>!r.navigationOnly)]
    .map(slope=>sculptStairCorridor(terrain,slope,cell)).filter(Boolean);
  const waterBridges=resolvedSculptBridges().filter(b=>b.navigationOnly);
  const objects=sculptPlayObjectDrawCache.get(placedObjects,{playing:true}),outskirts=sculpt3D.settings().outskirts!=='none';
  return {width,height,dpr:Math.min(2,window.devicePixelRatio||1),time:performance.now()/1000,zoom,weather:currentSculptAtmosphere()?.weather??WORLD_WEATHER_DEFAULT_V1,
    ground:sculpt3DSnapshot.ground({terrain,surface,material:activeSculptMaterialRegistry().require(materialId,'surface'),
      texture:displayedGroundTexture(materialId),overlays:ribbonTextures,paintImages:surfacePaintImages,rock:$('rock').value,cliffHD:cliffHDImage,wallImages:sphereWallImages,
      corridors:slopes,organicReliefPreview:currentOrganicReliefPreview()}),
    scenery:sculpt3DSnapshot.scenery({terrain,objects:waterBridges.length?[...objects,...waterBridges]:objects,
      visualRect:o=>sculptPlayVisualRectCache.get(o,terrain,{playing:true}),imageFor:objectImage,assetFor:sculptObjectAsset,
      neutral:outskirts?explorationOutskirtsNeutralV1(materialId,id=>objectDefinitionCatalogV1.get(id)):[],
      drawSprite:drawWorldObjectSprite,corridorOf:o=>slopes.find(c=>c.id===o.id)??null,contactOf:o=>solidContacts().get(o.id)??null,waterOf:o=>{
        const wet=sculptObjectWaterImmersionV1(o,terrain,SCULPT_TILE.width,SCULPT_TILE.height);if(!wet)return null;
        const {waterColor,highlightColor}=activeSculptMaterialRegistry().require(wet.materialId,'water').render;
        return {settings:wet.settings,color:waterColor,light:highlightColor};
      },bridgeDeck:o=>{
        const deck=sculptBridgeDeckAt([o],o.transform.x,o.transform.y,0);
        return deck?{...deck,level:sculptBridgeDeckHeight(terrain,[o],o.transform.x,o.transform.y,cell)??sculpt3DActorLevel(o.transform.x,o.transform.y)}:null;
      }}),
    actors:sculpt3DActors(sculpt3D.yaw),hero:{x:navActor.x,y:navActor.y,level:navVisualLevel??navHeight(),lift:sculpt3DHeroLift()},
    portals:worldOutboundPortals().filter(p=>p.enabled!==false).map(p=>{
      const at=resolvePortalTriggerPoint(sculptWorldDraft.areas,p);
      return at&&{id:p.id,x:at.x,y:at.y,level:sculpt3DActorLevel(at.x,at.y)};
    }).filter(Boolean)};
}
function draw(){
  updatePlayCompass();
  framePending=false;
  if(sculptGroundHeld&&!scopedEncounter?.terminal)return;
  if(sculpt3D.paint(sculpt3DFrame)){navPaintFrames++;return;}
  sculptObjectPaintCounts={drawn:0,culled:0,tightCulled:0,cacheCandidates:0,cacheMatrixRejected:0};
  sculptStaticSpriteCache.beginFrame();
  sculptDecorPortions.beginFrame();
  // Invalidate only when a visible material frame actually changes. Keep
  // the sole native terrain/paint raster and all its occlusion semantics.
  if(materialFrames.update(activeMaterialFrameSources(),performance.now()/1000)){
    navTerrainCache=null;fringeRasterCache.clear();
  }
  if(sculptBorderUiAreaKey!==sculptBorderAreaKey())syncSculptBorderControls();
  const {width,height}=dimensions(),dpr=sculptViewDpr();
  const desiredW=Math.max(1,Math.floor(width*dpr)),desiredH=Math.max(1,Math.floor(height*dpr));
  if(canvas.width!==desiredW)canvas.width=desiredW;
  if(canvas.height!==desiredH)canvas.height=desiredH;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(navigationTesting){
    const sky=navigationSkyBackdrop(width,height);
    ctx.drawImage(sky.image,0,0,width,height);
  }else if(activeInteriorId||sculptWorldCurrentInterior()){
    drawSculptInteriorBackdrop(ctx,width,height);
  }else{
    ctx.fillStyle='#17232b';ctx.fillRect(0,0,width,height);
  }
  const view=cameraView();
  // The upper strip is reserved for the actual sky/time-of-day renderer.
  // Decorative land MUST NOT paint over the entire frame when the camera
  // follows a hero close to a WorldArea edge or on a small landscape screen.
  if(sculptBorderControlsAvailable&&navigationTesting&&
     !activeInteriorId&&!sculptWorldCurrentInterior()){
    const border=sculptBorderConfig();
    ctx.save();
    const skySafetyBand=Math.min(24,height*.05);
    ctx.beginPath();ctx.rect(0,skySafetyBand,width,height-skySafetyBand);ctx.clip();
    ctx.translate(pan.x,pan.y);ctx.scale(zoom,zoom);
    ctx.transform(1,view.shear,0,view.pitch,0,0);
    drawSculptBorderExtension(ctx,{terrain,tile:SCULPT_TILE,config:border,mapKey:border.mapKey});
    ctx.restore();
  }
  ctx.translate(pan.x,pan.y);ctx.scale(zoom,zoom);
  // Conservative culling uses the presentation camera only. Saved placements,
  // collisions, picking and WorldArea documents remain unchanged.
  previewObjectViewport={minX:-pan.x/zoom,maxX:(width-pan.x)/zoom,
    minY:-pan.y/zoom,maxY:(height-pan.y)/zoom};
  // Editor keeps the published V38 exact inverse pointer projection. In
  // Tester, project only the background texture, not standing actor sprites.
  if(!navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
  const roomArea=currentInteriorArea(),boundaryArea=roomArea;
  const rearEnvelopeFirst=!!roomArea;
  if(rearEnvelopeFirst){
    if(boundaryArea?.boundary?.kind==='polygon'){
      ctx.save();
      if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
      const poly=worldAreaBoundaryPoints(boundaryArea);
      ctx.save();ctx.fillStyle='#000000';ctx.beginPath();
      ctx.rect(-2000,-2000,terrain.width*28+4000,terrain.height*21+4000);
      for(let i=0;i<poly.length;i++){
        const p=poly[i];if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
      }
      ctx.closePath();ctx.fill('evenodd');ctx.restore();
      ctx.restore();
    }
    // In Tester the ground is projected locally, editor already has the camera.
    ctx.save();
    if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
    const polygon=roomArea.boundary?.kind==='polygon'?worldAreaBoundaryPoints(roomArea):null;
    const floorLevel=Math.min(...terrain.levels);
    ctx.translate(0,-floorLevel*SCULPT_TILE.rise);
    drawSculptInteriorWalls(ctx,terrain,{tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,
      rise:SCULPT_TILE.rise,cameraPitch:view.pitch,wallLevels:roomArea.wallLevels??6,
      boundaryPoints:polygon,decorations:interiorArtGesture?.areaId===roomArea.id?roomArea.wallDecorations.map((item,i)=>i===interiorArtGesture.index?interiorArtGesture.preview:item):roomArea.wallDecorations,imageFor:objectImage,
      selectedDecoration:!navigationTesting&&objectEditing&&interiorArtSelection?.areaId===roomArea.id?interiorArtSelection.index:-1,
      wallMaterialId:roomArea.wallMaterialId??'plaster',pass:'envelope'});
    ctx.restore();
    if(polygon){
      ctx.save();
      const matrix=ctx.getTransform();
      if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
      clipRoomSurface(ctx,roomArea,terrain,polygon,SCULPT_TILE);
      ctx.setTransform(matrix);
    }
  }
  let result;
  if(navigationTesting||objectEditing||!drawing||navTerrainCache?.terrain===terrain){
    // Reuse the EXISTING terrain-only raster while editing object placements.
    // The ground doesn't change during a drag: mobile pointermove now paints
    // just a cached background plus live objects, never 36x24 tile effects.
    const snapshot=navigationBackground();
    if(navigationTesting){ctx.save();ctx.transform(1,view.shear,0,view.pitch,0,0);}
    ctx.drawImage(snapshot.image,-snapshot.paddingX,-snapshot.paddingY,
      snapshot.image.width/snapshot.scale,snapshot.image.height/snapshot.scale);
    compositeLivingWater(snapshot,view);
    if(navigationTesting)ctx.restore();
    result=snapshot.result;
  }else{
    const materialId=displayedBaseMaterialId();
    const material=activeSculptMaterialRegistry().require(materialId,'surface');
    result=drawSculptTerrain(ctx,{terrain,material,texture:displayedGroundTexture(materialId),
      rockPalette:$('rock').value,cliffAtlas:cliffAtlasImage,cliffHD:cliffHDImage,
      cliffMoss:$('rock-moss')?.checked,
      sphereWallImages,overlays:ribbonTextures,paintSurface:surface,paintImages:surfacePaintImages,
      ambientOcclusionPct:currentSculptLighting()?.ambientOcclusionPct??null,
      drawOuterSouthRim:false,organicReliefPreview:currentOrganicReliefPreview()});
  }
  if(roomArea?.boundary?.kind==='polygon')ctx.restore();
  lastRenderStats=result;
  refreshOrganicReliefStatus(result);
  // North decoration belongs behind the playable scene. South trees have
  // a foot below every playable hero and must be composited in front.
  if(activeInteriorId||sculptWorldCurrentInterior()){
    // Draw rooms with the same single wall and doorway renderer.
    ctx.save();
    // In Tester the ground is projected inside the cached layer; use its
    // exact affine camera for walls as well, never an independent perspective.
    if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
    const interior=sculptInteriors.find(e=>e.area.id===activeInteriorId);
    const worldExit=selectedRoomExit()??worldOutboundPortals().find(p=>p.visual?.marker==='exit'&&p.trigger?.kind==='point');
    for(const exit of interiorExits()){
      if(exit.id===worldExit?.id)continue;
      drawSculptInteriorWalls(ctx,terrain,{pass:'details',cameraPitch:view.pitch,
        doorway:doorFoot(resolvePortalWaypoint(sculptWorldDraft,exit),true,exit.visual?.doorArtOffsetY),
        doorScale:exit.visual?.scale,doorImage:interiorVisualImages.get(exit.visual?.assetId)});
    }
    drawSculptInteriorWalls(ctx,terrain,{tileWidth:SCULPT_TILE.width,
      tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise,
      doorway:doorFoot(interiorDoorPreview??sculptInteriors.find(e=>e.area.id===activeInteriorId&&e.floorIndex===0)?.exitPortal.trigger??(worldExit?{kind:'point',...resolvePortalWaypoint(sculptWorldDraft,worldExit)}:null),true,interiorDoorPreview?.doorArtOffsetY??interior?.exitPortal?.visual?.doorArtOffsetY??worldExit?.visual?.doorArtOffsetY),
      stairPortals:interiorConnectorPortals()
        .map(p=>interiorConnectorPreview?.id===p.id?
          {...p,trigger:{...p.trigger,...interiorConnectorPreview}}:p),
      doorScale:interior?.exitPortal?.visual?.scale??worldExit?.visual?.scale??.58,
      doorImage:interiorVisualImages.get(interior?.exitPortal?.visual?.assetId??worldExit?.visual?.assetId)??null,
      connectorImages:interiorVisualImages,
      wallMaterialId:(interior?.area??boundaryArea)?.wallMaterialId??'plaster',
      walls:(interior?.area??boundaryArea)?.walls??[],
      partitionSlices:interiorWallSlices,
      clipPartition:(actor,level,visualHeight)=>clipSculptLocalHeroV1(ctx,{
        terrain,tile:SCULPT_TILE,view,room:{walls:[]},actor,level,visualHeight,
        projected:true,organic:result?.heroOcclusion}),
      boundaryPoints:(interior?.area??boundaryArea)?.boundary?.kind==='polygon'?
        worldAreaBoundaryPoints(interior?.area??boundaryArea):null,
      cameraPitch:view.pitch,pass:rearEnvelopeFirst?'details':'all'});
    if(interiorWallMode==='place'&&interiorWallStart){
      const first=doorFoot(interiorWallStart),next=doorFoot(interiorWallPreview??interiorWallStart);
      ctx.save();ctx.setLineDash([8,5]);ctx.lineWidth=6;
      ctx.strokeStyle='#80f5d7';ctx.beginPath();
      ctx.moveTo(first.x,first.y);
      ctx.lineTo(next.x,next.y);ctx.stroke();
      ctx.setLineDash([]);ctx.fillStyle='#d1ffe8';
      for(const p of [first,next]){
        ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    if(interiorDoorMoving){
      const p=doorFoot(interiorDoorPreview??interior?.exitPortal.trigger??selectedRoomExit()?.trigger);
      if(p?.kind==='point'){
        ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#ffe89e';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,24,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
    }
    ctx.restore();
  }
  if(navigationTesting){
    // V57: the collision-owned deck identifies which bridge actually carries
    // the hero. One bridge sprite is split into backdrop and near-rail pass.
    const deckBridge=activeSculptBridge();
    const underBridge=navActor&&!deckBridge?resolvedSculptBridges().find(bridge=>{
      // Being inside the horizontal corridor does not prove that the hero
      // is underneath it. Only a genuinely higher deck may cover the actor.
      const level=sculptBridgeDeckHeight(terrain,[bridge],navActor.x,navActor.y,
        {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
      return level!==null&&level>navHeight()+1e-6&&sculptBridgeDeckAt([bridge],navActor.x,navActor.y,
        Math.max(0,Number(navActor.radius)||0));
    }):null;
    const layeredBridge=deckBridge??underBridge;
    // V78 R2: a stair is anchored at its LOW foot (large Y), not at the
    // player's changing standing height. Painting it by anchor Y alone
    // would cover the climbing actor. Draw the ONE active stair behind them.
    const activeStair=navActor?.sculptStairId?resolvedSculptStairs().find(
      stair=>stair.id===navActor.sculptStairId):null;
    const heroDepth=navActor?.y??Infinity;
    const painted=localPaintedOcclusionObjects(view,[layeredBridge?.id,activeStair?.id]);
    const frontPainted=painted.filter(o=>worldObjectDrawDepthV1(o)>heroDepth);
    const frontPaintedIds=new Set(frontPainted.map(o=>o.id));
    const contactFront=layeredBridge||activeStair?[]:localSolidDecorBehindHero();
    const contactFrontIds=new Set(contactFront.map(o=>o.id));
    drawObjectsAndActorsByDepth(heroDepth,-Infinity,layeredBridge?.id,activeStair?.id);
    // Keep authored blue masks authoritative. Other near solid objects can
    // precede the hero when the actual contact boundary proves he is in front.
    const beforeHero=[...frontPainted,...contactFront].sort((a,b)=>worldObjectDrawDepthV1(a)-worldObjectDrawDepthV1(b));
    for(const object of beforeHero)drawPreviewObject(object);
    drawExplorationPeerActors(navActor?.y??Infinity);
    if(activeStair)drawPreviewObject(activeStair);
    if(deckBridge)drawPreviewObject(deckBridge);
    drawNavigationActor();
    if(deckBridge)drawPreviewObject(deckBridge,{foregroundRailOnly:true});
    for(const object of painted)if(!frontPaintedIds.has(object.id))drawPreviewObject(object,{foregroundRailOnly:true});
    if(activeStair?.occlusionMask)drawPreviewObject(activeStair,{foregroundRailOnly:true});
    // Ground-level traffic is physically BELOW the entire bridge, not just
    // behind its low front rail. Do not promote it to the deck in the renderer.
    if(underBridge)drawPreviewObject(underBridge);
    if($('navigation-show-bridge-corridor')?.checked)drawNavigationBridgeCorridors();
    drawObjectsAndActorsByDepth(Infinity,heroDepth,layeredBridge?.id,activeStair?.id,frontPaintedIds,contactFrontIds);
    drawExplorationPeerActors(Infinity,navActor?.y??Infinity);
    drawHiddenNavigationActor();
  }else{
    drawObjectsAndActorsByDepth();
    drawPlacementPreview();
  }
  // The southern NON-COLLIDING decoration is the foreground of the SAME
  // WorldArea. Composite it after hero/objects so trees do not sink behind
  // the playable scene. No saved Y position, mask or collision is changed.
  const lighting=currentSculptLighting();
  if(lighting){
    if(!activeInteriorId&&!sculptWorldCurrentInterior()){
      ctx.save();if(navigationTesting)ctx.transform(1,view.shear,0,view.pitch,0,0);
      drawSculptWorldCloudShadowsV1(ctx,{lighting,width:terrain.width*SCULPT_TILE.width,
        height:terrain.height*SCULPT_TILE.height,timeSeconds:performance.now()/1000,viewport:previewObjectViewport,camera:view});
      ctx.restore();
    }
    drawSculptWarmLightV1(ctx,{lighting,width,height,dpr});
  }
  const fog=currentSculptAtmosphere()?.fog;
  if(navigationTesting&&navActor&&fog?.enabled&&!activeInteriorId&&!sculptWorldCurrentInterior()){
    const foot=sculptCameraProject(view,navActor.x,navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise);
    drawSculptAtmosphericFogV1(ctx,{fog,width,height,dpr,anchorY:pan.y+foot.y*zoom,zoom,pitch:view.pitch,tileHeight:SCULPT_TILE.height});
  }
  if(navigationTesting&&navActor)drawSculptWeatherV1(ctx,{weather:currentSculptAtmosphere()?.weather,
    interior:!!activeInteriorId||!!sculptWorldCurrentInterior(),width,height,dpr,pan,timeSeconds:performance.now()/1000});
  // Author-approved rollback: the terrain has already been fully painted.
  // Keep the original object/actor Y-order above it (before PR #468).
  // No later cliff-mask replay may cut a tree, building or the hero.
  if(!navigationTesting&&objectEditing&&actorSubmode&&npcRouteDraft)drawNpcRoute();
  drawLocalEncounterZones();
  drawZoneEventAreas();
  // A temporary stroke preview is visual only; WorldSurface is committed on
  // pointerup. No hidden draft geometry is persisted by the renderer.
  if(surfaceEditing){
    roadEditControls?.draw(ctx,projectSurfacePoint,zoom);
    const points=$('surface-action').value==='edit'?[]:surfaceDrawing&&surfaceStrokePoints.length?surfaceStrokePoints:
      hoverCell?[{x:(hoverCell.x+.5)*SCULPT_TILE.width,
        y:(hoverCell.y+.5)*SCULPT_TILE.height}]:[];
    if(points.length){
      const width=Number($('surface-width').value)*SCULPT_TILE.width;
      ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
      ctx.globalAlpha=.42;
      const paintPreviewColor=$('surface-action').value==='erase'?'#ed7070':$('surface-material').value==='road.dirt'?'#d1a772':'#adedd1';
      const projected=points.map(projectSurfacePoint);
      if(projected.length===1)projected.push({x:projected[0].x+.001,y:projected[0].y+.001});
      if(($('surface-brush-shape')?.value??'round')==='square'){
        ctx.fillStyle=paintPreviewColor;
        if(drawSquareSurfaceStrokePath(ctx,projected,width))ctx.fill();
      }else{
        ctx.strokeStyle=paintPreviewColor;ctx.lineWidth=width;
        ctx.beginPath();ctx.moveTo(projected[0].x,projected[0].y);
        for(let i=1;i<projected.length;i++)ctx.lineTo(projected[i].x,projected[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Navigation overlay exists ONLY in edit mode. Underlying terrain/texture
  // and runtime view stay unchanged; red means Collision World says no-go.
  if(!navigationTesting&&(navigationMaskEditing||$('navigation-zones-tools')?.open)){
    ctx.save();
    ctx.fillStyle='rgba(232,62,77,.40)';
    ctx.strokeStyle='rgba(255,205,169,.83)';
    ctx.lineWidth=1/Math.max(.32,zoom);
    for(const [ids,fill,stroke] of [[terrain.navigationAllowedCells??[],'rgba(47,222,131,.40)','rgba(169,255,207,.9)'],[terrain.navigationBlockedCells??[],'rgba(232,62,77,.40)','rgba(255,205,169,.83)'],[terrain.occlusionCells??[],'rgba(61,131,246,.40)','rgba(161,208,255,.92)']]){
      ctx.fillStyle=fill;ctx.strokeStyle=stroke;
      for(const index of ids){
        const col=index%terrain.width,row=Math.floor(index/terrain.width);
        const x=col*SCULPT_TILE.width,y=navigationCellTop(col,row);
        ctx.fillRect(x+1,y+1,SCULPT_TILE.width-2,SCULPT_TILE.height-2);
        ctx.strokeRect(x+1,y+1,SCULPT_TILE.width-2,SCULPT_TILE.height-2);
      }
    }
    // Physical-only permission is outlined ONLY in the editor. The normal
    // renderer deliberately omits navigationOnly ramps in play.
    for(const bridge of sculptNavigationWaterSupports(terrain))drawSculptWaterSupport(ctx,bridge,SCULPT_TILE.rise,true);
    for(const ramp of sculptTerrainRampProjections(terrain)){
      if(!ramp.navigationOnly)continue;
      const mesh=sculptRampVisualMesh(terrain,ramp,{
        cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height,
        rise:SCULPT_TILE.rise,view:null,segments:12});
      if(!mesh?.valid||mesh.samples.length<2)continue;
      ctx.beginPath();
      ctx.moveTo(mesh.samples[0].left.x,mesh.samples[0].left.y);
      for(const sample of mesh.samples.slice(1))ctx.lineTo(sample.left.x,sample.left.y);
      for(const sample of [...mesh.samples].reverse())ctx.lineTo(sample.right.x,sample.right.y);
      ctx.closePath();ctx.fillStyle='rgba(63,219,143,.26)';ctx.fill();
      ctx.strokeStyle='rgba(132,255,199,.8)';ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.restore();
  }
  drawSculptWorldPortalMarkers();
  // Foot/summit preview is editor-only, on top of the same selected Stair.
  if(stairTraceMode&&stairTraceOwnerId===objectSelectedId){
    const fromCell=stairTraceGesture?.foot??stairTraceStart;
    const toCell=stairTraceGesture?.last??hoverCell;
    if(fromCell&&toCell){
      const point=cell=>{
        const p=rampPointFromCell(cell),level=sculptHeightAt(terrain,cell.x,cell.y);
        return {x:p.x,y:p.y-level*SCULPT_TILE.rise};
      };
      const a=point(fromCell),b=point(toCell);
      ctx.save();ctx.strokeStyle='#8dffbe';ctx.lineWidth=Math.max(2,3/zoom);
      ctx.setLineDash([8,5]);ctx.beginPath();ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
      for(const [p,colour] of [[a,'#ffdb96'],[b,'#86ffd4']]){
        ctx.fillStyle=colour;ctx.beginPath();ctx.arc(p.x,p.y,6/zoom,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  }
  // Both slope authoring entries use the same preview, mesh and Collision World
  // corridor. Navigation "Autoriser" is a REAL gesture, not a UI-only switch.
  const navAllowPreview=navigationTraceActive();
  const navFromCell=navMaskGesture?.origin??navAllowStart;
  const navToCell=navMaskGesture?.last??hoverCell;
  const rampA=navAllowPreview&&navFromCell?rampPointFromCell(navFromCell):
    rampStart??rampGesture?.origin;
  const rampB=navAllowPreview&&navToCell?rampPointFromCell(navToCell):
    rampEnd??(rampA&&hoverCell?rampPointFromCell(hoverCell):null);
  let rampPreviewValid=null;
  if(!navigationTesting&&(rampToolActive()||navAllowPreview)&&rampA&&rampB){
    const level=p=>sculptGroundLevelAt(p.x,p.y);
    const reversed=navAllowPreview&&level(rampA)>level(rampB);
    const from=reversed?rampB:rampA,to=reversed?rampA:rampB;
    // The same native preview geometry handles the existing Ramp and the
    // Navigation Autoriser gesture; the latter commits through the checked
    // wrapper which can also restore its own overlapping no-go cells.
    const geometry={x:from.x,y:from.y,endX:to.x,endY:to.y,width:rampWidth()};
    const waterPreview=navAllowPreview&&navigationSupport()==='footbridge';
    const candidate=navAllowPreview
      ?appendSculptNavigationAllowedCorridor(terrain,{...geometry,support:navigationSupport()})
      :appendSculptTerrainRamp(terrain,geometry);
    rampPreviewValid=candidate!==terrain;
    const foot={x:from.x,y:from.y-level(from)*SCULPT_TILE.rise};
    const head={x:to.x,y:to.y-level(to)*SCULPT_TILE.rise};
    ctx.save();
    if(rampPreviewValid&&waterPreview){
      drawSculptWaterSupport(ctx,sculptNavigationWaterSupports(candidate).at(-1),SCULPT_TILE.rise,true);
    }else if(rampPreviewValid){
      const projected=sculptTerrainRampProjections(candidate).at(-1);
      const mesh=sculptRampVisualMesh(candidate,projected,{
        cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height,
        rise:SCULPT_TILE.rise,view:null,segments:12});
      if(mesh?.valid){
        ctx.fillStyle='rgba(80,232,156,.30)';
        ctx.strokeStyle='rgba(178,255,219,.8)';
        for(let i=1;i<mesh.samples.length;i++){
          const a=mesh.samples[i-1],b=mesh.samples[i];
          ctx.beginPath();ctx.moveTo(a.left.x,a.left.y);
          ctx.lineTo(b.left.x,b.left.y);ctx.lineTo(b.right.x,b.right.y);
          ctx.lineTo(a.right.x,a.right.y);ctx.closePath();ctx.fill();
        }
        ctx.lineWidth=1.5;ctx.beginPath();
        ctx.moveTo(mesh.samples[0].left.x,mesh.samples[0].left.y);
        ctx.lineTo(mesh.samples.at(-1).left.x,mesh.samples.at(-1).left.y);
        ctx.moveTo(mesh.samples[0].right.x,mesh.samples[0].right.y);
        ctx.lineTo(mesh.samples.at(-1).right.x,mesh.samples.at(-1).right.y);ctx.stroke();
      }
    }else{
      ctx.lineCap='round';ctx.strokeStyle='rgba(230,113,92,.23)';
      ctx.lineWidth=Math.max(8,rampWidth());ctx.beginPath();
      ctx.moveTo(foot.x,foot.y);ctx.lineTo(head.x,head.y);ctx.stroke();
    }
    ctx.lineWidth=2;ctx.strokeStyle=rampPreviewValid?'#b9ffe1':'#ffb3a3';
    ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(foot.x,foot.y);
    ctx.lineTo(head.x,head.y);ctx.stroke();ctx.setLineDash([]);
    for(const [p,label] of [[foot,'1'],[head,'2']]){
      ctx.fillStyle='#203b38';ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#e0fff0';ctx.lineWidth=1.5;ctx.stroke();
      ctx.fillStyle='#f8fffd';ctx.font='bold 11px sans-serif';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillText(label,p.x,p.y+.3);
    }
    ctx.restore();
  }
  previewSummary=null;
  const precisionOn=$('precision-mode').checked;
  const displayCell=selectedMode.startsWith('terrain-ramp')?hoverCell:
    precisionOn?precisionCell:hoverCell;
  // R4: display the candidate footprint even if the generic cursor is off.
  const hasFootprint=precisionOn||$('preview-cursor').checked||selectedMode.startsWith('sphere-');
  if(!navigationTesting&&navigationMaskEditing&&!navigationTraceActive()&&hoverCell){
    ctx.save();ctx.strokeStyle=['normal','occlusion-erase'].includes(navigationMaskEditing)?'#fff':navigationMaskEditing==='occlusion'?'#91c7ff':navigationMaskEditing==='allow'?'#94ffb7':'#ffb3ad';
    ctx.lineWidth=1.5/Math.max(.32,zoom);
    const cells=sculptBrushFootprint(terrain,{points:[{x:hoverCell.x+.5,y:hoverCell.y+.5}],radius:Number($('radius').value),shape:$('brush-shape').value,allowUnderwaterTerrainEdit:true});
    for(const cell of cells)ctx.strokeRect(cell.x*SCULPT_TILE.width+1,navigationCellTop(cell.x,cell.y)+1,SCULPT_TILE.width-2,SCULPT_TILE.height-2);
    ctx.restore();
  }
  if(!navigationTesting&&!localEncounterBrushActive()&&!navigationMaskEditing&&!objectEditing&&!surfaceEditing&&displayCell&&softToolActive()){
    drawSoftHillCursor(displayCell);
    previewSummary={cells:1,centerHeight:Number($('target').value)};
  }else if(!navigationTesting&&!localEncounterBrushActive()&&!navigationMaskEditing&&!objectEditing&&!surfaceEditing&&displayCell&&hasFootprint&&
     (!selectedMode.startsWith('sphere-')||!spherePreviewDismissed)){
    const points=precisionOn?[{x:displayCell.x+.5,y:displayCell.y+.5}]
      :drawing&&strokePoints.length?strokePoints:[{x:displayCell.x+.5,y:displayCell.y+.5}];
    const base=drawing&&strokeUndo ? strokeUndo : terrain;
    const first=points[0],target=selectedMode.startsWith('water-')?Number($('water-target').value):selectedMode==='plateau' ? Number($('target').value)
      : sculptHeightAt(base,Math.floor(first.x),Math.floor(first.y));
    if(selectedMode.startsWith('sphere-')){
      drawSculptSphereCursor(ctx,{terrain:base,x:first.x*SCULPT_TILE.width,
        y:first.y*SCULPT_TILE.height,radius:Number($('radius').value)*SCULPT_TILE.width,
        tile:SCULPT_TILE,kind:selectedMode==='sphere-basin'?'basin':'hill',
         summitRatio:Number($('sphere-summit-ratio').value)/100});
      previewSummary={cells:1,centerHeight:target};
    }else if(selectedMode.startsWith('terrain-ramp')){
      previewSummary={cells:1,centerHeight:target};
    }else previewSummary=drawSculptBrushPreview(ctx,{terrain:base,points,
      radius:Number($('radius').value),strength:Number($('strength').value),
      shape:$('brush-shape').value,edgeSoftness:Number($('edge').value)/100,mode:selectedMode,target,
      zoom,waterMaterialId:waterBrushMaterial(),candidateTerrain:drawing&&strokeUndo&&!precisionOn?terrain:null});
  }
  $('stats').textContent=terrain.width+' × '+terrain.height+' cases · '+result.faceCount+
    ' parois ('+result.faceRuns+' sections) · '+Math.round(zoom*100)+' %';
  $('brush-info').textContent=rampToolActive()
    ?rampA?(rampPreviewValid?'Aperçu vert : pente raccordée · touche pour créer.':
      'Aperçu orange : vise plus haut ou allonge la pente.')+
      ' Largeur : '+$('radius').value+' cases.'
      :'Pente : 1. pied bas · 2. sommet haut · ou glisser en un seul geste.'
    :selectedMode==='terrain-ramp-erase'
      ?'Effacer une pente : touche directement la zone de pente.'
    :displayCell ?
      (precisionOn?'Visée ('+(displayCell.x+1)+','+(displayCell.y+1)+') · ':'Pinceau : ')+
      (previewSummary?.cells??0)+' case(s) · '+selectedMode+
      (selectedMode==='plateau'?' niveau '+$('target').value:selectedMode.startsWith('water-')?' eau '+$('water-target').value:'')+
      (precisionOn?' · appuie sur Appliquer pour sculpter':' · bord '+$('edge').value+' %') :
      precisionOn?'Placement précis : vise au doigt sans modifier le terrain, puis confirme':
        'Déplace le pointeur ou touche le terrain : empreinte visible avant la sculpture';
  if(navigationTesting)navPaintFrames++; // Real Canvas paints (not RAF movement ticks).
  ensureWaterfallPump();
}
// One 12 FPS redraw pump only while animated decorations are placed.
// The existing Sculpt renderer remains the sole drawing path.
let waterfallPumpHandle=0,waterfallLastPaintMs=0;
function waterfallPresent(){return sculptPlayObjectDrawCache.get(placedObjects,{playing:navigationTesting}).some(o=>Boolean(sculptObjectAsset(o.visual?.assetId)?.animation));}
function activeMaterialFrameSources(){
  const sources=[displayedGroundTexture()];
  for(const feature of [...surface.routes,...surface.zones])sources.push(surfacePaintImages.get(feature.materialId));
  return sources;
}
function activeMaterialAnimationFps(){return materialFrames.maxFps(activeMaterialFrameSources());}
function animatedSceneryPresent(){const l=currentSculptLighting();return activeMaterialAnimationFps()>0||waterfallPresent()||
  !!(livingWaterControls&&ribbonTextures.water?.visible&&terrainHasWater(terrain))||
  placedObjects.some(p=>{const effect=p.overrides?.immersion;return !!(effect&&(effect.ripplePct||effect.foamPct||effect.floatPct));})&&
    sculptPlayObjectDrawCache.get(placedObjects,{playing:navigationTesting}).some(o=>{const effect=o.immersion;if(!effect||!(effect.ripplePct||effect.foamPct||effect.floatPct))return false;return !!sculptObjectWaterImmersionV1(o,terrain,SCULPT_TILE.width,SCULPT_TILE.height);})||
  !!(l?.cloudsEnabled&&l.cloudOpacityPct&&l.cloudSpeed&&!activeInteriorId&&!sculptWorldCurrentInterior());}
function pumpWaterfallFrame(now){
  if(!animatedSceneryPresent()){waterfallPumpHandle=0;return;}
  const waterActive=livingWaterControls&&ribbonTextures.water?.visible&&terrainHasWater(terrain);
  const materialFps=activeMaterialAnimationFps();
  const interval=1000/Math.max(12,waterActive?SURFACE_RENDER_FPS:0,materialFps);
  if(now-waterfallLastPaintMs>=interval-1){waterfallLastPaintMs=now;if(!navigationTesting||materialFps>0)scheduleDraw();}
  waterfallPumpHandle=requestAnimationFrame(pumpWaterfallFrame);
}
function ensureWaterfallPump(){
  if(!waterfallPumpHandle&&animatedSceneryPresent())waterfallPumpHandle=requestAnimationFrame(pumpWaterfallFrame);
}
function scheduleDraw(){
  if(!sculptBootReady)return; // The single boot boundary, not a retry loop.
  if(!framePending){framePending=true;requestAnimationFrame(draw);}
}
// Ground altitude under a map point, in levels: the authored cell plus the
// slope of a gentle hill. Every 2.5D and 3D projection of a point reads it.
function sculptGroundLevelAt(x,y){
  return sculptHeightAt(terrain,Math.floor(x/SCULPT_TILE.width),Math.floor(y/SCULPT_TILE.height))+
    sculptSoftLiftAt(terrain,x,y);
}
// Pointing on a raised slope, brought back to the flat picture of the cells.
function unliftSculptPoint({x,y}){return {x,y:sculptSoftUnlift(terrain,x,y,SCULPT_TILE.rise)};}
function screenToWorldPoint(event){
  const rect=canvas.getBoundingClientRect();
  // One inverse shared by brush picking and object drag; drag itself NEVER
  // snaps to a painted cell or subtracts an invented height offset.
  return sculptCameraScreenToWorld(cameraView(),{
    screenX:event.clientX-rect.left,screenY:event.clientY-rect.top,pan,zoom});
}
function decorativeFringeArea(){
  return {width:terrain.width*SCULPT_TILE.width,
    height:terrain.height*SCULPT_TILE.height,sculptTerrain:terrain};
}
// Historical fringe data stays in captureSculptArea and WorldDocument.
// It is deliberately not activated, generated, displayed or edited anymore.
function visualDecorativeFringe(){return null;}
function decorativeFringeHeightAt(col,row){
  const patch=decorativeFringe?.chunks.find(p=>p.col===Math.floor(col/8)*8&&
    p.row===Math.floor(row/8)*8);
  return patch?sculptHeightAt(patch.terrain,col-patch.col,row-patch.row):2;
}
function screenToDecorativeFringeCell(event){
  if(!decorativeFringe||!fringeEditing)return null;
  const {x,y}=screenToWorldPoint(event),col=Math.floor(x/SCULPT_TILE.width);
  if(!Number.isFinite(col)||col< -8||col>=terrain.width+8)return null;
  const area=decorativeFringeArea();
  for(let row=terrain.height+7;row>=-8;row--){
    if(!sculptDecorativeFringeCellIsOuterV1(area,col,row))continue;
    const top=row*SCULPT_TILE.height-decorativeFringeHeightAt(col,row)*SCULPT_TILE.rise;
    if(y>=top&&y<=top+SCULPT_TILE.height)return {x:col,y:row};
  }
  const row=Math.floor(y/SCULPT_TILE.height);
  return sculptDecorativeFringeCellIsOuterV1(area,col,row)?{x:col,y:row}:null;
}
function recordDecorativeFringe(previous){
  if(JSON.stringify(previous)===JSON.stringify(decorativeFringe))return false;
  fringeHistory.push(previous);
  if(fringeHistory.length>40)fringeHistory.shift();
  fringeRedo=[];
  fringeRasterCache.clear();
  updateHistoryButtons();scheduleDraw();
  return true;
}
function paintDecorativeFringeCell(cell){
  const mode=selectedMode;
  if(mode==='water-paint'){status('Texture d’eau : peindre dans la zone jouable.');return false;}
  if(!['raise','dig','flatten','smooth','plateau',
        'water-fill','water-rise','water-lower','water-erase','water-smooth'].includes(mode)){
    status('Décor extérieur : choisis un pinceau Terre ou Eau, sans pente ni sphère pour le moment.');
    return false;
  }
  const old=decorativeFringe;
  const target=mode.startsWith('water-')?Number($('water-target').value):
    mode==='plateau'?Number($('target').value):decorativeFringeHeightAt(cell.x,cell.y);
  decorativeFringe=paintSculptDecorativeFringeV1(old,decorativeFringeArea(),{
    col:cell.x,row:cell.y,mode,target,
    strength:Number($('strength').value),radius:Number($('radius').value),
    edgeSoftness:Number($('edge').value)/100,shape:$('brush-shape').value});
  fringeRasterCache.clear();scheduleDraw();
  return true;
}

function fringeSurfacePoint(cell){
 return {x:(cell.x+.5)*SCULPT_TILE.width,y:(cell.y+.5)*SCULPT_TILE.height};
}
function appendFringeSurfacePoint(cell){
 const gesture=fringeSurfaceGesture;
 if(!gesture||gesture.points.length>=512)return;
 const key=cell.x+','+cell.y;
 if(gesture.last===key)return;
 const [x,y]=gesture.last.split(',').map(Number);
 const steps=Math.max(1,Math.abs(cell.x-x),Math.abs(cell.y-y));
 for(let i=1;i<=steps&&gesture.points.length<512;i++){
   const candidate={x:Math.round(x+(cell.x-x)*i/steps),
     y:Math.round(y+(cell.y-y)*i/steps)};
   if(sculptDecorativeFringeCellIsOuterV1(decorativeFringeArea(),candidate.x,candidate.y))
     gesture.points.push(fringeSurfacePoint(candidate));
 }
 gesture.last=key;
}
function commitFringeSurface(points,erase=false){
 if(!erase&&$('surface-material').value.startsWith('user.material.')){status('Texture personnelle : peinture de la carte principale uniquement pour le moment.');return;}
 const before=decorativeFringe;
 const next=paintSculptDecorativeFringeSurfaceV1(before,decorativeFringeArea(),{
   points,materialId:$('surface-material').value,
   terrainFamilyId:surfacePaintFamilySelect?.value,
   width:Number($('surface-width').value)*SCULPT_TILE.width,
   brushShape:($('surface-brush-shape')?.value??'round'),erase
 });
 decorativeFringe=next;fringeRasterCache.clear();loadSurfacePaintAssets();
 if(recordDecorativeFringe(before))
   status('Texture décorative enregistrée hors zone jouable (aucune rencontre ou collision ajoutée)');
}
function handleDecorativeFringeObject(cell,event){
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  const before=decorativeFringe,action=$('object-action').value;
  if(action==='select'){
    const hit=findSculptPreviewObjectNear(before.objects,x,y,50,activeSculptObjectCatalog());
    fringeObjectDrag=hit?{pointerId:event.pointerId,id:hit.id,
      start:screenToWorldPoint(event),origin:{...hit.transform},
      before,client:{x:event.clientX,y:event.clientY},active:false}:null;
    status(hit?'Objet décoratif sélectionné : glisse le doigt pour le déplacer':
      'Aucun objet décoratif à cet endroit');
    return;
  }
  if(action==='remove'){
    const hit=findSculptPreviewObjectNear(before.objects,x,y,50,activeSculptObjectCatalog());
    if(hit)decorativeFringe=normalizeSculptDecorativeFringeV1({
      ...before,objects:removeSculptPreviewObject(before.objects,hit.id,activeSculptObjectCatalog())
    },decorativeFringeArea());
    else status('Aucun décor à retirer dans la frange');
  }else if(action==='place'){
    const definitionId=$('object-definition').value;
    if(definitionId.startsWith('user.objectdef.')){status('Objets personnels : pose sur la carte principale uniquement pour le moment.');return;}
    const candidate=appendSculptPreviewObject(before.objects,{
      definitionId,x,y,scale:nextObjectScale(definitionId),
      rotationDeg:Number($('object-rotation').value),
      variantId:$('object-variant-wrap').hidden?null:$('object-variant').value
    },activeSculptObjectCatalog());
    if(candidate.length>before.objects.length){
      pendingObjectScale=null;
      decorativeFringe=normalizeSculptDecorativeFringeV1({
        ...before,objects:candidate
      },decorativeFringeArea());
    }else status('Décor indisponible ou limite des objets atteinte');
  }else status('Périphérie : passe en mode Poser ou Retirer pour ses décorations');
  if(recordDecorativeFringe(before))
    status('Décor hors carte mis à jour · la zone jouable reste inchangée');
}
function navigationCellTop(col,row){
  const i=row*terrain.width+col;
  return row*SCULPT_TILE.height-(Math.max(sculptHeightAt(terrain,col,row),terrain.waterLevels?.[i]??-1)+
    sculptSoftLiftAt(terrain,(col+.5)*SCULPT_TILE.width,(row+.5)*SCULPT_TILE.height))*SCULPT_TILE.rise;
}
function pickNavigationCell(event){
  const {x,y}=unliftSculptPoint(screenToWorldPoint(event)),col=Math.floor(x/SCULPT_TILE.width);
  if(col<0||col>=terrain.width)return null;
  const area=sculptInteriors.find(e=>e.area.id===activeInteriorId)?.area;
  if(area&&!pointInWorldAreaBoundary(area,x,y))return null;
  // A painted tile is drawn above the terrain. In erase mode pick the last
  // visible painted tile first, not a different elevated cell underneath it.
  if(!navigationTraceActive())for(const ids of (navigationMaskEditing?.startsWith('occlusion')?[terrain.occlusionCells??[]]:[terrain.navigationBlockedCells??[],terrain.navigationAllowedCells??[]])){
    for(let i=ids.length-1;i>=0;i--){const id=ids[i],row=Math.floor(id/terrain.width);
      if(id%terrain.width!==col)continue;
      const top=navigationCellTop(col,row);
      if(y>=top&&y<top+SCULPT_TILE.height)return {x:col,y:row};
    }
  }
  for(let row=terrain.height-1;row>=0;row--){const top=navigationCellTop(col,row);
    if(y>=top&&y<top+SCULPT_TILE.height)return {x:col,y:row};
  }
  return screenToCell(event);
}
function screenToCell(event,options={}){
  return sculptWorldPointToCell(screenToWorldPoint(event),options);
}
function sculptWorldPointToCell(point,{objectSurface=false}={}){
  const {x,y}=unliftSculptPoint(point);
  // Exact inverse of the same affine camera used to draw terrain/preview.
  const col=Math.floor(x/SCULPT_TILE.width);
  if(col<0||col>=terrain.width)return null;
  const area=sculptInteriors.find(e=>e.area.id===activeInteriorId)?.area;
  if(area&&!pointInWorldAreaBoundary(area,x,y))return null;
  if(objectSurface){
    const hit=sculptObjectSurfaceCellAtPoint(terrain,{x,y},{tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise});
    if(hit)return {x:hit.x,y:hit.y};
  }
  // Pick the exposed top face, not a static projected pixel geometry.
  for(let row=terrain.height-1;row>=0;row--){
    const top=row*SCULPT_TILE.height-sculptHeightAt(terrain,col,row)*SCULPT_TILE.rise;
    if(y>=top&&y<=top+SCULPT_TILE.height)return {x:col,y:row};
  }
  const row=Math.floor(y/SCULPT_TILE.height);
  return row>=0&&row<terrain.height?{x:col,y:row}:null;
}
function surfacePointFromEvent(event,cell){
  const p=unliftSculptPoint(screenToWorldPoint(event)),w=SCULPT_TILE.width,h=SCULPT_TILE.height;
  return {x:Math.max(cell.x*w,Math.min((cell.x+1)*w-.001,p.x)),
    y:Math.max(cell.y*h,Math.min((cell.y+1)*h-.001,p.y+sculptHeightAt(terrain,cell.x,cell.y)*SCULPT_TILE.rise))};
}
function projectSurfacePoint(p){return {x:p.x,y:p.y-sculptGroundLevelAt(p.x,p.y)*SCULPT_TILE.rise};}
function compactSurfacePoints(points){if(points.length<=512)return points;return Array.from({length:512},(_,i)=>points[Math.round(i*(points.length-1)/511)]);}
function status(message){$('notice').textContent=message;}
// R3 touch authoring. Terrain.ramps stays the only persisted source; a pending
// foot or preview never writes to the map and never creates a WorldObject.
const rampToolActive=()=>selectedMode==='terrain-ramp';
const rampPointFromCell=cell=>({x:(cell.x+.5)*SCULPT_TILE.width,
  y:(cell.y+.5)*SCULPT_TILE.height});
const rampWidth=()=>Number($('radius').value)*SCULPT_TILE.width;
const navigationSupport=()=>$('nav-zone-support')?.value==='footbridge'?'footbridge':undefined;
const navigationTraceActive=()=>navigationMaskEditing==='allow'&&['slope','footbridge'].includes($('nav-zone-support')?.value);
$('nav-zone-support')?.addEventListener('change',()=>{
  $('nav-zone-visibility').hidden=navigationSupport()!=='footbridge';
  if(navMaskGesture)terrain=navMaskGesture.before;
  navAllowStart=null;navMaskGesture=null;scheduleDraw();
});
function updateNavigationZoneCount(){
  const output=$('nav-zone-count');if(!output)return;
  const count=terrain.navigationBlockedCells?.length??0;
  const routes=(terrain.ramps??[]).filter(r=>r.navigationOnly===true).length;
  output.textContent=count+' cases interdites · '+(terrain.navigationAllowedCells?.length??0)+' cases autorisées · '+routes+' corridors · '+(terrain.occlusionCells?.length??0)+' cases d’occlusion';
}
// One brush engine for No-go / Restore. Normal also removes an authored
// invisible permission by the existing native ramp hit test, never a
// separate decorative ramp or legacy WorldObject.
function applyNavigationZoneStroke(base,points){
  const action=navigationMaskEditing;
  if(action==='occlusion'||action==='occlusion-erase')return applySculptOcclusionStroke(base,{points,radius:Number($('radius').value),shape:$('brush-shape').value,erase:action==='occlusion-erase'});
  let next=applySculptNavigationBlockStroke(base,{
    points,radius:Number($('radius').value),shape:$('brush-shape').value,action});
  if(action==='normal')for(const cell of sculptBrushFootprint(base,{points,radius:Number($('radius').value),shape:$('brush-shape').value,allowUnderwaterTerrainEdit:true}))
    next=removeSculptNavigationAllowedCorridorAt(next,
      (cell.x+.5)*SCULPT_TILE.width,(cell.y+.5)*SCULPT_TILE.height);
  return next;
}
function setNavigationMaskEditing(action=null){
  const next=['block','normal','allow','occlusion','occlusion-erase'].includes(action)?action:null;
  if(next){
    if(navigationTesting)setNavigationTesting(false);
    if(objectEditing)setObjectEditing(false);
    if(surfaceEditing)setSurfaceEditing(false);
    if(sculptEncounterEditor&&!sculptEncounterEditor.hidden)setSculptEncounterEditorOpen(false);
    if(editorKind!=='ground')setEditorKind('ground');
    fringeEditing=false;
    if($('scenery-fringe-toggle'))$('scenery-fringe-toggle').checked=false;
  }
  if(navMaskGesture)terrain=navMaskGesture.before;
  navigationMaskEditing=next;navMaskGesture=null;navAllowStart=null;
  $('nav-zone-block')?.classList.toggle('active',next==='block');
  $('nav-zone-allow')?.classList.toggle('active',next==='allow');
  $('nav-zone-normal')?.classList.toggle('active',next==='normal');
  $('nav-zone-occlusion')?.classList.toggle('active',next==='occlusion');
  $('nav-zone-occlusion-erase')?.classList.toggle('active',next==='occlusion-erase');
  if($('nav-zone-stop'))$('nav-zone-stop').disabled=!next;
  $('active-tool-label').textContent=next
    ?(next==='block'?'Navigation · interdire':next==='allow'?'Navigation · autoriser':next==='occlusion'?'Navigation · occlusion':next==='occlusion-erase'?'Navigation · gomme bleue':'Navigation · restaurer')
    :editorKind+' · '+selectedMode;
  document.body.classList.toggle('navigation-mask-editing',!!next);
  if(next){
    if(sculptSettingsPanel)sculptSettingsPanel.open=false;
    status(next==='block'?'Navigation : peins les zones interdites en rouge.':
      next==='allow'?(navigationTraceActive()?(navigationSupport()?'Passerelle : trace entre deux berges sèches de même altitude.':'Pente : trace du pied au sommet ou touche les deux extrémités.'):'Navigation : peins les cases autorisées en vert, même sur l’eau et les dénivelés.'):
      next==='occlusion'?'Occlusion : peins les zones bleues qui masqueront le héros.':next==='occlusion-erase'?'Occlusion : efface uniquement les cases bleues.':'Navigation : gomme les cases rouges, vertes et corridors techniques.');
  }
  updateNavigationZoneCount();syncNavigationBrushControls();updatePrecisionActions();scheduleDraw();
}
$('nav-zone-block')?.addEventListener('click',()=>setNavigationMaskEditing('block'));
$('nav-zone-allow')?.addEventListener('click',()=>setNavigationMaskEditing('allow'));
$('nav-zone-normal')?.addEventListener('click',()=>setNavigationMaskEditing('normal'));
$('nav-zone-occlusion')?.addEventListener('click',()=>setNavigationMaskEditing('occlusion'));
$('nav-zone-occlusion-erase')?.addEventListener('click',()=>setNavigationMaskEditing('occlusion-erase'));
$('nav-zone-stop')?.addEventListener('click',()=>setNavigationMaskEditing(null));
$('nav-zone-undo')?.addEventListener('click',undo);
$('nav-zone-redo')?.addEventListener('click',redo);
function syncNavigationBrushControls(){
  if($('nav-zone-radius'))$('nav-zone-radius').value=$('radius').value;
  if($('nav-zone-radius-value'))$('nav-zone-radius-value').textContent=$('radius').value;
  if($('nav-zone-shape'))$('nav-zone-shape').value=$('brush-shape').value;
}
$('nav-zone-radius')?.addEventListener('input',()=>{$('radius').value=$('nav-zone-radius').value;$('radius').dispatchEvent(new Event('input',{bubbles:true}));});
$('nav-zone-shape')?.addEventListener('change',()=>{$('brush-shape').value=$('nav-zone-shape').value;$('brush-shape').dispatchEvent(new Event('change',{bubbles:true}));});
$('radius').addEventListener('input',syncNavigationBrushControls);
$('brush-shape').addEventListener('change',syncNavigationBrushControls);
$('nav-zone-allow-ramp')?.addEventListener('click',()=>{
  setNavigationMaskEditing(null);
  setEditorKind('ground');
  selectMode('terrain-ramp'); // EXISTING slope corridor and Collision World owner.
  if(sculptSettingsPanel)sculptSettingsPanel.open=false;
  status('Autoriser un dénivelé : trace du pied sec au sommet sec avec la pente native.');
});
function updateRampGuide(message=null){
  const active=rampToolActive();
  $('ramp-guide').hidden=!active;
  document.body.classList.toggle('terrain-ramp-authoring',
    active||selectedMode==='terrain-ramp-erase');
  $('ramp-cancel').disabled=!rampStart;
  if(!active)return;
  $('ramp-step').textContent=message??(rampStart
    ?'2. Touche le sommet PLUS HAUT · ou glisse pour ajuster. Largeur : '+$('radius').value+' cases.'
    :'1. Touche le pied BAS, puis le sommet HAUT. Ou glisse en un geste.');
}
function commitTerrainRamp(from,to){
  const strokeUndo=terrain;
  const next=appendSculptTerrainRamp(strokeUndo,{
    x:from.x,y:from.y,endX:to.x,endY:to.y,width:rampWidth()});
  if(next===strokeUndo){
    rampStart=from;
    status('Pente non raccordée : choisis un sommet sec et plus haut, ou allonge le passage.');
    updateRampGuide('Pente non raccordée · change le sommet (ou le pied).');
    return false;
  }
  terrain=next;rampStart=null;
  commitUndo(strokeUndo);
  status('Pente créée dans le terrain · Annuler disponible · Tester pour monter.');
  updateRampGuide();return true;
}

function updatePrecisionActions(){
  const enabled=!navigationTesting&&!objectEditing&&!surfaceEditing&&!navigationMaskEditing&&
    !selectedMode.startsWith('terrain-ramp')&&$('precision-mode').checked;
  $('precision-actions').hidden=!enabled;
  const hasTarget=enabled&&!!precisionCell;
  $('apply-precision').disabled=!hasTarget;
  for(const id of ['nudge-left','nudge-up','nudge-down','nudge-right'])
    $(id).disabled=!hasTarget;
  scheduleDraw();
}
function setEditorKind(kind){
  if(kind!=='ground'&&kind!=='water')return;
  if(navigationMaskEditing)setNavigationMaskEditing(null);
  if(objectEditing)setObjectEditing(false);
  if(surfaceEditing)setSurfaceEditing(false);
  editorKind=kind;
  $('ground-tools').hidden=kind!=='ground';
  $('water-tools').hidden=kind!=='water';
  // Opening the corresponding workshop is purely presentational. The quick
  // toolbar and native terrain tools remain the ONLY command owners.
  const activeToolGroup=$(kind==='ground'?'ground-tools':'water-tools')
    .closest('.sculpt-tool-group');
  if(activeToolGroup)activeToolGroup.open=true;
  document.querySelectorAll('[data-panel="ground"]').forEach(element=>{
    element.hidden=kind!=='ground';
  });
  for(const domain of ['ground','water']){
    const btn=$('mode-'+domain),active=kind===domain;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',String(active));
  }
  const wanted=kind==='ground'?lastGroundMode:lastWaterMode;
  if(selectedMode!==wanted)selectMode(wanted);
  else $('active-tool-label').textContent=(kind==='ground'?'Terre':'Eau')+' · '+selectedMode;
  updatePrecisionActions();
  syncQuickToolbar();
}
function precisionApply(){
  if(!$('precision-mode').checked||!precisionCell)return;
  const cell=precisionCell,previous=terrain;
  const water=selectedMode.startsWith('water-');
  const options={points:[{x:cell.x+.5,y:cell.y+.5}],
    radius:Number($('radius').value),strength:Number($('strength').value),
    shape:$('brush-shape').value,mode:selectedMode,target:water?Number($('water-target').value):
       selectedMode==='plateau'?Number($('target').value):sculptHeightAt(previous,cell.x,cell.y),
    edgeSoftness:Number($('edge').value)/100,waterMaterialId:waterBrushMaterial()};
  if(softToolActive()){
    terrain=applySoftHill(previous,cell);
    commitUndo(previous);scheduleDraw();return;
  }
  if(selectedMode.startsWith('sphere-')){
    const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
    terrain=selectedMode==='sphere-erase'?removeSculptSphereAt(previous,x,y):
      appendSculptSphere(previous,{kind:selectedMode==='sphere-hill'?'hill':'basin',
        x,y,radius:Number($('radius').value)*SCULPT_TILE.width,
        height:Math.max(1,Number($('target').value)),
        summitRatio:Number($('sphere-summit-ratio').value)/100,
        ...reliefFinish()});
  }else terrain=water?applySculptWaterStroke(previous,options):
    applySculptStroke(previous,{...options,...gridFinish()});
  loadReliefImages(terrain);
  commitUndo(previous);
  // R6: keep the mint dashed brush active after placement so the next
  // target can be adjusted immediately. It is ONLY a live editor overlay.
  if(selectedMode.startsWith('sphere-'))spherePreviewDismissed=false;
  status(terrain!==previous?'Case ('+(cell.x+1)+','+(cell.y+1)+') appliquée · Annuler disponible':
    'Aucun changement à cet emplacement');
  scheduleDraw();
}

// One quick toolbar follows the established Terre/Eau tools (no duplicate tool state).
function syncQuickToolbar(){
  const select=$('quick-tool'),wanted=selectedMode;
  const group=editorKind;
  const available=[...document.querySelectorAll('[data-mode]')].filter(button=>
    (button.dataset.mode.startsWith('water-')?'water':'ground')===group);
  if(select.options.length!==available.length ||
      available.some((button,i)=>select.options[i]?.value!==button.dataset.mode)){
    select.replaceChildren(...available.map(button=>{
      const option=document.createElement('option');
      option.value=button.dataset.mode;
      option.textContent=button.textContent.trim().replace(/\s+/g,' ');
      return option;
    }));
  }
  select.value=wanted;
  const isBasin=selectedMode==='sphere-basin'||selectedMode==='soft-hollow';
  const isSphere=selectedMode==='sphere-hill'||selectedMode==='soft-hill'||isBasin;
  $('quick-level-label').textContent=group==='water'?'Eau':
    isBasin?'Profondeur':isSphere?'Hauteur de colline':'Hauteur';
  $('quick-level-value').textContent=group==='water'?$('water-target').value:
    isSphere?(isBasin?'−':'+')+$('target').value+' niv.':$('target').value;
}
function adjustQuickLevel(delta){
  const el=editorKind==='water' ? $('water-target') : $('target');
  const limit=editorKind==='water'?10:SCULPT_TERRAIN_MAX_LEVEL;
  const minimum=editorKind==='ground'&&
    (selectedMode==='sphere-hill'||selectedMode==='sphere-basin'||softToolActive())?1:0;
  el.value=String(Math.max(minimum,Math.min(limit,Number(el.value)+delta)));
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
// Fullscreen and the floating palette only reflow the EXISTING controls.
function setImmersive(enabled){
  document.body.classList.toggle('sculpt-immersive',enabled);
  document.body.classList.remove('palette-collapsed');
  $('palette-toggle').hidden=!enabled;
  $('palette-toggle').setAttribute('aria-expanded','true');
  $('palette-toggle').textContent='▴';
  $('fullscreen-toggle').setAttribute('aria-pressed',String(enabled));
  $('fullscreen-toggle').setAttribute('aria-label',enabled?'Quitter le plein écran':'Passer en plein écran');
  $('fullscreen-toggle').textContent=enabled?'⤢ Quitter':'⛶ Plein écran';
  requestAnimationFrame(fit);
}
function toggleImmersive(){
  // In the embedded game, Capture owns the fullscreen top layer. This must
  // remain true after entering Combat and returning to the Exploration map.
  if(sculptPlayRequested&&window.frameElement){
    setImmersive(true);
    return;
  }
  const entering=!document.body.classList.contains('sculpt-immersive');
  setImmersive(entering);
  if(entering&&typeof document.documentElement.requestFullscreen==='function'){
    // Mobile browsers without Fullscreen API still use the 100dvh CSS canvas.
    try{document.documentElement.requestFullscreen().catch(()=>{});}catch{}
  }else if(!entering&&document.fullscreenElement&&document.exitFullscreen){
    document.exitFullscreen().catch(()=>{});
  }
}
function adjustBrushSize(delta){
  const input=$('radius');
  const size=Math.max(.5,Math.min(16,Number(input.value)+delta));
  input.value=String(size);
  input.dispatchEvent(new Event('input',{bubbles:true}));
}
// Gentle hills and hollows: same height slider and brush size as the others.
const softToolActive=()=>selectedMode.startsWith('soft-');
const softHillOptions=()=>{
  const hollow=selectedMode==='soft-hollow';
  const levels=Math.max(1,Math.min(hollow?SCULPT_SOFT_HILL_MAX_DEPTH:SCULPT_SOFT_HILL_MAX_HEIGHT,Number($('target').value)));
  return {height:hollow?-levels:levels,radius:Math.min(SCULPT_SOFT_HILL_MAX_RADIUS,
    Math.max(sculptSoftHillMinRadius(levels),Number($('radius').value)*SCULPT_TILE.width))};
};
// One touch places (or erases) one gentle hill; the message says why not.
function applySoftHill(before,cell){
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  if(selectedMode==='soft-erase'){
    const next=removeSculptSoftHillAt(before,x,y);
    status(next===before?'Aucune colline douce à cet endroit.':'Colline effacée · Annuler disponible');
    return next;
  }
  const next=appendSculptSoftHill(before,{x,y,...softHillOptions()});
  status(next!==before?'Colline douce posée · le héros peut la monter · Annuler disponible':
    (before.softHills?.length??0)>=SCULPT_SOFT_HILL_LIMIT?'Nombre maximal de collines douces atteint.':
    'Pas assez de place : il faut un sol plat et sec sur tout le rond (diminue la taille ou la hauteur, ou éloigne-toi du bord).');
  return next;
}
// Dashed outline of the next hill, following the relief already there.
function drawSoftHillCursor(cell){
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  const erase=selectedMode==='soft-erase';
  const found=erase?sculptSoftHillAt(terrain,x,y):null;
  if(erase&&!found)return;
  const centre=found??{x,y,...softHillOptions()};
  ctx.save();ctx.lineWidth=2.6;ctx.setLineDash([8,5]);
  ctx.strokeStyle=erase?'#ffb3ad':selectedMode==='soft-hollow'?'#8edbff':'#dbffc2';
  ctx.beginPath();
  for(let i=0;i<=48;i++){
    const angle=i*Math.PI/24;
    const p=projectSurfacePoint({x:centre.x+Math.cos(angle)*centre.radius,y:centre.y+Math.sin(angle)*centre.radius});
    if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
  }
  ctx.stroke();ctx.restore();
}
function selectMode(mode){
  if(navigationMaskEditing)setNavigationMaskEditing(null);
  if(interiorWallMode)setInteriorWallMode(null);
  if(interiorDoorMoving)setInteriorDoorMoving(false);
  const nextKind=mode.startsWith('water-')?'water':'ground';
  selectedMode=mode;
  rampStart=null;rampEnd=null;rampGesture=null;
  spherePreviewDismissed=false;
  if(nextKind==='water')lastWaterMode=mode;else lastGroundMode=mode;
  // Quickbar can be used while Objects or Textures is active even when the
  // last terrain kind was already 'ground'. Always exit the overlay editor.
  if(editorKind!==nextKind||objectEditing||surfaceEditing)setEditorKind(nextKind);
  $('active-tool-label').textContent=(nextKind==='water'?'Eau':'Terre')+' · '+mode;
  document.querySelectorAll('[data-mode]').forEach(button=>{
    const active=button.dataset.mode===mode;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  syncQuickToolbar();
  updateRampGuide();
  updatePrecisionActions();
  $('sphere-profile-wrap').hidden=mode!=='sphere-hill'&&mode!=='sphere-basin';
  // On mobile, make a prospective footprint visible before the first tap.
  if(mode.startsWith('sphere-')&&$('precision-mode').checked&&!precisionCell){
    precisionCell={x:Math.floor(terrain.width/2),y:Math.floor(terrain.height/2)};
    updatePrecisionActions();
  }
  $('height-label').textContent=mode==='soft-hollow'?'Profondeur':mode==='soft-hill'?'Hauteur de colline':mode==='sphere-basin'?'Profondeur':mode==='sphere-hill'?'Hauteur de colline':'Hauteur du plateau';
  $('target').min=mode==='sphere-hill'||mode==='sphere-basin'||mode.startsWith('soft-')?'1':'0';
  if(mode==='soft-hill'||mode==='soft-hollow'){
    if(Number($('target').value)<1){$('target').value='3';$('target').dispatchEvent(new Event('input',{bubbles:true}));}
    $('brush-shape').value='circle';
    if(Number($('radius').value)<5){$('radius').value='7';
      $('radius').dispatchEvent(new Event('input',{bubbles:true}));}
  }
  if(mode==='sphere-hill'||mode==='sphere-basin'){
    if(Number($('target').value)<1){$('target').value='3';$('target').dispatchEvent(new Event('input',{bubbles:true}));}
    $('brush-shape').value='circle';
    if(Number($('radius').value)<2){$('radius').value='4';
      $('radius').dispatchEvent(new Event('input',{bubbles:true}));}
  }
  status({dig:'Creuser : abaisse le terrain et crée la paroi',raise:'Surélever : pousse le plateau vers le haut',
    flatten:'Aplanir : nivelle vers la première hauteur touchée',
    plateau:'Plateau : pose exactement le niveau sélectionné, sans empiler les passages',
    'sphere-hill':'V76 R9 : 0 % sphère ; de 5 à 95 % colline à flanc conique ; 100 % plateau rond vertical. Accès à pied sur les pentes : V77.',
    'sphere-basin':'V76 R9 : creux rond à fond plat et flancs coniques, ou bord vertical à 100 %. Accès par pente : V77.',
    'sphere-erase':'V76 : touche une colline/cavité sphérique pour la supprimer, sans modifier les cases.',
    'soft-hill':'Colline douce : touche le sol pour en poser une (glisse pour faire une crête). Le héros la monte librement.',
    'soft-hollow':'Creux doux : touche le sol pour creuser un vallon à pente douce.',
    'soft-erase':'Touche une colline ou un creux doux pour l’effacer.',
    'terrain-ramp':'Pente : touche le pied BAS, puis le sommet HAUT (ou glisse en un seul geste). La taille du pinceau règle la largeur.',
    'terrain-ramp-erase':'Effacer pente : touche le passage à supprimer dans Terre. Le terrain conserve ses plateaux.',
    'water-fill':'Eau : niveau de surface absolu, volume calculé par rapport au terrain',
    'water-rise':'Eau : surélever sa surface, sans déplacer le sol',
    'water-lower':'Eau : abaisser sa surface','water-erase':'Eau : enlever le volume peint',
    'water-smooth':'Eau : égaliser les hauteurs voisines',
    'water-paint':'Eau : peindre uniquement le matériau des cases immergées'}[mode]);
}
function commitUndo(previous){
  if(previous===terrain)return;
  history.push(previous);if(history.length>40)history.shift();
  redoHistory=[];updateHistoryButtons();
}
function updateHistoryButtons(){
  updateNavigationZoneCount();
  syncLivingWaterControls();
  const past=fringeEditing?fringeHistory:history;
  const future=fringeEditing?fringeRedo:redoHistory;
  $('undo').disabled=past.length===0;
  $('redo').disabled=future.length===0;
  $('undo').textContent='↶ Annuler ('+past.length+')';
  $('redo').textContent='↷ Rétablir ('+future.length+')';
  for(const [id,count] of [['nav-zone-undo',past.length],['nav-zone-redo',future.length]])if($(id))$(id).disabled=count===0;
}
function undo(){
  if(fringeEditing){
    if(!fringeHistory.length){status('Aucun décor extérieur à annuler');return;}
    fringeRedo.push(decorativeFringe);
    decorativeFringe=fringeHistory.pop();
    fringeRasterCache.clear();updateHistoryButtons();scheduleDraw();return;
  }
  if(!history.length){status('Aucune action à annuler');return;}
  redoHistory.push(terrain);terrain=history.pop();
  updateHistoryButtons();scheduleDraw();status('Dernière action annulée (sol / eau)');
}
function redo(){
  if(fringeEditing){
    if(!fringeRedo.length){status('Aucun décor extérieur à rétablir');return;}
    fringeHistory.push(decorativeFringe);
    decorativeFringe=fringeRedo.pop();
    fringeRasterCache.clear();updateHistoryButtons();scheduleDraw();return;
  }
  if(!redoHistory.length){status('Aucune action à rétablir');return;}
  history.push(terrain);terrain=redoHistory.pop();
  updateHistoryButtons();scheduleDraw();status('Action rétablie');
}
function begin(event){
  if(navigationTesting)return;
  // A two-finger pinch owns these touches: camera only, never a brush.
  if(sculptTouchCamera?.owns(event))return;
  if(event.button!==undefined&&event.button!==0)return;
  if(sculptMapZoneEditor?.placing){
    event.preventDefault();
    const cell=screenToCell(event);
    if(!cell){status('Touche un sol de la carte jouable.');return;}
    sculptMapZoneEditor.place({x:(cell.x+.5)*SCULPT_TILE.width,y:(cell.y+.5)*SCULPT_TILE.height});
    return;
  }
  if(sculptEncounterEditor&&!sculptEncounterEditor.hidden){
    if(!localEncounterBrushActive()||localEncounterGesture)return;
    const point=localEncounterBrushPoint(event);if(!point)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    localEncounterGesture={pointerId:event.pointerId,owner:currentLocalEncounterSettings(),points:[point],
      width:Number($('local-encounter-width').value),erase:$('local-encounter-brush').value==='erase',profile:{...localEncounterDraft}};
    scheduleDraw();return;
  }
  if(npcRouteDraft?.drawing&&actorSubmode&&objectEditing){
    const point=npcRoutePoint(event);if(!point||npcRouteGesture)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    const index=npcRouteHit(point);
    npcRouteGesture={id:event.pointerId,index,last:point};
    if(index>=0)npcRouteDraft.selected=index;
    else npcRouteAdd(point);
    refreshNpcRouteTools();scheduleDraw();return;
  }
  if(navigationMaskEditing){
    const cell=pickNavigationCell(event);if(!cell)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    navMaskGesture={pointerId:event.pointerId,before:terrain,last:cell,screen:{x:event.clientX,y:event.clientY},
      origin:navigationTraceActive()?(navAllowStart??cell):cell};
    hoverCell=cell;
    if(!navigationTraceActive())terrain=applyNavigationZoneStroke(terrain,
      [{x:cell.x+.5,y:cell.y+.5}]);
    updateNavigationZoneCount();scheduleDraw();return;
  }
  if(stairTraceMode){
    const cell=screenToCell(event);
    if(!cell)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    stairTraceGesture={pointerId:event.pointerId,
      foot:stairTraceStart??cell,last:cell};
    hoverCell=cell;scheduleDraw();return;
  }
  if(waypointsEditing&&sculptWorldDraft&&!sculptWorldPortalPlacement){
    const point=screenToWorldPoint(event),marker=pickedVisibleWaypoint(point);
    if(marker){
      event.preventDefault();canvas.setPointerCapture(event.pointerId);
      selectedWaypointKey=waypointKey(marker);
      syncObjectWaypoints();
      const anchor=marker.kind==='exit'
        ?!marker.door&&sculptWorldDraft.portals.find(p=>p.id===marker.portalId)?.trigger?.kind!=='point'
        :!!sculptWorldArea()?.spawns.find(p=>p.id===marker.spawnId)?.anchor;
      if(anchor){sculptWorldStatus('Ce point appartient à une porte : déplace le bâtiment ou sa porte.');return;}
      waypointDrag={pointerId:event.pointerId,key:selectedWaypointKey,
        marker,origin:{x:marker.x,y:marker.y},start:point,preview:null,
        client:{x:event.clientX,y:event.clientY},moved:false};
      scheduleDraw();return;
    }
  }
  // Selecting a blank cell in Passages never paints terrain or spawns an Object.
  if(waypointsEditing&&!sculptWorldPortalPlacement){
    status('Choisis un repère ou utilise « Placer le repère sur la carte ».');return;
  }
  if(fringeEditing){
    const cell=screenToDecorativeFringeCell(event);
    if(!cell)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    if(objectEditing){handleDecorativeFringeObject(cell,event);return;}
    if(surfaceEditing){
      if(['curve','edit'].includes($('surface-action').value)){status('Les courbes et poignées sont réservées à la carte jouable.');return;}
      if(['erase','delete'].includes($('surface-action').value)){
        try{commitFringeSurface([fringeSurfacePoint(cell)],true)}
        catch(error){status(error.message)}
      }else fringeSurfaceGesture={pointerId:event.pointerId,
        points:[fringeSurfacePoint(cell)],last:cell.x+','+cell.y};
      return;
    }
    fringeGesture={pointerId:event.pointerId,last:cell.x+','+cell.y,before:decorativeFringe};
    paintDecorativeFringeCell(cell);
    return;
  }
  if(sculptWorldPortalPlacement){
    event.preventDefault();
    // Pick the exposed native terrain face, not the raw projected Y value:
    // high terrain would otherwise shift Spawn/Portal markers after touch.
    const cell=screenToCell(event);
    if(!cell){sculptWorldStatus('Touche un sol de la carte jouable.',true);return;}
    applySculptWorldPointerPlacement({x:(cell.x+.5)*SCULPT_TILE.width,
      y:(cell.y+.5)*SCULPT_TILE.height});
    return;
  }
  if((activeInteriorId||sculptWorldCurrentInterior())&&interiorConnectorMode){
    const point=screenToWorldPoint(event);
    if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    interiorConnectorGesture={pointerId:event.pointerId,point};
    interiorConnectorPreview={id:$('interior-connector-link').value,...point};
    scheduleDraw();return;
  }
  if((activeInteriorId||sculptWorldCurrentInterior())&&interiorDoorMoving){
    const point=interiorDoorPointFromEvent(event);
    if(!point)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    interiorDoorGesture={pointerId:event.pointerId,point};
    interiorDoorPreview={...(currentSculptInterior()?.exitPortal??selectedRoomExit()).trigger,...point};
    scheduleDraw();return;
  }
  if((activeInteriorId||sculptWorldCurrentInterior())&&interiorWallMode){
    const point=interiorWallPointFromEvent(event);
    if(!point)return;
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    if(interiorWallMode==='remove'){
      const area=currentInteriorArea();
      commitInteriorWalls(removeInteriorWallNear(area.walls,point.x,point.y,24/zoom));
      return;
    }
    const previousStart=interiorWallStart;
    const first=previousStart??point;
    interiorWallGesture={pointerId:event.pointerId,origin:point,first,last:point,
      previousStart,screen:{x:event.clientX,y:event.clientY},dragged:false};
    interiorWallStart=first;interiorWallPreview=point;
    updateInteriorWallControls();scheduleDraw();return;
  }
  if(objectEditing&&!actorSubmode&&!waypointsEditing&&$('object-action').value!=='place'&&currentInteriorArea()){
    const hit=pickInteriorArt(event);
    if(hit){
      event.preventDefault();canvas.setPointerCapture(event.pointerId);
      if($('object-action').value==='remove'){
        changeRoomFinish({wallDecorations:currentInteriorArea().wallDecorations.filter((_,i)=>i!==hit.index)});
        interiorArtSelection=null;objectSelectedId=null;syncObjectSelectedControls();status('Décoration murale supprimée');return;
      }
      interiorArtSelection={areaId:hit.areaId,index:hit.index};
      interiorArtGesture={...hit,pointerId:event.pointerId,preview:hit.item};
      objectSelectedId=null;syncObjectSelectedControls();
      selectInteriorArt(hit.index);status('Décoration murale sélectionnée : glisse pour la déplacer');
      scheduleDraw();return;
    }
    interiorArtSelection=null;
  }
  if(objectEditing&&actorSubmode){
    const at=screenToWorldPoint(event);
    // Hit the displayed anchor, including the native height projection.
    const hit=actorAtProjectedPoint(at);
    const action=$('actor-action').value;
    if(hit||action!=='place'){
      if(actorDrag)return;
      event.preventDefault();canvas.setPointerCapture(event.pointerId);
      if(action==='remove'){
        if(hit)removeActorFromActiveMap(hit.id);
        else status('Aucun acteur sous le doigt');
        return;
      }
      actorSelectedId=hit?.id??null;
      $('actor-action').value='select';
      syncActorSelectedControls();scheduleDraw();
      if(hit){
        actorDrag={pointerId:event.pointerId,id:hit.id,start:at,
          origin:actorProjectedAnchor(hit),client:{x:event.clientX,y:event.clientY},
          before:placedActors,preview:null,active:false};
        status('Acteur sélectionné : glisse pour le déplacer, touche pour sa fiche');
      }else status('Aucun acteur sous le doigt');
      return;
    }
  }
  if(objectEditing&&!actorSubmode&&$('object-action').value!=='place'){
    // Aim at what the finger SEES: elevated, rotated visible object artwork.
    // A touch never needs to hit the invisible ground cell/center.
    const at=screenToWorldPoint(event);
    const hit=findSculptVisualObjectAtPoint(placedObjects,terrain,at,{zoom,catalog:activeSculptObjectCatalog(),
      interiorView:activeInteriorId||sculptWorldCurrentInterior()?cameraView():null});
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    if($('object-action').value==='remove'){
      if(hit&&objectCommit(removeSculptPreviewObject(placedObjects,hit.id,activeSculptObjectCatalog()))){
        syncObjectSelectedControls();status('Objet supprimé');
      }else if(!hit)status('Aucun objet sous le doigt');
      return;
    }
    objectSelectedId=hit?.id??null;
    syncObjectSelectedControls();scheduleDraw();
    objectDrag=hit?{pointerId:event.pointerId,id:hit.id,start:at,
      origin:{x:hit.transform.x,y:hit.transform.y},
      before:placedObjects,client:{x:event.clientX,y:event.clientY},active:false}:null;
    status(hit?'Objet sélectionné : glisse directement pour déplacer':'Aucun objet sous le doigt');
    return;
  }
  const placementKind=objectEditing&&!actorSubmode?activeSculptObjectCatalog().get($('object-definition').value)?.kind:null;
  const cell=screenToCell(event,{objectSurface:!!placementKind&&!['bridge','stairs','ramp'].includes(placementKind)});if(!cell)return;
  spherePreviewDismissed=false;
  hoverCell=cell;
  event.preventDefault();canvas.setPointerCapture(event.pointerId);
  if(objectEditing){
    if(actorSubmode)applyActorAtCell(cell);else applyObjectAtCell(cell);
    return;
  }
  if(surfaceEditing){
    if(!['erase','delete','edit'].includes($('surface-action').value)&&$('surface-material').value.startsWith('user.material.')&&!localGraphicPlacementEnabled()){
      status('Texture personnelle : placement réservé aux cartes extérieures.');return;
    }
    if(surfaceGesture)return;
    const point=surfacePointFromEvent(event,cell),action=$('surface-action').value;
    if(action==='delete'||(!roadEditControls&&action==='erase')){surfaceCommit(removeSculptSurfaceAt(surface,point,activeSculptMaterialRegistry()));return;}
    surfaceGesture={pointerId:event.pointerId,action};
    if(action==='edit'){roadEditControls?.begin(point,12/Math.max(.32,zoom));return;}
    surfaceDrawing=true;surfaceLastCell='';surfaceStrokePoints=[point];scheduleDraw();return;
  }
  // R3: slopes bypass the global mobile precision checkbox ONLY while
  // creating/erasing a slope. Other terrain brushes preserve their mode.
  if(selectedMode==='terrain-ramp-erase'){
    const strokeUndo=terrain,point=rampPointFromCell(cell);
    terrain=removeSculptTerrainRampAt(strokeUndo,point.x,point.y);
    commitUndo(strokeUndo);
    status(terrain===strokeUndo?'Aucune pente à cet emplacement.'
      :'Pente du terrain effacée · Annuler disponible.');
    scheduleDraw();return;
  }
  if(rampToolActive()){
    const point=rampPointFromCell(cell);
    rampGesture={pointerId:event.pointerId,origin:point,last:point,
      previousStart:rampStart,moved:false};
    rampEnd=point;
    updateRampGuide();scheduleDraw();return;
  }
  if($('precision-mode').checked){
    precisionDragging=true;precisionCell=cell;updatePrecisionActions();
    status('Visée ('+(cell.x+1)+','+(cell.y+1)+') : déplace ou ajuste avec les flèches, puis Appliquer');
    return;
  }
  drawing=true;lastCell='';strokePoints=[];strokeUndo=terrain;
  stroke(event);
}
function stroke(event){
  if(sculptTouchCamera?.owns(event))return;
  if(interiorArtGesture){
    const g=interiorArtGesture;if(g.pointerId!==event.pointerId)return;
    const p=screenToWorldPoint(event);
    g.preview=moveInteriorWallDecoration(g.item,g.geometry,{x:p.x-g.start.x,y:p.y-g.start.y});
    scheduleDraw();return;
  }
  if(localEncounterGesture){
    const g=localEncounterGesture;
    if(g.pointerId!==event.pointerId)return;
    const p=localEncounterBrushPoint(event),last=g.points.at(-1);
    if(p&&Math.hypot(p.x-last.x,p.y-last.y)>=3){g.points.push(p);g.points=compactSurfacePoints(g.points);scheduleDraw();}
    return;
  }
  if(sculptEncounterEditor&&!sculptEncounterEditor.hidden)return;
  if(actorDrag){
    const drag=actorDrag;
    if(drag.pointerId!==event.pointerId)return;
    if(event.pointerType==='mouse'&&event.buttons===0)return;
    if(!drag.active&&Math.hypot(event.clientX-drag.client.x,event.clientY-drag.client.y)<4)return;
    drag.active=true;
    const p=screenToWorldPoint(event);
    const anchor={x:drag.origin.x+p.x-drag.start.x,y:drag.origin.y+p.y-drag.start.y};
    const cell=sculptWorldPointToCell({x:anchor.x,y:anchor.y-3});
    if(!cell)return;
    const w=SCULPT_TILE.width,h=SCULPT_TILE.height;
    const x=Math.max(cell.x*w,Math.min((cell.x+1)*w-.001,anchor.x));
    const y=Math.max(cell.y*h,Math.min((cell.y+1)*h-.001,sculptSoftUnlift(terrain,anchor.x,anchor.y-3,SCULPT_TILE.rise)+sculptHeightAt(terrain,cell.x,cell.y)*SCULPT_TILE.rise));
    const area=currentInteriorAreaForActorDrag();
    if(area&&!pointInWorldAreaBoundary(area,x,y))return;
    drag.preview=updateSculptPreviewActor(drag.before,drag.id,{x,y});
    canvas.classList.add('object-dragging');scheduleDraw();return;
  }
  if(npcRouteGesture?.id===event.pointerId){
    const point=npcRoutePoint(event);
    if(point&&
       (point.x!==npcRouteGesture.last.x||point.y!==npcRouteGesture.last.y)){
      if(npcRouteGesture.index>=0)npcRouteDraft.points[npcRouteGesture.index]=point;
      else npcRouteAdd(point);
      npcRouteGesture.last=point;refreshNpcRouteTools();scheduleDraw();
    }
    return;
  }
  if(navigationTesting)return;
  if(stairTraceGesture){
    if(event.pointerId!==stairTraceGesture.pointerId)return;
    const cell=screenToCell(event);
    if(cell){stairTraceGesture.last=cell;hoverCell=cell;scheduleDraw();}
    return;
  }
  if(navMaskGesture){
    if(event.pointerId!==navMaskGesture.pointerId)return;
    if(event.clientX===navMaskGesture.screen.x&&event.clientY===navMaskGesture.screen.y)return;
    const cell=pickNavigationCell(event);
    if(!cell)return;
    navMaskGesture.screen={x:event.clientX,y:event.clientY};
    const prev=navMaskGesture.last;
    if(navigationTraceActive()){
      navMaskGesture.last=cell;hoverCell=cell;scheduleDraw();return;
    }
    const count=Math.max(Math.abs(cell.x-prev.x),Math.abs(cell.y-prev.y));
    if(count===0)return;
    const points=[];
    for(let i=1;i<=count;i++)points.push({
      x:Math.round(prev.x+(cell.x-prev.x)*i/count)+.5,
      y:Math.round(prev.y+(cell.y-prev.y)*i/count)+.5
    });
    terrain=applyNavigationZoneStroke(terrain,points);
    navMaskGesture.last=cell;hoverCell=cell;
    updateNavigationZoneCount();scheduleDraw();return;
  }
  if(waypointDrag){
    if(event.pointerId!==waypointDrag.pointerId)return;
    const world=screenToWorldPoint(event),drag=waypointDrag;
    if(!Number.isFinite(world.x)||!Number.isFinite(world.y))return;
    if(!drag.moved&&Math.hypot(event.clientX-drag.client.x,
      event.clientY-drag.client.y)<4)return;
    drag.moved=true;
    drag.preview={x:Math.max(10,Math.min(terrain.width*SCULPT_TILE.width-10,
      drag.origin.x+world.x-drag.start.x)),
      y:Math.max(10,Math.min(terrain.height*SCULPT_TILE.height-10,
      drag.origin.y+world.y-drag.start.y))};
    scheduleDraw();return;
  }
  if(fringeEditing){
    if(fringeSurfaceGesture){
      if(fringeSurfaceGesture.pointerId!==event.pointerId)return;
      const cell=screenToDecorativeFringeCell(event);
      if(cell)appendFringeSurfacePoint(cell);
      return;
    }
    if(fringeObjectDrag){
      if(fringeObjectDrag.pointerId!==event.pointerId)return;
      const world=screenToWorldPoint(event),drag=fringeObjectDrag;
      if(!Number.isFinite(world.x)||!Number.isFinite(world.y))return;
      if(!drag.active&&Math.hypot(event.clientX-drag.client.x,
        event.clientY-drag.client.y)<4)return;
      const x=drag.origin.x+world.x-drag.start.x;
      const y=drag.origin.y+world.y-drag.start.y;
      if(!sculptDecorativeFringeCellIsOuterV1(decorativeFringeArea(),
        Math.floor(x/SCULPT_TILE.width),Math.floor(y/SCULPT_TILE.height)))return;
      try{
        const objects=updateSculptPreviewObject(decorativeFringe.objects,drag.id,{x,y},activeSculptObjectCatalog());
        decorativeFringe=normalizeSculptDecorativeFringeV1({...decorativeFringe,objects},
          decorativeFringeArea());
        drag.active=true;scheduleDraw();
      }catch{ /* Invalid drag never moves a gameplay object. */ }
      return;
    }
    if(!fringeGesture||fringeGesture.pointerId!==event.pointerId)return;
    const cell=screenToDecorativeFringeCell(event);
    if(!cell)return;
    const key=cell.x+','+cell.y;
    if(key===fringeGesture.last)return;
    const [previousX,previousY]=fringeGesture.last.split(',').map(Number);
    const steps=Math.max(Math.abs(cell.x-previousX),Math.abs(cell.y-previousY));
    for(let i=1;i<=steps;i++){
      const next={x:Math.round(previousX+(cell.x-previousX)*i/steps),
        y:Math.round(previousY+(cell.y-previousY)*i/steps)};
      if(sculptDecorativeFringeCellIsOuterV1(decorativeFringeArea(),next.x,next.y))
        paintDecorativeFringeCell(next);
    }
    fringeGesture.last=key;
    return;
  }
  if(interiorConnectorMode){
    if(interiorConnectorGesture?.pointerId===event.pointerId){
      const point=screenToWorldPoint(event);
      if(Number.isFinite(point.x)&&Number.isFinite(point.y)){
        interiorConnectorGesture.point=point;
        interiorConnectorPreview={id:$('interior-connector-link').value,...point};scheduleDraw();
      }
    }
    return;
  }
  if(interiorDoorMoving){
    if(interiorDoorGesture&&event.pointerId===interiorDoorGesture.pointerId){
      const point=interiorDoorPointFromEvent(event);
      if(point){interiorDoorGesture.point=point;
        interiorDoorPreview={...(currentSculptInterior()?.exitPortal??selectedRoomExit()).trigger,...point};
        scheduleDraw();}
    }
    return;
  }
  if((activeInteriorId||sculptWorldCurrentInterior())&&interiorWallMode){
    const gesture=interiorWallGesture;
    if(gesture&&event.pointerId===gesture.pointerId){
      const point=interiorWallPointFromEvent(event,gesture.first);
      if(!point)return;
      gesture.last=point;
      if(Math.hypot(event.clientX-gesture.screen.x,event.clientY-gesture.screen.y)>=8)
        gesture.dragged=true;
      interiorWallPreview=point;scheduleDraw();
    }else if(interiorWallStart&&event.pointerType==='mouse'){
      const point=interiorWallPointFromEvent(event,interiorWallStart);
      if(point){interiorWallPreview=point;scheduleDraw();}
    }
    return;
  }
  if(objectEditing){
    if(!objectDrag||objectDrag.pointerId!==event.pointerId)return;
    if(event.pointerType==='mouse'&&event.buttons===0)return;
    const source=objectDrag,world=screenToWorldPoint(event);
    if(!Number.isFinite(world.x)||!Number.isFinite(world.y))return;
    // Four CSS pixels avoid turning a simple select tap into a move.
    if(!source.active&&Math.hypot(event.clientX-source.client.x,
      event.clientY-source.client.y)<4)return;
    const x=Math.max(.001,Math.min(terrain.width*SCULPT_TILE.width-.001,
      source.origin.x+world.x-source.start.x));
    let y=Math.max(.001,Math.min(terrain.height*SCULPT_TILE.height-.001,
      source.origin.y+world.y-source.start.y));
    const current=placedObjects.find(o=>o.id===source.id);
    const kind=activeSculptObjectCatalog().get(current?.objectDefinitionId)?.kind;
    if(kind&&!['bridge','stairs','ramp'].includes(kind)){
      const col=Math.floor(source.origin.x/SCULPT_TILE.width),row=Math.floor(source.origin.y/SCULPT_TILE.height);
      const startLevel=sculptObjectSurfaceLevel(terrain,col,row);
      const projectedY=sculptSoftUnlift(terrain,x,source.origin.y-
        (startLevel+sculptSoftLiftAt(terrain,source.origin.x,source.origin.y))*SCULPT_TILE.rise+
        world.y-source.start.y,SCULPT_TILE.rise);
      const target=sculptObjectSurfaceCellAtPoint(terrain,{x,y:projectedY},{tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise});
      // Preserve historical dry-to-dry drag; crossing a shore follows the
      // visible water surface rather than the submerged riverbed.
      if(target&&(sculptWaterAt(terrain,col,row)>0||sculptWaterAt(terrain,target.x,target.y)>0)){
        y=Math.max(target.y*SCULPT_TILE.height,Math.min((target.y+1)*SCULPT_TILE.height-.001,projectedY+target.level*SCULPT_TILE.rise));
      }
    }
    // Same bounds and definition policy as placement; never changes navigation.
    if(!current||!sculptObjectCanOccupyCell(terrain,current.objectDefinitionId,
      Math.floor(x/SCULPT_TILE.width),Math.floor(y/SCULPT_TILE.height),activeSculptObjectCatalog()))return;
    if(!current||Math.abs(current.transform.x-x)<.0001&&
       Math.abs(current.transform.y-y)<.0001)return;
    const next=updateSculptPreviewObject(placedObjects,source.id,{x,y},activeSculptObjectCatalog());
    objectDrag.active=true;
    canvas.classList.add('object-dragging');
    placedObjects=next;scheduleDraw();
    return;
  }
  if(surfaceEditing){
    if(surfaceGesture&&surfaceGesture.pointerId!==event.pointerId)return;
    const cell=screenToCell(event);if(!cell)return;
    hoverCell=cell;
    const point=surfacePointFromEvent(event,cell);
    if(surfaceGesture?.action==='edit'){roadEditControls?.move(point);return;}
    if(!surfaceDrawing){if(event.pointerType!=='touch')scheduleDraw();return;}
    const last=surfaceStrokePoints.at(-1);
    if(last&&Math.hypot(point.x-last.x,point.y-last.y)<2)return;
    surfaceStrokePoints.push(point);scheduleDraw();return;
  }
  if(rampGesture){
    if(event.pointerId!==rampGesture.pointerId)return;
    const cell=screenToCell(event);
    if(cell){
      const point=rampPointFromCell(cell);
      hoverCell=cell;rampGesture.last=point;rampEnd=point;
      if(point.x!==rampGesture.origin.x||point.y!==rampGesture.origin.y)
        rampGesture.moved=true;
      scheduleDraw();
    }
    return;
  }
  if(precisionDragging){
    const next=screenToCell(event);
    if(next){precisionCell=next;hoverCell=next;updatePrecisionActions();}
    return;
  }
  if(navigationMaskEditing&&!drawing){
    if(event.pointerType!=='touch'){hoverCell=pickNavigationCell(event);scheduleDraw();}
    return;
  }
  // In mobile precision mode, slope preview still follows the fingertip
  // and mouse hover, unlike the other brushes requiring Apply.
  if(rampToolActive()&&!drawing){
    const next=screenToCell(event);
    if(next){hoverCell=next;scheduleDraw();}
    return;
  }
  if($('precision-mode').checked)return;
  if(!drawing){
    if(event.pointerType==='touch')return;
    spherePreviewDismissed=false;
    hoverCell=screenToCell(event);
    scheduleDraw();return;
  }
  const cell=screenToCell(event);if(!cell)return;
  hoverCell=cell;
  const key=cell.x+','+cell.y;
  if(key===lastCell)return;
  if(softToolActive()){
    const last=strokePoints.at(-1);
    const gap=selectedMode==='soft-erase'?28:softHillOptions().radius*.6;
    lastCell=key;
    if(last&&Math.hypot((cell.x-last.x)*SCULPT_TILE.width,(cell.y-last.y)*SCULPT_TILE.height)<gap)return;
    strokePoints.push({x:cell.x,y:cell.y});
    terrain=applySoftHill(terrain,cell);
    scheduleDraw();return;
  }
  if(selectedMode.startsWith('sphere-')){
    // Exactly one authored radial shape per gesture, not a trail of circles.
    if(lastCell)return;
    lastCell=key;
    const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
    const before=strokeUndo;
    terrain=selectedMode==='sphere-erase'?removeSculptSphereAt(before,x,y):
      appendSculptSphere(before,{kind:selectedMode==='sphere-hill'?'hill':'basin',
        x,y,radius:Number($('radius').value)*SCULPT_TILE.width,
        height:Math.max(1,Number($('target').value)),
        summitRatio:Number($('sphere-summit-ratio').value)/100,
        ...reliefFinish()});
    loadReliefImages(terrain);
    if(terrain===before)status('V76 : choisissez une zone plane et sèche, avec assez de place pour tout le cercle.');
    scheduleDraw();return;
  }
  // Interpolate pointer travel so a fast thumb stroke never leaves holes.
  if(lastCell){
    const [px,py]=lastCell.split(',').map(Number);
    const steps=Math.max(Math.abs(cell.x-px),Math.abs(cell.y-py));
    for(let i=1;i<steps;i++){
      const ix=Math.round(px+(cell.x-px)*i/steps);
      const iy=Math.round(py+(cell.y-py)*i/steps);
      const prev=strokePoints[strokePoints.length-1];
      if(!prev||prev.x!==ix+.5||prev.y!==iy+.5)
        strokePoints.push({x:ix+.5,y:iy+.5});
    }
  }
  lastCell=key;strokePoints.push({x:cell.x+.5,y:cell.y+.5});
  // Stable immutable stroke, one height update even after revisiting same cell.
  const first=strokePoints[0];
  const waterMode=selectedMode.startsWith('water-');
  const target=waterMode ? Number($('water-target').value):selectedMode==='plateau' ? Number($('target').value)
    : sculptHeightAt(strokeUndo,Math.floor(first.x),Math.floor(first.y));
  const options={points:strokePoints,radius:Number($('radius').value),
    shape:$('brush-shape').value,strength:Number($('strength').value),mode:selectedMode,target,
    edgeSoftness:Number($('edge').value)/100,waterMaterialId:waterBrushMaterial()};
  terrain=waterMode ?applySculptWaterStroke(strokeUndo,options):
    applySculptStroke(strokeUndo,{...options,...gridFinish()});
  if(terrain.reliefMaterials)loadReliefImages(terrain);
  scheduleDraw();
}
function stop(event){
  if(interiorArtGesture){
    const g=interiorArtGesture;if(g.pointerId!==event.pointerId)return;
    interiorArtGesture=null;
    if(event.type==='pointerup'&&currentInteriorArea()?.id===g.areaId){
      const p=screenToWorldPoint(event),item=moveInteriorWallDecoration(g.item,g.geometry,{x:p.x-g.start.x,y:p.y-g.start.y});
      const items=[...currentInteriorArea().wallDecorations];
      if(items[g.index]){
        items[g.index]=item;try{changeRoomFinish({wallDecorations:items});selectInteriorArt(g.index);status('Décoration murale déplacée');}catch(error){status(error.message);}
      }
    }
    scheduleDraw();return;
  }
  if(localEncounterGesture){
    const g=localEncounterGesture;if(g.pointerId!==event.pointerId)return;
    localEncounterGesture=null;
    if(event.type==='pointercancel'||event.type==='lostpointercapture'||g.owner!==currentLocalEncounterSettings()){scheduleDraw();return;}
    const end=localEncounterBrushPoint(event);if(end)g.points.push(end);
    const rules=currentLocalEncounterRules();
    if(g.erase){
      const samples=[g.points[0]];
      for(let i=1;i<g.points.length;i++){const a=g.points[i-1],b=g.points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8));for(let j=1;j<=n;j++)samples.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n});}
      setLocalEncounterRules({...rules,zones:rules.zones.filter(z=>!samples.some(p=>terrainEncounterStrokeContainsPoint(z,p.x,p.y)))});
    }else if(Object.keys(g.profile).length&&rules.zones.length<1024){
      if(g.points.length===1)g.points.push({...g.points[0]});
      setLocalEncounterRules({...rules,zones:[...rules.zones,{points:compactSurfacePoints(g.points),width:g.width,profile:g.profile}]});
    }
    scheduleDraw();return;
  }
  if(actorDrag){
    const drag=actorDrag;
    if(drag.pointerId!==event.pointerId)return;
    actorDrag=null;canvas.classList.remove('object-dragging');
    const cancelled=event.type==='pointercancel'||event.type==='lostpointercapture';
    if(cancelled){scheduleDraw();status('Déplacement du PNJ annulé');return;}
    if(drag.before!==placedActors){scheduleDraw();return;}
    if(drag.active){
      const a=drag.before.find(p=>p.id===drag.id),b=drag.preview?.find(p=>p.id===drag.id);
      if(a&&b&&(a.x!==b.x||a.y!==b.y)){
        actorCommit(drag.preview);status('Acteur déplacé · Annuler disponible');
      }else scheduleDraw();
    }else{
      const selected=npcSelectedActor();
      if(selected&&!selected.actorDefinitionId.startsWith('npc.user.'))openNpcAuthoringDialog();
      scheduleDraw();
    }
    return;
  }
  if(npcRouteGesture?.id===event.pointerId){
    npcRouteGesture=null;if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    return;
  }
  if(stairTraceGesture){
    const gesture=stairTraceGesture;
    if(event.pointerId!==gesture.pointerId)return;
    stairTraceGesture=null;
    if(event.type==='pointercancel'||event.type==='lostpointercapture'){
      status('Tracé de l’escalier annulé');scheduleDraw();return;
    }
    const end=screenToCell(event)??gesture.last;
    const foot=gesture.foot;
    if(foot.x===end.x&&foot.y===end.y){
      stairTraceStart=foot;
      status('Pied choisi : touche ou glisse jusqu’au sommet de cet escalier.');
      scheduleDraw();return;
    }
    const selected=placedObjects.find(o=>o.id===stairTraceOwnerId);
    if(!selected||activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind!=='stairs'){
      stairTraceMode=false;stairTraceStart=null;status('Sélectionne un escalier valide.');return;
    }
    const from=rampPointFromCell(foot),to=rampPointFromCell(end);
    const level=c=>sculptHeightAt(terrain,c.x,c.y);
    const low=level(foot)<level(end)?from:to;
    const high=level(foot)<level(end)?to:from;
    const width=Math.max(12,Math.min(448,
      (activeSculptObjectCatalog().get(selected.objectDefinitionId)?.baseSize?.width??210)*
      selected.transform.scaleX*.68));
    const traversal={
      footOffsetX:low.x-selected.transform.x,footOffsetY:low.y-selected.transform.y,
      headOffsetX:high.x-selected.transform.x,headOffsetY:high.y-selected.transform.y,width
    };
    const next=updateSculptPreviewObject(placedObjects,selected.id,
      {stairTraversal:traversal},activeSculptObjectCatalog());
    const resolved=resolveWorldObjectPlacements(next,activeSculptObjectCatalog())
      .find(o=>o.id===selected.id);
    const corridor=resolved&&sculptStairCorridor(terrain,resolved);
    if(!corridor||level(foot)===level(end)||next===placedObjects){
      stairTraceStart=foot;
      $('object-stair-path-status').textContent='Passage refusé : pied et sommet doivent être sur deux sols secs, reliés par une montée réaliste.';
      status($('object-stair-path-status').textContent);
    }else if(objectCommit(next)){
      stairTraceMode=false;stairTraceStart=null;
      syncObjectSelectedControls();
      status('Escalier ajusté : passage physique enregistré sur le même objet · Annuler disponible.');
    }
    scheduleDraw();return;
  }
  if(navMaskGesture){
    if(event.pointerId!==navMaskGesture.pointerId)return;
    const gesture=navMaskGesture;navMaskGesture=null;
    if(navigationTraceActive()){
      if(event.type==='pointercancel'||event.type==='lostpointercapture'){
        status('Tracé de passage annulé.');scheduleDraw();return;
      }
      const endCell=pickNavigationCell(event)??gesture.last;
      const startCell=gesture.origin;
      if(startCell.x===endCell.x&&startCell.y===endCell.y){
        navAllowStart=startCell;
        status(navigationSupport()?'Première berge choisie · touche la berge opposée.':'Pied du passage choisi · touche le sommet ou glisse jusqu’au point opposé.');
      }else{
        const from=rampPointFromCell(startCell),to=rampPointFromCell(endCell);
        const next=appendSculptNavigationAllowedCorridor(terrain,{
          x:from.x,y:from.y,endX:to.x,endY:to.y,width:rampWidth(),support:navigationSupport(),
          visibleInPlay:$('nav-zone-visible')?.checked===true});
        if(next===terrain){
          navAllowStart=startCell;
          status(navigationSupport()?'Passerelle refusée. Choisis deux berges sèches, assez larges et de même altitude, avec de l’eau entre elles.':'Passage refusé. Choisis deux niveaux secs ou sélectionne le type Passerelle pour franchir l’eau.');
        }else{
          const before=terrain;terrain=next;navAllowStart=null;
          commitUndo(before);updateNavigationZoneCount();
          status('Passage autorisé : corridor natif enregistré · Annuler/Rétablir et Tester disponibles.');
        }
      }
      scheduleDraw();return;
    }
    if(event.type==='pointercancel'||event.type==='lostpointercapture')
      terrain=gesture.before;
    else{
      const end=event.clientX===gesture.screen.x&&event.clientY===gesture.screen.y?null:pickNavigationCell(event),prev=gesture.last;
      if(end){const count=Math.max(Math.abs(end.x-prev.x),Math.abs(end.y-prev.y));
        if(count)terrain=applyNavigationZoneStroke(terrain,Array.from({length:count},(_,i)=>({x:Math.round(prev.x+(end.x-prev.x)*(i+1)/count)+.5,y:Math.round(prev.y+(end.y-prev.y)*(i+1)/count)+.5})));}
      commitUndo(gesture.before);
    }
    updateNavigationZoneCount();scheduleDraw();
    status(event.type==='pointercancel'?'Peinture navigation annulée.':
      'Zone de navigation modifiée · Annuler/Rétablir disponibles · Tester pour vérifier.');
    return;
  }
  if(waypointDrag){
    if(event.pointerId!==waypointDrag.pointerId)return;
    const drag=waypointDrag;waypointDrag=null;
    if(drag.moved&&drag.preview&&event.type!=='pointercancel'&&
      event.type!=='lostpointercapture'){
      try{
        const point=validSculptWorldAuthoringPoint(drag.preview);
        if(drag.marker.kind==='exit')sculptWorldDraft=placeSculptWorldPortal(
          sculptWorldDraft,drag.marker.portalId,point);
        else sculptWorldDraft=placeSculptWorldSpawn(
          sculptWorldDraft,sculptWorldAreaId,drag.marker.spawnId,point);
        sculptWorldStatus('Repère déplacé et enregistré sur la carte.');
      }catch(error){sculptWorldStatus('Déplacement refusé : '+error.message,true);}
    }
    refreshSculptWorldPanel();scheduleDraw();return;
  }
  if(fringeSurfaceGesture){
    if(event.pointerId!==fringeSurfaceGesture.pointerId)return;
    const gesture=fringeSurfaceGesture;fringeSurfaceGesture=null;
    if(event.type!=='pointercancel'&&event.type!=='lostpointercapture'){
      try{commitFringeSurface(gesture.points)}catch(error){status(error.message)}
    }
    return;
  }
  if(fringeObjectDrag){
    if(event.pointerId!==fringeObjectDrag.pointerId)return;
    const drag=fringeObjectDrag;fringeObjectDrag=null;
    if(event.type==='pointercancel'||event.type==='lostpointercapture'){
      decorativeFringe=drag.before;fringeRasterCache.clear();scheduleDraw();
    }else if(drag.active&&recordDecorativeFringe(drag.before))
      status('Objet décoratif déplacé hors zone jouable');
    return;
  }
  if(fringeGesture){
    if(event.pointerId!==fringeGesture.pointerId)return;
    const before=fringeGesture.before;
    const cancelled=event.type==='pointercancel'||event.type==='lostpointercapture';
    fringeGesture=null;
    if(cancelled){decorativeFringe=before;fringeRasterCache.clear();scheduleDraw();}
    else if(recordDecorativeFringe(before))
      status('Pourtour sculpté · la carte accessible au héros est inchangée');
    return;
  }
  if(interiorConnectorGesture){
    const gesture=interiorConnectorGesture;
    if(event.pointerId!==gesture.pointerId)return;
    interiorConnectorGesture=null;interiorConnectorPreview=null;
    if(event.type!=='pointercancel'){
      try{
        if(sculptWorldCurrentInterior())sculptWorldDraft=
          changeWorldInteriorConnector(sculptWorldDraft,$('interior-connector-link').value,{
            x:gesture.point.x,y:gesture.point.y,
            assetId:$('interior-connector-asset').value,
            rotationDeg:Number($('interior-connector-rotation').value)});
        else sculptInteriors=updateSculptFloorConnector(sculptInteriors,{
          sourceAreaId:activeInteriorId,portalId:$('interior-connector-link').value,
          x:gesture.point.x,y:gesture.point.y,assetId:$('interior-connector-asset').value});
        updateInteriorConnectorControls();
        status('Escalier / échelle placé : vrai Portal et arrivée liée au niveau cible.');
      }catch(error){status(error.message);}
    }
    scheduleDraw();return;
  }
  if(interiorDoorGesture){
    const gesture=interiorDoorGesture;
    if(event.pointerId!==gesture.pointerId)return;
    interiorDoorGesture=null;interiorDoorPreview=null;
    if(event.type==='pointerup')commitInteriorDoor(interiorDoorPointFromEvent(event)??gesture.point);
    else scheduleDraw();
    return;
  }
  if(interiorWallGesture){
    const gesture=interiorWallGesture;
    if(event.pointerId!==gesture.pointerId)return;
    interiorWallGesture=null;
    const canceled=event.type==='pointercancel';
    if(canceled){interiorWallStart=gesture.previousStart;interiorWallPreview=null;}
    else if(gesture.dragged||gesture.previousStart){
      interiorWallStart=null;interiorWallPreview=null;
      try{commitInteriorWalls(appendInteriorWall(currentInteriorArea().walls,
        {a:gesture.first,b:gesture.last,height:Math.min(180,(currentInteriorArea().wallLevels??6)*SCULPT_TILE.rise)}));}
      catch(error){status(error.message);}
    }else{interiorWallStart=gesture.origin;interiorWallPreview=gesture.origin;}
    updateInteriorWallControls();scheduleDraw();return;
  }
  if(objectDrag){
    const drag=objectDrag;objectDrag=null;
    canvas.classList.remove('object-dragging');
    const cancelled=event?.type==='pointercancel'||event?.type==='lostpointercapture';
    if(cancelled){
      placedObjects=drag.before;scheduleDraw();
      status('Déplacement annulé : objet remis à sa place');return;
    }
    const original=drag.before.find(obj=>obj.id===drag.id);
    const moved=placedObjects.find(obj=>obj.id===drag.id);
    const changed=!!original&&!!moved&&(
      Math.abs(original.transform.x-moved.transform.x)>.0001||
      Math.abs(original.transform.y-moved.transform.y)>.0001);
    if(changed){
      objectHistory.push(drag.before);
      if(objectHistory.length>40)objectHistory.shift();
      objectRedo=[];updateObjectCount();
      status('Objet déplacé · ↶ Objet pour annuler · Exporter scène pour sauvegarder');
    }
    return;
  }
  if(surfaceGesture){
    if(event.pointerId!==surfaceGesture.pointerId)return;
    const action=surfaceGesture.action;surfaceGesture=null;surfaceDrawing=false;surfaceLastCell='';
    const cancelled=event.type==='pointercancel'||event.type==='lostpointercapture';
    if(action==='edit'){roadEditControls?.finish(cancelled);return;}
    const points=compactSurfacePoints(surfaceStrokePoints);surfaceStrokePoints=[];
    if(cancelled){scheduleDraw();return;}
    try{
      if(action==='erase')surfaceCommit(eraseSculptSurfaceStroke(surface,{points,width:Number($('surface-width').value)*SCULPT_TILE.width,
        brushShape:($('surface-brush-shape')?.value??'round'),kind:resolveSculptSurfaceMaterial($('surface-material').value,activeSculptMaterialRegistry())?.kind==='route'?'routes':'zones'},activeSculptMaterialRegistry()));
      else if(action==='curve'&&points.length===1)roadEditControls?.addAnchor(points[0]);
      else commitSurfacePath(points,action==='curve');
    }catch(error){status(error.message);}
    scheduleDraw();return;
  }
  if(rampGesture){
    const gesture=rampGesture;rampGesture=null;rampEnd=null;
    const cancelled=event?.type==='pointercancel'||event?.type==='lostpointercapture';
    if(!cancelled){
      if(gesture.moved){
        commitTerrainRamp(gesture.previousStart??gesture.origin,gesture.last);
      }else if(!gesture.previousStart){
        rampStart=gesture.origin;
        status('Pied choisi. Touche maintenant le sommet PLUS HAUT.');
        updateRampGuide();
      }else commitTerrainRamp(gesture.previousStart,gesture.last);
    }
    updateRampGuide();scheduleDraw();return;
  }
  if(precisionDragging){
    precisionDragging=false;
    spherePreviewDismissed=false;
    updatePrecisionActions();
    return;
  }
  if(drawing&&strokeUndo){
    commitUndo(strokeUndo);
    strokeUndo=null;
  }
  const finishedStroke=drawing;
  drawing=false;lastCell='';strokePoints=[];
  // Immediately return to the existing static raster after pointer release.
  if(finishedStroke)scheduleDraw();
  if(selectedMode.startsWith('sphere-')){
    spherePreviewDismissed=false;
    // Retain the last target on touch devices; it is not persisted in the map.
    scheduleDraw();
  }
}

/* V17 isolated gameplay probe. Position and movement use the existing Exploration
   stepMovement. Collision World alone decides whether the sculpt terrain blocks
   that movement. The editor never persists player navigation in map JSON. */
function navigationWorld(){
  const current=sculptInteriors.find(e=>e.area.id===activeInteriorId);
  const base={width:terrain.width*SCULPT_TILE.width,
    height:terrain.height*SCULPT_TILE.height,objects:placedObjects,obstacles:[],
    boundary:current?.area.boundary,
    walls:current?.area.walls??[]};
  const worldArea=sculptWorldDraft?.areas.find(a=>a.id===sculptWorldAreaId);
  return worldArea?{...base,boundary:worldArea.boundary,
    walls:worldArea.walls}:base;
}
function navigationMaxStep(){
  // V75: an abrupt sculpt cell boundary is NEVER a free walking step. The
  // old 1-3 level HUD toggle bypassed the authored-height access design.
  return SCULPT_NAVIGATION_PROBE_DEFAULTS.maxStepUp;
}
let navBridgeTerrain=null,navBridgePlacements=null,navBridgeProjection=null,navStairProjection=null;
// Heightfield ramps are immutable until the terrain identity changes. Never
// allocate their projections in each 60 Hz movement/collision tick.
let navRampTerrain=null,navRampProjections=null;
function resolvedSculptTerrainRamps(){
  if(navRampTerrain!==terrain){
    navRampTerrain=terrain;
    navRampProjections=sculptTerrainRampProjections(terrain);
  }
  return navRampProjections;
}
function resolvedSculptBridges(){
  if(navBridgePlacements!==placedObjects||navBridgeTerrain!==terrain){
    navBridgeTerrain=terrain;
    navBridgePlacements=placedObjects;
    navBridgeProjection=resolveWorldObjectPlacements(placedObjects,activeSculptCollisionCatalog())
      .filter(o=>o.kind==='bridge').concat(sculptNavigationWaterSupports(terrain));
    navStairProjection=resolveWorldObjectPlacements(placedObjects,activeSculptCollisionCatalog())
      .filter(o=>o.kind==='stairs'||o.kind==='ramp');
  }
  return navBridgeProjection;
}
function resolvedSculptStairs(){resolvedSculptBridges();return navStairProjection;}
function activeSculptBridge(){
  if(!navigationTesting||!navActor?.sculptBridgeId)return null;
  return resolvedSculptBridges().find(bridge=>bridge.id===navActor.sculptBridgeId&&
    sculptBridgeDeckAt([bridge],navActor.x,navActor.y,
      Math.max(0,Number(navActor.radius)||0)))??null;
}
const sculptObjectCollisionCache=createWorldObjectCollisionCacheV1();
function currentHeroReliefGeometry(){
  return navigationTesting&&navTerrainCache?.terrain===terrain?navTerrainCache.result:null;
}
// restoring: a place already reached is kept, even hidden behind a 2.5D cliff.
function navigationContext({restoring=false}={}){
  const maxStep=navigationMaxStep(),relief=currentHeroReliefGeometry();
  return {objectCatalog:activeSculptCollisionCatalog(),objectCollisionCache:sculptObjectCollisionCache,
    modelFootprints:sculpt3D.footprints,
    sculptNavigation:{terrain,cellWidth:SCULPT_TILE.width,
      cellHeight:SCULPT_TILE.height,
      // A cliff only hides the ground behind it in the 2.5D picture.
      projectionRise:restoring||sculpt3D.active?0:SCULPT_TILE.rise,
      maxStepUp:maxStep,maxStepDown:maxStep,
      heroOcclusionActor:navActor,heroOcclusionOrganic:!!relief?.heroOcclusion,
      heroOcclusionFrustums:relief?.sphereCount>0,
      shoreEntryFraction:.14,bridges:resolvedSculptBridges(),
      stairs:[...resolvedSculptStairs(),...resolvedSculptTerrainRamps()]}};
}
// Explain actual rejection from the SAME swept-height check used by Collision
// World; never guess physics from rounded visual cliff pixels.
function navigationBlockMessage(reason){
  if(!reason)return 'obstacle, bâtiment ou bord de la carte';
  if(reason.kind==='navigation-block')return 'zone de navigation interdite (retour dans Navigation → Zones de passage)';
  if(reason.kind==='bounds')return 'limite de la carte';
  if(reason.kind==='water')return 'eau profonde (nage nécessaire)';
  if(reason.kind==='sphere-wall'||reason.kind==='sphere-projection')
    return 'colline haute : flanc et sommet bloqués depuis le sol (pentes V77)';
  if(reason.kind==='object-passage-mask')return 'zone bloquée par le profil personnalisé du passage';
  if(reason.kind==='bridge-edge')return 'rebord du pont : sortie par les extrémités uniquement';
  if(reason.kind==='stair-edge')return 'pente/escalier : accès uniquement par une extrémité praticable';
  if(reason.kind==='cliff-projection')return 'falaise nord : rebord bloqué avant le sommet visible';
  if(reason.kind==='height-up'||reason.kind==='height-down')
    return reason.limit===0
      ?'falaise infranchissable : '+reason.from+'→'+reason.to+
        ' (passage par pente ou escalier raccordé)'
      :(reason.kind==='height-up'?'montée':'descente')+' '+reason.from+'→'+reason.to+
        ' (écart '+reason.delta+', franchissement '+reason.limit+')';
  return 'obstacle';
}
function navHeight(){
  const stairLevel=navActor?.sculptStairId?sculptStairHeightAt(terrain,
    [...resolvedSculptStairs(),...resolvedSculptTerrainRamps()],
    navActor.sculptStairId,navActor.x,navActor.y,
    {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height}):null;
  if(stairLevel!==null)return stairLevel;
  const info=navActor&&sculptNavigationSample(terrain,navActor.x,navActor.y,
    {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
  const activeBridge=navActor?.sculptBridgeId?resolvedSculptBridges().find(bridge=>
    bridge.id===navActor.sculptBridgeId):null;
  const deck=activeBridge?sculptBridgeDeckHeight(terrain,resolvedSculptBridges()
    .filter(bridge=>bridge.id===activeBridge.id),
    navActor.x,navActor.y,{cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height}):null;
  // Read height only from World Model; an actor legitimately standing on a
  // flat spherical summit uses that elevation for rendering and hero size.
  const waterWalk=info?.waterDepth>0&&sculptNavigationCellAllowed(terrain,info.col,info.row);
  return deck??(waterWalk?info.level+info.waterDepth:((info?.level??0)+(navActor?
    sculptSphereDisplacementAt(terrain,navActor.x,navActor.y)+
    sculptSoftLiftAt(terrain,navActor.x,navActor.y):0)));
}
function centerNavigationCamera(){
  if(!navigationTesting||!navActor)return;
  const {width,height}=dimensions();
  if(activeInteriorId || sculptWorldAreaMounted){
    // Runtime follows the actor on every canonical WorldArea, including
    // immediately after a Portal transition. Bounds are for editor framing,
    // not an alternate camera authority that can displace the hero.
    // Empty backdrop is preferable to losing the actor at shallow pitch.
    const follow=sculptCameraFollowActor(cameraView(),{
      x:navActor.x,y:navActor.y,level:navVisualLevel??navHeight(),
      rise:SCULPT_TILE.rise
    },{width,height,zoom,anchorY:.54});
    // Official WorldArea exteriors previously had unbounded follow, while
    // the simple Tester was clamped. One terrain projection now owns BOTH.
    // Keep interiors free for doorway and staircase camera composition.
    const next=activeInteriorId||sculptWorldCurrentInterior()
      ?follow
      :clampSculptNavigationCameraToTerrainV1({
        pan:follow,bounds:cameraBounds(),zoom,width,height
      });
    pan.x=next.x;pan.y=next.y;return;
  }
  const bounds=cameraBounds(),point=sculptCameraProject(cameraView(),
    navActor.x,navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise);
  const next=clampSculptNavigationCameraToTerrainV1({
    pan:{x:width*.5-point.x*zoom,y:height*.57-point.y*zoom},
    bounds,zoom,width,height
  });
  pan.x=next.x;pan.y=next.y;
}
function drawNavigationBridgeCorridors(){
  // Diagnostics are presentation-only and read the exact resolved deck that
  // sculptNavigationBlockDetail / Collision World uses, at current camera pitch.
  const view=cameraView();
  for(const bridge of resolvedSculptBridges()){
    const corridor=sculptBridgeDeckAt([bridge],bridge.transform.x,bridge.transform.y,0);
    if(!corridor)continue;
    const level=sculptBridgeDeckHeight(terrain,[bridge],bridge.transform.x,bridge.transform.y,
      {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height})??0;
    const points=sculptCameraProjectBridgeCorridor(view,corridor,
      {level,rise:SCULPT_TILE.rise});
    if(points.length!==4)continue;
    ctx.save();ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(const point of points.slice(1))ctx.lineTo(point.x,point.y);
    ctx.closePath();ctx.fillStyle='rgba(85,233,193,.12)';ctx.fill();
    ctx.strokeStyle='rgba(84,233,193,.85)';ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
  }
}
// The hero again, faint, above the scenery: he shows through what hides him and
// looks unchanged elsewhere. The universe can turn this off.
let navHeroPicture=null;
function drawHiddenNavigationActor(){
  if(!navActor||!navHeroPicture||!sculpt3D.settings().seeThrough)return;
  const {mapVisual}=navHeroPicture;
  ctx.save();ctx.globalAlpha=.55;
  navigationActorRenderer.draw(ctx,{camera:{x:0,y:0},timeSeconds:navVisualTime,
    actors:[{...navHeroPicture,mapVisual:{...mapVisual,shadow:{...mapVisual.shadow,enabled:false}}}]});
  ctx.restore();
}
function drawNavigationActor(){
  if(!navActor)return;
  const deckBridge=activeSculptBridge();
  const visualRect=deckBridge&&!deckBridge.navigationOnly?sculptObjectVisualRect(deckBridge,terrain,{
    tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise}):null;
  // First project the world elevation like any ground point; then lift
  // the actor feet in SCREEN units. Bridge artwork is not pitch-scaled, so
  // pre-projection lift was 43% smaller at 35° than at 90°.
  const footY=navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise+3;
  const projected=sculptCameraProjectBridgeFoot(cameraView(),navActor.x,footY,
    sculptBridgeVisualFootLift(visualRect,deckBridge));
  // Capture the ACTUAL sprite rendering transform (not inferred coordinates).
  // All interiors, including polygonal ones, must give the sprite an
  // unpitched matrix: otherwise 35° and 80° paint different hero positions.
  const matrix=ctx.getTransform();
  navHeroRenderTransform={a:matrix.a,b:matrix.b,c:matrix.c,d:matrix.d,
    e:matrix.e,f:matrix.f};
  // Clip only this local hero, never terrain, objects, NPCs or peers.
  const relief=currentHeroReliefGeometry();
  ctx.save();
  if(currentInteriorArea()||terrain.occlusionCells?.length||relief?.heroOcclusion||relief?.sphereCount>0)clipSculptLocalHeroV1(ctx,{
    room:currentInteriorArea(),
    terrain,tile:SCULPT_TILE,organic:relief?.heroOcclusion,actor:navActor,
    level:navVisualLevel??navHeight(),view:cameraView(),
    visualHeight:navigationActorVisual.targetHeight*sculptAltitudeVisualState(navVisualLevel??navHeight()).heroScale
  });
  // The native Exploration actor renderer owns idle/walk motion, shadow,
  // visual anchor and direction; gameplay state is read-only.
  navHeroPicture=null;
  if(!defaultHeroPending&&navigationActorPreparer.get(navigationActorVisual.assetId)){
    navHeroPicture={x:projected.x,y:projected.y,facingX:navActor.facingX,
      directionX:navActor.directionX??0,directionY:navActor.directionY??1,
      moving:navActor.moving,mapVisual:navigationActorVisual,
      visualScale:sculptAltitudeVisualState(navVisualLevel??navHeight()).heroScale};
    navigationActorRenderer.draw(ctx,{camera:{x:0,y:0},actors:[navHeroPicture],timeSeconds:navVisualTime});
  }
  // Display-only nameplate: the Exploration actor renderer still owns the
  // sprite, camera and world coordinates. The label never changes collision.
  if(sculptPlayHeroDisplayName){
    const visualScale=sculptAltitudeVisualState(navVisualLevel??navHeight()).heroScale;
    const name=sculptPlayHeroDisplayName;
    ctx.save();
    ctx.translate(projected.x,projected.y-navigationActorVisual.targetHeight*visualScale-7);
    ctx.scale(1/Math.max(.32,zoom),1/Math.max(.32,zoom));
    ctx.font='bold 13px system-ui,sans-serif';
    ctx.textAlign='center';ctx.textBaseline='bottom';
    // Readable above any biome without a gloomy opaque rectangle. The
    // native actor canvas owns this text; no DOM overlay or second renderer.
    ctx.lineJoin='round';ctx.lineWidth=3.5;
    ctx.strokeStyle='rgba(10,22,33,.9)';
    ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=3;
    ctx.strokeText(name,0,-3,320);
    ctx.shadowBlur=0;
    ctx.fillStyle='#e9fff8';ctx.fillText(name,0,-3,320);
    ctx.restore();
  }
  ctx.restore();
}
// Same canonical canvas/render space for the nickname, kept separate from
// the position-only peer drawing contract and its historical regression guard.
function paintExplorationPeerName(actor){
 if(!actor.displayName)return;
 ctx.save();
 ctx.translate(actor.x,actor.y-actor.mapVisual.targetHeight*actor.visualScale-7);
 ctx.scale(1/Math.max(.32,zoom),1/Math.max(.32,zoom));
 ctx.font='bold 13px system-ui,sans-serif';
 ctx.textAlign='center';ctx.textBaseline='bottom';
 ctx.lineJoin='round';ctx.lineWidth=3.5;
 ctx.strokeStyle='#122b38';ctx.fillStyle='#e9fff8';
 ctx.strokeText(actor.displayName,0,-3,320);
 ctx.fillText(actor.displayName,0,-3,320);
 ctx.restore();
}
// Strictly a visual projection: never update navActor or the authored world.
function drawExplorationPeerActors(maxY=Infinity,minY=-Infinity){
 if(!sculptPlayActive||!sculptPeerProjection)return;
 // Other players: the same real model, the demo figure only if none loads.
 if(!defaultHeroVisual&&(!defaultHeroFailed||!demoActorAsset||
    !demoNavigationActorPreparer.get(demoActorAsset.id)))return;
 const actors=sculptPeerProjection.sampleForArea(sculptWorldAreaId)
  .filter(peer=>peer.y<maxY&&peer.y>=minY)
  .map(peer=>{
   const level=sculptGroundLevelAt(peer.x,peer.y);
   const projected=sculptCameraProject(cameraView(),peer.x,
    peer.y-level*SCULPT_TILE.rise+3);
   const drawOffset=explorationPeerOverlapVisualOffsetV1({
    actorId:peer.actorId,remoteX:peer.x,remoteY:peer.y,
    localX:navActor?.x,localY:navActor?.y
   });
   return {x:projected.x+drawOffset.x,y:projected.y+drawOffset.y,
    facingX:peer.facingX,moving:peer.moving,
    directionX:peer.directionX,directionY:peer.directionY,
    mapVisual:defaultHeroVisual?.visual??explorationPeerVisual,
    visualScale:sculptAltitudeVisualState(level).heroScale,
    displayName:peer.displayName??null};
  });
 if(actors.length){
  (defaultHeroVisual?.renderer??explorationPeerRenderer).draw(ctx,{
   camera:{x:0,y:0},actors,timeSeconds:navVisualTime
  });
  // The SAME native canvas and camera draw the network player's name.
  // No second DOM avatar, NPC actor or collision authority is created.
  actors.forEach(paintExplorationPeerName);
  explorationPeerPaints+=actors.length;
 }
}
function navigationSpawn(){
  // WorldBuilder's Spawn, not a prototype test position, owns the entrance
  // of a region/instance. Still validate it through native Collision World.
  const worldArea=sculptWorldDraft?.areas.find(a=>a.id===sculptWorldAreaId);
  const worldSpawn=worldArea?.spawns.find(s=>s.id===
    (sculptWorldDraft.initialAreaId===sculptWorldAreaId
      ?sculptWorldDraft.initialSpawnId:worldArea.spawns[0]?.id));
  if(worldSpawn&&Number.isFinite(worldSpawn.x)&&Number.isFinite(worldSpawn.y)){
    const candidate={x:worldSpawn.x,y:worldSpawn.y,radius:5,
      locomotion:{modes:['ground']},facingX:1,directionX:0,directionY:1,moving:false};
    const level=sculptNavigationSample(terrain,candidate.x,candidate.y,
      {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
    if(level?.waterDepth===0&&
       !isBlocked(navigationWorld(),candidate,candidate.x,candidate.y,
         undefined,navigationContext()))return candidate;
  }
  // Start in an area known to be dry in the default demo; valid for a
  // user-imported terrain too, because the fallback searches dry cells.
  // For cross/L/T polygons the TEST avatar begins in the central corridor,
  // not at the far end of the southern arm where left/right movement is
  // correctly blocked by the outline and can be mistaken for broken input.
  const polygonal=!!activeInteriorId&&
    sculptInteriors.some(e=>e.area.id===activeInteriorId&&e.area.boundary?.kind==='polygon');
  const preferred=activeInteriorId
    ?(polygonal?[[Math.floor(terrain.width/2),Math.floor(terrain.height/2)],
       [Math.floor(terrain.width/2),terrain.height-3],[3,3],[2,2]]:
       [[Math.floor(terrain.width/2),terrain.height-3],[3,3],[2,2]])
    :[[3,3],[2,2],[terrain.width-3,2],[2,terrain.height-3]];
  for(let y=1;y<terrain.height-1;y++)for(let x=1;x<terrain.width-1;x++)preferred.push([x,y]);
  for(const [x,y] of preferred){
    const candidate={x:(x+.5)*SCULPT_TILE.width,y:(y+.5)*SCULPT_TILE.height,
      radius:5,locomotion:{modes:['ground']},facingX:1,directionX:0,directionY:1,moving:false};
    const level=sculptNavigationSample(terrain,candidate.x,candidate.y,
      {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
    if(level?.waterDepth===0&&!sculptSphereAt(terrain,candidate.x,candidate.y,candidate.radius)&&
      !sculptSphereProjectionBlock(terrain,candidate.x,candidate.y,
        {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height,
          projectionRise:SCULPT_TILE.rise,radius:candidate.radius})&&
      !isBlocked(navigationWorld(),candidate,candidate.x,candidate.y,undefined,navigationContext()))return candidate;
  }
  return null;
}
let npcDialogueOpen=false,npcDialogueLines=[],npcDialogueIndex=0,npcDialogueMerchant=null,npcDialogueTrainer=null;
let npcDialogueAnchor=null;
// Answers offered on the last screen, and the fight an answer has announced.
let npcDialogueChoices=[],npcDialogueBattle=null;

// Every DOM widget follows the currently selected NPC via the EXISTING 2.5D
// camera projection; it never receives a second actor coordinate authority.
function placeNpcScreenUi(actor,element,{panel=false}={}){
 if(!actor||!element||!navigationTesting)return;
 const level=sculptNavigationSample(terrain,actor.x,actor.y,{
  cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height
 })?.level??0;
 const view=cameraView();
 const projected=sculptCameraProject(view,actor.x,
  actor.y-level*SCULPT_TILE.rise);
 const rect=element.getBoundingClientRect();
 // Use the canonical visual definition and prepared sprite footprint, not
 // a second actor coordinate model. Peer greeting keeps its existing layout.
 let avoidActor=null;
 if(actor.npc){
  const visual=createPlacedMapActorView(actor,captureActorProvider?.resolveDefinition)?.mapVisual;
  const prepared=visual&&captureActorPreparer?.get(visual.assetId);
  const height=Math.max(1,(visual?.targetHeight??35)*(actor.visualScale??1)*zoom);
  const width=height*(prepared?.aspectRatio??1);
  const anchorX=visual?.anchorOverride?.x??prepared?.anchor?.x??.5;
  const anchorY=visual?.anchorOverride?.y??prepared?.anchor?.y??1;
  const bob=Math.max(0,visual?.motion?.idleAmplitude??0,visual?.motion?.walkAmplitude??0)*zoom;
  avoidActor={halfWidth:width*Math.max(anchorX,1-anchorX)+6,
   above:height*anchorY+bob+6,below:height*(1-anchorY)+6};
 }
 const at=sculptNpcScreenUiPositionV1({
  projected,pan,zoom,...(sculpt3D.active?{projected:sculpt3D.project(actor.x,actor.y,level),pan:{x:0,y:0},zoom:1}:{}),canvasRect:canvas.getBoundingClientRect(),
  viewportWidth:window.innerWidth,viewportHeight:window.innerHeight,
  boxWidth:Math.max(1,rect.width||(panel?350:130)),
  boxHeight:Math.max(1,rect.height||(panel?180:42)),
  aboveGap:panel?22:50,avoidActor
 });
 element.style.left=at.left+'px';
 element.style.top=at.top+'px';
}
function placeActiveNpcDialog(){
 if(npcDialogueOpen&&npcDialogueAnchor)
  placeNpcScreenUi(npcDialogueAnchor,document.querySelector('.npc-dialogue-panel'),{panel:true});
}

let npcDialogueTrainerNotice='',navTrainerArrivalPending=false,navTrainerReadinessPending=false;
function closeNpcDialogue(){
  npcDialogueOpen=false;
  if($('npc-dialogue-overlay'))$('npc-dialogue-overlay').hidden=true;
  npcDialogueAnchor=null;
  npcDialogueLines=[];npcDialogueIndex=0;npcDialogueMerchant=null;
  npcDialogueTrainer=null;npcDialogueTrainerNotice='';
  npcDialogueChoices=[];npcDialogueBattle=null;renderNpcDialogueChoices();
  if($('npc-dialogue-trade'))$('npc-dialogue-trade').hidden=true;
  const offers=$('npc-quest-offers');if(offers){offers.hidden=true;offers.replaceChildren();}
}
function sculptTrainerChallengeNotice(actor){
  const team=actor.npc.trainerRoster;
  if(!team?.length)return 'Ce dresseur n’a pas encore d’équipe.';
  if(sculptCombatSessionId!==undefined&&!scopedEncounter?.armed)
    return 'Ouvre le monde depuis Aventure pour utiliser l’équipe de cette partie.';
  if(scopedEncounter?.party.active.hp===0)return 'Ton combattant actif est K.O.';
  const areaId=activeInteriorId??sculptWorldAreaId;
  // Solo title holder: the guardian is the player's own hero, always open to a rematch.
  const own=ownArenaChampionForActor(actor);
  if(!own&&scopedEncounter?.party.trainerVictories?.some(entry=>entry.areaId===areaId&&entry.actorId===actor.id))
    return 'Tu as déjà battu ce dresseur.';
  if(!sculptEncounterCatalog)return 'Le bestiaire officiel est indisponible.';
  if((own?own.opponents:team).some(member=>!sculptEncounterCatalog.resolveCreature(member.creatureId)))
    return own?'Une créature de ta défense est absente du bestiaire de cette partie.':
      'Une créature du dresseur est absente du bestiaire de cette partie.';
  return '';
}
function canChallengeSculptTrainer(actor){
  return actor.npc?.kind==='trainer'&&!sculptTrainerChallengeNotice(actor);
}
function canChallengeSculptWild(actor){
  return actor?.npc?.kind==='wild'&&!!actor.npc.wildCreature&&
    // The verified Adventure party uses null for full HP (new game/heal).
    // Only explicit zero is KO, just as for trainers and terrain encounters.
    (sculptCombatSessionId===undefined||scopedEncounter?.armed&&scopedEncounter.party.active.hp!==0)&&
    npcWanderRuntime.wildReady(actor.id)&&
    !!sculptEncounterCatalog?.resolveCreature(actor.npc.wildCreature.creatureId);
}
function canManuallyChallengeSculptWild(actor){
  return actor?.npc?.wildBehavior?.mode!=='aggressive'&&canChallengeSculptWild(actor);
}
function startSculptPlacedEncounter(snapshot){
  if(!sculptEncounterController?.restore(snapshot.encounterId))return false;
  presentSculptEncounter(snapshot);
  launchSculptEncounter();
  return true;
}
function startSculptWildBattle(actor){
  if(!navigationTesting||sculptPendingEncounter||sculptPortalLoading||!navActor||!canChallengeSculptWild(actor))return false;
  const area=navigationEncounterArea();
  const opponent=actor.npc.wildCreature;
  const creature=sculptEncounterCatalog.resolveCreature(opponent.creatureId);
  const terrain=resolveTerrainFamilyAtPoint(area.surface,navActor.x,navActor.y);
  const snapshot=createCaptureEncounterSnapshot({
    ...newSculptEncounterIds(),source:'npc-wild',wildActorId:actor.id,opponents:[opponent],
    playerPartyRef:scopedEncounter?.party.partyRef??sculptPreviewPartyRef,areaId:area.id,
    terrainFamilyId:terrain.terrainFamilyId??area.surface.baseTerrainFamilyId,
    elementId:creature.elements[0]??'neutral',rulesetId:'capture.standard.1v1',
    combatArenaIds:sculptBattleArenaIds(area)
  });
  if(!startSculptPlacedEncounter(snapshot))return false;
  npcWanderRuntime.markWildEncounter(actor.id);
  return true;
}
function startNearbyWildContact(){
  if(sculptPendingEncounter||sculptPortalLoading||!navActor)return false;
  const actor=npcWanderRuntime.nearestWildContact({actors:npcActorsWithDefinitions().filter(a=>!questNpcCatchable(a)),player:navActor,
    world:navigationWorld(),collisionContext:navigationContext(),canEngage:canChallengeSculptWild});
  return !!actor&&startSculptWildBattle(actor);
}
function startSculptTrainerBattle(actor){
  if(sculptPendingEncounter||sculptPortalLoading||!navActor||!canChallengeSculptTrainer(actor))return false;
  const area=navigationEncounterArea();
  // Own solo title: fight the defense team saved in Capture, without the NPC reward.
  const own=ownArenaChampionForActor(actor);
  const opponents=own?own.opponents:actor.npc.trainerRoster;
  const creature=sculptEncounterCatalog.resolveCreature(opponents[0].creatureId);
  const terrain=resolveTerrainFamilyAtPoint(area.surface,navActor.x,navActor.y);
  const snapshot=createCaptureEncounterSnapshot({
    ...newSculptEncounterIds(),source:'npc-trainer',trainerActorId:actor.id,opponents,
    ...(own?{arenaChampionChallenge:true}:{}),
    ...(!own&&actor.npc.trainerReward?{trainerReward:actor.npc.trainerReward}:{}),
    ...(!own&&actor.npc.allowFlee===false?{fleeAllowed:false}:{}),
    playerPartyRef:scopedEncounter?.party.partyRef??sculptPreviewPartyRef,areaId:area.id,
    terrainFamilyId:terrain.terrainFamilyId??area.surface.baseTerrainFamilyId,
    elementId:creature.elements[0]??'neutral',rulesetId:'capture.standard.1v1',
    combatArenaIds:sculptBattleArenaIds(area)
  });
  return startSculptPlacedEncounter(snapshot);
}
function startNearbyAggressiveTrainer(previous){
  if(sculptPortalLoading||sculptPendingEncounter)return false;
  // First movement and an actual readiness change can both reveal an eligible
  // trainer already within range. Ordinary walking still requires entry.
  const origin=navTrainerArrivalPending||navTrainerReadinessPending?null:previous;
  navTrainerArrivalPending=false;
  navTrainerReadinessPending=false;
  const trainer=nearestAggressiveTrainerV1(gameplayPlacedActors().filter(a=>!a.escort),origin,navActor,canChallengeSculptTrainer);
  return trainer!==null&&startSculptTrainerBattle(trainer);
}
function questNpcOffers(actor){
 return sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId&&actor?
  questProgressionClient.actorOffers(sculptWorldAreaId,actor.id):[];
}
function questNpcDialogue(actor){
 return sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId&&actor?
  questProgressionClient.actorDialogue(sculptWorldAreaId,actor.id):null;
}
function questNpcNeedsTalk(actor){
 return !!(sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId&&actor&&
  questProgressionClient.needsTalk(sculptWorldAreaId,actor.id));
}
function questNpcCatchable(actor){
 return !!(sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId&&actor&&!actor.escort&&
  (questProgressionClient.canCatch(sculptWorldAreaId,actor.id)||questNpcEscortable(actor)));
}
function questNpcEscortable(actor){
 return !!(sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId&&actor&&!actor.escort&&
  questProgressionClient.canFollow(sculptWorldAreaId,actor.id));
}
function nearbyCatchableNpc(){
 if(!sculptPlayActive||!navigationTesting||!navActor||npcDialogueOpen||sculptPendingEncounter||sculptPortalLoading||!objectInteractionStateReady)return null;
 let best=null,distance=QUEST_CATCH_RANGE_V1;
 for(const actor of gameplayPlacedActors()){
  const d=Math.hypot(actor.x-navActor.x,actor.y-navActor.y);
  if(d<=distance&&questNpcCatchable(actor)){best=actor;distance=d;}
 }
 return best;
}
function nearbyNpcForDialogue(){
  return navigationTesting&&!sculptPendingEncounter&&navActor
    ?nearestDialogNpcV1(gameplayPlacedActors().filter(a=>!a.escort&&!questNpcCatchable(a)),navActor,undefined,canChallengeSculptTrainer,canManuallyChallengeSculptWild,
      actor=>questNpcOffers(actor).length>0||questNpcNeedsTalk(actor)||questNpcDialogue(actor)!==null):null;
}
function renderNpcQuestOffers(){
 const host=$('npc-quest-offers');if(!host)return;
 host.replaceChildren();
 const actor=npcDialogueAnchor;
 // A quest given through an answer is not offered a second time as a card.
 const byAnswer=new Set(),walk=list=>{for(const c of list??[]){if(c.action?.kind==='quest')byAnswer.add(c.action.questId);walk(c.choices);}};
 walk(actor?.npc?.choices);
 const offers=npcDialogueOpen?questNpcOffers(actor).filter(o=>o.action!=='accept'||!byAnswer.has(o.questId)):[];
 host.hidden=!offers.length;
 for(const offer of offers){
  const card=document.createElement('article');
  const title=document.createElement('strong');title.textContent=offer.title;card.append(title);
  const note=document.createElement('small');
  note.textContent=offer.action==='accept'?offer.objective:offer.action==='turnIn'?
   (offer.canTurnIn?'Objectif atteint.':'Il manque des objets à remettre.'):
   offer.objective.text+(offer.objective.total>1?' · '+offer.objective.current+'/'+offer.objective.total:'');
  card.append(note);
  if(offer.rewards?.length){
   const reward=document.createElement('small');
   reward.textContent='🎁 Récompense : '+offer.rewards.join(', ');card.append(reward);
  }
  if(offer.action!=='remind'){
   const button=document.createElement('button');button.type='button';
   button.textContent=offer.action==='accept'?'Accepter la quête':'Valider la quête';
   button.disabled=!!pendingQuestCommand||!!pendingObjectInteraction||!objectInteractionStateReady||
    (offer.action==='turnIn'&&!offer.canTurnIn);
   button.addEventListener('click',()=>{
    const nearby=nearbyNpcForDialogue();
    if(!npcDialogueOpen||npcDialogueAnchor?.id!==actor.id||nearby?.id!==actor.id)return;
    const current=questNpcOffers(actor).find(q=>q.questId===offer.questId&&q.action===offer.action);
    if(!current||(current.action==='turnIn'&&!current.canTurnIn))return;
    requestQuestCommand({kind:offer.action,questId:offer.questId,actorId:actor.id});
   });
   card.append(button);
  }
  host.append(card);
 }
}
// ---- Dialogue answers ------------------------------------------------------
function dialogueQuestsLive(){return !!(sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId);}
function dialogueGiftStatus(actor,action){
  return questProgressionClient.questStatus(dialogueGiftQuestIdV1(sculptWorldAreaId,actor.id,action.giftId));
}
// An answer whose effect is already spent is not proposed again.
function dialogueChoiceAvailable(actor,choice){
  const action=choice.action;
  if(!dialogueQuestsLive())return true;
  if(action?.kind==='quest')return questProgressionClient.questStatus(action.questId)==='available';
  if(action?.kind==='gift'){
    const status=dialogueGiftStatus(actor,action);
    return status==='available'||status==='active';
  }
  return true;
}
function renderNpcDialogueChoices(){
  const host=$('npc-dialogue-choices');if(!host)return;
  host.replaceChildren();
  const actor=npcDialogueAnchor;
  const last=npcDialogueIndex>=npcDialogueLines.length-1;
  const shown=npcDialogueOpen&&actor&&last&&!npcDialogueBattle?
    npcDialogueChoices.filter(choice=>dialogueChoiceAvailable(actor,choice)):[];
  host.hidden=!shown.length;
  for(const choice of shown){
    const button=document.createElement('button');button.type='button';button.textContent=choice.label;
    button.disabled=!!choice.action&&['quest','gift'].includes(choice.action.kind)&&!!pendingQuestCommand;
    button.addEventListener('click',()=>pickNpcDialogueChoice(actor,choice));
    host.append(button);
  }
}
function pickNpcDialogueChoice(actor,choice){
  if(!npcDialogueOpen||npcDialogueAnchor?.id!==actor.id||nearbyNpcForDialogue()?.id!==actor.id)return;
  const action=choice.action;
  let preview='';
  if(action?.kind==='quest'||action?.kind==='gift'){
    if(!dialogueQuestsLive())
      preview=action.kind==='quest'?'(Essai : la quête se lance seulement dans une partie.)':
        '(Essai : le cadeau est remis seulement dans une partie.)';
    else if(action.kind==='quest'){
      if(!requestQuestCommand({kind:'accept',questId:action.questId,actorId:actor.id}))preview='Réessaie dans un instant.';
    }else{
      // Accept then talk to the giver: the Adventure owner grants it once.
      const questId=dialogueGiftQuestIdV1(sculptWorldAreaId,actor.id,action.giftId);
      const talk={kind:'talk',actorId:actor.id};
      const sent=dialogueGiftStatus(actor,action)==='active'?requestQuestCommand(talk):
        requestQuestCommand({kind:'accept',questId,actorId:actor.id},'',talk);
      if(!sent)preview='Réessaie dans un instant.';
    }
    if(preview==='Réessaie dans un instant.'){showSculptObjectInteractionNotice(preview);return;}
  }
  const lines=(choice.reply??'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
  if(preview)lines.push(preview);
  let battle=null;
  if(action?.kind==='duel'){
    const refusal=actor.npc.kind==='trainer'?sculptTrainerChallengeNotice(actor):'Ce personnage n’a pas d’équipe.';
    if(refusal)lines.push(refusal);
    else battle=()=>startSculptTrainerBattle(actor);
  }else if(action?.kind==='battle'){
    const refusal=dialogueBattleRefusal(action);
    if(refusal)lines.push(refusal);
    else battle=()=>startDialogueCreatureBattle(action);
  }
  npcDialogueTrainer=null;npcDialogueMerchant=null;npcDialogueTrainerNotice='';
  npcDialogueChoices=choice.choices??[];
  if(!lines.length&&!npcDialogueChoices.length){
    closeNpcDialogue();
    if(battle)battle();
    updateNpcInteraction();return;
  }
  npcDialogueBattle=battle;
  npcDialogueLines=lines.length?lines:[npcDialogueLines.at(-1)??''];
  npcDialogueIndex=0;
  renderNpcDialogueStep();
}
function dialogueBattleRefusal(action){
  if(!sculptEncounterController||!sculptEncounterCatalog)return 'Le bestiaire officiel est indisponible.';
  if(!sculptEncounterCatalog.resolveCreature(action.creatureId))return 'Cette créature est absente du bestiaire de cette partie.';
  if(sculptPlayRequested&&!scopedEncounter?.armed)return 'Ouvre le monde depuis Aventure pour combattre.';
  if(scopedEncounter?.party.active.hp===0)return 'Ton combattant actif est K.O.';
  return '';
}
function startDialogueCreatureBattle(action){
  if(!navigationTesting||sculptPendingEncounter||sculptPortalLoading||!navActor||dialogueBattleRefusal(action))return false;
  const area=navigationEncounterArea();
  const creature=sculptEncounterCatalog.resolveCreature(action.creatureId);
  const terrainHere=resolveTerrainFamilyAtPoint(area.surface,navActor.x,navActor.y);
  return startSculptPlacedEncounter(createCaptureEncounterSnapshot({
    ...newSculptEncounterIds(),source:'terrain-random',
    opponentCreatureId:action.creatureId,opponentLevel:action.level,
    playerPartyRef:scopedEncounter?.party.partyRef??sculptPreviewPartyRef,areaId:area.id,
    terrainFamilyId:terrainHere.terrainFamilyId??area.surface.baseTerrainFamilyId,
    elementId:creature.elements[0]??'neutral',rulesetId:'capture.standard.1v1',
    combatArenaIds:sculptBattleArenaIds(area)
  }));
}
// Scoped player greeting. Official Navigation is the ONLY position authority.
// This is a cosmetic interaction, not a duel, reward or world-state mutation.
function nearestExplorationPeerForGreeting(){
 if(!sculptPlayActive||!sculptPeerProjection||!navActor)return null;
 return sculptPeerProjection.forArea(sculptWorldAreaId)
  .filter(peer=>Math.hypot(peer.x-navActor.x,peer.y-navActor.y)<=70)
  .sort((a,b)=>Math.hypot(a.x-navActor.x,a.y-navActor.y)-
    Math.hypot(b.x-navActor.x,b.y-navActor.y))[0]??null;
}
function updatePeerInteraction(){
 const button=$('peer-greet');
 if(!button)return;
 const peer=nearestExplorationPeerForGreeting();
 button.hidden=!peer||npcDialogueOpen;
 if(!button.hidden){
  button.textContent='👋 Saluer '+(peer.displayName??'le joueur');
  button.setAttribute('aria-label','Saluer le joueur '+(peer.displayName??'proche'));
  placeNpcScreenUi(peer,button);
 }
}
// Only this official Exploration frame can paint in-game greeting feedback.
// No persistent notification, second chat history or shared save mutation.
let peerGreetingNoticeTimer=null;
function onCapturePeerGreetingReceived(event){
 if(!sculptPlayActive||event?.detail?.sessionId!==playOptions?.sessionId)return;
 const notice=$('peer-greet-notice');
 if(!notice)return;
 notice.textContent='👋 Un joueur te salue !';
 notice.hidden=false;
 if(peerGreetingNoticeTimer!==null)clearTimeout(peerGreetingNoticeTimer);
 peerGreetingNoticeTimer=setTimeout(()=>{
  notice.hidden=true;peerGreetingNoticeTimer=null;
 },2400);
}
window.addEventListener('gensrpg.exploration.play.peer-greeting-received.v1',
 onCapturePeerGreetingReceived);
window.addEventListener('pagehide',()=>{
 window.removeEventListener('gensrpg.exploration.play.peer-greeting-received.v1',
  onCapturePeerGreetingReceived);
 if(peerGreetingNoticeTimer!==null)clearTimeout(peerGreetingNoticeTimer);
},{once:true});

$('peer-greet')?.addEventListener('click',()=>{
 const peer=nearestExplorationPeerForGreeting();
 if(!peer||!playOptions?.sessionId||window.parent===window)return;
 // The parent Capture network owner will independently verify the room,
 // membership and target against its authenticated room transport.
 window.parent.postMessage({
  schema:'gensrpg.exploration.play.peer-greet.v1',
  sessionId:playOptions.sessionId,targetActorId:peer.actorId
 },window.location.origin);
});

// The only saved identity is the native building declaration. Cache the
// projection by immutable world/provider/area/portal to avoid scans each frame.
let championIdentityCache=null;
function currentChampionIdentity(portal=null){
 const areaId=activeInteriorId??sculptWorldAreaId;
 const key=[sculptWorldDraft,captureActorProvider,areaId];
 if(!championIdentityCache||key.some((value,i)=>value!==championIdentityCache.key[i]))
  championIdentityCache={key,views:new Map()};
 if(!championIdentityCache.views.has(portal))
  championIdentityCache.views.set(portal,championArenaIdentityV1(sculptWorldDraft,{
   areaId,portal,resolveDefinition:id=>captureActorProvider?.resolveDefinition(id),
   resolveAsset:id=>captureActorProvider?.resolveAsset(id)
  }));
 const authored=championIdentityCache.views.get(portal);
 // Solo: Capture lists the arenas this game holds. The guardian then shows
 // the player's own hero; the authored NPC and world stay unchanged.
 const titles=sculptPlayActive?scopedEncounter?.party.arenaChampions:null;
 const ownTitle=authored&&titles?.find(title=>title.areaId===authored.buildingAreaId&&
   title.buildingId===authored.buildingId);
 return ownTitle?{...authored,name:sculptPlayHeroDisplayName||'Toi',ownTitle}:authored;
}
function ownArenaChampionForActor(actor){
 if(!actor)return null;
 const identity=currentChampionIdentity();
 return identity?.ownTitle&&identity.guardianId===actor.id?identity.ownTitle:null;
}
// Portrait of the player's own hero, drawn once by the native actor renderer.
let ownChampionPortrait=null;
function ownChampionPortraitUrl(){
 const assetId=navigationActorVisual.assetId;
 if(ownChampionPortrait?.assetId===assetId&&ownChampionPortrait.visual===navigationActorVisual)return ownChampionPortrait.url;
 if(!navigationActorPreparer.get(assetId))return null;
 let url=null;
 try{
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
  const height=navigationActorVisual.targetHeight||48;
  navigationActorRenderer.draw(canvas.getContext('2d'),{camera:{x:0,y:0},
   actors:[{x:48,y:90,facingX:1,directionX:0,directionY:1,moving:false,
    mapVisual:navigationActorVisual,visualScale:Math.max(.25,Math.min(2,78/height))}],timeSeconds:0});
  url=canvas.toDataURL('image/png');
 }catch(error){console.warn('Portrait du champion indisponible',error);}
 ownChampionPortrait={assetId,visual:navigationActorVisual,url};
 return url;
}
function isCurrentChampion(actor){
 return !!actor&&currentChampionIdentity()?.guardianId===actor.id;
}
function updateChampionArenaIdentity(){
 const card=$('champion-arena-identity');if(!card)return;
 const portal=navigationTesting?sculptWorldPortalAtHero():null;
 const view=navigationTesting&&!sculptPendingEncounter&&!sculptEncounterHost?.active&&!npcDialogueOpen
  ?currentChampionIdentity()??(portal?currentChampionIdentity(portal):null):null;
 card.hidden=!view;
 if(!view)return;
 const title=$('champion-arena-identity-title'),name=$('champion-arena-identity-name'),portrait=$('champion-arena-identity-portrait');
 if(title.textContent!==view.title)title.textContent=view.title;
 const label=(view.ownTitle?'Champion (toi) : ':'Champion : ')+view.name;if(name.textContent!==label)name.textContent=label;
 const portraitUrl=view.ownTitle?ownChampionPortraitUrl():view.portraitUrl;
 if(portraitUrl){
  if(portrait.getAttribute('src')!==portraitUrl){portrait.hidden=false;portrait.src=portraitUrl;}
 }else{portrait.hidden=true;portrait.removeAttribute('src');}
}
function updateNpcInteraction(){
  updateChampionArenaIdentity();
  // Legacy V80 does not expose the new dialogue overlay.
  if(!$('npc-talk'))return;
  const npc=nearbyNpcForDialogue();
  $('npc-talk').hidden=!npc||npcDialogueOpen;
  if(npc){
    const challenge=(canChallengeSculptTrainer(npc)&&!npc.npc.dialogue)||canManuallyChallengeSculptWild(npc);
    const champion=isCurrentChampion(npc);
    const championName=champion?(ownArenaChampionForActor(npc)?currentChampionIdentity().name:npc.npc.name):null;
    $('npc-talk').textContent=champion?'⚔ Défier '+(championName||'le champion'):(challenge?'⚔ ':npc.npc.kind==='merchant'?'🛒 ':'💬 ')+
      (npc.npc.name||(challenge?'Défier':'Parler'));
    $('npc-talk').setAttribute('aria-label',champion?'Défier le champion '+(championName||'') : challenge?'Défier '+(npc.npc.name||'la créature'):'Parler au PNJ proche');
    placeNpcScreenUi(npc,$('npc-talk'));
  }
}
// Editor Tester has no AdventureSession. Capture renders and owns its
// temporary transaction state; Exploration only hosts the scoped iframe.
let editorMerchantTestNonce=null;
function openEditorMerchantTest(actor){
  const dialog=$('npc-merchant-test-dialog'),frame=$('npc-merchant-test-frame');
  let owner=null;
  try{owner=window.parent!==window?window.parent.GensCaptureV2?.status?.().view:null;}catch{}
  if(!navigationTesting||sculptPlayRequested||!dialog||!frame||
     !['builder','world'].includes(owner)){
    status('Pour tester le commerce, ouvre le World Builder depuis Monster Capture.');
    return;
  }
  if(dialog.open)return;
  const url=new URL('../../assets/gensrpg/capture-v2/adventure.html',window.location.href);
  if(url.origin!==window.location.origin)return;
  const universe=new URLSearchParams(window.location.search).get('universe');
  if(universe)url.searchParams.set('universe',universe);
  editorMerchantTestNonce=crypto.randomUUID();
  url.searchParams.set('merchantTest',actor.npc.merchantId);
  url.searchParams.set('merchantTestNonce',editorMerchantTestNonce);
  frame.src=url.href;
  npcDialogueOpen=true;dialog.showModal();updateNpcInteraction();
}
$('npc-merchant-test-close')?.addEventListener('click',()=>$('npc-merchant-test-dialog').close());
$('npc-merchant-test-dialog')?.addEventListener('close',()=>{
  editorMerchantTestNonce=null;
  $('npc-merchant-test-frame').removeAttribute('src');
  npcDialogueOpen=false;updateNpcInteraction();
});
window.addEventListener('message',event=>{
  const frame=$('npc-merchant-test-frame'),dialog=$('npc-merchant-test-dialog');
  if(!dialog?.open||event.origin!==window.location.origin||
     event.source!==frame?.contentWindow||!editorMerchantTestNonce||
     event.data?.schema!=='gensrpg.capture.v2.npc.merchant.test.closed.v1'||
     event.data.nonce!==editorMerchantTestNonce)return;
  dialog.close();
});
function requestNpcMerchantShop(actor){
  if(!actor?.npc?.merchantId)return;
  if(!adventureSessionId){
    openEditorMerchantTest(actor);
    return;
  }
  if(window.parent===window){
    status('Ouvre cette partie depuis Monster Capture.');
    return;
  }
  window.parent.postMessage({
    schema:'gensrpg.exploration.npc.merchant.open.v1',
    sessionId:adventureSessionId,merchantId:actor.npc.merchantId,
    actorId:actor.id
  },window.location.origin);
}
$('npc-talk')?.addEventListener('click',()=>{
  const npc=nearbyNpcForDialogue();if(!npc)return;
  if(canManuallyChallengeSculptWild(npc)){startSculptWildBattle(npc);return;}
  const canShop=npc.npc.kind==='merchant'&&!!npc.npc.merchantId;
  const trainer=npc.npc.kind==='trainer';
  npcDialogueTrainerNotice=trainer?sculptTrainerChallengeNotice(npc):'';
  const canChallenge=trainer&&!npcDialogueTrainerNotice;
  const questLine=questNpcDialogue(npc);
  const hasQuest=questNpcOffers(npc).length>0||questNpcNeedsTalk(npc)||questLine!==null;
  const choices=npc.npc.choices??[];
  if(canShop&&!npc.npc.dialogue.trim()&&!hasQuest&&!choices.length){
    requestNpcMerchantShop(npc);return;
  }
  npcDialogueLines=questLine!==null?[questLine]:npc.npc.dialogue.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
  // Missing links are a visible local interaction error, never a fallback shop.
  if(npc.npc.kind==='merchant'&&!canShop)
    npcDialogueLines.unshift('Aucune boutique associée à ce marchand : ouvre sa fiche PNJ, configure ses articles et enregistre. Aucune association séparée nécessaire.');
  // Do not silently drop the click when this NPC used to offer a duel but
  // its roster/session/victory conditions now prevent combat.
  if(trainer&&!canChallenge&&!npcDialogueLines.length)
    npcDialogueLines.push('Combat indisponible pour ce dresseur.');
  if(!npcDialogueLines.length&&!canChallenge&&!hasQuest&&!choices.length)return;
  if(!npcDialogueLines.length&&(hasQuest||choices.length))npcDialogueLines.push('Bonjour !');
  npcDialogueMerchant=canShop?npc:null;
  npcDialogueTrainer=canChallenge?npc:null;
  // An authored duel answer replaces the automatic duel button.
  const answersDuel=list=>list.some(c=>c.action?.kind==='duel'||answersDuel(c.choices??[]));
  if(answersDuel(choices))npcDialogueTrainer=null;
  npcDialogueChoices=choices;npcDialogueBattle=null;
  npcDialogueIndex=0;npcDialogueOpen=true;npcDialogueAnchor=npc;
  $('npc-dialogue-speaker').textContent=isCurrentChampion(npc)?'Champion — '+(npc.npc.name||''):(npc.npc.name||'Personnage');
  renderNpcDialogueStep();
  $('npc-dialogue-overlay').hidden=false;
  placeActiveNpcDialog();updateNpcInteraction();
  if(questNpcNeedsTalk(npc))requestQuestCommand({kind:'talk',actorId:npc.id});
});
$('npc-dialogue-trade')?.addEventListener('click',()=>{
  const actor=npcDialogueMerchant;
  if(!actor||!npcDialogueOpen)return;
  closeNpcDialogue();requestNpcMerchantShop(actor);updateNpcInteraction();
});
function renderNpcDialogueStep(){
  const line=npcDialogueLines[npcDialogueIndex]??'';
  const hasNextLine=npcDialogueIndex<npcDialogueLines.length-1;
  const offersDuel=!hasNextLine&&npcDialogueTrainer!==null;
  const champion=isCurrentChampion(npcDialogueAnchor);
  $('npc-dialogue-text').textContent=line;
  $('npc-dialogue-text').hidden=!line;
  const notice=$('npc-dialogue-duel-offer');
  if(notice){
    notice.textContent=offersDuel?(champion?'Le champion t’attend. Relève le défi de cette arène.':'Ce dresseur te propose un duel.'):npcDialogueTrainerNotice;
    notice.hidden=hasNextLine||!notice.textContent;
  }
  const offersTrade=!hasNextLine&&npcDialogueMerchant!==null;
  // The last line leads to the existing merchant request, not a dead end.
  // Keep the shortcut during multi-line dialogue, never duplicate it at the end.
  $('npc-dialogue-trade').hidden=!npcDialogueMerchant||offersTrade;
  $('npc-dialogue-next').textContent=hasNextLine?'Suivant':offersDuel?(champion?'Défier le champion':'Accepter le duel'):offersTrade?'🛒 Commercer':'Terminer';
  $('npc-dialogue-close').textContent=offersDuel?'Refuser':'Fermer';
  renderNpcDialogueChoices();
  const answering=!$('npc-dialogue-choices')?.hidden&&!hasNextLine&&!offersDuel&&!offersTrade;
  $('npc-dialogue-next').hidden=answering;
  if(!hasNextLine&&npcDialogueBattle)$('npc-dialogue-next').textContent='⚔ Combattre';
  renderNpcQuestOffers();
  if(npcDialogueOpen&&!$('npc-dialogue-overlay').hidden)
    requestAnimationFrame(placeActiveNpcDialog);
}
$('npc-dialogue-next')?.addEventListener('click',()=>{
  if(!npcDialogueOpen)return;
  npcDialogueIndex+=1;
  if(npcDialogueIndex>=npcDialogueLines.length){
    const battle=npcDialogueBattle;
    const trainer=npcDialogueTrainer,merchant=npcDialogueMerchant;
    closeNpcDialogue();
    if(trainer)startSculptTrainerBattle(trainer);
    else if(merchant)requestNpcMerchantShop(merchant);
    else if(battle)battle();
    updateNpcInteraction();
    return;
  }
  renderNpcDialogueStep();
});
$('npc-dialogue-close')?.addEventListener('click',()=>{
  closeNpcDialogue();updateNpcInteraction();
});
window.addEventListener('resize',()=>{
 if(npcDialogueOpen)placeActiveNpcDialog();
 else if(navigationTesting)updateNpcInteraction();
});
// Derived interactive subset only; normal walking does not scan thousands of
// inactive scenery placements. Tester consumption never enters a save.
let interactionSource=null,interactivePlacements=[],interactionNoticeTimer=null;
const testerObjectInteractions=new Set(),savedObjectInteractions=new Set();
const testerQuestLocks=createTesterQuestLocksV1();
let pendingObjectInteraction=null,objectInteractionStateReady=false;
let questProgressionClient=null,questWorldFingerprint=null,questRespawnTimer=null,pendingQuestCommand=null,questCommandTimer=null,pendingQuestArrival=null;
const questJournalHud=mountSculptQuestJournalV1({get:$});
const playCompass=mountSculptPlayCompassV1({get:$});
function updatePlayCompass(){
 if(!playCompass)return;
 if(!sculptPlayActive||!navigationTesting||!navActor||!sculptWorldDraft||activeInteriorId){playCompass.hide();return;}
 playCompass.update({world:sculptWorldDraft,areaId:sculptWorldAreaId,actor:navActor,
  terrain,surface,objects:placedObjects,tile:SCULPT_TILE,
  portalPoints:()=>worldOutboundPortals().filter(p=>p.enabled===true)
   .map(p=>resolvePortalTriggerPoint(sculptWorldDraft.areas,p)).filter(Boolean),
  journal:questProgressionClient?.ready()?questProgressionClient.journal():null,
  stepPlaces:id=>questProgressionClient.stepPlaces(id)});
}
const playerTutorial=mountPlayerTutorialV1({get:$,storage:window.localStorage});
function updatePlayerTutorial(){
 playerTutorial?.update(()=>({world:sculptWorldDraft,x:navActor.x,y:navActor.y,
  talkAvailable:$('npc-talk')?.hidden===false,dialogueOpen:npcDialogueOpen,
  encounterPending:!!sculptPendingEncounter,combatActive:sculptEncounterHost?.active===true,
  hasBag:Boolean(playOptions)&&window.parent!==window}));
}
// Author side: the hints belong to the world, the on/off switch to this device.
function syncTutorialControls(){
 const group=$('world-tutorial-settings');if(!group)return;
 group.hidden=!sculptWorldDraft||sculptPlayRequested;
 $('world-tutorial-device').checked=playerTutorial?.prefs.enabled()===true;
 $('world-tutorial-offered').checked=sculptWorldDraft?.tutorial?.disabled!==true;
 for(const step of TUTORIAL_STEPS_V1){
  const field=$('world-tutorial-'+step);
  field.placeholder=TUTORIAL_DEFAULT_TEXTS_V1[step];
  field.value=sculptWorldDraft?.tutorial?.texts?.[step]??'';
 }
}
$('world-tutorial-device')?.addEventListener('change',()=>{
 playerTutorial?.prefs.setEnabled($('world-tutorial-device').checked);
});
for(const id of ['offered',...TUTORIAL_STEPS_V1])$('world-tutorial-'+id)?.addEventListener('change',()=>{
 if(sculptPlayRequested||!sculptWorldDraft)return;
 sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,tutorial:normalizeWorldTutorialV1({
  disabled:!$('world-tutorial-offered').checked,
  texts:Object.fromEntries(TUTORIAL_STEPS_V1.map(step=>[step,$('world-tutorial-'+step).value]))})});
});
// Author side: the two landmarks belong to the world document.
function syncExplorationHudControls(){
 const group=$('world-hud-settings');if(!group)return;
 group.hidden=!sculptWorldDraft||sculptPlayRequested;
 for(const part of ['minimap','proximity'])$('world-hud-'+part).checked=explorationHudShowsV1(sculptWorldDraft,part);
}
for(const part of ['minimap','proximity'])$('world-hud-'+part)?.addEventListener('change',()=>{
 if(sculptPlayRequested||!sculptWorldDraft)return;
 sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,explorationHud:normalizeExplorationHudV1({
  minimap:$('world-hud-minimap').checked,proximity:$('world-hud-proximity').checked})});
});
function syncExplorationRenderControls(){
 const group=$('world-render-settings');if(!group)return;
 group.hidden=!sculptWorldDraft||sculptPlayRequested;
 $('world-render-engine').value=sculptWorldDraft?.explorationRender?.engine??'2.5d';
 $('world-render-vegetation').value=sculptWorldDraft?.explorationRender?.vegetation??'images';
 $('world-render-outskirts').value=sculptWorldDraft?.explorationRender?.outskirts??'normal';
}
for(const id of ['engine','vegetation','outskirts'])$('world-render-'+id)?.addEventListener('change',()=>{
 if(sculptPlayRequested||!sculptWorldDraft)return;
 sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,explorationRender:normalizeExplorationRenderV1({
  engine:$('world-render-engine').value,vegetation:$('world-render-vegetation').value,outskirts:$('world-render-outskirts').value})});
 sculpt3D.forgetPreference();
});
function applyConfirmedQuestProjection(){
 if(!sculptPlayRequested||!questProgressionClient?.ready()||!sculptMountedWorldScene)return;
 const view=questProgressionClient.projectArea(sculptWorldAreaId);
 const objectIds=new Set(view.objects.map(p=>p.id)),actorIds=new Set(view.actors.map(p=>p.id));
 // Canonical scene and WorldDocument untouched; active lists already feed renderer and collision.
 const objects=sculptMountedWorldScene.objects.filter(o=>objectIds.has(o.id));
 const actors=sculptMountedWorldScene.actors.filter(a=>actorIds.has(a.id));
 if(objects.length!==placedObjects.length||objects.some((o,i)=>o!==placedObjects[i])){
  placedObjects=Object.freeze(objects);updateObjectCount();
 }
 if(actors.length!==placedActors.length||actors.some((a,i)=>a!==placedActors[i])){
  placedActors=Object.freeze(actors);scheduleDraw();
 }
 if(pendingQuestArrival&&questProgressionClient.hasEvent(pendingQuestArrival))pendingQuestArrival=null;
 interactionSource=null;
 questJournalHud?.render(questProgressionClient.journal());
 playCompass?.refresh();scheduleDraw();
 showQuestCompletions(questProgressionClient.takeCompletions());
 const questLine=npcDialogueOpen?questNpcDialogue(npcDialogueAnchor):null;
 if(questLine!==null&&(npcDialogueLines.length!==1||npcDialogueLines[0]!==questLine)){
  npcDialogueLines=[questLine];npcDialogueIndex=0;renderNpcDialogueStep();
 }else renderNpcQuestOffers();
}
// Stays on screen until the player closes it: a reward must not be missed.
function showQuestCompletions(done){
 const panel=$('quest-reward-panel');if(!panel||!done.length)return;
 const list=$('quest-reward-list');
 if(panel.hidden)list.replaceChildren();
 const onlyGifts=done.every(q=>q.gift);
 panel.querySelector('h2').textContent=onlyGifts?'🎁 Cadeau !':'🎉 Quête terminée !';
 panel.setAttribute('aria-label',onlyGifts?'Cadeau reçu':'Quête terminée');
 for(const quest of done){
  const card=document.createElement('article');
  const title=document.createElement('strong');title.textContent=quest.gift?'🎁 Cadeau reçu':quest.title;card.append(title);
  for(const text of quest.rewards.length?quest.rewards:['Aucune récompense.']){
   const line=document.createElement('p');line.textContent=text;card.append(line);
  }
  list.append(card);
 }
 panel.hidden=false;
}
$('quest-reward-close')?.addEventListener('click',()=>{$('quest-reward-panel').hidden=true;});
function scheduleQuestRespawnRefresh(){
 clearTimeout(questRespawnTimer);questRespawnTimer=null;
 const delay=questProgressionClient?.nextPickupRefreshMs(sculptWorldAreaId);
 if(delay!=null&&sculptPlayActive)questRespawnTimer=setTimeout(()=>{
  questRespawnTimer=null;requestObjectInteractionState();
 },Math.min(Math.max(100,delay),2147483647));
}
window.addEventListener('pagehide',()=>{clearTimeout(questRespawnTimer);clearTimeout(questCommandTimer);},{once:true});
function requestQuestCommand(command,successMessage=null,followUp=null){
 if(!sculptPlayActive||!questProgressionClient?.ready()||!objectInteractionStateReady||
  pendingQuestCommand||pendingObjectInteraction||!playOptions?.sessionId||window.parent===window)return false;
 if(!persistPlayNavigationCheckpoint()){showSculptObjectInteractionNotice('Position non enregistrée : action annulée.');return false;}
 const requestId=crypto.randomUUID();
 pendingQuestCommand={requestId,command,successMessage,followUp};
 window.parent.postMessage({schema:'gensrpg.exploration.quest-progression.command.v1',
  sessionId:playOptions.sessionId,worldId:sculptWorldDraft.id,worldFingerprint:questWorldFingerprint,
  areaId:sculptWorldAreaId,requestId,command},window.location.origin);
 questCommandTimer=setTimeout(()=>{
  if(pendingQuestCommand?.requestId!==requestId)return;
  pendingQuestCommand=null;requestObjectInteractionState();renderNpcQuestOffers();updateSculptObjectInteraction();
  showSculptObjectInteractionNotice('Action non confirmée : vérification de la sauvegarde.');
 },5000);
 renderNpcQuestOffers();updateSculptObjectInteraction();return true;
}
window.addEventListener('message',event=>{
 const data=event.data,action=pendingQuestCommand;
 if(!action||event.origin!==window.location.origin||event.source!==window.parent||window.parent===window||
  data?.schema!=='gensrpg.capture.v2.quest-progression.response.v1'||
  data.sessionId!==playOptions?.sessionId||data.requestId!==action.requestId)return;
 clearTimeout(questCommandTimer);pendingQuestCommand=null;
 const accepted=!!(data.progression&&questProgressionClient?.accept(data.progression));
 if(accepted){applyConfirmedQuestProjection();scheduleQuestRespawnRefresh();}
 const confirmed=data.ok===true&&accepted&&questProgressionClient.hasEvent(action.requestId);
 if(!confirmed){
  if(data.ok!==false||!accepted)requestObjectInteractionState();
  const fallback=action.command.kind==='openGate'?
   questProgressionClient.objectGate(action.command.areaId,action.command.objectId)?.blockedMessage:null;
  if(action.command.kind==='openGate'&&data.ok===false)showQuestLockBanner(data.message??fallback??'Passage bloqué.');
  else showSculptObjectInteractionNotice(String(data.ok===false?(data.message??fallback??'Action indisponible.'):'Action non confirmée.'));
 }else if(action.followUp){
  requestQuestCommand(action.followUp);
 }else if(action.command.kind!=='talk'){
  const messages={accept:'Quête acceptée.',turnIn:'Quête terminée.',openGate:'Passage débloqué.',destroy:'Obstacle détruit.',interact:'C’est fait.',catch:'Attrapé !',follow:'Ton compagnon te suit.',escort:'Vous êtes arrivés !'};
  showSculptObjectInteractionNotice(String(data.message??action.successMessage??messages[action.command.kind]??'Action enregistrée.'));
 }
 renderNpcQuestOffers();
 if(npcDialogueOpen)renderNpcDialogueStep();
 updateNpcInteraction();updateSculptWorldPortalAction();updateSculptObjectInteraction();
});
const objectInteractionStateQuery=createObjectInteractionStateQueryV1({
 createId:()=>crypto.randomUUID(),
 send:({sessionId,requestId})=>window.parent.postMessage({schema:'gensrpg.exploration.object-interaction.state.request.v1',sessionId,requestId,...(questProgressionClient?.enabled?{questProgression:true,worldId:sculptWorldDraft.id,worldFingerprint:questWorldFingerprint}: {})},window.location.origin),
 schedule:(fn,ms)=>setTimeout(fn,ms),cancel:id=>clearTimeout(id),
 onUnavailable:()=>{
  if(sculptPlayActive&&navigationTesting&&placedObjects.some(o=>o.overrides?.interaction?.enabled))
   showSculptObjectInteractionNotice('Interactions indisponibles : état de la partie non confirmé.');
 }
});
window.addEventListener('pagehide',()=>objectInteractionStateQuery.stop());
function requestObjectInteractionState(){
 if(!sculptPlayActive||!playOptions?.sessionId||window.parent===window)return;
 // Fail closed during reconciliation, including after an ambiguous action.
 objectInteractionStateReady=false;
 objectInteractionStateQuery.start(playOptions.sessionId);
}
window.addEventListener('message',event=>{
 const data=event.data;
 if(event.origin!==window.location.origin||event.source!==window.parent||window.parent===window||
    data?.schema!=='gensrpg.capture.v2.object-interaction.response.v1'||data.sessionId!==playOptions?.sessionId||typeof data.requestId!=='string')return;
 const isState=objectInteractionStateQuery.accept(data.requestId),action=pendingObjectInteraction;
 if(!isState&&data.requestId!==action?.requestId)return;
 if(!isState)pendingObjectInteraction=null;
 if(data.ok&&Array.isArray(data.consumed)){
  savedObjectInteractions.clear();
  for(const entry of data.consumed)if(typeof entry?.areaId==='string'&&typeof entry?.objectId==='string')
   savedObjectInteractions.add(objectInteractionKeyV1(entry.areaId,entry.objectId));
  objectInteractionStateReady=true;
 }
 const questConfirmed=!!(data.ok&&data.progression&&questProgressionClient?.accept(data.progression));
 if(isState&&questProgressionClient?.enabled&&!questConfirmed)objectInteractionStateReady=false;
 if(questConfirmed){applyConfirmedQuestProjection();scheduleQuestRespawnRefresh();updateNpcInteraction();updateSculptWorldPortalAction();}
 if(isState)renderNpcQuestOffers();
 if(action?.action==='pickup'&&!isState&&data.ok&&(!questConfirmed||!questProgressionClient.hasEvent(action.requestId))){
  showSculptObjectInteractionNotice('Collecte non confirmée : vérification de la sauvegarde.');
  requestObjectInteractionState();updateSculptObjectInteraction();return;
 }
 if(isState&&!objectInteractionStateReady&&placedObjects.some(o=>o.overrides?.interaction?.enabled))
  showSculptObjectInteractionNotice('Interactions indisponibles : état de la partie non confirmé.');
 if(!isState){
  if(!data.ok)showSculptObjectInteractionNotice('Action refusée : '+String(data.error??'sauvegarde indisponible'));
  else{
   const reward=data.reward;
   showSculptObjectInteractionNotice(String(data.message??'Action enregistrée')+(reward?.currency?' · +'+reward.currency+' '+(data.currencyLabel??'pièces'):'')+(reward?.items?.length?' · +'+reward.items.reduce((n,x)=>n+x.quantity,0)+' objet(s)':''));
   if(data.committed===true&&data.applied===true&&data.receipt?.areaId===action.areaId&&data.receipt?.objectId===action.objectId)
    window.dispatchEvent(new CustomEvent(EXPLORATION_OBJECT_INTERACTION_COMMITTED_V1,{detail:Object.freeze({sessionId:playOptions.sessionId,areaId:action.areaId,objectId:action.objectId})}));
  }
 }
 updateSculptObjectInteraction();
});
function currentQuestObjectGate(object){
 return sculptPlayActive&&questProgressionClient?.ready()&&sculptWorldAreaId?
  questProgressionClient.objectGate(sculptWorldAreaId,object.id):null;
}
function nearbySculptObjectInteraction(){
 if(!navigationTesting||!navActor||npcDialogueOpen||sculptPendingEncounter||sculptPortalLoading)return null;
 // On resume, do not offer already-consumed objects until the authoritative
 // session history has arrived. Unsupported play owners remain inactive.
 if(sculptPlayRequested&&!objectInteractionStateReady)return null;
 if(interactionSource!==placedObjects){interactionSource=placedObjects;interactivePlacements=placedObjects.filter(o=>o.overrides?.interaction?.enabled||currentQuestObjectGate(o));}
 return nearestSculptObjectInteractionV1(interactivePlacements,navActor,{
  areaId:activeInteriorId??sculptWorldAreaId??'standalone',
  consumed:sculptPlayRequested?savedObjectInteractions:testerObjectInteractions,
   gateFor:currentQuestObjectGate,
   canPickup:object=>sculptPlayRequested&&questProgressionClient?.pickupAllowed(sculptWorldAreaId,object.id)===true,
  sampleLevel:(x,y)=>sculptNavigationSample(terrain,x,y,{cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height})?.level
 });
}
// One large, unmistakable banner for every quest lock (passage, map, obstacle).
let questLockBannerTimer=null,destructibleNoticeId=null;
// Passing by an obstacle you cannot break yet says what is missing, once per visit.
function destructibleNotice(object){
 const gate=object&&currentQuestObjectGate(object),authored=object?.overrides?.interaction;
 let message=null,hint='';
 if(gate?.destructible){
  if(gate.destructible.met===false){message=gate.blockedMessage;
   hint=(gate.destructible.kind==='skill'?'Compétence nécessaire : ':'Objet nécessaire : ')+gate.destructible.name;}
 }else if(!sculptPlayRequested&&authored?.action==='destroy'){
  message=authored.blockedMessage??('Il te faut « '+authored.requirement.name+' » pour détruire cet obstacle.');
  hint='Test : en partie, l’obstacle disparaît quand le joueur a « '+authored.requirement.name+' ».';
 }
 return message===null?null:{message,hint};
}
function announceDestructible(object){
 const notice=destructibleNotice(object),id=notice?object.id:null;
 if(id&&id!==destructibleNoticeId)showQuestLockBanner(notice.message,notice.hint);
 destructibleNoticeId=id;
}
function showQuestLockBanner(message,hint=''){
 const banner=$('quest-lock-banner');if(!banner)return;
 $('quest-lock-banner-message').textContent=String(message||'Passage bloqué.');
 const help=$('quest-lock-banner-hint');help.textContent=String(hint||'');help.hidden=!hint;
 $('world-portal-feedback').hidden=true;$('object-interact-notice').hidden=true;
 banner.hidden=false;
 banner.classList.remove('quest-lock-banner-pulse');void banner.offsetWidth;banner.classList.add('quest-lock-banner-pulse');
 clearTimeout(questLockBannerTimer);
 questLockBannerTimer=setTimeout(()=>{banner.hidden=true;},5000);
}
function showSculptObjectInteractionNotice(text){
 const notice=$('object-interact-notice');if(!notice)return;
 clearTimeout(interactionNoticeTimer);notice.textContent=text;notice.hidden=false;
 interactionNoticeTimer=setTimeout(()=>{notice.hidden=true;},4000);
}
function updateSculptObjectInteraction(){
 const button=$('object-interact');if(!button)return;
 reportEscortArrival();
 const prey=nearbyCatchableNpc();
 if(prey){
  button.hidden=!!pendingObjectInteraction||!!pendingQuestCommand;
  const label=questNpcEscortable(prey)?'Suis-moi':'Attraper';
  button.textContent=(label==='Attraper'?'🫳 ':'🤝 ')+label;button.setAttribute('aria-label',label);
  if(!button.hidden)placeNpcScreenUi(prey,button);
  return;
 }
 const object=nearbySculptObjectInteraction();
 announceDestructible(object);
 // Existing portal and NPC controls retain precedence if they occupy the
 // same screen area; never hijack a door or a combat action.
 button.hidden=!object||!!pendingObjectInteraction||!!pendingQuestCommand||!$('npc-talk')?.hidden||!$('world-portal-traverse')?.disabled&&!$('world-portal-traverse')?.hidden;
 if(button.hidden)return;
 const descriptor=objectInteractionDescriptorV1(object,currentQuestObjectGate(object));
 button.textContent=(descriptor.action==='destroy'||currentQuestObjectGate(object)?.destructible?'⛏ ':'✋ ')+descriptor.label;
 button.setAttribute('aria-label',descriptor.label);
 placeNpcScreenUi(object.transform,button);
}
$('object-interact')?.addEventListener('click',()=>{
 const prey=nearbyCatchableNpc();
 if(prey){requestQuestCommand({kind:questNpcEscortable(prey)?'follow':'catch',actorId:prey.id});return;}
 const object=nearbySculptObjectInteraction();if(!object)return;
 const i=objectInteractionDescriptorV1(object,currentQuestObjectGate(object));
 const missing=destructibleNotice(object);
 if(missing){showQuestLockBanner(missing.message,missing.hint);return;}
 if(i.action==='openGate'){
  const destructible=currentQuestObjectGate(object)?.destructible;
  requestQuestCommand({kind:'openGate',targetKind:'object',gateId:i.gateId,areaId:sculptWorldAreaId,objectId:object.id},destructible?.success);return;
 }
 if(currentQuestObjectGate(object)&&(i.action==='destroy'||i.action==='interact')){
  requestQuestCommand({kind:i.action,areaId:sculptWorldAreaId,objectId:object.id});return;
 }
 if(sculptPlayRequested){
  if(!playOptions?.sessionId||window.parent===window){showSculptObjectInteractionNotice('Ouvre cette partie depuis Monster Capture.');return;}
  if(pendingObjectInteraction||pendingQuestCommand)return;
  if(!persistPlayNavigationCheckpoint()){showSculptObjectInteractionNotice('Position non enregistrée : action annulée.');return;}
  const requestId=crypto.randomUUID(),areaId=sculptWorldAreaId,objectId=object.id;
  pendingObjectInteraction={requestId,areaId,objectId,action:i.action};
  window.parent.postMessage({schema:'gensrpg.exploration.object-interaction.request.v1',sessionId:playOptions.sessionId,requestId,areaId,objectId,...(i.action==='pickup'?{action:'pickup',worldId:sculptWorldDraft.id,worldFingerprint:questWorldFingerprint}:{})},window.location.origin);
  // A lost response cannot permanently block the UI. Requery the owner;
  // retries are safe because the same canonical placement is consumed once.
  setTimeout(()=>{if(pendingObjectInteraction?.requestId===requestId){pendingObjectInteraction=null;requestObjectInteractionState();showSculptObjectInteractionNotice('Réponse non reçue : vérification de la sauvegarde.');updateSculptObjectInteraction();}},5000);
 }else{
  const result=objectInteractionPreviewV1(object,{areaId:activeInteriorId??sculptWorldAreaId??'standalone',consumed:testerObjectInteractions});if(!result)return;
  const reward=i.action==='reward'?' · Simulation : '+result.currency+' pièces, '+result.items.reduce((n,x)=>n+x.quantity,0)+' objet(s)':'';
  showSculptObjectInteractionNotice(result.message+reward+(i.action==='rest'?' · Simulation : équipe soignée et KO réanimés.':''));
 }
 updateSculptObjectInteraction();
});
function updateNavigationInfo(forced=false){
  if(!navigationTesting||!navActor)return;
  updateNpcInteraction();
  updatePeerInteraction();
  updateSculptDoorAction();
  updateSculptWorldPortalAction();
  updateSculptObjectInteraction();
  const info=sculptNavigationSample(terrain,navActor.x,navActor.y,
    {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
  const deck=activeSculptBridge();
  const value=info?'Case '+(info.col+1)+' / '+(info.row+1)+' · hauteur '+info.level+
    (deck?' · 🌉 SUR LE PONT':'')+
    (navActor.sculptStairId?' · 🪜 ESCALIER '+navHeight().toFixed(1):'')+
    (info.waterDepth>0?' · eau '+info.waterDepth:'')+
    (navBlocked?' · bloqué : '+navigationBlockMessage(navBlockReason):''):'Hors zone';
  if(forced||value!==navLastState){$('navigation-status').textContent=value;navLastState=value;}
}
function navigationInput(){
  let x=(navKeys.has('arrowright')||navKeys.has('d')?1:0)-
    (navKeys.has('arrowleft')||navKeys.has('a')||navKeys.has('q')?1:0);
  let y=(navKeys.has('arrowdown')||navKeys.has('s')?1:0)-
    (navKeys.has('arrowup')||navKeys.has('w')||navKeys.has('z')?1:0);
  if(navStick&&Math.hypot(navStick.x,navStick.y)>.13){
    x=navStick.x;y=navStick.y;
  }
  if(sculpt3D.active){
    // The 3D camera can turn: express its ground direction as the equivalent
    // native screen intention, so one conversion still feeds Collision World.
    const world=sculpt3D.worldIntent({x,y}),view=cameraView();
    return {x:world.x,y:world.y*view.pitch+view.shear*world.x};
  }
  return {x,y};
}
function navigationTick(time){
  if(navigationTesting&&navActor)updatePlayerTutorial();
  if(!navigationTesting)return;
  // One native Portal transition owns the area while its assets load.
  if(sculptPortalLoading){
    navPreviousTime=time;
    if(navActor)navActor.moving=false;
    navFrame=requestAnimationFrame(navigationTick);
    return;
  }
  if(npcDialogueOpen||zoneEventDialog?.open){
    navPreviousTime=time;
    if(navActor)navActor.moving=false;
    navFrame=requestAnimationFrame(navigationTick);
    return;
  }
  if(sculptPendingEncounter){
    navPreviousTime=time;
    navActor.moving=false;
    navFrame=requestAnimationFrame(navigationTick);
    return;
  }
  if(navPreviousTime!==null){
    const elapsed=Math.max(0,time-navPreviousTime);
    const rawIntent=navigationInput();
    // Joystick and keyboard are screen-relative; Collision World still
    // receives a normal, single-authority X/Y world movement intention.
    const intent=sculptCameraWorldInput(cameraView(),rawIntent.x,rawIntent.y);
    navMetricFrames++;
    navVisualTime+=Math.min(250,elapsed)/1000;
    // Reuse the hero's existing RAF and Movement/Collision World. Only the
    // transient projection moves; no interval, second physics or saved XY.
    let npcStepped=false;
    if(npcWanderRuntime.count){
      npcWanderElapsed+=Math.min(250,elapsed)/1000;
      if(npcWanderElapsed>=.085){
        const actors=npcActorsWithDefinitions();
        const actorById=new Map(actors.map(actor=>[actor.id,actor]));
        const npcChanged=npcWanderRuntime.step({
          actors,elapsedSeconds:npcWanderElapsed,
          world:navigationWorld(),collisionContext:navigationContext(),player:navActor,
          canEngageWild:id=>canChallengeSculptWild(actorById.get(id))
        });
        npcWanderElapsed=0;npcStepped=true;
        if(npcChanged){
          updateNpcInteraction();scheduleDraw();
          // A mobile aggressive trainer may enter the hero's radius even
          // while the hero is standing still. Use the EXISTING trainer gate.
          const mobile=gameplayPlacedActors().filter(a=>a.npc&&a.npc.movement.mode!=='static');
          const near=nearestAggressiveTrainerV1(
            mobile,null,navActor,canChallengeSculptTrainer);
          if(near&&near.id!==npcWanderAggressiveNearId&&
             startSculptTrainerBattle(near))npcWanderAggressiveNearId=near.id;
          else if(!near)npcWanderAggressiveNearId=null;
        }
      }
    }
    if(elapsed>0&&Math.hypot(intent.x,intent.y)>.13){
      const previousX=navActor.x,previousY=navActor.y;
      const world=navigationWorld(),context=navigationContext();
      // Critical V21: retain elapsed time during dropped frames, but apply
      // movement with short steps so Collision World still stops cliffs/water.
      // Measure the actual capped simulation steps, not discarded RAF time.
      for(const dt of sculptNavigationFrameSteps(elapsed)){
        navInputElapsedMs+=dt*1000;
        stepMovement(world,navActor,intent,dt,
          {maxSpeed:navSpeed()*intent.speedMultiplier},undefined,context);
      }
      const moved=Math.hypot(navActor.x-previousX,navActor.y-previousY);
      navMetricDistance+=moved;
      navBlocked=moved<.001;
      navBlockReason=null;
      if(navBlocked){
        const magnitude=Math.hypot(intent.x,intent.y);
        const probe=8/magnitude;
        navBlockReason=sculptNavigationBlockDetail(context.sculptNavigation,navActor,
          navActor.x+intent.x*probe,navActor.y+intent.y*probe);
      }
      navActor.moving=moved>.001;
      if(intent.x!==0)navActor.facingX=intent.x<0?-1:1;
      if(navActor.moving){
        navActor.directionX=intent.x;
        navActor.directionY=intent.y;
      }
      // Cross the canonical hitbox AFTER Collision World has moved the hero.
      // Spawning inside a reverse Portal never counts as a new crossing.
      const entered=sculptWorldDraft&&navActor.moving
        ?findPortalEnteredDuringMove(sculptWorldDraft,sculptWorldAreaId,
          {x:previousX,y:previousY},navActor):null;
      const target=entered&&sculptWorldDraft.areas.find(a=>a.id===entered.targetAreaId);
      const autoReady=target&&sculptPortalPreviewReadiness(target,sculptWorldDraft).ok;
      if(!autoReady&&sculptPlayActive&&moved>.001&&time-playLastCheckpointAt>(playOptions?.sessionId?120:1500)){
        persistPlayNavigationCheckpoint();playLastCheckpointAt=time;
      }
      if(autoReady)queueMicrotask(()=>{
        // Complete the current RAF before replacing its Area/Actor. Otherwise
        // an immediate (Tester) transition can schedule two navigation loops.
        if(navigationTesting&&!sculptPortalLoading&&
           sculptWorldAreaId===entered.sourceAreaId&&
           sculptWorldPortalAtHero()?.id===entered.id)
          void traverseSculptWorldPortal({x:previousX,y:previousY});
      });
      else if(!zoneEventStep()&&!(npcStepped&&startNearbyWildContact())&&(!navActor.moving||!startNearbyAggressiveTrainer({x:previousX,y:previousY})))
        sculptEncounterStep();
      // Camera tracks x/y and the smoothed altitude after the movement loop.
      updateNavigationInfo();
    }else if(navActor.moving){
      navActor.moving=false;
      // Persist final official post-collision pose when controls are released.
      if(sculptPlayActive&&playOptions?.sessionId&&persistPlayNavigationCheckpoint())
       playLastCheckpointAt=time;
      scheduleDraw();
    }
    if(npcStepped&&!navActor.moving&&!sculptPendingEncounter)startNearbyWildContact();
    // A previously refused crossing is reconsidered once when its data
    // becomes ready, even if the hero has stopped. No new clock or retry loop.
    if(!navActor.moving&&navTrainerReadinessPending&&!sculptPendingEncounter&&
       !sculptPortalLoading&&!document.documentElement.classList.contains('sculpt-play-booting'))
      startNearbyAggressiveTrainer(null);
    if(sculptPlayActive&&sculptWorldDraft)
      sculptNeighborWarmup.pump(sculptNeighborContext());
    const previousVisualLevel=navVisualLevel;
    navVisualLevel=sculptVisualHeightStep(navVisualLevel,navHeight(),elapsed);
    // Smooth only the pictured elevation and vertical follow, never collision.
    if(Math.hypot(intent.x,intent.y)>.13 ||
       Math.abs(navVisualLevel-previousVisualLevel)>.0001)
      centerNavigationCamera();
    // Camera and walking are painted with the browser's display RAF clock;
    // scheduleDraw() coalesces concurrent requests into one Canvas paint.
    // Only idle remains lower-rate for portable devices.
    if(sculpt3D.active||shouldPaintSculptNavigationFrame({
      moving:navActor.moving,
      altitudeChanging:Math.abs(navVisualLevel-previousVisualLevel)>.0001,
      elapsedSincePaintMs:time-navLastVisualPaint
    })||sculptPeerProjection?.isAnimating(sculptWorldAreaId,time)){
      navLastVisualPaint=time;scheduleDraw();
    }
    if(!navMetricLast)navMetricLast=time;
    if(time-navMetricLast>=900){
      const elapsedSec=(time-navMetricLast)/1000;
      navFps=Math.round(navMetricFrames/elapsedSec);
      navRenderFps=Math.round(navPaintFrames/elapsedSec);
      navStepSpeed=Math.round(navMetricDistance/elapsedSec);
      $('navigation-metrics').textContent='Rendu '+navRenderFps+' FPS · Calcul '+
        navFps+' FPS · '+navStepSpeed+' unités/s réelles'+
        (navBlocked?' · obstacle':'');
      navMetricFrames=0;navPaintFrames=0;navMetricDistance=0;navMetricLast=time;
    }
  }
  navPreviousTime=time;
  navFrame=requestAnimationFrame(navigationTick);
}
function setNavigationTesting(on,{keepMusic=false}={}){
  if(on===navigationTesting)return;
  if(on&&navigationMaskEditing)setNavigationMaskEditing(null);
  if(on)setSculptEncounterEditorOpen(false);
  // Old world saves predate encounter profiles. The user must explicitly
  // approve initializing them; intentional 0% gameplay is never overwritten.
  if(on&&!sculptPlayActive&&sculptWorldDraft&&!sculptEncounterSetupOffered&&
      encounterConfigNeedsExplicitInitialization(sculptEncounterConfig)){
    sculptEncounterSetupOffered=true;
    if(window.confirm('Ce monde ne peut déclencher aucune rencontre (0 % sur tous les terrains). '+
        'Activer les réglages de rencontres des présets ? Tu pourras les modifier dans Rencontres.')){
      sculptWorldDraft=initializeWorldPresetEncounters(sculptWorldDraft);
      sculptEncounterConfig=sculptWorldDraft.encounterConfig;
      refreshSculptEncounterEditor();
    }
  }
  if(on){
    fringeEditing=false;fringeGesture=null;
    if($('scenery-fringe-toggle'))$('scenery-fringe-toggle').checked=false;
    if($('scenery-fringe-panel'))$('scenery-fringe-panel').hidden=true;
    if(interiorConnectorMode)setInteriorConnectorMode(false);
    if(interiorWallMode)setInteriorWallMode(null);
    if(interiorDoorMoving)setInteriorDoorMoving(false);
    if(objectEditing)setObjectEditing(false); // keep object palette out of the walking HUD
    if(surfaceEditing)setSurfaceEditing(false);
    navActor=navigationSpawn();
    if(!navActor){status('Aucune case sèche disponible pour le test');return;}
    ensureDefaultHeroMapActor();
    navigationTesting=true;
    $('navigation-camera-angle').value=String(sculptCreatorCameraAngle);
    $('navigation-camera-zoom').min=String(Math.floor(10000/sculptMaxDezoom));
    $('navigation-camera-zoom').step='1';
    syncSculptDecorPortionsControl();
    npcWanderRuntime.reset(npcActorsWithDefinitions());npcWanderElapsed=0;
    npcWanderAggressiveNearId=null;
    navTrainerArrivalPending=true;navTrainerReadinessPending=false;
    // The existing Tester tap is the trusted Android user gesture. The
    // browser may not start audio on page load, so do not add an audio button.
    if(!keepMusic){explorationSoundtrack.setAreaMusic(sculptWorldArea()?.music);explorationSoundtrack.start();}
    if(sculptEncounterController)sculptCombatWarmup.start();
    if(sculptWorldDraft)$('world-area-portal-panel').open=false;
    navViewport={zoom,pan:{...pan}};
    navKeys.clear();navBlocked=false;navBlockReason=null;navLastState='';
    $('world-portal-feedback').hidden=true;
    $('navigation-hud').open=false; // unobstructed playfield by default
    $('navigation-hud').hidden=false;$('navigation-stick').hidden=false;
    $('navigation-toggle').textContent='✎ Éditer';
    $('navigation-toggle').setAttribute('aria-pressed','true');
    document.body.classList.add('navigation-testing');
    $('navigation-locomotion').value='ground';
    navActor.locomotion={modes:['ground']};
    navStick=createVirtualStick($('navigation-stick'),$('navigation-knob'),30);
    // Keep the hero and movement legible on a small phone display.
    zoom=navigationCameraZoom();
    $('zoom').value=String(Math.round(zoom*100));
    navTerrainCache=null;navFps=0;navRenderFps=0;navStepSpeed=0;
    navVisualLevel=navHeight();
    navVisualTime=0;navLastVisualPaint=-Infinity;
    navMetricLast=0;navMetricFrames=0;navPaintFrames=0;navMetricDistance=0;
    navInputElapsedMs=0;
    $('navigation-metrics').textContent='Mesure de fluidité en cours…';
    centerNavigationCamera();
    updatePrecisionActions();updateNavigationInfo(true);
    // Legacy Tester has no Adventure Core receipt. Recover its exact
    // single pending handoff instead of overwriting it with a new encounter;
    // in Aventure, ONLY GenSRPG Core may acknowledge a persisted result.
    let testerHandoffRecovered=false;
    if(!sculptPlayRequested&&sculptEncounterController){
      try{
        const pending=readCombatHandoff(sculptCombatStorage);
        if(pending?.result){
          if(!consumeCombatResult(sculptCombatStorage))
            throw Error('Résultat du test non acquittable');
          status('Résultat du précédent test retrouvé et acquitté (sans récompense Aventure).');
        }else if(pending){
          if(pending.snapshot.context.areaId===navigationEncounterArea().id&&
             sculptEncounterController.restore(pending.snapshot.encounterId)){
            presentSculptEncounter(pending.snapshot,true);
            testerHandoffRecovered=true;
            status('Combat interrompu retrouvé : relance le même combat, aucune donnée effacée.');
          }else{
            testerHandoffRecovered=true;
            status('Combat interrompu dans une autre zone. Rouvre sa carte pour le reprendre.');
          }
        }
      }catch(error){
        testerHandoffRecovered=true;
        status('Journal Combat conservé, reprise nécessaire : '+error.message);
      }
    }
    if(!testerHandoffRecovered)sculptEncounterController?.resetAnchor();
    if(!testerHandoffRecovered)sculptEncounterStep(); // seed only after recovery
    navPreviousTime=null;navFrame=requestAnimationFrame(navigationTick);
    status(sculptWorldDraft
      ?'Test de navigation : marche dans une zone SORTIE pour rejoindre automatiquement la carte liée.'
      :'Test de navigation : joystick à maintenir · vitesse réglable dans la palette de droite.');
  }else{
    if($('scenery-fringe-panel'))$('scenery-fringe-panel').hidden=true;
    if(sculptEncounterHost?.active)return; // Combat owns the overlay until completion
    releaseSculptEncounter();
    sculptEncounterController?.resetAnchor();
    zoneEventDialog?.close();
    if(!sculptPlayRequested)zoneEventRuntime=null;
    navigationTesting=false;
    playerTutorial?.hide();
    $('navigation-camera-zoom').min='100';
    $('navigation-camera-zoom').step='5';
    npcWanderRuntime.reset();npcWanderElapsed=0;
    npcWanderAggressiveNearId=null;navTrainerReadinessPending=false;
    closeNpcDialogue();
    if($('npc-talk'))$('npc-talk').hidden=true;
    if($('champion-arena-identity'))$('champion-arena-identity').hidden=true;
    if($('object-interact'))$('object-interact').hidden=true;
    if($('object-interact-notice'))$('object-interact-notice').hidden=true;
    clearTimeout(interactionNoticeTimer);
    if(!keepMusic)explorationSoundtrack.stop();
    cancelAnimationFrame(navFrame);navFrame=0;navPreviousTime=null;
    navStick?.dispose();navStick=null;navKeys.clear();
    document.body.classList.remove('navigation-testing');
    $('navigation-hud').hidden=true;$('navigation-stick').hidden=true;
    $('world-portal-feedback').hidden=true;
    $('navigation-toggle').textContent='🚶 Tester';
    $('navigation-toggle').setAttribute('aria-pressed','false');
    if(navViewport){zoom=navViewport.zoom;pan=navViewport.pan;}
    $('zoom').value=String(Math.round(zoom*100));
    navActor=null;navViewport=null;navBlocked=false;navBlockReason=null;navTerrainCache=null;
    navVisualLevel=null;
    navLastVisualPaint=-Infinity;
    updatePrecisionActions();updateSculptWorldPortalAction();scheduleDraw();
    status('Édition réactivée : le test de marche n’a modifié aucune donnée.');
  }
  scheduleDraw();
}
if(sculptBorderControlsAvailable){
for(const id of ['scenery-border-enabled','scenery-border-biome']){
  $(id).addEventListener('change',()=>{
    updateSculptBorderPreview(current=>({
      ...current,
      enabled:$('scenery-border-enabled').checked,
      biome:$('scenery-border-biome').value
    }));
  });
}
$('scenery-border-side').addEventListener('change',syncSculptBorderControls);
for(const id of ['scenery-border-style','scenery-border-density']){
  $(id).addEventListener(id==='scenery-border-density'?'input':'change',()=>{
    const side=$('scenery-border-side').value;
    updateSculptBorderPreview(current=>({...current,sides:{
      ...current.sides,[side]:{
        ...current.sides[side],style:$('scenery-border-style').value,
        density:Number($('scenery-border-density').value)
      }
    }}));
    syncSculptBorderControls();
  });
}
$('scenery-border-regenerate').addEventListener('click',()=>{
  const side=$('scenery-border-side').value;
  updateSculptBorderPreview(current=>({...current,sides:{
    ...current.sides,[side]:{...current.sides[side],
      revision:current.sides[side].revision+1}
  }}));
  status('Nouvelle variante du décor '+side+' (test visuel, non sauvegardé).');
});
syncSculptBorderControls();
}
for(const id of ['navigation-sky-time','navigation-sky-clouds','navigation-sky-mist','navigation-sky-stars']){
  $(id).addEventListener('change',()=>{navSkyCache=null;scheduleDraw();});
}
window.__sculptSkyProbe=()=>Object.freeze({
  time:$('navigation-sky-time').value,clouds:$('navigation-sky-clouds').checked,
  mist:$('navigation-sky-mist').checked,stars:$('navigation-sky-stars').checked,
  cached:!!navSkyCache,stats:navSkyCache?.stats??null,
  backgroundPixel:navSkyCache?Array.from(navSkyCache.image.getContext('2d').getImageData(0,0,1,1).data):null,
  size:navSkyCache?{width:navSkyCache.image.width,height:navSkyCache.image.height}:null
});
$('navigation-max-step').addEventListener('input',()=>{
  $('navigation-max-step-value').textContent=String(navigationMaxStep());
  navBlocked=false;navBlockReason=null;
  updateNavigationInfo(true);
});
$('navigation-camera-angle').addEventListener('input',()=>{
  // Do not allow a player's synthetic input to override the creator's angle.
  if(sculptCreatorCameraAngle!==null)
    $('navigation-camera-angle').value=String(sculptCreatorCameraAngle);
  $('navigation-camera-angle-value').textContent=$('navigation-camera-angle').value+'°'+
    (sculptCreatorCameraAngle!==null?' · jeu':'');
  // The cache is unmodified; affine reprojection of the existing raster is cheap.
  if(navigationTesting){centerNavigationCamera();scheduleDraw();}
});
$('navigation-camera-zoom').addEventListener('input',()=>{
  $('navigation-camera-zoom-value').textContent=$('navigation-camera-zoom').value+' %';
  if(navigationTesting){
    zoom=navigationCameraZoom();$('zoom').value=String(Math.round(zoom*100));
    centerNavigationCamera();scheduleDraw();
  }
});
$('navigation-show-bridge-corridor').addEventListener('change',scheduleDraw);
$('navigation-speed').addEventListener('input',()=>{
  $('navigation-speed-value').textContent=$('navigation-speed').value;
  updateNavigationInfo(true);
});
$('navigation-toggle').addEventListener('click',()=>{
  if(!navigationTesting&&!sculptPlayRequested){testerObjectInteractions.clear();testerQuestLocks.reset();}
  // This click is the trusted user activation. Start playback BEFORE any
  // optional legacy-encounter confirm() can consume it on Android.
  if(!navigationTesting){explorationSoundtrack.setAreaMusic(sculptWorldArea()?.music);explorationSoundtrack.start();}
  setNavigationTesting(!navigationTesting);
  if(!navigationTesting)explorationSoundtrack.stop(); // No spawn / edit mode.
});
$('navigation-reset').addEventListener('click',()=>{
  if(!navigationTesting||sculptPendingEncounter)return;
  navActor=navigationSpawn();
  navTrainerArrivalPending=true;navTrainerReadinessPending=false;
  navVisualLevel=navHeight();
  const mode=$('navigation-locomotion').value;
  navActor.locomotion={modes:mode==='fly'?['fly']:mode==='swim'?['ground','swim']:['ground']};
  navBlocked=false;
  sculptEncounterController?.resetAnchor();sculptEncounterStep();
  centerNavigationCamera();updateNavigationInfo(true);scheduleDraw();
});
$('navigation-locomotion').addEventListener('change',()=>{
  if(!navigationTesting)return;
  const mode=$('navigation-locomotion').value;
  navActor.locomotion={modes:mode==='fly'?['fly']:mode==='swim'?['ground','swim']:['ground']};
  navBlocked=false;updateNavigationInfo(true);scheduleDraw();
});
window.addEventListener('keydown',event=>{
  if(!navigationTesting||event.ctrlKey||event.altKey||event.metaKey)return;
  const key=event.key.toLowerCase();
  if(!['arrowup','arrowdown','arrowleft','arrowright','z','q','s','d','w','a'].includes(key))return;
  if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
  event.preventDefault();navKeys.add(key);
});
window.addEventListener('keyup',event=>navKeys.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>{navKeys.clear();navStick?.reset();});
window.addEventListener('pagehide',()=>sculptEncounterHost?.dispose(),{once:true});
window.__sculptNavProbe=()=>Object.freeze({
  enabled:navigationTesting,player:navActor?{x:navActor.x,y:navActor.y,
    level:navHeight(),locomotion:[...navActor.locomotion.modes]}:null,
  blocked:navBlocked,blockReason:navBlockReason,maxStep:navigationMaxStep(),
  speed:navSpeed(),zoom,fps:navFps,renderFps:navRenderFps,
  actualSpeed:navStepSpeed,
  inputElapsedMs:navInputElapsedMs,
  terrainCached:!!navTerrainCache,joystickAttached:!!navStick,activeFrames:navFrame>0,
  actorMotion:navActor?.moving?'walk':'idle',
  deckBridgeId:activeSculptBridge()?.id??null,
  stairId:navActor?.sculptStairId??null,stairHeight:navActor?navHeight():null,
  inclineKind:navActor?.sculptStairId
    ?[...resolvedSculptStairs(),...resolvedSculptTerrainRamps()]
      .find(o=>o.id===navActor.sculptStairId)?.kind??null:null,
  physicalBridgeLayer:navActor?.sculptBridgeId?'deck':'ground',
  bridgeCorridorVisible:$('navigation-show-bridge-corridor')?.checked??false,
  actorPrepared:!!navigationActorPreparer.get(navigationActorVisual.assetId),
  actorMotionTime:navVisualTime,actorVisualLevel:navVisualLevel,
  actorRenderTransform:navHeroRenderTransform,
  actorScreen:navActor?(()=>{
    const p=sculptCameraProject(cameraView(),navActor.x,
      navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise);
    return {x:pan.x+p.x*zoom,y:pan.y+p.y*zoom};
  })():null,
  sameTerrainVersion:terrain.schemaVersion===1
});


/* Native WorldObject definitions/placements and asset resolver own the catalog,
   dimensions and collision semantics. Sculpt remains geometry-only. */
function actorDrawDepth(actor){return actor.y+(actor.visualDepthZ??0);}
function drawObjectsAndActorsByDepth(maxY=Infinity,minY=-Infinity,skipBridgeId=null,skipStairId=null,foregroundMaskIds=null,contactFrontIds=null){
 const source=!navigationTesting&&actorDrag?.preview?actorDrag.preview:gameplayPlacedActors();
 const actors=captureActorProvider&&captureActorRenderer?source.filter(p=>actorDrawDepth(p)>minY&&actorDrawDepth(p)<=maxY).sort((a,b)=>actorDrawDepth(a)-actorDrawDepth(b)):[];
 let from=minY;
 for(let i=0;i<actors.length;){
  const depth=actorDrawDepth(actors[i]);let end=i+1;
  while(end<actors.length&&actorDrawDepth(actors[end])===depth)end++;
  drawPreviewObjects(depth,from,skipBridgeId,skipStairId,foregroundMaskIds,contactFrontIds);
  drawPlacedActors(actors.slice(i,end));from=depth;i=end;
 }
 drawPreviewObjects(maxY,from,skipBridgeId,skipStairId,foregroundMaskIds,contactFrontIds);
}
function clipInteriorSprite(point,view){
  const room=currentInteriorArea();if(!room)return;
  const level=sculptNavigationSample(terrain,point.x,point.y,{cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height})?.level??0;
  clipSculptLocalHeroV1(ctx,{room,terrain,tile:SCULPT_TILE,view,actor:point,level,
    projected:!navigationTesting,organic:lastRenderStats?.heroOcclusion,visualHeight:160});
}
function drawPlacedActors(source){
  if(!captureActorProvider||!captureActorRenderer||!source.length)return;
  const uprightEditor=!navigationTesting&&!!(activeInteriorId||sculptWorldCurrentInterior());
  const view=cameraView();
  if(source.length>1&&currentInteriorArea()){for(const actor of source)drawPlacedActors([actor]);return;}
  const renderActors=source
    .map(p=>{
      const view=createPlacedMapActorView(p,captureActorProvider.resolveDefinition);
      return view?{...view,moving:p.moving===true}:null;
    })
    .filter(Boolean)
    .map(actor=>{
      const footY=actor.y-sculptGroundLevelAt(actor.x,actor.y)*SCULPT_TILE.rise+3;
      const point=navigationTesting||uprightEditor
        ?sculptCameraProject(view,actor.x,footY)
        :{x:actor.x,y:footY};
      return {...actor,x:point.x,y:point.y};
    });
  if(renderActors.length){
    ctx.save();
    // Interior editor ground is projected, but the actor is a standing sprite.
    // Undo only the local interior pitch; the projected foot stays fixed.
    clipInteriorSprite(source[0],view);
    if(uprightEditor)ctx.scale(1,1/view.pitch);
    // Solo title holder: the guardian is drawn with the player's own hero sprite.
    const ownGuardian=navigationTesting&&navigationActorPreparer.get(navigationActorVisual.assetId)
      ?renderActors.find(actor=>ownArenaChampionForActor(actor)):null;
    if(ownGuardian){
      const others=renderActors.filter(actor=>actor!==ownGuardian);
      if(others.length)captureActorRenderer.draw(ctx,{camera:{x:0,y:0},actors:others,timeSeconds:navVisualTime});
      navigationActorRenderer.draw(ctx,{camera:{x:0,y:0},timeSeconds:navVisualTime,
        actors:[{...ownGuardian,mapVisual:navigationActorVisual,moving:false,directionX:0,directionY:1}]});
    }else captureActorRenderer.draw(ctx,{camera:{x:0,y:0},
      actors:renderActors,timeSeconds:navVisualTime});
    ctx.restore();
  }
}
const sculptPlayVisualRectCache=createSculptPlayVisualRectCacheV1((object,visualTerrain)=>{
  const rect=sculptObjectVisualRect(object,visualTerrain,{
    tileWidth:SCULPT_TILE.width,tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise});
  return Object.freeze({rect,artShift:sculptBridgeDeckArtShift(rect,object)});
});
function drawPreviewObject(object,{foregroundRailOnly=false,visualTerrain=terrain,decorative=false,projection=cameraView(),globalOffset=null}={}){
  if(object?.navigationOnly)return;
  // V77: the ramp is terrain, not a bitmap billboard. Draw its quad in the
  // shared world projection, including its genuine rise from foot to head.
  if(object.kind==='ramp'){
    drawSculptRamp(ctx,object,visualTerrain,{
      view:navigationTesting?cameraView():null,tileWidth:SCULPT_TILE.width,
      tileHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise,
      texture:displayedGroundTexture(),
      baseColor:activeSculptMaterialRegistry().require(displayedBaseMaterialId(),'surface')?.render?.baseColor??'#677955'
    });
    return;
  }
  const art=objectImage(object.visual?.assetId);
  if(!art||(art instanceof Image&&!art.complete)||
     !(art.naturalWidth??art.width))return;
  const {rect,artShift}=sculptPlayVisualRectCache.get(object,visualTerrain,{playing:navigationTesting});
  const {width,height}=rect;
  // Reuse the exact visible-water alpha mask already produced by the native
  // ground raster. Never tint dry banks, cliff faces or solid support pixels.
  const waterSnapshot=!decorative&&ribbonTextures.water?.visible&&navTerrainCache?.terrain===visualTerrain?navTerrainCache:null;
  const immersion=waterSnapshot?.waterMask?sculptObjectWaterImmersionV1(object,visualTerrain,SCULPT_TILE.width,SCULPT_TILE.height):null;
  const groundMatrix=immersion?ctx.getTransform():null;
  const immersionMask=immersion?{image:waterSnapshot.waterMask,x:-waterSnapshot.paddingX,y:-waterSnapshot.paddingY,
    matrix:navigationTesting?groundMatrix.multiply(new DOMMatrix([1,projection.shear,0,projection.pitch,0,0])):groundMatrix}:null;
  const immersionTime=immersion?performance.now()/1000:0;
  const immersionOffset=immersion?worldObjectImmersionOffsetV1(immersion.settings,height,immersionTime,rect.angle,object.transform?.flipX===true):{x:0,y:0};
  const uprightEditor=!navigationTesting&&!!(activeInteriorId||sculptWorldCurrentInterior())&&sculptInteriorBillboardKindV1(object.kind);
  const point=navigationTesting?sculptCameraProject(projection,rect.x,rect.y):rect;
  const visiblePoint=navigationTesting?point:{
    x:rect.x,y:projection.shear*rect.x+projection.pitch*rect.y
  };
  const radius=Math.hypot(width,height)*(2+Math.abs(projection.shear))+Math.abs(artShift);
  const viewport=previewObjectViewport;
  const lighting=currentSculptLighting();
  const visualAssetId=object.visual?.assetId;
  const modelShadow=worldObjectShadowProfileForAssetV1(currentWorldShadowProfiles(),visualAssetId);
  // Play-only conservative bound includes the native silhouette and contact.
  // Editor live controls and special bridge/stair/ramp render paths keep their
  // previous behavior. Fringe points are converted BACK to global space.
  const bounds=navigationTesting&&!foregroundRailOnly&&!immersion
    ?sculptStaticVisualBoundsCache.get(rect,{kind:object.kind,flipX:object.transform?.flipX===true,
      footOffset:artShift,pitch:projection.pitch,shadow:object.shadow??modelShadow,lighting}):null;
  if(bounds&&(!decorative||globalOffset)){
    const global=globalOffset?{x:visiblePoint.x+globalOffset.x,y:visiblePoint.y+globalOffset.y}:visiblePoint;
    if(sculptStaticVisualOutsideV1(bounds,global,viewport,4/Math.max(.32,zoom))){
      sculptObjectPaintCounts.culled++;sculptObjectPaintCounts.tightCulled++;return;
    }
  }else{
    // Decorative placements are chunk-local: never compare them directly
    // with the WORLD-global viewport.
    if(viewport&&!decorative&&
      (visiblePoint.x+radius<viewport.minX||visiblePoint.x-radius>viewport.maxX||
       visiblePoint.y+radius<viewport.minY||visiblePoint.y-radius>viewport.maxY)){
      sculptObjectPaintCounts.culled++;return;
    }
  }
  sculptObjectPaintCounts.drawn++;
  // Shared precomposed bitmap stays at its original foot and painter order.
  // The native path remains authoritative for editor, animated and special
  // objects, and for a miss beyond the bounded per-frame allocation budget.
  const waterfallArt=sculptObjectAsset(object.visual?.assetId);
  if(sculptStaticSpriteCacheEnabled&&bounds&&navigationTesting&&!objectEditing&&
      !foregroundRailOnly&&!waterfallArt?.animation){
    sculptObjectPaintCounts.cacheCandidates++;
    const matrix=ctx.getTransform();
    if(matrix.a===matrix.d&&matrix.a>0&&matrix.b===0&&matrix.c===0){
      const sprite=sculptStaticSpriteCache.get({kind:object.kind,width,height,
        angle:rect.angle,flipX:object.transform?.flipX===true,footOffset:artShift,
        pitch:projection.pitch,image:art,asset:waterfallArt,lighting,shadow:object.shadow??modelShadow},
        bounds,matrix.a);
      if(sprite){
        ctx.drawImage(sprite.canvas,point.x+sprite.x,point.y+sprite.y,sprite.width,sprite.height);
        return;
      }
    }else sculptObjectPaintCounts.cacheMatrixRejected++;
  }
  // Native drawing (pre-#468): no upper-cap clipping of WorldObjects.
  ctx.save();
  ctx.translate(point.x,point.y);
  // Keep the anchored interior artwork upright in the editor as in play.
  // Ground structures retain their native terrain projection.
  if(uprightEditor)ctx.scale(1,1/projection.pitch);
  // V78 R2: a stair is sloping GROUND, not an upright billboard.
  // The preview terrain already uses this exact camera matrix; match it
  // locally in Tester while leaving bridges, rails and buildings untouched.
  // Face keeps its validated V78 terrain projection. Oblique and side
  // variants are already drawn in perspective: applying another pitch makes
  // their real step axis diverge from the authored collision corridor.
  const perspectiveStairArt=Number.isFinite(rect.stairArtFootOffsetX);
  if(navigationTesting&&object.kind==='stairs'&&!perspectiveStairArt){
    const view=cameraView();
    ctx.transform(1,view.shear,0,view.pitch,0,0);
  }
  ctx.rotate(rect.angle);
  // The native shadow painter compensates this sprite reflection.
  ctx.scale(object.transform?.flipX===true?-1:1,1);
  // One WorldObject foot for image, shadows, hit testing and Collision World.
  if(perspectiveStairArt)ctx.translate(-rect.stairArtFootOffsetX,
    rect.stairArtFootOffsetY);
  if(foregroundRailOnly){
    // Only the authored blue mask overrides foreground pixels. No painted
    // path, height or collision is consulted here, including legacy data.
    const custom=objectOcclusionMaskRegionsV1(object.occlusionMask,rect,artShift);
    if(custom===null&&object.kind!=='bridge'){ctx.restore();return;}
    const corridor=custom===null?sculptBridgeDeckAt([object],object.transform.x,object.transform.y):null;
    const diagonal=custom===null?sculptBridgeDiagonalForegroundPolygon(rect,artShift,object,corridor,projection):null;
    const regions=custom??(diagonal===null?sculptBridgeForegroundRegions(rect,artShift,object):null);
    if(diagonal!==null?diagonal.length<3:!regions.length){ctx.restore();return;}
    ctx.beginPath();
    if(diagonal!==null){
      ctx.moveTo(diagonal[0].x,diagonal[0].y);
      for(const p of diagonal.slice(1))ctx.lineTo(p.x,p.y);
      ctx.closePath();
    }else if(immersion){
      for(const rail of regions)ctx.rect(rail.x+immersionOffset.x,rail.y+immersionOffset.y,rail.width,rail.height);
    }else for(const rail of regions)ctx.rect(rail.x,rail.y,rail.width,rail.height);
    ctx.clip();
  }
  // Contact shadows are drawn at the grounded WorldObject foot by the same
  // visual renderer, before the image. No phantom collision or second decal.
  // Foreground rails must never stamp an extra shadow on top of the actor.
  const inspecting=objectEditing&&$('object-shadow-details')&&objectSelectedId;
  const sameModel=inspecting&&$('object-shadow-scope').value==='model'&&
    visualAssetId===selectedShadowVisualAssetId();
  // The unsaved model form previews immediately across identical assets
  // while pre-existing individual exceptions remain visually authoritative.
  const sharedShadow=sameModel&&!object.shadow?readSelectedObjectShadowControlsV1():
    object.shadow??modelShadow;
  // The old selected-object path remains the sole explicit visual override.
  if(!immersion)if(!foregroundRailOnly)drawWorldObjectContactShadowV1(ctx,{
    kind:object.kind,width,height,footOffset:artShift,
    pitch:navigationTesting||uprightEditor?projection.pitch:1,image:art,asset:waterfallArt,
    lighting,objectAngle:rect.angle,flipX:object.transform?.flipX===true,
    shadow:objectEditing&&objectSelectedId===object.id&&$('object-shadow-details')?
      ($('object-shadow-scope').value==='object'?
        (readSelectedObjectShadowControlsV1()??modelShadow):sharedShadow):sharedShadow
  });
  // Artwork's wooden deck is aligned to the canonical corridor center.
  // All camera pitches project that same WorldObject point.
  // Preserve exact historic bridge/static draw and its regression-tested order.
  if(immersion)drawImmersedWorldObjectV1(ctx,{image:art,asset:waterfallArt,
    rect:{x:-width/2,y:-height+artShift,width,height},settings:immersion.settings,
    material:activeSculptMaterialRegistry().require(immersion.materialId,'water').render,
    time:immersionTime,angle:rect.angle,flipX:object.transform?.flipX===true,foregroundOnly:foregroundRailOnly,waterMask:immersionMask});
  else if(waterfallArt?.animation)
    drawWorldObjectSprite(ctx,art,waterfallArt,
      {x:-width/2,y:-height+artShift,width,height},performance.now()/1000);
  else ctx.drawImage(art,-width/2,-height+artShift,width,height);
  if(!foregroundRailOnly&&objectEditing&&!decorative&&objectSelectedId===object.id){
    ctx.strokeStyle='#bdffe4';ctx.lineWidth=Math.max(1,2/Math.max(.5,zoom));
    ctx.setLineDash([7,4]);ctx.strokeRect(-width/2+immersionOffset.x,-height+artShift+immersionOffset.y,width,height);
  }
  ctx.restore();
}
// WorldArea / Sculpt scene is the ONLY object owner. Cache only derived
// depth order during play, and always recalculate live editor placements.
const sculptPlayObjectDrawCache=createSculptPlayObjectDrawCacheV1(
  placements=>resolveWorldObjectPlacements(placements,activeSculptObjectCatalog()));
// Shared native plan: gameplay and loading cover must use identical keys,
 // geometry, depth grouping and raster scale.
function sculptDecorRasterScale(){return sculptViewDpr()*zoom;}
function sculptDecorPlanInputs(visualTerrain,projection,scale,lighting=currentSculptLighting()){
 const profiles=currentWorldShadowProfiles();
 const keys=[visualTerrain,activeSculptObjectCatalog(),lighting,profiles,projection.pitch,projection.shear,scale];
 const describe=object=>{
        if(object.navigationOnly||object.occlusionMask||!['tree','rock','decor','building'].includes(object.kind)||
          sculptObjectWaterImmersionV1(object,visualTerrain,SCULPT_TILE.width,SCULPT_TILE.height))return null;
        const asset=sculptObjectAsset(object.visual?.assetId);
        if(!asset||asset.animation)return null;
        const {rect,artShift}=sculptPlayVisualRectCache.get(object,visualTerrain,{playing:true});
        const point=sculptCameraProject(projection,rect.x,rect.y);
        const args={kind:object.kind,width:rect.width,height:rect.height,angle:rect.angle,flipX:object.transform?.flipX===true,
          footOffset:artShift,pitch:projection.pitch,asset,lighting,shadow:object.shadow??worldObjectShadowProfileForAssetV1(profiles,object.visual?.assetId)};
        const b=sculptStaticVisualBoundsCache.get(rect,args);
        if(!b)return null;
        return {point,args,bounds:{minX:point.x+b.minX,minY:point.y+b.minY,maxX:point.x+b.maxX,maxY:point.y+b.maxY}};
      };
 return {keys,describe};
}
function planSculptDecorForView(objects,projection,scale){
 const {keys,describe}=sculptDecorPlanInputs(terrain,projection,scale);
 return sculptDecorPortions.plan(objects,keys,describe);
}
function resolveSculptDecorArt(item){
 const art=objectImage(item.object.visual?.assetId);
 return art&&(!(art instanceof Image)||art.complete)&&(art.naturalWidth??art.width)>0?art:null;
}
let sculptAreaPreloadStatus=null;
async function prewarmSculptActiveArea(signal){
 if(new URL(document.URL).searchParams.get('auditAreaPreload')==='off'||!sculptDecorPortionsEnabled()||!Object.isFrozen(terrain))return;
 const area=sculptWorldAreaId,initialTerrain=terrain,projection=cameraView(),scale=sculptDecorRasterScale();
 const objects=sculptPlayObjectDrawCache.get(placedObjects,{playing:true});
 const groups=planSculptDecorForView(objects,projection,scale);
 const {width,height}=dimensions();
 const viewport={minX:-pan.x/zoom,maxX:(width-pan.x)/zoom,minY:-pan.y/zoom,maxY:(height-pan.y)/zoom};
 const started=performance.now();
 const result=await sculptDecorPortions.prewarm(groups,{scale,viewport,resolveImage:resolveSculptDecorArt,
  isCurrent:()=>!signal?.aborted&&sculptWorldAreaId===area&&terrain===initialTerrain&&sculptDecorRasterScale()===scale&&cameraView().pitch===projection.pitch&&cameraView().shear===projection.shear,
  yieldFrame:()=>new Promise(resolve=>requestAnimationFrame(resolve))});
 if(!signal?.aborted)sculptAreaPreloadStatus={areaId:area,ms:performance.now()-started,...result};
}
// The list of painted objects is derived once per immutable sorted scene.
// Only candidates near the local hero split their normal sprite draw.
const paintedOcclusionObjects=new WeakMap();
function localPaintedOcclusionObjects(view,excluded=[]){
 if(!navActor)return [];
 const objects=sculptPlayObjectDrawCache.get(placedObjects,{playing:true});
 let painted=paintedOcclusionObjects.get(objects);
 if(!painted){painted=objects.filter(o=>o.occlusionMask&&!o.navigationOnly);paintedOcclusionObjects.set(objects,painted);}
 const foot=sculptCameraProject(view,navActor.x,navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise);
 const heroSize=(navigationActorVisual.targetHeight??48)*sculptAltitudeVisualState(navVisualLevel??navHeight()).heroScale;
 return painted.filter(o=>{
  if(excluded.includes(o.id))return false;
  const {rect,artShift}=sculptPlayVisualRectCache.get(o,terrain,{playing:true});
  const p=sculptCameraProject(view,rect.x,rect.y);
  const reach=Math.hypot(rect.width,rect.height)*(1+Math.abs(view.shear))+Math.abs(artShift)+heroSize*2;
  return Math.abs(p.x-foot.x)<=reach&&Math.abs(p.y-foot.y)<=reach;
 });
}
// Derived from the very same catalog used by navigationContext / Collision World.
// Cache only immutable scene geometry, never a hero position or a hit result.
let solidContactSource=null,solidContactCatalog=null,solidContactRects=new Map();
function solidContacts(){
  const catalog=activeSculptCollisionCatalog();
  if(solidContactSource!==placedObjects||solidContactCatalog!==catalog||!Object.isFrozen(placedObjects)){
    solidContactSource=placedObjects;solidContactCatalog=catalog;
    solidContactRects=new Map(resolveWorldObjectPlacements(placedObjects,catalog)
      .map(o=>[o.id,worldObjectObstacleRect(o)]).filter(([,rect])=>rect));
  }
  return solidContactRects;
}
function localSolidDecorBehindHero(){
  if(!navActor||currentInteriorArea())return [];
  const contacts=solidContacts(),objects=sculptPlayObjectDrawCache.get(placedObjects,{playing:true});
  const level=navHeight(),front=[];
  for(const object of objects){
    const rect=contacts.get(object.id);
    if(!solidDecorBehindHeroV1(object,rect,navActor))continue;
    const t=object.transform;
    // Do not change layering across elevation, on water or in interiors.
    if(Math.abs(sculptObjectSurfaceLevel(terrain,Math.floor(t.x/SCULPT_TILE.width),
      Math.floor(t.y/SCULPT_TILE.height))-level)>1e-6||
      sculptObjectWaterImmersionV1(object,terrain,SCULPT_TILE.width,SCULPT_TILE.height))continue;
    front.push(object);
  }
  return front;
}
function drawPreviewObjects(maxY=Infinity,minY=-Infinity,skipBridgeId=null,skipStairId=null,foregroundMaskIds=null,contactFrontIds=null){
  const objects=sculptPlayObjectDrawCache.get(placedObjects,{playing:navigationTesting});
  const projection=cameraView();
  if(!currentInteriorArea()&&sculptDecorPortionsEnabled()){
    const matrix=ctx.getTransform(),scale=sculptDecorRasterScale();
    // The Canvas implementation may round transform coefficients internally.
    // Use the same native DPR*zoom key for both depth passes and warmup;
    // refuse any truly different transform rather than changing quality.
    const close=v=>Math.abs(v-scale)<=Math.max(1,scale)*1e-6;
    if(close(matrix.a)&&close(matrix.d)&&scale>0&&matrix.b===0&&matrix.c===0&&Object.isFrozen(terrain)){
      const groups=planSculptDecorForView(objects,projection,scale);
      sculptDecorPortions.draw(ctx,groups,{minY,maxY,skipIds:[skipBridgeId,skipStairId,...(contactFrontIds??[])],viewport:previewObjectViewport,scale,padding:4/Math.max(.32,zoom),
        native:object=>drawPreviewObject(object,{projection,foregroundRailOnly:foregroundMaskIds?.has(object.id)===true}),resolveImage:resolveSculptDecorArt});
      return;
    }
  }
  // Sorted native depth list: skip earlier slices in logarithmic time.
  let first=0,last=objects.length;
  while(first<last){const mid=(first+last)>>>1;if(worldObjectDrawDepthV1(objects[mid])<=minY)first=mid+1;else last=mid;}
  for(let index=first;index<objects.length;index++){
    const object=objects[index];if(worldObjectDrawDepthV1(object)>maxY)break;
    if(object.id===skipBridgeId||object.id===skipStairId||contactFrontIds?.has(object.id))continue;
    const clip=!!currentInteriorArea()&&sculptInteriorBillboardKindV1(object.kind);
    if(clip){ctx.save();clipInteriorSprite(object.transform,projection);}
    drawPreviewObject(object,{projection,foregroundRailOnly:foregroundMaskIds?.has(object.id)===true});
    if(clip)ctx.restore();
  }
}
function refreshObjectOptions(){
  const current=$('object-definition').value;
  const definitions=availableObjects.filter(o=>o.kind===$('object-category').value&&
    (!o.id.startsWith('user.objectdef.')||localGraphicPlacementEnabled()));
  $('object-definition').replaceChildren(...definitions.map(o=>{
    const option=document.createElement('option');
    option.value=o.id;option.textContent=o.label;return option;
  }));
  if(definitions.some(o=>o.id===current))$('object-definition').value=current;
  // Stairs and bridges share native axis controls; stairs ascend along Y.
  const bridgeMode=$('object-category').value==='bridge';
  const stairMode=$('object-category').value==='stairs';
  const rampMode=$('object-category').value==='ramp';
  const passageMode=bridgeMode||stairMode||rampMode;
  $('object-scale-wrap').hidden=passageMode;
  $('object-bridge-length-wrap').hidden=!passageMode;
  $('object-bridge-width-wrap').hidden=!passageMode;
  $('object-bridge-length-wrap').firstChild.textContent=stairMode?'🪜 Longueur ':rampMode?'⛰️ Longueur ':'🌉 Longueur ';
  $('object-bridge-width-wrap').firstChild.textContent=stairMode?'🪜 Largeur ':rampMode?'⛰️ Largeur ':'🌉 Largeur ';
  $('object-scale').max=passageMode?'300':'120';
  $('object-bridge-length').setAttribute('aria-label',stairMode
    ?'Longueur de l’escalier, peut relier plusieurs hauteurs'
    :rampMode?'Longueur de la pente naturelle, pour relier deux niveaux réels'
    :'Longueur du pont sans élargir le passage');
  $('object-bridge-width').setAttribute('aria-label',stairMode
    ?'Largeur du passage dans l’escalier'
    :rampMode?'Largeur praticable de la pente naturelle'
    :'Largeur du pont sans allonger le passage');
  if(Number($('object-scale').value)>Number($('object-scale').max)){
    $('object-scale').value=$('object-scale').max;
    $('object-scale-value').textContent=$('object-scale').value+' %';
  }
  refreshObjectVariants();
}
function refreshObjectVariants(preferred=null){
  syncObjectScaleVariation();
  const definitionId=$('object-definition').value;
  const definition=activeSculptObjectCatalog().get(definitionId);
  const variants=sculptPreviewVariants(definitionId,activeSculptObjectCatalog());
  $('object-variant-wrap').hidden=variants.length===0;
  $('object-variant').replaceChildren(...variants.map(v=>{
    const option=document.createElement('option');
    option.value=v.id;option.textContent=v.label;return option;
  }));
  if(variants.length){
    const wanted=variants.find(v=>v.id===preferred)?.id??
      definition.visual.defaultVariantId??variants[0].id;
    $('object-variant').value=wanted;
  }
  objectLibraryPicker?.sync();objectLibraryLayoutControls?.sync();
}
function currentSculptAtmosphere(){
 return sculptLightingPreview!==undefined?sculptLightingPreview:
  (sculptWorldDraft?resolveAreaLightingV1(sculptWorldDraft,sculptWorldArea()):sculptStandaloneLighting);
}
// True when the open map keeps its own ambiance instead of the world's.
function sculptAreaOwnsLighting(){return !!sculptWorldArea()?.lighting;}
function currentSculptLighting(){const l=currentSculptAtmosphere();return l?.enabled===true?l:null;}
const lightingFieldNames=Object.keys(WORLD_LIGHTING_DEFAULT_V1);
const fogFieldNames=Object.keys(WORLD_FOG_DEFAULT_V1);
const weatherFieldNames=Object.keys(WORLD_WEATHER_DEFAULT_V1);
function syncSculptLightingControls(){
 if(!$('world-light-enabled'))return;
 const own=$('world-light-area-own');
 if(own){
  const area=sculptWorldDraft?sculptWorldArea():null;
  own.closest('label').hidden=!area;own.checked=sculptAreaOwnsLighting();
  $('world-light-scope').textContent=!area?'Réglages de la carte':own.checked?
   'Réglages de cette carte uniquement : '+(area.label??area.id):'Réglages communs à toutes les cartes sans ambiance propre';
 }
 const l=currentSculptLighting(),values=l??WORLD_LIGHTING_DEFAULT_V1;
 $('world-light-enabled').checked=!!l;$('world-light-fields').hidden=!l;
 for(const name of lightingFieldNames){const input=$('world-light-'+name);
  if(!input)continue;
  let value=values[name]??WORLD_LIGHTING_DEFAULT_V1[name];
  if(name==='directionDeg'&&values.autoShadowAnchor)value=(value+180)%360;
  if(input.type==='checkbox')input.checked=value;else input.value=String(value);
  const output=$('world-light-'+name+'-value');if(output)output.textContent=input.value+(name.endsWith('Deg')?'°':name.endsWith('Pct')?' %':'');
 }
 if($('world-light-direction-label'))$('world-light-direction-label').textContent=values.autoShadowAnchor?'Provenance de la lumière':'Direction des ombres';
 syncSculptFogControls();syncSculptWeatherControls();
}
function syncSculptWeatherControls(){
 if(!$('world-weather-precipitation'))return;
 const weather=currentSculptAtmosphere()?.weather??WORLD_WEATHER_DEFAULT_V1;
 $('world-weather-wind').checked=weather.windPct>0;
 // Without wind the slider keeps its force for the next time.
 for(const name of weatherFieldNames)if(name!=='windPct'||weather.windPct>0)$('world-weather-'+name).value=String(weather[name]);
 labelSculptWeatherControls();
}
function labelSculptWeatherControls(){
 $('world-weather-intensity').hidden=$('world-weather-precipitation').value==='none';
 $('world-weather-force').hidden=!$('world-weather-wind').checked;
 for(const name of ['intensityPct','windPct'])$('world-weather-'+name+'-value').textContent=$('world-weather-'+name).value+' %';
}
function readSculptWeatherControls(){
 if(!$('world-weather-precipitation'))return currentSculptAtmosphere()?.weather;
 labelSculptWeatherControls();
 return Object.fromEntries(weatherFieldNames.map(name=>[name,name==='windPct'&&!$('world-weather-wind').checked?0:$('world-weather-'+name).value]));
}
function syncSculptFogControls(){
 if(!$('world-fog-enabled'))return;
 const fog=currentSculptAtmosphere()?.fog??WORLD_FOG_DEFAULT_V1;
 $('world-fog-fields').hidden=!fog.enabled;
 for(const name of fogFieldNames){const input=$('world-fog-'+name);
  if(input.type==='checkbox')input.checked=fog[name];else input.value=String(fog[name]);
  const output=$('world-fog-'+name+'-value');if(output)output.textContent=input.value+(name.endsWith('Pct')?' %':'');
 }
}
function readSculptFogControls(){
 if(!$('world-fog-enabled'))return currentSculptAtmosphere()?.fog;
 const fog={};
 for(const name of fogFieldNames){const input=$('world-fog-'+name);
  fog[name]=input.type==='checkbox'?input.checked:input.type==='range'?Number(input.value):input.value;
  const output=$('world-fog-'+name+'-value');if(output)output.textContent=input.value+(name.endsWith('Pct')?' %':'');
 }
 return fog;
}
function readSculptLightingControls(){
 const raw={enabled:$('world-light-enabled').checked,fog:readSculptFogControls(),weather:readSculptWeatherControls()};
 for(const name of lightingFieldNames){const input=$('world-light-'+name);
  if(!input){raw[name]=currentSculptLighting()?.[name]??WORLD_LIGHTING_DEFAULT_V1[name];continue;}
  raw[name]=input.type==='checkbox'?input.checked:input.type==='range'?Number(input.value):input.value;
  const output=$('world-light-'+name+'-value');if(output)output.textContent=input.value+(name.endsWith('Deg')?'°':name.endsWith('Pct')?' %':'');
 }
 if(raw.autoShadowAnchor)raw.directionDeg=(raw.directionDeg+180)%360;
 return normalizeWorldLightingV1(raw);
}
function setSculptAreaLighting(lighting){
 const areaId=sculptWorldAreaId;
 sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,areas:sculptWorldDraft.areas.map(a=>{
  if(a.id!==areaId)return a;
  const {lighting:_previous,...rest}=a;
  return lighting===null?rest:{...rest,lighting:normalizeAreaLightingV1(lighting)??{enabled:false}};
 })});
}
function commitSculptLighting(next){
 if(sculptPlayActive)return;
 sculptLightingPreview=undefined;
 if(sculptWorldDraft&&sculptAreaOwnsLighting())setSculptAreaLighting(next??{enabled:false});
 else if(sculptWorldDraft)sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,lighting:next});
 else sculptStandaloneLighting=next;
 syncSculptLightingControls();
 refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
 scheduleDraw();
}
if($('world-light-enabled')){
 $('world-light-enabled').addEventListener('change',()=>commitSculptLighting(readSculptLightingControls()));
 for(const name of lightingFieldNames){const input=$('world-light-'+name);
  if(!input)continue;
  if(name==='autoShadowAnchor'){
   input.addEventListener('change',()=>{
    if(sculptPlayActive)return;
    // Change the display convention, not the already authored light vector.
    const direction=$('world-light-directionDeg');
    direction.value=String((Number(direction.value)+180)%360);
    commitSculptLighting(readSculptLightingControls());
   });continue;
  }
  input.addEventListener('input',()=>{if(sculptPlayActive)return;sculptLightingPreview=readSculptLightingControls();scheduleDraw();});
  input.addEventListener('change',()=>commitSculptLighting(readSculptLightingControls()));
 }
 for(const input of [...fogFieldNames.map(name=>$('world-fog-'+name)),...['wind',...weatherFieldNames].map(name=>$('world-weather-'+name))]){
  if(!input)continue;
  input.addEventListener('input',()=>{if(sculptPlayActive)return;sculptLightingPreview=readSculptLightingControls();scheduleDraw();});
  input.addEventListener('change',()=>commitSculptLighting(readSculptLightingControls()));
 }
 $('world-light-area-own')?.addEventListener('change',event=>{
  if(sculptPlayActive||!sculptWorldDraft||!sculptWorldArea()){syncSculptLightingControls();return;}
  sculptLightingPreview=undefined;
  // Start from what the map shows now; unticking returns to the world settings.
  setSculptAreaLighting(event.target.checked?(sculptWorldDraft.lighting??{enabled:false}):null);
  syncSculptLightingControls();
  refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
  scheduleDraw();
 });
 $('world-light-reset').addEventListener('click',()=>commitSculptLighting(normalizeWorldLightingV1({enabled:false,fog:currentSculptAtmosphere()?.fog,weather:currentSculptAtmosphere()?.weather})));
 syncSculptLightingControls();
}
const emptyWorldShadowProfiles=Object.freeze([]);
function currentWorldShadowProfiles(){
 return sculptWorldDraft?(sculptWorldDraft.objectShadowProfiles??emptyWorldShadowProfiles):sculptStandaloneShadowProfiles;
}
function selectedShadowVisualAssetId(){
 const selected=placedObjects.find(item=>item.id===objectSelectedId);
 if(!selected)return null;
 return resolveWorldObjectPlacements([selected],activeSculptObjectCatalog())[0]?.visual?.assetId??null;
}
function changeWorldShadowProfiles(next){
 if(sculptWorldDraft){
   // The editor draft is the SAME world record written by the existing
   // WorldBuilder handoff. No per-map shadow table or storage key is created.
   sculptWorldDraft=createWorldBuilderDraft({...sculptWorldDraft,
     objectShadowProfiles:next});
 }else sculptStandaloneShadowProfiles=next;
 scheduleDraw();
}
function commitShadowModelProfile(rawShadow){
 const assetId=selectedShadowVisualAssetId();
 if(!assetId)return false;
 const before=currentWorldShadowProfiles();
 const next=setWorldObjectShadowProfileV1(before,assetId,rawShadow);
 if(JSON.stringify(next)===JSON.stringify(before))return false;
 shadowProfileHistory.push(before);
 if(shadowProfileHistory.length>40)shadowProfileHistory.shift();
 shadowProfileRedo=[];
 changeWorldShadowProfiles(next);
 refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
 return true;
}
function updateShadowModelHistoryButtons(){
 const model=$('object-shadow-scope')?.value==='model';
 $('object-shadow-profile-undo').hidden=!model;
 $('object-shadow-profile-redo').hidden=!model;
 $('object-shadow-profile-undo').disabled=!shadowProfileHistory.length;
 $('object-shadow-profile-redo').disabled=!shadowProfileRedo.length;
}
function readSelectedObjectShadowControlsV1(){
 if(!$('object-shadow-details')||$('object-shadow-mode').value!=='custom')return null;
 return normalizeWorldObjectShadowSettingsV1({
  mode:'custom',
  widthPct:Number($('object-shadow-width').value),
  heightPct:Number($('object-shadow-height').value),
  offsetXPct:Number($('object-shadow-x').value),
  offsetYPct:Number($('object-shadow-y').value),
  opacityPct:Number($('object-shadow-opacity').value),
  rotationDeg:Number($('object-shadow-rotation').value)
 });
}
function refreshSelectedObjectShadowControlsV1(selected){
 const details=$('object-shadow-details');
 // V80 is a frozen legacy editor which intentionally has no new panel.
 if(!details)return;
 const kind=selected?activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind:null;
 const allowed=!!selected&&!['bridge','stairs','ramp','waterfall','water','ground','portal'].includes(kind);
 details.hidden=!allowed;
 if(shadowControlsOwnerId!==selected?.id){
  details.open=false; // Collapse again on a different selected object.
  shadowControlsOwnerId=selected?.id??null;
  $('object-shadow-scope').value='object';
 }
 const automatic=currentSculptLighting()?.autoShadowAnchor===true;
 for(const id of ['scope','mode','reset','width','height','x','y','opacity','rotation']){
  $('object-shadow-'+id).disabled=automatic;
 }
 if(automatic){
  $('object-shadow-fields').hidden=true;
  $('object-shadow-summary').textContent='Auto · éclairage mondial';
  $('object-shadow-scope-info').textContent='Ancrage par les pixels et direction mondiale. Les anciens réglages sont conservés : désactive le mode automatique dans Éclairage et ambiance pour les retrouver.';
  $('object-shadow-profile-undo').hidden=true;
  $('object-shadow-profile-redo').hidden=true;
  return;
 }
 const model=$('object-shadow-scope').value==='model';
 const assetId=selectedShadowVisualAssetId();
 const modelValue=worldObjectShadowProfileForAssetV1(currentWorldShadowProfiles(),assetId);
 const shadow=model?modelValue:normalizeWorldObjectShadowSettingsV1(selected?.overrides?.shadow);
 const matches=assetId?placedObjects.filter(o=>
  resolveWorldObjectPlacements([o],activeSculptObjectCatalog())[0]?.visual?.assetId===assetId):[];
 const exceptions=matches.filter(o=>!!o.overrides?.shadow).length;
 $('object-shadow-scope-info').textContent=model
  ?'Tous les objets de ce visuel dans le monde ('+matches.length+
    ' sur cette carte). '+(exceptions?exceptions+' exception(s) individuelles conservées.':
    'Les nouveaux objets identiques suivront aussi ce réglage.')
  :'Ce réglage reste propre à l’objet sélectionné. Le profil du modèle sert de valeur par défaut.';
 $('object-shadow-mode').value=shadow?'custom':'auto';
 for(const [control,key] of [
  ['width','widthPct'],['height','heightPct'],['x','offsetXPct'],
  ['y','offsetYPct'],['opacity','opacityPct'],['rotation','rotationDeg']
 ]){
  const input=$('object-shadow-'+control);
  input.value=String((shadow??(!model?modelValue:null)??WORLD_OBJECT_SHADOW_DEFAULT_V1)[key]??0);
  $('object-shadow-'+control+'-value').textContent=input.value+(control==='rotation'?'°':' %');
 }
 $('object-shadow-fields').hidden=!shadow;
 $('object-shadow-summary').textContent=(model?'Modèle · ':'')+(shadow?'Personnalisée':(!model&&modelValue?'Héritée du modèle':'Auto'));
 updateShadowModelHistoryButtons();
}
function syncObjectSelectedControls(){
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  const depthControl=$('object-depth-z');
  if(depthControl){
    $('object-depth-wrap').hidden=!selected;
    const defaultZ=worldObjectDefaultDepthZV1(selected?activeSculptObjectCatalog().get(selected.objectDefinitionId):null);
    depthControl.value=String(selected?.transform.z??defaultZ);
    $('object-depth-value').textContent=depthControl.value;
    $('object-depth-reset').textContent='Rétablir Auto ('+defaultZ+')';
  }
  const mountButton=$('object-mount-wall');
  if(mountButton)mountButton.hidden=!wallMountCandidate(selected);
  const wallItem=selectedInteriorArt();
  const wallSize=$('object-wall-size-wrap');
  if(wallSize){wallSize.hidden=!wallItem;if(wallItem){$('object-wall-size').value=String(wallItem.size);$('object-wall-size-value').textContent=String(wallItem.size);}}
  syncObjectImmersionControlsV1(selected);
  syncObjectLift3DControlsV1(selected);
  objectInteractionControls?.sync(selected);
  objectOcclusionControls?.sync();
  championArenaControls?.refresh();
  refreshSelectedObjectShadowControlsV1(selected);
  const stairSelected=!!selected&&
    activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind==='stairs';
  if(stairTraceMode&&(!stairSelected||stairTraceOwnerId!==objectSelectedId)){
    stairTraceMode=false;stairTraceStart=null;stairTraceGesture=null;
  }
  $('object-stair-path').hidden=!stairSelected;
  if(!stairSelected)$('object-stair-path').open=false;
  if(stairSelected){
    $('object-stair-trace').textContent=stairTraceMode
      ?'✕ Annuler le tracé en cours':'✏️ Tracer pied → sommet sur la carte';
    $('object-stair-path-status').textContent=selected.overrides.stairTraversal
      ?'Passage ajusté sur cet escalier.':'Passage automatique du visuel actif.';
  }
  const selectedDef=selected?activeSculptObjectCatalog().get(selected.objectDefinitionId):null;
  const buildingSelected=!!selected&&selectedDef?.kind==='building'&&!activeInteriorId;
  $('object-open-interior').hidden=!buildingSelected;
  $('object-interior-link').hidden=!buildingSelected;
  $('interior-house-link-info').hidden=!buildingSelected;
  if(buildingSelected){
    const linked=sculptWorldDraft
      ?sculptWorldDraft.portals.some(p=>p.sourceAreaId===sculptWorldAreaId&&
        p.trigger?.kind==='object-anchor'&&p.trigger.objectId===selected.id)
      :sculptInteriors.some(e=>e.buildingId===selected.id);
    $('object-open-interior').textContent=linked?'🏠 Modifier son intérieur lié':
      '🏠 Créer et lier un intérieur à cette maison';
    $('interior-house-link-info').textContent=linked?
      'Intérieur lié à la porte : un seul passage World Builder, sans deuxième réglage.':
      'Associe la porte sur cette carte : l’intérieur, le retour et les points d’arrivée seront enregistrés automatiquement dans World Builder.';
    // Legacy scene templates are for standalone Sculpt only. Never insert
    // their independent Portal graph into an authored world.
    $('object-interior-template').parentElement.hidden=!!sculptWorldDraft;
    if($('object-interior-template-hint'))$('object-interior-template-hint').hidden=!!sculptWorldDraft;
    const worldOptions=$('object-world-interior-options'),targetPicker=$('object-world-interior-target');
    if(worldOptions)worldOptions.hidden=!sculptWorldDraft||linked;
    if(worldOptions&&!worldOptions.hidden&&targetPicker){
      const previous=targetPicker.value;
      const targets=sculptWorldDraft.areas.filter(a=>a.kind==='interior'&&a.id!==sculptWorldAreaId&&
        Number.isInteger(a.width/SCULPT_WORLD_TILE.width)&&Number.isInteger(a.height/SCULPT_WORLD_TILE.height)&&
        a.width/SCULPT_WORLD_TILE.width>=8&&a.width/SCULPT_WORLD_TILE.width<=SCULPT_WORLD_LIMIT.width&&
        a.height/SCULPT_WORLD_TILE.height>=8&&a.height/SCULPT_WORLD_TILE.height<=SCULPT_WORLD_LIMIT.height);
      targetPicker.replaceChildren(new Option('Créer une nouvelle carte intérieure',''),
        ...targets.map(a=>new Option(a.label??('Intérieur '+(sculptWorldDraft.areas.indexOf(a)+1)),a.id)));
      if(targets.some(a=>a.id===previous))targetPicker.value=previous;
      $('object-world-interior-size').hidden=!!targetPicker.value;
    }
  }
  if(!selected){objectSelectedId=null;$('object-selected').textContent=wallItem?'Décoration murale sélectionnée':'Aucun objet sélectionné';return;}
  const def=selectedDef;
  $('object-category').value=def.kind;refreshObjectOptions();
  $('object-definition').value=def.id;
  refreshObjectVariants(selected.overrides.visualVariantId);
  objectLibraryPicker?.sync({reveal:true});
  $('object-scale').value=String(Math.round(selected.transform.scaleX*100));
  $('object-scale-value').textContent=$('object-scale').value+' %';
  $('object-bridge-length').value=String(Math.round((['stairs','ramp'].includes(def.kind)?selected.transform.scaleY:selected.transform.scaleX)*100));
  $('object-bridge-width').value=String(Math.round((['stairs','ramp'].includes(def.kind)?selected.transform.scaleX:selected.transform.scaleY)*100));
  $('object-bridge-length-value').textContent=$('object-bridge-length').value+' %';
  $('object-bridge-width-value').textContent=$('object-bridge-width').value+' %';
  $('object-rotation').value=String(Math.round(selected.transform.rotationDeg));
  $('object-rotation-value').textContent=$('object-rotation').value+'°';
  if($('object-flip-x'))$('object-flip-x').checked=selected.transform.flipX===true;
  $('object-selected').textContent='Sélection : '+def.label+' ('+selected.id+')';
}
function syncObjectLift3DControlsV1(selected){
 const panel=$('object-lift3d-details');
 if(!panel)return;
 panel.hidden=!selected||!worldObjectSupportsLift3DV1(activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind);
 $('object-lift3d').value=String(selected?.overrides.lift3d??0);
 $('object-lift3d-value').textContent=$('object-lift3d').value+' %';
}
function syncObjectImmersionControlsV1(selected){
 const panel=$('object-immersion-details');
 if(!panel)return;
 const kind=selected?activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind:null;
 panel.hidden=!selected||!worldObjectSupportsImmersionV1(kind);
 if(panel.hidden)return;
 for(const [key,fallback] of Object.entries(WORLD_OBJECT_IMMERSION_DEFAULT_V1)){
  const input=$('object-immersion-'+key);
  input.value=String(selected.overrides.immersion?.[key]??fallback);
  $('object-immersion-'+key+'-value').textContent=input.value+' %';
 }
}
function wallMountCandidate(selected){
  if(!selected||!currentInteriorArea()||selected.overrides?.interaction)return null;
  const object=resolveWorldObjectPlacement(selected,activeSculptObjectCatalog());
  if(!object?.visual?.assetId?.startsWith('object.')||
     !(/decor|furniture|prop/.test(object.kind)||object.visual.assetId.startsWith('object.decor.')))return null;
  return object;
}
function mountSelectedObjectOnWall(){
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  const object=wallMountCandidate(selected),area=currentInteriorArea();
  if(!object||!area)return;
  try{
    const edges=interiorEnvelopeEdges(worldAreaBoundaryPoints(area));
    const point=object.transform;
    // Prefer the visible horizontal rear wall for standing window artwork.
    const edge=edges.filter(e=>Math.abs(e.b.x-e.a.x)>1).sort((a,b)=>
      Math.abs((a.a.y+a.b.y)/2-point.y)-Math.abs((b.a.y+b.b.y)/2-point.y))[0]??edges[0];
    if(!edge)throw Error('Aucun mur visible');
    const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,length=Math.hypot(dx,dy);
    const size=Math.max(12,Math.min(144,length,(object.baseSize?.width??62)*point.scaleX));
    const along=((point.x-edge.a.x)*dx+(point.y-edge.a.y)*dy)/length;
    const position=length>size?Math.max(0,Math.min(1,(along-size/2)/(length-size))):.5;
    const items=[...(area.wallDecorations??[]),{assetId:object.visual.assetId,edge:edge.index,
      position,elevation:.55,size}];
    const next=removeSculptPreviewObject(placedObjects,selected.id,activeSculptObjectCatalog());
    if(!allowWorldLinkedObjects(next))return;
    if(sculptWorldCurrentInterior())commitWorldInteriorAreaPatch({objects:next,wallDecorations:items});
    else{
      const entry=currentSculptInterior();
      const updated=normalizeWorldArea({...area,wallDecorations:items});
      sculptInteriors=Object.freeze(sculptInteriors.map(e=>e===entry?updateSculptInterior(e,{area:updated,objects:next}):e));
    }
    // A transfer must not let ground-only undo resurrect the same object.
    placedObjects=next;objectHistory=[];objectRedo=[];objectSelectedId=null;
    updateObjectCount();syncObjectSelectedControls();
    setInteriorInspectorOpen(false);
    $('object-action').value='select';
    selectInteriorArt(items.length-1);
    status('Objet accroché au mur · glisse directement pour le positionner');
  }catch(error){status(error.message);}
}
$('object-mount-wall')?.addEventListener('click',mountSelectedObjectOnWall);
function editSelectedObject(patch){
  if(!$('object-palette').hidden&&objectSelectedId){
    const changed=updateSculptPreviewObject(placedObjects,objectSelectedId,patch,activeSculptObjectCatalog());
    if(objectCommit(changed)){
      syncObjectSelectedControls();
      status('Objet modifié · Annuler disponible · Exporter scène pour conserver');
    }
  }
}
function updateObjectCount(){
  $('object-count').textContent=placedObjects.length+' / '+SCULPT_OBJECT_LIMIT+' objet(s) sur le relief';
  $('object-undo').disabled=objectHistory.length===0;
  $('object-redo').disabled=objectRedo.length===0;
  if(objectSelectedId&&!placedObjects.some(o=>o.id===objectSelectedId))objectSelectedId=null;
  scheduleDraw();
}
// A linked house remains a single WorldArea object, referenced by its
// canonical Portal trigger and possibly a destination Spawn. Removing it
// in Object authoring must be refused NOW, not one hour later on Save.
function worldLinkedBuildingWouldDisappear(next){
  if(!sculptWorldDraft||!sculptWorldAreaId)return null;
  const area=sculptWorldDraft.areas.find(a=>a.id===sculptWorldAreaId);
  const linkedIds=new Set([
    ...(sculptWorldDraft.portals??[])
      .filter(p=>p.sourceAreaId===sculptWorldAreaId&&p.trigger?.kind==='object-anchor')
      .map(p=>p.trigger.objectId),
    ...(area?.spawns??[])
      .filter(spawn=>spawn.anchor?.kind==='building-door')
      .map(spawn=>spawn.anchor.objectId)
  ]);
  if(!linkedIds.size)return null;
  const buildings=resolveWorldObjectPlacements(next,activeSculptObjectCatalog())
    .filter(object=>object.kind==='building');
  return [...linkedIds].find(id=>!buildings.some(object=>object.id===id))??null;
}
function allowWorldLinkedObjects(next){
  const id=worldLinkedBuildingWouldDisappear(next);
  if(!id)return true;
  status('Objet conservé : ce bâtiment possède un passage ou une arrivée liée. '+
    'Supprime ou déplace d’abord le passage dans World Builder.');return false;
}
function objectCommit(next){
  if(next===placedObjects)return false;
  if(next.length===placedObjects.length&&next.every((o,i)=>o===placedObjects[i]))return false;
  if(!allowWorldLinkedObjects(next))return false;
  objectHistory.push(placedObjects);if(objectHistory.length>40)objectHistory.shift();
  objectRedo=[];placedObjects=next;updateObjectCount();return true;
}
// Surface authoring reuses WorldSurface v3; only this UI owns undo/redo.
function sculptGroundPaintIds(targetSurface){
  const ids=new Set([...targetSurface.routes,...targetSurface.zones].map(f=>f.materialId));
  for(const r of targetSurface.routes)if(r.border?.enabled)for(const id of [r.border.left?.assetId,r.border.right?.assetId])if(id)ids.add(id);
  const edge={snow:'ground.snow',sand:'ground.sand',mountain:'ground.mountain_rock',forest:'grass.forest',plain:'grass.forest'};
  if(edge[targetSurface.baseTerrainFamilyId])ids.add(edge[targetSurface.baseTerrainFamilyId]);
  return [...ids];
}
function loadReliefImages(next){
  for(const id of reliefPersonalMaterials(next)){
    if(sphereWallImages[id]||!activeSculptMaterialRegistry().resolve(id))continue;
    imageFor(id).then(texture=>{
      if(!texture||sphereWallImages[id]===texture)return;
      sphereWallImages[id]=texture;sphereTexturesLoaded++;navTerrainCache=null;scheduleDraw();
    });
  }
}
function reliefFinish(){
  const topMaterial=$('sphere-top-material')?.value||undefined;
  const wallMaterial=$('sphere-wall-material').value;
  return {topMaterial,wallMaterial};
}
function gridFinish(){
  return currentInteriorArea()&&$('room-flank')?reliefFinish():{};
}
function loadSurfacePaintAssets(targetSurface=surface){
  loadReliefImages(terrain);
  const usedBorders=new Set(targetSurface.routes.flatMap(r=>r.border?.enabled?[r.border.left?.assetId,r.border.right?.assetId]:[]));
  const borderPending=[];
  for(const asset of ROAD_BORDER_ASSETS){
    if(!usedBorders.has(asset.id)||surfacePaintImages.has(asset.id))continue;
    if(!roadBorderImagePromises.has(asset.id)){
      const urls=asset.paths??[asset.path];
      roadBorderImagePromises.set(asset.id,Promise.all(urls.map(url=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=url;}))));
    }
    borderPending.push(roadBorderImagePromises.get(asset.id).then(imgs=>{
      if(imgs.every(Boolean)){surfacePaintImages.set(asset.id,imgs);if(sculptGroundPaintIds(surface).includes(asset.id)){navTerrainCache=null;fringeRasterCache.clear();scheduleDraw();}}
      else {roadBorderImagePromises.delete(asset.id);status('Bordure non chargée : '+asset.label);}
    }));
  }
  const used=new Set([...targetSurface.routes,...targetSurface.zones].map(f=>f.materialId));
  // The outside rendering is visual only, but snow (or another semantic base)
  // needs the SAME existing texture even on legacy grass-backed WorldAreas.
  const edgeMaterials={snow:'ground.snow',sand:'ground.sand',
    mountain:'ground.mountain_rock',forest:'grass.forest',plain:'grass.forest'};
  if(edgeMaterials[targetSurface.baseTerrainFamilyId])
    used.add(edgeMaterials[targetSurface.baseTerrainFamilyId]);
  const pending=[];
  for(const meta of [...SCULPT_SURFACE_MATERIALS,...personalSurfaceChoices()]){
    if(!used.has(meta.id)||surfacePaintImages.has(meta.id))continue;
    pending.push(imageFor(meta.id,meta.assetKind).then(texture=>{
      if(!texture)return;
      surfacePaintImages.set(meta.id,texture);if(sculptGroundPaintIds(surface).includes(meta.id)){navTerrainCache=null;
      fringeRasterCache.clear();scheduleDraw();}
    }));
  }
  // The map launch may await the exact existing surface image promises;
  // edits still use the same asynchronous image registry and cache.
  return Promise.all([...pending,...borderPending]);
}
function syncBaseGroundShortcut(){
  const shortcut=$('base-ground-shortcut'),select=$('material');
  if(!select)return;
  const id=displayedBaseMaterialId();
  if(!activeInteriorId&&!sculptWorldCurrentInterior())select.value=id;
  const label=[...select.options].find(option=>option.value===id)?.textContent
    ??activeSculptMaterialRegistry().resolve(id)?.label;
  if(shortcut)shortcut.textContent='🌍 Sol : '+(label??'de base');
}
function updateSurfaceCount(){
  syncBaseGroundShortcut();
  // UI reads the same WorldSurface as the painter, undo and scene import.
  if(surfaceBaseFamilySelect)surfaceBaseFamilySelect.value=surface.baseTerrainFamilyId;
  const count=surface.routes.length+surface.zones.length;
  $('surface-count').textContent=count+' route(s) / zone(s) peintes';
  $('surface-undo').disabled=!surfaceHistory.length;
  $('surface-redo').disabled=!surfaceRedo.length;
  roadEditControls?.refresh();navTerrainCache=null;scheduleDraw();
}
function surfaceCommit(next){
  if(JSON.stringify(next)===JSON.stringify(surface))return false;
  surfaceHistory.push(surface);if(surfaceHistory.length>40)surfaceHistory.shift();
  surfaceRedo=[];surface=next;
  loadSurfacePaintAssets();updateSurfaceCount();
  status('Peinture enregistrée sur la scène · exporter la scène pour sauvegarder');
  return true;
}
function commitSurfacePath(points,curve=false){
  const selectedMaterial=$('surface-material').value;
  const materialId=curve&&resolveSculptSurfaceMaterial(selectedMaterial,activeSculptMaterialRegistry())?.kind!=='route'?'road.dirt':selectedMaterial;
  const knots=curve?routeKnotsFromPoints(points,{width:terrain.width*SCULPT_TILE.width,height:terrain.height*SCULPT_TILE.height}):null;
  const before=surface;
  const changed=appendSculptSurfaceStroke(surface,{materialId,terrainFamilyId:surfacePaintFamilySelect?.value,points,
    width:Number($('surface-width').value)*SCULPT_TILE.width,brushShape:curve?'round':($('surface-brush-shape')?.value??'round'),
    ...(resolveSculptSurfaceMaterial(materialId,activeSculptMaterialRegistry())?.kind==='route'?{border:roadEditControls?.border(),knots}:{} )},activeSculptMaterialRegistry());
  if(!surfaceCommit(changed)&&before.routes.length+before.zones.length>=80)status('Limite de tracés atteinte. Efface un tracé avant de continuer.');
}
roadEditControls=createRoadEditControls({getSurface:()=>surface,commit:surfaceCommit,redraw:scheduleDraw,status,
  getBounds:()=>({width:terrain.width*SCULPT_TILE.width,height:terrain.height*SCULPT_TILE.height}),getRegistry:activeSculptMaterialRegistry});
roadEditControls?.setCurveFinish(points=>commitSurfacePath(points,true));
roadEditControls?.refresh();
function setSurfaceEditing(active){
  if(active&&navigationMaskEditing)setNavigationMaskEditing(null);
  if(active&&sculptSettingsPanel)sculptSettingsPanel.open=false;
  if(active&&interiorConnectorMode)setInteriorConnectorMode(false);
  if(active&&interiorDoorMoving)setInteriorDoorMoving(false);
  if(active&&interiorWallMode)setInteriorWallMode(null);
  if(active&&objectEditing)setObjectEditing(false);
  if(active&&navigationTesting)setNavigationTesting(false);
  surfaceEditing=!!active;
  if(!surfaceEditing){surfaceDrawing=false;surfaceGesture=null;surfaceStrokePoints=[];surfaceLastCell='';roadEditControls?.clear();}
  document.body.classList.toggle('surface-editing',surfaceEditing);
  $('surface-palette').hidden=!surfaceEditing;
  $('mode-surface').classList.toggle('active',surfaceEditing);
  $('mode-surface').setAttribute('aria-pressed',String(surfaceEditing));
  for(const domain of ['ground','water']){
    $('mode-'+domain).classList.toggle('active',!surfaceEditing&&editorKind===domain);
    $('mode-'+domain).setAttribute('aria-pressed',String(!surfaceEditing&&editorKind===domain));
  }
  if(surfaceEditing){
    $('active-tool-label').textContent='Textures · dessiner route ou zone';
    status('Pinceau textures : touche ou trace une ligne sur le relief');
    loadSurfacePaintAssets();
  }else $('active-tool-label').textContent=editorKind+' · '+selectedMode;
  updatePrecisionActions();scheduleDraw();
}
surfaceBaseFamilySelect?.addEventListener('change',()=>{
  surfaceCommit(normalizeSculptSurface({...surface,
    baseTerrainFamilyId:surfaceBaseFamilySelect.value},activeSculptMaterialRegistry()));
});
$('surface-brush-shape')?.addEventListener('change',scheduleDraw);
$('surface-material').addEventListener('change',()=>{
  // Suggest a family only before the author deliberately selects one.
  // Example: painting another grass texture must NOT erase "Haute herbe".
  const family=sculptEncounterFamilyForMaterial($('surface-material').value,activeSculptMaterialRegistry());
  if(!sculptPaintFamilyManuallyChosen&&family&&surfacePaintFamilySelect)
    surfacePaintFamilySelect.value=family;
});
$('surface-configure-encounters')?.addEventListener('click',()=>{
  setSculptEncounterEditorOpen(true);
});
$('surface-align-families')?.addEventListener('click',()=>{
  // Legacy authored maps are never rewritten at import. The user chooses an
  // undoable migration if visual snow/road and encounter family disagree.
  const aligned=alignSculptSurfaceEncounterFamilies(surface,activeSculptMaterialRegistry());
  if(surfaceCommit(aligned))
    status('Familles de rencontres alignées sur les textures · ↶ Texture pour annuler');
  else status('Les familles de rencontres correspondent déjà aux textures connues');
});
$('surface-width').addEventListener('input',()=>{
  $('surface-width-value').textContent=$('surface-width').value+' cases';
});
$('surface-undo').addEventListener('click',()=>{
  if(!surfaceHistory.length)return;
  surfaceRedo.push(surface);surface=surfaceHistory.pop();roadEditControls?.clear();
  updateSurfaceCount();
});
$('surface-redo').addEventListener('click',()=>{
  if(!surfaceRedo.length)return;
  surfaceHistory.push(surface);surface=surfaceRedo.pop();roadEditControls?.clear();
  loadSurfacePaintAssets();updateSurfaceCount();
});
window.__sculptSurfaceProbe=()=>Object.freeze({
  active:surfaceEditing,
  routes:surface.routes.length,zones:surface.zones.length,
  baseTerrainFamilyId:surface.baseTerrainFamilyId,
  features:[...surface.routes,...surface.zones].map(f=>({
    id:f.id,materialId:f.materialId,terrainFamilyId:f.terrainFamilyId,width:f.width,points:f.points.length,
    ...(f.border?{border:f.border}:{}),...(f.knots?{knots:f.knots.length}: {})
  })),
  texturesLoaded:[...surfacePaintImages.keys()],
  undoCount:surfaceHistory.length
});

// Actor definitions, visuals and asset paths are owned by Capture,
 // while this sculpt preview stores only native WorldActorPlacement references.
// NPCs and Capture assets share the existing renderer, never their databases.
function npcFrameReferences(def){
 const a=def.mapVisual.animation;
 return [def.mapVisual.assetId,...(a.mode==='frames'?[...a.idle,...a.walk]:
  a.mode==='directions'?Object.values(a.directions).flat():[])];
}
async function loadCaptureActorCatalog(){
 if(npcCatalogRefreshPending)return;
 npcCatalogRefreshPending=true;
 let newResolver=null,newLoader=null,newPreparer=null;
 try{
   let source=null,sourceError=null;
   try{source=await createCaptureActorPreviewProviderV1();}
   catch(error){sourceError=error;}
   const generic=demoActorAsset?Object.freeze({
     id:'exploration:npc:generic-v1',displayName:'PNJ générique (voyageur)',
     role:'npc',mapVisual:normalizeMapActorVisual({
       assetId:demoActorAsset.id,role:'npc',targetHeight:62})
   }):null;
   const authored=await authoredNpcStore.list();
   newResolver=createUserNpcAssetResolverV1(authored);
   const originalAssets=[...(source?.listAssets()??[]),...(generic?[demoActorAsset]:[])];
   const assets=Object.freeze([...originalAssets,...newResolver.list()]);
   const definitions=Object.freeze([...(source?.listDefinitions()??[]),
     ...(generic?[generic]:[]),...authored.map(record=>Object.freeze({
       ...record,displayName:record.name
     }))]);
   const byId=new Map(definitions.map(def=>[def.id,def]));
   const assetById=new Map(assets.map(asset=>[asset.id,asset]));
   const provider=Object.freeze({
     listAssets:()=>assets,listDefinitions:()=>definitions,
     resolveDefinition:id=>byId.get(id)??null,
     resolveAsset:id=>assetById.get(id)??null
   });
   newLoader=createImageAssetLoader({resolveAsset:createMapActorAssetResolver(assets)});
   const loaded=await newLoader.load(assets.map(asset=>asset.id));
   if(loaded.ready!==assets.length||loaded.missing||loaded.errors)
     throw Error('Images Capture/PNJ indisponibles : '+JSON.stringify(loaded));
   newPreparer=createMapActorVisualPreparer({imageLoader:newLoader});
   const prepared=newPreparer.prepare(originalAssets.map(a=>a.id));
   if(prepared.ready!==originalAssets.length||prepared.errors)
     throw Error('Préparation visuelle Capture impossible');
   for(const record of authored){
     const ids=npcFrameReferences(record);
     const result=newPreparer.prepare(ids,{
       preserveCanvas:record.mapVisual.animation.mode!=='image'
     });
     if(result.ready!==ids.length||result.errors)
       throw Error('Sprites du PNJ '+record.name+' non préparés');
   }
   const prior={resolver:npcMediaResolver,loader:captureActorImageLoader,
     preparer:captureActorPreparer};
   const definitionsArrived=placedActors.some(actor=>
     !captureActorProvider?.resolveDefinition(actor.actorDefinitionId)&&
     provider.resolveDefinition(actor.actorDefinitionId));
   captureActorProvider=provider;
   refreshActorMapList();
   captureActorRenderer=createMapActorRenderer({preparedVisuals:newPreparer});
   captureActorImageLoader=newLoader;
   captureActorPreparer=newPreparer;
   npcMediaResolver=newResolver;
   authoredNpcRecords=Object.freeze(authored.filter(record=>record.archived!==true));
   newResolver=null;newLoader=null;newPreparer=null;
   prior.preparer?.dispose();prior.loader?.dispose();prior.resolver?.dispose();
   if(navigationTesting){
     // The first runtime reset may have occurred before the local NPC catalog
     // existed. Sync also works with zero entries, preserving live NPC state.
     npcWanderRuntime.sync(npcActorsWithDefinitions());
     if(definitionsArrived&&!navTrainerArrivalPending)navTrainerReadinessPending=true;
     updateNpcInteraction();
   }
   // Selection is allowed to change while Capture/IndexedDB assets load.
   // Read the chosen definition at COMMIT time, not before the await chain:
   // otherwise a completed background refresh silently restores the generic
   // actor after the user picked an authored NPC from the visual gallery.
   const chosen=$('actor-definition').value;
   const placeableDefinitions=definitions.filter(def=>def.archived!==true||placedActors.some(actor=>actor.actorDefinitionId===def.id));
   $('actor-definition').replaceChildren(...placeableDefinitions.map(def=>{
     const opt=document.createElement('option');
     opt.value=def.id;opt.textContent=(def.displayName||def.id)+' · '+def.role;
     return opt;
   }));
   $('actor-definition').disabled=!placeableDefinitions.length;
   if(placeableDefinitions.some(def=>def.id===chosen))$('actor-definition').value=chosen;
   const missingNpcRefs=[...new Set(placedActors
     .filter(actor=>actor.actorDefinitionId.startsWith('npc.user.')&&
       !provider.resolveDefinition(actor.actorDefinitionId))
     .map(actor=>actor.actorDefinitionId))];
   $('actor-source-status').textContent=definitions.length+
     ' visuel(s) disponibles (Capture + PNJ Exploration)'+
     (sourceError?' · Capture indisponible : '+sourceError.message:'')+
     (missingNpcRefs.length?' · ⚠ '+missingNpcRefs.length+
      ' définition(s) PNJ absentes de cet appareil : importe leur fichier JSON depuis l’éditeur PNJ. Les placements restent conservés.':'');
   if(missingNpcRefs.length)console.warn('PNJ référencés mais non importés sur cet appareil',missingNpcRefs);
   syncActorViewAvailability();
   renderNpcLibraryGallery();
   scheduleDraw();
 }catch(error){
   $('actor-source-status').textContent='Catalogue indisponible : '+error.message;
   if(!captureActorProvider)$('actor-definition').disabled=true;
 }finally{
   newPreparer?.dispose();newLoader?.dispose();newResolver?.dispose();
   npcCatalogRefreshPending=false;
 }
}
function renderNpcLibraryGallery(){
 const grid=$('actor-npc-gallery');if(!grid)return;
 const filter=($('actor-npc-filter')?.value??'').toLocaleLowerCase('fr');
 grid.replaceChildren();
 const records=authoredNpcRecords.filter(def=>
   (def.name+' '+def.role).toLocaleLowerCase('fr').includes(filter));
 for(const def of records){
   const button=document.createElement('button');button.type='button';
   button.className='actor-npc-card';
   const image=document.createElement('img');
   image.src=npcMediaResolver.resolve(def.mapVisual.assetId).path;
   image.alt='Sprite de '+def.name;
   const title=document.createElement('strong');title.textContent=def.name;
   const caption=document.createElement('small');caption.textContent=def.role;
   button.append(image,title,caption);
   button.addEventListener('click',()=>{
     $('actor-definition').value=def.id;
     $('actor-action').value='place';
     actorSelectedId=null;
     syncActorViewAvailability();syncActorSelectedControls();
     $('actor-npc-library').close();
     status('PNJ '+def.name+' sélectionné. Touche la carte pour le placer.');
   });
   grid.append(button);
 }
 if(!records.length){
   const hint=document.createElement('p');
   hint.textContent=authoredNpcRecords.length?'Aucun PNJ correspondant.':
    'Bibliothèque vide : crée un PNJ dans l’éditeur dédié.';
   grid.append(hint);
 }
}
// Native embedded authoring view keeps the current WorldArea mounted. The
// iframe can request official catalog data only through the EXISTING Capture
// parent bridge; this handler is a narrow relay, never a catalog/store.
const npcWorkshopFrame=$('actor-npc-workshop-frame');
const npcWorkshop=$('actor-npc-workshop');
const npcWorkshopPending=new Map();
function openNpcWorkshop(id=null){
 npcWorkshopPending.clear();
 const url=new URL('./npc-editor.html',window.location.href);
 if(id)url.searchParams.set('edit',id);
 // The same selected universe follows the native Sculpt → NPC → Capture
 // chain, never falling back silently to the legacy global shop catalog.
 const universe=new URLSearchParams(window.location.search).get('universe');
 if(universe)url.searchParams.set('universe',universe);
 npcWorkshopFrame.src=url.href;
 if(!npcWorkshop.open)npcWorkshop.showModal();
}
function closeNpcWorkshop(){
 if(npcWorkshop.open)npcWorkshop.close();
 npcWorkshopPending.clear();
 npcWorkshopFrame.removeAttribute('src');
 void loadCaptureActorCatalog();
}
$('actor-npc-workshop-open')?.addEventListener('click',()=>openNpcWorkshop());
$('actor-npc-workshop-close')?.addEventListener('click',closeNpcWorkshop);
$('actor-npc-workshop')?.addEventListener('close',()=>{
 npcWorkshopPending.clear();
 npcWorkshopFrame.removeAttribute('src');
 void loadCaptureActorCatalog();
});
$('actor-npc-edit-definition')?.addEventListener('click',event=>{
 const selected=npcSelectedActor();
 if(selected?.actorDefinitionId.startsWith('npc.user.')){
  event.preventDefault();
  openNpcWorkshop(selected.actorDefinitionId);
 }
});
window.addEventListener('message',event=>{
 if(event.origin!==window.location.origin)return;
 const requestSchemas={
  'gensrpg.exploration.npc.merchant.catalog.request.v1':
    'gensrpg.capture.v2.npc.merchant.catalog.response.v1',
  'gensrpg.exploration.npc.reward.catalog.request.v1':
    'gensrpg.capture.v2.npc.reward.catalog.response.v1'
 };
 const id=event.data?.requestId;
 if(event.source===npcWorkshopFrame?.contentWindow){
  if(window.parent===window||!npcWorkshop.open||
    typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return;
  const reply=requestSchemas[event.data?.schema];
  if(!reply)return;
  npcWorkshopPending.set(id,reply);
  window.parent.postMessage(event.data,window.location.origin);
 }else if(event.source===window.parent&&window.parent!==window){
  if(typeof id!=='string'||npcWorkshopPending.get(id)!==event.data?.schema)return;
  npcWorkshopPending.delete(id);
  if(npcWorkshop.open)npcWorkshopFrame.contentWindow?.postMessage(event.data,window.location.origin);
 }
});

$('actor-npc-library-open')?.addEventListener('click',()=>{
 renderNpcLibraryGallery();$('actor-npc-library').showModal();
});
$('actor-npc-library-close')?.addEventListener('click',()=>$('actor-npc-library').close());
$('actor-npc-library-reload')?.addEventListener('click',()=>{void loadCaptureActorCatalog();});
$('actor-npc-filter')?.addEventListener('input',renderNpcLibraryGallery);
window.addEventListener('focus',()=>{
 if(actorSubmode&&!navigationTesting)void loadCaptureActorCatalog();
});
function syncActorViewAvailability(){
  const definition=captureActorProvider?.resolveDefinition($('actor-definition').value);
  const back=$('actor-view').querySelector('option[value="back"]');
  if(back)back.disabled=!definition?.mapVisualByView?.back;
  if(back?.disabled&&$('actor-view').value==='back')$('actor-view').value='front';
}
function npcSelectedActor(){
  return placedActors.find(actor=>actor.id===actorSelectedId)??null;
}
function npcCreatureName(creatureId){
  return npcOfficialCreatures.find(creature=>creature.id===creatureId)?.name??
    'Créature non trouvée dans le bestiaire officiel';
}
function npcMerchantEditorRefresh(){
  const button=$('npc-merchant-configure');if(!button)return;
  const selected=npcSelectedActor();
  button.disabled=!selected||selected.npc?.kind!=='merchant';
  if(!npcMerchantEditorContext)$('npc-merchant-status').textContent=
    selected?.npc?.merchantId?'Modifier les articles, tarifs et stocks de ce PNJ.':
    'Configure les articles de ce PNJ directement ici.';
}
function closeMapMerchantEditor(){
  npcMerchantEditorContext=null;
  const holder=$('npc-merchant-inline'),frame=$('npc-merchant-frame');
  if(holder)holder.hidden=true;
  if(frame?.getAttribute('src'))frame.src='about:blank';
  npcMerchantEditorRefresh();
}
function openMapMerchantEditor(){
  const actor=npcSelectedActor(),frame=$('npc-merchant-frame');
  if(!actor||actor.npc?.kind!=='merchant'||!frame)return;
  if(window.parent===window){status('Ouvre ce World Builder depuis Monster Capture pour configurer ce PNJ.');return;}
  // Reserve the reference in the existing placement, using the normal ID
  // generator. Reopening after interruption cannot mint a competing shop.
  const merchantId=actor.npc.merchantId||'merchant-'+crypto.randomUUID();
  if(!actor.npc.merchantId)npcApplyAuthoringPatch({merchantId});
  if(npcSelectedActor()?.npc?.merchantId!==merchantId)return;
  const url=new URL('../../assets/gensrpg/capture-v2/adventure.html',window.location.href);
  if(url.origin!==window.location.origin)return;
  const universe=new URLSearchParams(window.location.search).get('universe');
  if(universe)url.searchParams.set('universe',universe);
  const nonce=crypto.randomUUID();
  npcMerchantEditorContext={actorId:actor.id,merchantId,nonce,areaId:sculptWorldAreaId,interiorId:activeInteriorId};
  for(const [key,value] of Object.entries({editor:'merchant',embed:'npc',npcBridgeNonce:nonce,
    npcId:actor.id,npcName:actor.npc.name||'Marchand',merchantId}))url.searchParams.set(key,value);
  $('npc-merchant-inline').hidden=false;
  frame.src=url.href;
  $('npc-merchant-status').textContent='Choisis les articles et enregistre les paramètres de ce PNJ.';
}
window.addEventListener('message',event=>{
  const context=npcMerchantEditorContext,data=event.data;
  if(!context||event.origin!==window.location.origin||
    event.source!==$('npc-merchant-frame')?.contentWindow||
    data?.schema!=='gensrpg.capture.v2.npc.merchant.saved.v1'||
    data.nonce!==context.nonce||data.npcId!==context.actorId||
    data.merchantId!==context.merchantId||sculptWorldAreaId!==context.areaId||
    activeInteriorId!==context.interiorId)return;
  const actor=npcSelectedActor();
  if(actor?.id!==context.actorId||actor.npc?.merchantId!==context.merchantId)return;
  $('npc-merchant-status').textContent='Articles et tarifs enregistrés. Enregistre la carte comme d’habitude.';
  status('Marchand configuré dans sa fiche, sans association de boutique séparée.');
});
const championArenaControls=mountChampionArenaControls({
 resolveCreatureName:id=>npcOfficialCreatures.find(c=>c.id===id)?.name,
 resolveItemName:id=>npcRewardChoices.find(c=>c.id===id)?.name??npcFragmentRewardChoicesV1(npcOfficialCreatures).find(c=>c.id===id)?.name,
 resolveDefinition:id=>captureActorProvider?.resolveDefinition(id),
 get:$,context:()=>{
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  const building=selected && !activeInteriorId && activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind==='building'?selected:null;
  return {world:sculptWorldDraft,areaId:sculptWorldAreaId,building};
 },commit:championArena=>editSelectedObject({championArena})
});
// Items the player can collect anywhere in this world, then the team skills.
let destructibleSkillChoices=null;
function destructibleRequirementChoices(kind){
 if(kind==='skill'){
  if(destructibleSkillChoices===null){
   destructibleSkillChoices=[];
   void loadCaptureAuthorEncounterBundleV1().then(bundle=>{
    destructibleSkillChoices=bundle.skillTransfers.map(t=>({id:t.draft.id,name:String(t.draft.definition?.name??t.draft.id).slice(0,80)}))
     .sort((a,b)=>a.name.localeCompare(b.name,'fr'));
    objectInteractionControls?.refreshRequirements();
   },()=>{destructibleSkillChoices=null;objectInteractionControls?.catalogStatus('Compétences indisponibles : bestiaire non chargé.');});
  }
  return destructibleSkillChoices;
 }
 const rows=new Map(),catalog=activeSculptObjectCatalog();
 const aliases=new Map((sculptWorldDraft?.questProgression?.assetLabels??[]).map(a=>[a.definitionId,a.label]));
 const objects=[...(sculptWorldDraft?.areas??[]).filter(a=>a.id!==sculptWorldAreaId).flatMap(a=>a.objects??[]),...placedObjects];
 for(const o of objects){
  if(o.overrides?.interaction?.action!=='pickup')continue;
  const id=assetQuestItemIdV1(o.objectDefinitionId);
  if(!rows.has(id))rows.set(id,{id,name:String(aliases.get(o.objectDefinitionId)??catalog.get(o.objectDefinitionId)?.label??o.objectDefinitionId).slice(0,80)});
 }
 return [...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
// A door or a locked element cannot also be a destructible obstacle.
function destructibleRefusal(object){
 const world=sculptWorldDraft,areaId=activeInteriorId??sculptWorldAreaId;
 if(!world||!areaId)return null;
 const area=world.areas.find(a=>a.id===areaId);
 if((area?.spawns??[]).some(s=>s.anchor?.objectId===object.id)||
  (world.portals??[]).some(p=>p.sourceAreaId===areaId&&p.trigger?.objectId===object.id))
  return 'Ce bâtiment sert de passage : verrouille plutôt le passage dans les quêtes.';
 const target=worldProgressionPlacementRefV1('object',areaId,object.id);
 if((world.questProgression?.gates??[]).some(g=>g.targetKind==='object'&&g.targetId===target))
  return 'Cet objet a déjà un verrou de quête : retire-le d’abord.';
 return null;
}
const objectInteractionControls=createSculptObjectInteractionControlsV1({
 get:$,selected:()=>placedObjects.find(o=>o.id===objectSelectedId),scope:()=>activeInteriorId??sculptWorldAreaId??'standalone',
 commit:interaction=>editSelectedObject({interaction}),
 choices:()=>npcRewardChoices,
 requirements:kind=>destructibleRequirementChoices(kind),
 canBeDestructible:object=>destructibleRefusal(object),
 requestCatalog:()=>{if(window.parent===window)objectInteractionControls?.catalogStatus('Ouvre le World Builder depuis Monster Capture pour charger les objets officiels.');else requestNpcRewardCatalog();}
});
function npcRewardCatalogRefresh(){
 const picker=$('npc-reward-item');
 if(!picker)return;
 dialogueChoicesEditor?.refresh();
 const selected=npcSelectedActor();
 const reward=selected?.npc?.trainerReward??{currency:0,items:[]};
 const kind=$('actor-npc-kind')?.value;
 const fragments=npcFragmentRewardChoicesV1(npcOfficialCreatures);
 const fragmentPicker=$('npc-fragment-item'),oldFragment=fragmentPicker.value;
 fragmentPicker.replaceChildren(new Option('Choisir une créature publiée…',''),...fragments.map(item=>new Option(item.name,item.id)));
 if(fragments.some(item=>item.id===oldFragment))fragmentPicker.value=oldFragment;
 fragmentPicker.disabled=!selected||kind!=='trainer'||!fragments.length;
 $('npc-fragment-add').disabled=fragmentPicker.disabled;
 const former=picker.value;
 picker.replaceChildren(new Option('Choisir un objet publié…',''),
  ...npcRewardChoices.map(item=>new Option(item.name,item.id)));
 if(npcRewardChoices.some(item=>item.id===former))picker.value=former;
 picker.disabled=!selected||kind!=='trainer'||!npcRewardChoices.length;
 $('npc-reward-add').disabled=picker.disabled;
 $('npc-reward-currency').value=String(reward.currency);
 $('npc-reward-currency').disabled=!selected||kind!=='trainer';
 for(const [id,value] of [['npc-xp-stone-quantity',reward.xpStones?.quantity??0],['npc-xp-stone-value',reward.xpStones?.xp??100]]){const field=$(id);if(field){field.value=String(value);field.disabled=!selected||kind!=='trainer';}}
 const list=$('npc-reward-list');
 list.replaceChildren();
 for(const entry of reward.items){
  const found=[...npcRewardChoices,...fragments].find(item=>item.id===entry.itemId);
  const row=document.createElement('div');row.className='npc-reward-row';
  const label=document.createElement('span');
  label.textContent=(found?.name??'Récompense indisponible — référence conservée')+' ×'+entry.quantity;
  const remove=document.createElement('button');remove.type='button';
  remove.textContent='✕';remove.setAttribute('aria-label','Retirer la récompense objet');
  remove.disabled=!selected||kind!=='trainer';
  remove.addEventListener('click',()=>npcApplyAuthoringPatch({trainerReward:{
   ...reward,items:reward.items.filter(item=>item.itemId!==entry.itemId)
  }}));
  row.append(label,remove);list.append(row);
 }
 if(!reward.items.length){
  const note=document.createElement('small');note.textContent='Aucun objet ni fragment offert par ce PNJ.';
  list.append(note);
 }
}
function requestNpcRewardCatalog(){
 if(!$('npc-reward-item'))return;
 if(window.parent===window){
  $('npc-reward-status').textContent='Ouvre cet éditeur depuis GenSRPG pour choisir un objet officiel.';
  return;
 }
 npcRewardRequestId=crypto.randomUUID();
 window.parent.postMessage({
  schema:'gensrpg.exploration.npc.reward.catalog.request.v1',
  requestId:npcRewardRequestId
 },window.location.origin);
 $('npc-reward-status').textContent='Lecture des objets depuis Monster Capture…';
}
window.addEventListener('message',event=>{
  if(event.origin!==window.location.origin||event.source!==window.parent)return;
  if(event.data?.schema==='gensrpg.capture.v2.npc.reward.catalog.response.v1'&&
     npcRewardRequestId&&event.data.requestId===npcRewardRequestId){
    npcRewardRequestId=null;
    const incoming=event.data.items;
    npcRewardChoices=Object.freeze(Array.isArray(incoming)?
      incoming.filter(item=>typeof item?.id==='string'&&
        /^[a-z0-9][a-z0-9_:.-]{0,129}$/i.test(item.id)&&
        typeof item.name==='string'&&item.name.length>0&&item.name.length<=80)
        .map(item=>Object.freeze({id:item.id,name:item.name})):[]);
    const currency=typeof event.data.currencyLabel==='string'&&
      event.data.currencyLabel.length<=40?event.data.currencyLabel:'pièces';
    $('npc-reward-status').textContent=event.data.error
      ?'Objets indisponibles : '+String(event.data.error).slice(0,150)
      :npcRewardChoices.length+' objet(s) disponibles · monnaie : '+currency+'.';
    npcRewardCatalogRefresh();
    objectInteractionControls?.refreshItems();
    objectInteractionControls?.catalogStatus(event.data.error?'Catalogue indisponible.':npcRewardChoices.length+' objet(s) officiels disponibles · monnaie : '+currency+'.');
  }
  if(event.data?.schema==='gensrpg.capture.v2.npc.merchant.open-ack.v1'&&
     event.data.sessionId===adventureSessionId){
    npcDialogueOpen=true;updateNpcInteraction();
  }
  if(event.data?.schema==='gensrpg.capture.v2.npc.merchant.closed.v1'&&
     event.data.sessionId===adventureSessionId){
    npcDialogueOpen=false;updateNpcInteraction();
  }
});
const dialogueChoicesEditor=mountNpcDialogueChoicesEditorV1($('actor-npc-choices'),{
  getContext:()=>{
    const actor=npcSelectedActor(),npc=actor?.npc;
    const ref=actor&&sculptWorldAreaId?worldProgressionPlacementRefV1('actor',sculptWorldAreaId,actor.id):null;
    return {enabled:!!actor,canQuest:true,canBattle:true,canGift:true,canDuel:$('actor-npc-kind')?.value==='trainer'&&!!npc,
      quests:(sculptWorldDraft?.questProgression?.quests??[]).filter(q=>q.giverId===ref).map(q=>({id:q.id,name:q.name})),
      creatures:npcOfficialCreatures,items:npcRewardChoices,
      requestItems:window.parent===window?null:requestNpcRewardCatalog};
  },
  onChange:choices=>npcApplyAuthoringPatch({choices})
});
const wildBehaviorControls=mountNpcWildBehaviorControlsV1($('npc-wild-behavior'),()=>{
  const actor=npcSelectedActor();
  if(actor?.actorDefinitionId.startsWith('npc.user.'))return;
  try{npcApplyAuthoringPatch({wildBehavior:wildBehaviorControls.read()});}
  catch(error){status('Comportement non enregistré : '+error.message);wildBehaviorControls.set(actor?.npc?.wildBehavior);}
});
function npcSettingsFromControls(){
  // Old V80 has no NPC editor. Legacy external references are preserved in
  // exported WorldArea.actors, but never shown as editable technical IDs.
  if(!$('actor-npc-kind'))return null;
  const current=npcSelectedActor()?.npc??null;
  const kind=$('actor-npc-kind').value;
  const trainerEngagement=kind==='trainer'
    ?$('npc-trainer-engagement')?.value||current?.trainerEngagement:current?.trainerEngagement;
  const chosenWild=$('npc-wild-creature')?.value||current?.wildCreature?.creatureId;
  return {
    kind,name:$('actor-npc-name').value,
    movement:current?.movement??{mode:'static',radius:90},
    dialogue:$('actor-npc-dialogue').value,
    ...(current?.choices?{choices:current.choices}:{}),
    questId:current?.questId??'',
    trainerTeamId:current?.trainerTeamId??'',
    merchantId:current?.merchantId??'',
    ...(current?.trainerRoster?{trainerRoster:current.trainerRoster}:{}),
    ...(current?.trainerReward?{trainerReward:current.trainerReward}:{}),
    ...(trainerEngagement?{trainerEngagement}:{}),
    ...(kind==='trainer'?{allowFlee:$('npc-trainer-allow-flee')?.checked!==false}:
      current&&Object.hasOwn(current,'allowFlee')?{allowFlee:current.allowFlee}:{}),
    ...(kind==='wild'&&wildBehaviorControls?{wildBehavior:wildBehaviorControls.read()}:
      current?.wildBehavior?{wildBehavior:current.wildBehavior}:{}),
    ...(chosenWild?{wildCreature:{
      ...(current?.wildCreature?.creatureId===chosenWild?current.wildCreature:{}),
      creatureId:chosenWild,
      level:Number($('npc-wild-level')?.value??current?.wildCreature?.level??10)}}:{})
  };
}
function npcApplyAuthoringPatch(patch){
  const selected=npcSelectedActor();
  if(!selected||$('actor-action').value!=='select'){
    status('Place un PNJ, puis touche-le pour modifier sa fiche.');return;
  }
  try{editSelectedActor({npc:{...npcSettingsFromControls(),...patch}});}
  catch(error){status('Fiche PNJ non enregistrée : '+error.message);}
}
function closeNpcAuthoringDialog(){
  const dialog=$('npc-authoring-dialog');
  closeMapMerchantEditor();
  if(dialog?.open)dialog.close();
}
function openNpcAuthoringDialog(){
  const dialog=$('npc-authoring-dialog');
  if(!dialog||!npcSelectedActor()||$('actor-action').value!=='select')return;
  $('actor-npc-settings')?.setAttribute('open','');
  if(!dialog.open)dialog.showModal();
}
function npcRoleEditorRefresh(){
  // The shared Sculpt engine also boots on immutable V80.
  if(!$('npc-trainer-editor'))return;
  const kind=$('actor-npc-kind').value;
  $('npc-trainer-editor').hidden=kind!=='trainer';
  $('npc-wild-editor').hidden=kind!=='wild';
  if($('npc-merchant-editor'))$('npc-merchant-editor').hidden=kind!=='merchant';
  $('npc-role-pending').hidden=kind!=='quest';
  const selected=npcSelectedActor(),npc=selected?.npc;
  dialogueChoicesEditor?.set(npc?.choices);
  const engagement=$('npc-trainer-engagement');
  if(engagement){
    engagement.value=npc?.trainerEngagement??'offer';
    engagement.disabled=!selected;
  }
  const flee=$('npc-trainer-allow-flee');
  if(flee){flee.checked=npc?.allowFlee!==false;flee.disabled=!selected;}
  if(npcMerchantEditorContext&&npcMerchantEditorContext.actorId!==selected?.id)closeMapMerchantEditor();
  npcMerchantEditorRefresh();
  npcRewardCatalogRefresh();
  const roster=npc?.trainerRoster??[];
  $('npc-team-summary').textContent=!selected
    ?'Pose un PNJ sur la carte pour configurer son équipe.'
    :!npcOfficialCreatures.length
      ?'Aucune créature disponible : recharge le bestiaire officiel Combat ci-dessous.'
      :roster.length>=NPC_TRAINER_ROSTER_LIMIT_V1
        ?'Équipe complète : '+NPC_TRAINER_ROSTER_LIMIT_V1+' créatures.'
        :roster.length+' / '+NPC_TRAINER_ROSTER_LIMIT_V1+' créature(s) configurées';
  $('npc-team-add').disabled=!selected||kind!=='trainer'||npcCatalogLoading||
    !npcOfficialCreatures.length||roster.length>=NPC_TRAINER_ROSTER_LIMIT_V1;
  const list=$('npc-team-list');
  list.replaceChildren();
  roster.forEach((slot,index)=>{
    const row=document.createElement('div');
    row.className='npc-team-row';
    const title=document.createElement('span');title.className='npc-slot-title';
    title.textContent=(index+1)+'. '+npcCreatureName(slot.creatureId);
    row.append(title);
    const level=document.createElement('input');
    level.type='number';level.min='1';level.max='9999';level.step='1';
    level.value=String(slot.level);level.setAttribute('aria-label','Niveau de '+npcCreatureName(slot.creatureId));
    level.style.width='74px';
    level.addEventListener('change',()=>{
      const changed=[...roster];changed[index]={...slot,level:Number(level.value)};
      npcApplyAuthoringPatch({trainerRoster:changed});
    });
    row.append(level);
    for(const [label,delta] of [['↑',-1],['↓',1]]){
      const button=document.createElement('button');button.type='button';
      button.textContent=label;
      button.setAttribute('aria-label',label==='↑'?'Monter la créature':'Descendre la créature');
      button.disabled=index+delta<0||index+delta>=roster.length;
      button.addEventListener('click',()=>{
        const changed=[...roster];
        [changed[index],changed[index+delta]]=[changed[index+delta],changed[index]];
        npcApplyAuthoringPatch({trainerRoster:changed});
      });
      row.append(button);
    }
    const remove=document.createElement('button');remove.type='button';
    remove.textContent='✕';remove.setAttribute('aria-label','Retirer la créature');
    remove.addEventListener('click',()=>npcApplyAuthoringPatch({
      trainerRoster:roster.filter((_,i)=>i!==index)
    }));
    row.append(remove);list.append(row);
  });
  const copy=$('npc-team-copy-source'),oldChoice=copy.value;
  copy.replaceChildren(new Option('Choisir un autre dresseur…',''),...placedActors
    .filter(actor=>actor.id!==selected?.id&&actor.npc?.trainerRoster?.length)
    .map(actor=>new Option(actor.npc.name||'Dresseur sans nom',actor.id)));
  if([...copy.options].some(option=>option.value===oldChoice))copy.value=oldChoice;
  $('npc-team-copy').disabled=!selected||!copy.value;
  if($('npc-wild-creature')){
    const wild=npc?.wildCreature;
    if(wild)$('npc-wild-creature').value=wild.creatureId;
    else $('npc-wild-creature').value='';
    $('npc-wild-level').value=String(wild?.level??10);
    wildBehaviorControls?.set(npc?.wildBehavior);
  }
}
function effectiveNpcMovement(actor){
  return actor?.npc?.movement??actor?.movementOverride??
    captureActorProvider?.resolveDefinition(actor?.actorDefinitionId)?.npc?.movement;
}
function syncNpcRoute(actor){
  const panel=$('actor-route-panel');if(!panel)return;
  const movement=actor&&effectiveNpcMovement(actor);
  panel.hidden=!movement;
  npcRouteGesture=null;npcRouteDraft=null;
  if(!movement)return;
  npcRouteDraft={actorId:actor.id,points:(movement.points??[]).map(p=>({...p})),
    selected:-1,drawing:false};
  $('actor-npc-movement').value=movement.mode;
  $('actor-npc-radius').value=String(movement.radius??90);
  $('actor-route-speed').value=String(movement.speed??38);
  $('actor-route-wait').value=String(movement.waitSeconds??.6);
  $('actor-route-inherit').hidden=!actor.movementOverride;
  refreshNpcRouteTools();
}
function refreshNpcRouteTools(){
  if(!npcRouteDraft)return;
  const mode=$('actor-npc-movement').value,path=NPC_PATROL_MODES_V1.includes(mode);
  $('actor-route-tools').hidden=!path;
  $('actor-route-radius').hidden=mode!=='wander';
  $('actor-route-speed-row').hidden=$('actor-route-wait-row').hidden=mode==='static';
  if(!path){npcRouteDraft.drawing=false;npcRouteGesture=null;}
  $('actor-route-draw').textContent=npcRouteDraft.drawing?'Terminer le dessin':'Dessiner sur la carte';
  $('actor-route-remove').disabled=npcRouteDraft.selected<0;
  $('actor-route-count').textContent=npcRouteDraft.points.length+' point(s) après le départ'+
    (npcRouteDraft.selected>=0?' · point '+(npcRouteDraft.selected+1)+' sélectionné':'');
  scheduleDraw();
}
function npcRoutePoint(event){
  const actor=npcSelectedActor(),cell=screenToCell(event);
  if(!actor||actor.id!==npcRouteDraft?.actorId||!cell)return null;
  return {x:(cell.x+.5)*SCULPT_TILE.width-actor.x,y:(cell.y+.5)*SCULPT_TILE.height-actor.y};
}
function npcRouteHit(point){
  return npcRouteDraft.points.findIndex(p=>p.x===point.x&&p.y===point.y);
}
function npcRouteAdd(point){
  if(!point.x&&!point.y)return;
  const points=npcRouteDraft.points,last=points.at(-1);
  if(points.length>=128||last?.x===point.x&&last?.y===point.y)return;
  points.push(point);npcRouteDraft.selected=points.length-1;
}
function drawNpcRoute(){
  const actor=npcSelectedActor();
  if(!actor||!$('actor-route-panel')?.open||!NPC_PATROL_MODES_V1.includes($('actor-npc-movement').value))return;
  const path=[{x:0,y:0},...npcRouteDraft.points].map(p=>{
    const x=actor.x+p.x,y=actor.y+p.y;
    return {x,y:y-sculptGroundLevelAt(x,y)*SCULPT_TILE.rise};
  });
  ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#fff1a7';ctx.beginPath();
  ctx.moveTo(path[0].x,path[0].y);
  for(const p of path.slice(1))ctx.lineTo(p.x,p.y);
  if($('actor-npc-movement').value==='loop')ctx.closePath();
  ctx.stroke();
  path.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);
    ctx.fillStyle=i===0?'#62df99':i===npcRouteDraft.selected+1?'#ff953d':'#fff1a7';ctx.fill();});
  ctx.restore();
}
function saveNpcRoute(){
  const actor=npcSelectedActor();
  if(!actor||actor.id!==npcRouteDraft?.actorId)return false;
  const mode=$('actor-npc-movement').value;
  try{
    const movement=normalizeNpcMovementV1(mode==='static'?{mode}:{
      mode,radius:$('actor-npc-radius').valueAsNumber,
      speed:$('actor-route-speed').valueAsNumber,waitSeconds:$('actor-route-wait').valueAsNumber,
      points:npcRouteDraft.points});
    const patch=actor.npc?{npc:{...actor.npc,movement}}:{movementOverride:movement};
    actorCommit(updateSculptPreviewActor(placedActors,actor.id,patch));
    syncNpcRoute(npcSelectedActor());status('Déplacement enregistré pour cet acteur.');return true;
  }catch(error){status(error.message);return false;}
}
$('actor-route-panel')?.addEventListener('toggle',()=>{
  if(!$('actor-route-panel').open&&npcRouteDraft){npcRouteDraft.drawing=false;npcRouteGesture=null;refreshNpcRouteTools();}
  scheduleDraw();
});
$('actor-npc-movement')?.addEventListener('change',refreshNpcRouteTools);
$('actor-route-draw')?.addEventListener('click',()=>{
  if(!npcRouteDraft)return;
  npcRouteDraft.drawing=!npcRouteDraft.drawing;refreshNpcRouteTools();
  if(npcRouteDraft.drawing)status('Touche ou trace le trajet sur la carte. Fais glisser un point pour le déplacer.');
});
$('actor-route-remove')?.addEventListener('click',()=>{
  if(!npcRouteDraft||npcRouteDraft.selected<0)return;
  npcRouteDraft.points.splice(npcRouteDraft.selected,1);npcRouteDraft.selected=-1;refreshNpcRouteTools();
});
$('actor-route-save')?.addEventListener('click',saveNpcRoute);
$('actor-route-preview')?.addEventListener('click',()=>{if(saveNpcRoute())$('navigation-toggle').click();});
$('actor-route-cancel')?.addEventListener('click',()=>syncNpcRoute(npcSelectedActor()));
$('actor-route-inherit')?.addEventListener('click',()=>{
  const actor=npcSelectedActor();
  if(actor?.movementOverride)actorCommit(updateSculptPreviewActor(placedActors,actor.id,{movementOverride:null}));
});
async function loadNpcOfficialCreatureChoices(){
  if(!$('npc-team-creature')||npcCatalogLoading)return;
  npcCatalogLoading=true;
  if($('npc-catalog-retry'))$('npc-catalog-retry').disabled=true;
  $('npc-catalog-status').textContent='Chargement du bestiaire officiel Combat…';
  npcRoleEditorRefresh();
  try{
    // Read CURRENT published Combat transfers; no fallback IDs or cloned bestiary.
    const source=await loadCaptureShowcaseEncounterSourceV1();
    if(!Array.isArray(source.creatures)||!source.creatures.length)
      throw new Error('aucune créature publiée dans la source officielle');
    npcOfficialCreatures=source.creatures;
    for(const id of ['npc-team-creature','npc-wild-creature']){
      const select=$(id),selected=select.value;
      select.replaceChildren(new Option('Choisir une créature publiée…',''),
        ...npcOfficialCreatures.map(creature=>new Option(
          creature.name+' · '+creature.elements.join(' / '),creature.id)));
      if(npcOfficialCreatures.some(creature=>creature.id===selected))select.value=selected;
    }
    $('npc-catalog-status').textContent=npcOfficialCreatures.length+
      ' créature(s) du bestiaire officiel Combat disponibles.';
  }catch(error){
    npcOfficialCreatures=Object.freeze([]);
    for(const id of ['npc-team-creature','npc-wild-creature']){
      $(id)?.replaceChildren(new Option('Bestiaire indisponible — réessayer',''));
    }
    $('npc-catalog-status').textContent='Bestiaire officiel indisponible : '+
      error.message+'. Réessaie avec le bouton ci-dessous ; aucun catalogue de secours.';
  }finally{
    npcCatalogLoading=false;
    if($('npc-catalog-retry'))$('npc-catalog-retry').disabled=false;
    npcRoleEditorRefresh();
  }
}
function syncActorSelectedControls(){
  const selected=npcSelectedActor();
  refreshActorMapList();
  syncNpcRoute(selected);
  $('actor-selected').textContent=selected?
    'PNJ sélectionné : '+(selected.npc?.name||
      captureActorProvider?.resolveDefinition(selected.actorDefinitionId)?.displayName||
      'sans nom'):'Aucun acteur sélectionné';
  if($('npc-authoring-open'))$('npc-authoring-open').disabled=!selected;
  syncActorShadowControls(selected);
  if(!selected){closeNpcAuthoringDialog();
    if($('actor-npc-edit-definition'))$('actor-npc-edit-definition').hidden=true;
    npcRoleEditorRefresh();return;
  }
  const linkedNpc=selected.actorDefinitionId.startsWith('npc.user.');
  $('npc-authoring-open').disabled=linkedNpc;
  if($('actor-npc-edit-definition')){
    $('actor-npc-edit-definition').hidden=!linkedNpc;
    $('actor-npc-edit-definition').href='./npc-editor.html?edit='+encodeURIComponent(selected.actorDefinitionId);
  }
  const npc=selected.npc??captureActorProvider?.resolveDefinition(selected.actorDefinitionId)?.npc;
  if($('actor-npc-kind')){
    $('actor-npc-kind').value=npc?.kind??'dialogue';
    $('actor-npc-name').value=npc?.name??'';
    $('actor-npc-dialogue').value=npc?.dialogue??'';
  }
  $('actor-definition').value=selected.actorDefinitionId;
  syncActorViewAvailability();
  $('actor-facing').value=String(selected.facingX);
  $('actor-view').value=selected.visualView==='back'&&
    !!captureActorProvider?.resolveDefinition(selected.actorDefinitionId)?.mapVisualByView?.back
    ?'back':'front';
  $('actor-scale').value=String(Math.round((selected.visualScale??1)*100));
  $('actor-scale-value').textContent=$('actor-scale').value+' %';
  if($('actor-depth-z')&&$('actor-depth-value')){
    $('actor-depth-z').value=String(selected.visualDepthZ??0);$('actor-depth-value').textContent=$('actor-depth-z').value;
  }
  npcRoleEditorRefresh();
}
function syncActorShadowControls(selected){
  const panel=$('actor-shadow-details');if(!panel)return;
  panel.hidden=!selected;if(!selected){panel.open=false;return;}
  const shadow=createPlacedMapActorView(selected,captureActorProvider?.resolveDefinition)?.mapVisual?.shadow
    ??selected.visualShadow??normalizeMapActorVisual({role:'npc'}).shadow;
  $('actor-shadow-enabled').checked=shadow.enabled;
  for(const [id,value] of [['width',shadow.widthRatio*100],['height',shadow.heightRatio*100],
    ['x',shadow.offsetXPct??0],['y',shadow.offsetYPct??0],['opacity',shadow.opacity*100]]){
    const input=$('actor-shadow-'+id);input.value=String(Math.round(value));
    $('actor-shadow-'+id+'-value').textContent=input.value+' %';
  }
  $('actor-shadow-mode').textContent=selected.visualShadow?'Personnalisée':'Modèle';
}
function actorProjectedAnchor(actor){
  return {x:actor.x,y:actor.y-sculptGroundLevelAt(actor.x,actor.y)*SCULPT_TILE.rise+3};
}
function actorAtProjectedPoint(point){
  if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
  const view=activeInteriorId||sculptWorldCurrentInterior()?cameraView():null;
  const project=p=>view?sculptCameraProject(view,p.x,p.y):p;
  const projected=placedActors.map(actor=>({...actor,...project(actorProjectedAnchor(actor))}));
  const at=project(point);
  const hit=findSculptPreviewActorNear(projected,at.x,at.y);
  return placedActors.find(actor=>actor.id===hit?.id)??null;
}
function currentInteriorAreaForActorDrag(){
  return activeInteriorId||sculptWorldCurrentInterior()?currentInteriorArea():null;
}
function removeActorFromActiveMap(id){
  if(!placedActors.some(actor=>actor.id===id))return;
  if(actorSelectedId===id){actorSelectedId=null;closeNpcAuthoringDialog();}
  if(actorCommit(Object.freeze(placedActors.filter(actor=>actor.id!==id))))
    status('Acteur retiré de cette carte · bibliothèque conservée · Annuler disponible');
}
function refreshActorMapList(){
  const picker=$('actor-map-list');if(!picker)return;
  const groups=new Map();
  const labels={dialogue:'Dialogue',quest:'Quête',trainer:'Dresseur',wild:'Monstre errant',merchant:'Marchand',other:'Autres acteurs'};
  for(const actor of placedActors){
    const def=captureActorProvider?.resolveDefinition(actor.actorDefinitionId);
    const npc=actor.npc??def?.npc;
    const role=Object.hasOwn(labels,npc?.kind)?npc.kind:'other';
    const name=npc?.name||def?.displayName||actor.actorDefinitionId;
    const filter=($('actor-map-search')?.value??'').trim().toLocaleLowerCase('fr');
    if(actor.id!==actorSelectedId&&filter&&!(`${name} ${labels[role]}`).toLocaleLowerCase('fr').includes(filter))continue;
    if(!groups.has(role))groups.set(role,[]);
    groups.get(role).push({actor,name});
  }
  picker.replaceChildren(new Option('Choisir un acteur de cette carte…',''));
  for(const [role,label] of Object.entries(labels)){
    const entries=groups.get(role);if(!entries?.length)continue;
    const group=document.createElement('optgroup');group.label=label;
    entries.sort((a,b)=>a.name.localeCompare(b.name,'fr')).forEach(({actor,name})=>
      group.append(new Option(name+' · '+Math.round(actor.x)+', '+Math.round(actor.y),actor.id)));
    picker.append(group);
  }
  picker.value=placedActors.some(actor=>actor.id===actorSelectedId)?actorSelectedId:'';
  picker.disabled=!placedActors.length;
  $('actor-map-remove').disabled=!picker.value;
}
function editSelectedActor(patch){
  if(!actorSelectedId||$('actor-action').value!=='select')return;
  if(actorCommit(updateSculptPreviewActor(placedActors,actorSelectedId,patch)))
    status('Acteur modifié : taille/orientation enregistrées dans la scène');
}
function updateActorCount(){
  $('actor-count').textContent=placedActors.length+' acteur(s) placés';
  refreshActorMapList();
  $('actor-undo').disabled=!actorHistory.length;
  $('actor-redo').disabled=!actorRedo.length;
  scheduleDraw();
}
function actorCommit(next){
  if(next.length===placedActors.length&&next.every((a,i)=>a===placedActors[i]))return false;
  actorHistory.push(placedActors);if(actorHistory.length>40)actorHistory.shift();
  actorRedo=[];placedActors=next;updateActorCount();
  syncActorSelectedControls();
  return true;
}
function setActorSubmode(active){
  actorDrag=null;canvas.classList.remove('object-dragging');
  actorSubmode=!!active;
  if(!actorSubmode){closeNpcAuthoringDialog();actorSelectedId=null;syncNpcRoute(null);}
  $('object-controls').hidden=actorSubmode;
  $('actor-controls').hidden=!actorSubmode;
  $('active-tool-label').textContent=actorSubmode?'Objets · Acteurs Capture':'Objets · toucher pour placer ou supprimer';
  status(actorSubmode?'Acteurs : choisis une définition Capture et touche la carte':'Palette des objets ouverte');
  syncCharacterTab();scheduleDraw();
}
// "Personnages" tab = the existing Objets palette in its actor submode (same
// WorldArea.actors owner). Objets keeps the decor; only the highlight differs.
function syncCharacterTab(){
  const on=objectEditing&&!waypointsEditing&&actorSubmode;
  $('mode-characters')?.classList.toggle('active',on);
  $('mode-characters')?.setAttribute('aria-pressed',String(on));
  if(on){$('mode-objects').classList.remove('active');$('mode-objects').setAttribute('aria-pressed','false');}
}
function applyActorAtCell(cell){
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  // One natural touch opens the placed actor's details instead of duplicating
  // it. WorldArea.actors remains the only placement authority.
  if($('actor-action').value==='place'){
    const existing=findSculptPreviewActorNear(placedActors,x,y);
    if(existing){
      actorSelectedId=existing.id;
      $('actor-action').value='select';
      syncActorSelectedControls();
      $('actor-npc-settings')?.setAttribute('open','');
      if(!existing.actorDefinitionId.startsWith('npc.user.'))openNpcAuthoringDialog();
      scheduleDraw();
      status('Acteur sélectionné : modifier sa fiche ci-dessous');
      return;
    }
  }
  if($('actor-action').value==='select'){
    const found=findSculptPreviewActorNear(placedActors,x,y);
    actorSelectedId=found?.id??null;
    syncActorSelectedControls();scheduleDraw();
    if(found&&!found.actorDefinitionId.startsWith('npc.user.'))openNpcAuthoringDialog();
    status(found?'Acteur sélectionné : modifie taille, vue ou direction':
      'Aucun acteur proche à sélectionner');
    return;
  }
  if($('actor-action').value==='remove'){
    actorSelectedId=null;syncActorSelectedControls();
    if(actorCommit(removeSculptPreviewActorAt(placedActors,x,y)))status('Acteur supprimé');
    else status('Aucun acteur proche à supprimer');
    return;
  }
  const definitionId=$('actor-definition').value;
  if(captureActorProvider?.resolveDefinition(definitionId)?.archived===true){status('PNJ retiré de la bibliothèque : restaure-le pour créer un nouveau placement.');return;}
  if(!captureActorProvider?.resolveDefinition(definitionId)){
    status('Définition Capture non chargée : aucun acteur placé');return;
  }
  syncActorViewAvailability();
  const linkedNpc=definitionId.startsWith('npc.user.');
  const nextActors=appendSculptPreviewActor(placedActors,{
    ...pendingActorPlacement(definitionId,x,y),
    npc:linkedNpc?null:npcSettingsFromControls()
  });
  if(actorCommit(nextActors)){
    // An author who just placed a trainer must be able to compose its team
    // immediately. The newly created WorldArea actor remains the sole owner.
    actorSelectedId=nextActors.at(-1)?.id??null;
    $('actor-action').value='select';
    syncActorSelectedControls();
    if(!linkedNpc){
      $('actor-npc-settings')?.setAttribute('open','');
      openNpcAuthoringDialog();
    }
    status(linkedNpc?'PNJ réutilisable placé : définition conservée dans la bibliothèque.':
      'PNJ posé et sélectionné : configure son rôle et son équipe dans la fenêtre.');
  }
}
$('actor-definition').addEventListener('change',syncActorViewAvailability);
function pendingActorPlacement(definitionId,x,y){
  return {definitionId,x,y,facingX:Number($('actor-facing').value),
    visualScale:Number($('actor-scale').value)/100,
    visualView:$('actor-view').value};
}
$('npc-merchant-configure')?.addEventListener('click',openMapMerchantEditor);
$('npc-merchant-close')?.addEventListener('click',closeMapMerchantEditor);
$('npc-authoring-dialog')?.addEventListener('close',closeMapMerchantEditor);
for(const id of ['actor-npc-kind','actor-npc-name','actor-npc-dialogue','npc-trainer-engagement','npc-trainer-allow-flee','npc-wild-creature','npc-wild-level']){
  $(id)?.addEventListener('change',()=>{
    try{editSelectedActor({npc:npcSettingsFromControls()});}
    catch(error){status('Fiche PNJ non enregistrée : '+error.message);}
    npcRoleEditorRefresh();
  });
}
$('npc-reward-reload')?.addEventListener('click',requestNpcRewardCatalog);
$('npc-reward-currency')?.addEventListener('change',()=>{
 const amount=Number($('npc-reward-currency').value);
 const previous=npcSelectedActor()?.npc?.trainerReward??{currency:0,items:[]};
 npcApplyAuthoringPatch({trainerReward:{...previous,currency:amount}});
});
for(const id of ['npc-xp-stone-quantity','npc-xp-stone-value'])$(id)?.addEventListener('change',()=>{
 const previous=npcSelectedActor()?.npc?.trainerReward??{currency:0,items:[]};
 const quantity=Number($('npc-xp-stone-quantity').value),xp=Number($('npc-xp-stone-value').value);
 if(!Number.isSafeInteger(quantity)||quantity<0||quantity>99||!Number.isSafeInteger(xp)||xp<1||xp>100000000){status('Pierres XP : quantité 0–99, XP 1–100000000.');npcRewardCatalogRefresh();return;}
 const {xpStones:old,...rest}=previous;
 npcApplyAuthoringPatch({trainerReward:{...rest,...(quantity?{xpStones:{quantity,xp}}:{})}});
});
function npcAddRewardChoice(itemId,quantity,choices){
 if(!choices.some(item=>item.id===itemId)){
  status('Choisis une récompense du catalogue officiel GenSRPG.');return;
 }
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>9999){status('Quantité entière de 1 à 9999 requise.');return;}
 const previous=npcSelectedActor()?.npc?.trainerReward??{currency:0,items:[]};
 const matched=previous.items.find(item=>item.itemId===itemId);
 const items=matched?previous.items.map(item=>
  item.itemId===itemId?{itemId,quantity}:item):[...previous.items,{itemId,quantity}];
 if(items.length>24){status('Limite de 24 récompenses.');return;}
 npcApplyAuthoringPatch({trainerReward:{...previous,items}});
}
$('npc-reward-add')?.addEventListener('click',()=>npcAddRewardChoice($('npc-reward-item').value,Number($('npc-reward-quantity').value),npcRewardChoices));
$('npc-fragment-add')?.addEventListener('click',()=>npcAddRewardChoice($('npc-fragment-item').value,Number($('npc-fragment-quantity').value),npcFragmentRewardChoicesV1(npcOfficialCreatures)));
$('npc-team-add')?.addEventListener('click',()=>{
  const species=$('npc-team-creature').value;
  const level=Number($('npc-team-level').value);
  if(!npcOfficialCreatures.some(creature=>creature.id===species)){
    status('Sélectionne une créature dans le bestiaire officiel.');return;
  }
  const roster=npcSelectedActor()?.npc?.trainerRoster??[];
  if(roster.length>=NPC_TRAINER_ROSTER_LIMIT_V1){
    status('Équipe complète : six créatures maximum.');return;
  }
  npcApplyAuthoringPatch({trainerRoster:[...roster,{creatureId:species,level}]});
});
$('npc-team-copy-source')?.addEventListener('change',npcRoleEditorRefresh);
$('npc-team-copy')?.addEventListener('click',()=>{
  const source=placedActors.find(actor=>actor.id===$('npc-team-copy-source').value);
  if(!source?.npc?.trainerRoster?.length)return;
  npcApplyAuthoringPatch({trainerRoster:source.npc.trainerRoster.map(slot=>({
    creatureId:slot.creatureId,level:slot.level
  }))});
});
$('actor-map-search')?.addEventListener('input',refreshActorMapList);
$('actor-map-list')?.addEventListener('change',()=>{
  actorSelectedId=placedActors.find(actor=>actor.id===$('actor-map-list').value)?.id??null;
  $('actor-action').value='select';syncActorSelectedControls();scheduleDraw();
});
$('actor-map-remove')?.addEventListener('click',()=>{
  if(actorSelectedId)removeActorFromActiveMap(actorSelectedId);
});
$('actor-action').addEventListener('change',()=>{
  actorDrag=null;canvas.classList.remove('object-dragging');
  if($('actor-action').value!=='select')actorSelectedId=null;
  syncActorSelectedControls();scheduleDraw();
});
$('actor-scale').addEventListener('input',()=>{
  $('actor-scale-value').textContent=$('actor-scale').value+' %';
});
$('actor-scale').addEventListener('change',()=>
  editSelectedActor({visualScale:Number($('actor-scale').value)/100}));
$('actor-depth-z')?.addEventListener('input',()=>{$('actor-depth-value').textContent=$('actor-depth-z').value;});
$('actor-depth-z')?.addEventListener('change',()=>editSelectedActor({visualDepthZ:Number($('actor-depth-z').value)}));
$('actor-depth-reset')?.addEventListener('click',()=>editSelectedActor({visualDepthZ:0}));
if($('actor-shadow-details')){
  const applyActorShadow=()=>editSelectedActor({visualShadow:{
    enabled:$('actor-shadow-enabled').checked,
    widthRatio:Number($('actor-shadow-width').value)/100,
    heightRatio:Number($('actor-shadow-height').value)/100,
    offsetXPct:Number($('actor-shadow-x').value),
    offsetYPct:Number($('actor-shadow-y').value),
    opacity:Number($('actor-shadow-opacity').value)/100
  }});
  for(const id of ['width','height','x','y','opacity']){
    const input=$('actor-shadow-'+id);
    input.addEventListener('input',()=>{$('actor-shadow-'+id+'-value').textContent=input.value+' %';});
    input.addEventListener('change',applyActorShadow);
  }
  $('actor-shadow-enabled').addEventListener('change',applyActorShadow);
  $('actor-shadow-reset').addEventListener('click',()=>editSelectedActor({visualShadow:null}));
}
$('actor-facing').addEventListener('change',()=>
  editSelectedActor({facingX:Number($('actor-facing').value)}));
$('actor-view').addEventListener('change',()=>
  editSelectedActor({visualView:$('actor-view').value}));
$('npc-authoring-open')?.addEventListener('click',openNpcAuthoringDialog);
$('npc-authoring-close')?.addEventListener('click',closeNpcAuthoringDialog);
$('actor-open').addEventListener('click',()=>setActorSubmode(true));
$('actor-back').addEventListener('click',()=>setActorSubmode(false));
$('actor-undo').addEventListener('click',()=>{
  if(!actorHistory.length)return;
  actorRedo.push(placedActors);placedActors=actorHistory.pop();updateActorCount();
  syncActorSelectedControls();
});
$('actor-redo').addEventListener('click',()=>{
  if(!actorRedo.length)return;
  actorHistory.push(placedActors);placedActors=actorRedo.pop();updateActorCount();
  syncActorSelectedControls();
});
// Read-only test probe: author anchors and transient NPC positions remain distinct.
window.__sculptNpcWanderProbe=()=>Object.freeze({
  active:navigationTesting,count:npcWanderRuntime.count,
  runtime:npcWanderRuntime.snapshot()
});
window.__sculptActorsProbe=()=>Object.freeze({
  active:objectEditing&&actorSubmode,
  catalogReady:!!captureActorProvider,
  definitions:captureActorProvider?.listDefinitions().map(d=>d.id)??[],
  count:placedActors.length,selectedId:actorSelectedId,
  viewChoices:[...$('actor-view').options].map(o=>({value:o.value,disabled:o.disabled})),
  actors:placedActors.map(p=>({id:p.id,definitionId:p.actorDefinitionId,
    x:p.x,y:p.y,facingX:p.facingX,visualScale:p.visualScale??1,
    visualView:p.visualView??'front'})),
  undoCount:actorHistory.length,redoCount:actorRedo.length
});
loadCaptureActorCatalog();
loadNpcOfficialCreatureChoices();
$('npc-catalog-retry')?.addEventListener('click',()=>{void loadNpcOfficialCreatureChoices();});
requestNpcRewardCatalog();
function setObjectEditing(active,{waypoints=false}={}){
  if(!active||waypoints){actorDrag=null;interiorArtSelection=null;interiorArtGesture=null;canvas.classList.remove('object-dragging');}
  if(active&&navigationMaskEditing)setNavigationMaskEditing(null);
  if(active&&sculptSettingsPanel)sculptSettingsPanel.open=false;
  if(active&&interiorConnectorMode)setInteriorConnectorMode(false);
  if(active&&interiorDoorMoving)setInteriorDoorMoving(false);
  if(active&&interiorWallMode)setInteriorWallMode(null);
  if(active&&surfaceEditing)setSurfaceEditing(false);
  objectEditing=!!active;
  waypointsEditing=objectEditing&&waypoints===true;
  if(waypointsEditing){
    // The entire existing waypoint inspector is now a separate tab, not an Objets child.
    closeNpcAuthoringDialog();
    actorSubmode=false;$('object-controls').hidden=false;$('actor-controls').hidden=true;
    if($('scenery-fringe-toggle'))$('scenery-fringe-toggle').checked=false;
    fringeEditing=false;fringeGesture=null;
  }
  if(!waypointsEditing)sculptWorldPortalPlacement=null;
  if(!objectEditing||waypointsEditing){
    stairTraceMode=false;stairTraceStart=null;stairTraceGesture=null;
  }
  if(!objectEditing){
    closeNpcAuthoringDialog();
    actorSubmode=false;$('object-controls').hidden=false;$('actor-controls').hidden=true;
  }
  document.body.classList.toggle('object-editing',objectEditing);
  $('object-palette').hidden=!objectEditing||waypointsEditing;
  // Frozen V80 and older standalone DOMs do not contain this new palette.
  const waypointPalette=$('waypoints-palette');
  if(waypointPalette)waypointPalette.hidden=!waypointsEditing;
  if(waypointsEditing&&!navigationTesting){
    syncObjectWaypoints();
    if(!$('object-waypoints-panel').hidden)$('object-waypoints-panel').open=true;
  }
  $('mode-waypoints')?.classList.toggle('active',waypointsEditing);
  $('mode-waypoints')?.setAttribute('aria-pressed',String(waypointsEditing));
  $('mode-objects').classList.toggle('active',objectEditing&&!waypointsEditing);
  $('mode-objects').setAttribute('aria-pressed',String(objectEditing&&!waypointsEditing));
  syncCharacterTab();
  if(objectEditing){
    for(const domain of ['ground','water']){
      $('mode-'+domain).classList.remove('active');
      $('mode-'+domain).setAttribute('aria-pressed','false');
    }
    $('active-tool-label').textContent=waypointsEditing?'Passages · départs et arrivées':'Objets · toucher pour placer ou supprimer';
    status(waypointsEditing?'Passages : choisis un départ, une sortie ou une arrivée à positionner sur la carte.':
      'Choisis une catégorie : Escaliers ou Pentes (herbe, terre, roche), puis touche la carte.');
  }else{
    for(const domain of ['ground','water']){
      const active=editorKind===domain;
      $('mode-'+domain).classList.toggle('active',active);
      $('mode-'+domain).setAttribute('aria-pressed',String(active));
    }
    $('active-tool-label').textContent=editorKind+' · '+selectedMode;
  }
  updatePrecisionActions();scheduleDraw();
}
// The varied size is drawn once, shown by the placement preview, then consumed
// by the placement: what the author sees is what gets posed.
let pendingObjectScale=null;
function nextObjectScale(definitionId){
  const base=Number($('object-scale').value)/100;
  // Older standalone DOMs have no variation control.
  if(!isVegetationDefinition(activeSculptObjectCatalog().get(definitionId)))return base;
  const variation=$('object-scale-variation')?.value;
  const key=definitionId+'|'+base+'|'+variation;
  if(pendingObjectScale?.key!==key)
    pendingObjectScale={key,scale:variedObjectScale(base,variation)};
  return pendingObjectScale.scale;
}
// One owner of the palette settings, used by the click and by its preview.
function pendingObjectPlacement(definitionId,x,y){
  const kind=activeSculptObjectCatalog().get(definitionId)?.kind;
  const bridgeMode=kind==='bridge',stairMode=kind==='stairs'||kind==='ramp';
  return {definitionId,x,y,
    scale:nextObjectScale(definitionId),
    scaleX:bridgeMode?Number($('object-bridge-length').value)/100:
      stairMode?Number($('object-bridge-width').value)/100:undefined,
    scaleY:bridgeMode?Number($('object-bridge-width').value)/100:
      stairMode?Number($('object-bridge-length').value)/100:undefined,
    rotationDeg:Number($('object-rotation').value),
    flipX:$('object-flip-x')?.checked===true,
    variantId:$('object-variant-wrap').hidden?null:$('object-variant').value,
    occlusionMasks:objectOcclusionControls?.modelsFor(definitionId)};
}
function syncObjectScaleVariation(){
  const wrap=$('object-scale-variation-wrap');
  if(wrap)wrap.hidden=!isVegetationDefinition(activeSculptObjectCatalog().get($('object-definition').value));
}
$('object-scale-variation')?.addEventListener('input',()=>{
  const value=Number($('object-scale-variation').value);
  $('object-scale-variation-value').textContent=value?'± '+value+' %':'aucune';
});
// Editor-only placement preview under a mouse or pen. It is derived on every
// paint from the pointer and the palette: nothing is stored, saved or exported.
let placementPointer=null;
function placementPreview(){
  if(!placementPointer||navigationTesting||!objectEditing||waypointsEditing||fringeEditing||
     objectDrag||actorDrag||sculptWorldPortalPlacement||npcRouteDraft?.drawing||
     interiorConnectorMode||interiorDoorMoving||interiorWallMode||
     (sculptEncounterEditor&&!sculptEncounterEditor.hidden))return null;
  if($(actorSubmode?'actor-action':'object-action').value!=='place')return null;
  const definitionId=$(actorSubmode?'actor-definition':'object-definition').value;
  const kind=actorSubmode?null:activeSculptObjectCatalog().get(definitionId)?.kind;
  if(!actorSubmode&&(!kind||definitionId.startsWith('user.objectdef.')&&!localGraphicPlacementEnabled()))return null;
  // Same picking as the click that places (see begin()).
  const cell=screenToCell(placementPointer,{objectSurface:!!kind&&!['bridge','stairs','ramp'].includes(kind)});
  if(!cell)return null;
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  if(actorSubmode){
    // Over an existing actor the click selects it instead of placing one.
    if(actorAtProjectedPoint(screenToWorldPoint(placementPointer))||
       findSculptPreviewActorNear(placedActors,x,y))return null;
    if(captureActorProvider?.resolveDefinition(definitionId)?.archived===true||
       !captureActorProvider?.resolveDefinition(definitionId))return null;
    const next=appendSculptPreviewActor(placedActors,pendingActorPlacement(definitionId,x,y));
    return next.length>placedActors.length?{cell,allowed:true,actor:next.at(-1)}:null;
  }
  if(!sculptObjectCanOccupyCell(terrain,definitionId,cell.x,cell.y,activeSculptObjectCatalog()))
    return {cell,allowed:false};
  const next=appendSculptPreviewObject(placedObjects,
    pendingObjectPlacement(definitionId,x,y),activeSculptObjectCatalog());
  return next.length>placedObjects.length?{cell,allowed:true,
    object:resolveWorldObjectPlacements([next.at(-1)],activeSculptObjectCatalog())[0]}:null;
}
function drawPlacementPreview(){
  const preview=placementPreview();
  if(!preview)return;
  const {cell,allowed,object,actor}=preview;
  ctx.save();
  // Ground mark of the aimed cell, red when the click would be refused.
  ctx.strokeStyle=allowed?'#bdffe4':'#ff8f86';ctx.lineWidth=2/Math.max(.5,zoom);
  const top=navigationCellTop(cell.x,cell.y); // water surface when flooded
  const uprightEditor=!!(activeInteriorId||sculptWorldCurrentInterior());
  if(uprightEditor){
    // Actors and decor are projected by the interior camera itself.
    ctx.save();const view=cameraView();ctx.transform(1,view.shear,0,view.pitch,0,0);
    ctx.strokeRect(cell.x*SCULPT_TILE.width+1,top+1,SCULPT_TILE.width-2,SCULPT_TILE.height-2);
    ctx.restore();
  }else ctx.strokeRect(cell.x*SCULPT_TILE.width+1,top+1,SCULPT_TILE.width-2,SCULPT_TILE.height-2);
  ctx.globalAlpha=.6;
  if(object)drawPreviewObject(object);
  else if(actor)drawPlacedActors([actor]);
  ctx.restore();
}
canvas.addEventListener('pointermove',event=>{
  // A finger has no hover: the preview follows a mouse or a pen only.
  const next=event.pointerType==='touch'?null:{clientX:event.clientX,clientY:event.clientY};
  if(!next&&!placementPointer)return;
  placementPointer=next;
  if(objectEditing&&!navigationTesting)scheduleDraw();
});
canvas.addEventListener('pointerleave',()=>{
  if(!placementPointer)return;
  placementPointer=null;scheduleDraw();
});
// Any palette setting repaints the preview with the new size, view or variant.
for(const id of ['object-controls','actor-controls'])
  for(const type of ['input','change'])$(id)?.addEventListener(type,()=>scheduleDraw());
function applyObjectAtCell(cell){
  if(!objectEditing||waypointsEditing)return;
  const x=(cell.x+.5)*SCULPT_TILE.width,y=(cell.y+.5)*SCULPT_TILE.height;
  if($('object-action').value==='select'){
    const found=findSculptPreviewObjectNear(placedObjects,x,y,50,activeSculptObjectCatalog());
    objectSelectedId=found?.id??null;
    syncObjectSelectedControls();scheduleDraw();
    status(found?'Objet sélectionné : garde le doigt appuyé et glisse pour le déplacer':'Aucun objet proche à sélectionner');
    return;
  }
  if($('object-action').value==='remove'){
    const found=findSculptPreviewObjectNear(placedObjects,x,y,50,activeSculptObjectCatalog());
    if(!found){status('Aucun objet proche à supprimer');return;}
    if(objectCommit(removeSculptPreviewObject(placedObjects,found.id,activeSculptObjectCatalog()))){
      syncObjectSelectedControls();
      status('Objet supprimé : '+activeSculptObjectCatalog().get(found.objectDefinitionId)?.label);
    }
    return;
  }
  const definitionId=$('object-definition').value;
  if(definitionId.startsWith('user.objectdef.')&&!localGraphicPlacementEnabled()){
    status('Objet personnel : placement réservé aux cartes extérieures.');return;
  }
  // Placement and drag use one Scene Preview authoring permission.
  if(!sculptObjectCanOccupyCell(terrain,definitionId,cell.x,cell.y,activeSculptObjectCatalog())){
    const kind=activeSculptObjectCatalog().get(definitionId)?.kind;
    status(['stairs','ramp'].includes(kind)?'Pose refusée : choisir un appui sec pour cet élément de passage':'Pose refusée : objet indisponible ou emplacement hors carte');return;
  }
  const next=appendSculptPreviewObject(placedObjects,
    pendingObjectPlacement(definitionId,x,y),activeSculptObjectCatalog());
  if(objectCommit(next))pendingObjectScale=null,status('Objet placé : '+activeSculptObjectCatalog().get(definitionId)?.label+
    ' · Exporter scène pour conserver le décor');
  else status('Limite de '+SCULPT_OBJECT_LIMIT+' objets atteinte');
}
$('object-category').addEventListener('change',()=>{objectSelectedId=null;
  syncObjectSelectedControls();refreshObjectOptions();});
$('object-definition').addEventListener('change',()=>{objectSelectedId=null;
  syncObjectSelectedControls();refreshObjectVariants();});
objectOcclusionControls=mountSculptObjectOcclusionControlsV1({
 root:$('object-occlusion-atelier'),getSelected:()=>placedObjects.find(o=>o.id===objectSelectedId),
 resolve:p=>resolveWorldObjectPlacement(p,activeSculptObjectCatalog()),imageFor:objectImage,assetFor:sculptObjectAsset,
 getCatalog:activeSculptObjectCatalog,
 onCommit:(assetId,mask)=>{
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  if(!selected)throw Error('Objet sélectionné indisponible.');
  editSelectedObject({occlusionMasks:replaceObjectOcclusionMaskV1(selected.overrides.occlusionMasks,assetId,mask)});
  status(mask?'Occlusion visuelle enregistrée sur cet objet.':'Occlusion automatique restaurée.');
 },
 onApplyModel:(definitionId,mask)=>{
  const catalog=activeSculptObjectCatalog();
  let count=0;
  const next=placedObjects.map((p,i)=>{
   if(p.objectDefinitionId!==definitionId||resolveWorldObjectPlacement(p,catalog)?.visual?.assetId!==mask.assetId)return p;
   const occlusionMasks=replaceObjectOcclusionMaskV1(p.overrides.occlusionMasks,mask.assetId,mask);
   if(JSON.stringify(occlusionMasks)===JSON.stringify(p.overrides.occlusionMasks??[]))return p;
   count++;return normalizeWorldObjectPlacement({...p,overrides:{...p.overrides,occlusionMasks}},i,catalog);
  });
  if(count&&!objectCommit(Object.freeze(next)))throw Error('Modification de carte refusée.');
  syncObjectSelectedControls();return count;
 }
});
$('object-variant').addEventListener('change',()=>editSelectedObject({
  variantId:$('object-variant').value
}));
if($('object-flip-x'))$('object-flip-x').addEventListener('change',()=>{
  if(objectSelectedId)editSelectedObject({flipX:$('object-flip-x').checked});
  else scheduleDraw();
});
// Native collapsed panel. Slider input redraws the preview with NO history;
// each committed change enters the existing single undo/redo WorldObject path.
if($('object-depth-z')){
  $('object-depth-z').addEventListener('input',()=>{$('object-depth-value').textContent=$('object-depth-z').value;});
  function applyDepthGroup(reset=false){
    if(!objectSelectedId)return;
    const scope=$('object-depth-scope')?.value??'object';
    const next=updateSculptPreviewObjectDepthGroupV1(placedObjects,objectSelectedId,{scope,z:Number($('object-depth-z').value),reset},activeSculptObjectCatalog());
    if(objectCommit(next)){syncObjectSelectedControls();status('Profondeur modifiée sur la sélection · Annuler disponible');}
  }
  $('object-depth-z').addEventListener('change',()=>applyDepthGroup());
  $('object-depth-reset').addEventListener('click',()=>applyDepthGroup(true));
}
if($('object-lift3d-details')){
 const input=$('object-lift3d');
 const applyLift=lift3d=>{
  if(!objectSelectedId)return;
  const next=updateSculptPreviewObjectLift3DV1(placedObjects,objectSelectedId,{scope:$('object-lift3d-scope').value,lift3d},activeSculptObjectCatalog());
  if(objectCommit(next)){syncObjectSelectedControls();status('Hauteur en vue 3D modifiée · Annuler disponible · Enregistre ta carte pour la conserver');}
 };
 input.addEventListener('input',()=>{$('object-lift3d-value').textContent=input.value+' %';});
 input.addEventListener('change',()=>applyLift(Number(input.value)));
 $('object-lift3d-reset').addEventListener('click',()=>applyLift(0));
}
if($('object-immersion-details')){
 const keys=Object.keys(WORLD_OBJECT_IMMERSION_DEFAULT_V1);
 for(const key of keys){
  const input=$('object-immersion-'+key);
  input.addEventListener('input',()=>{$('object-immersion-'+key+'-value').textContent=input.value+' %';});
  input.addEventListener('change',()=>editSelectedObject({immersion:Object.fromEntries(keys.map(k=>[k,Number($('object-immersion-'+k).value)]))}));
 }
 $('object-immersion-reset').addEventListener('click',()=>editSelectedObject({immersion:null}));
}
if($('object-shadow-details')){
$('object-shadow-scope').addEventListener('change',()=>{
  refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
  scheduleDraw();
});
function applySelectedShadowControl(){
 if(currentSculptLighting()?.autoShadowAnchor===true)return;
 const shadow=readSelectedObjectShadowControlsV1();
 if($('object-shadow-scope').value==='model'){
   if(commitShadowModelProfile(shadow))
     status('Ombre du modèle enregistrée dans le monde · tous les objets identiques suivent ce réglage.');
 }else editSelectedObject({shadow});
 scheduleDraw();
}
$('object-shadow-mode').addEventListener('change',()=>{
 $('object-shadow-fields').hidden=$('object-shadow-mode').value!=='custom';
 $('object-shadow-summary').textContent=$('object-shadow-mode').value==='custom'?'Personnalisée':'Auto';
 applySelectedShadowControl();
});
for(const id of ['width','height','x','y','opacity','rotation']){
 const input=$('object-shadow-'+id);
 input.addEventListener('input',()=>{
  $('object-shadow-'+id+'-value').textContent=input.value+(id==='rotation'?'°':' %');
  scheduleDraw();
 });
 input.addEventListener('change',applySelectedShadowControl);
}
$('object-shadow-reset').addEventListener('click',()=>{
 $('object-shadow-mode').value='auto';
 applySelectedShadowControl();
 syncObjectSelectedControls();
 scheduleDraw();
});
$('object-shadow-profile-undo').addEventListener('click',()=>{
 if(currentSculptLighting()?.autoShadowAnchor===true||!shadowProfileHistory.length)return;
 const previous=shadowProfileHistory.pop();
 shadowProfileRedo.push(currentWorldShadowProfiles());
 changeWorldShadowProfiles(previous);
 refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
 status('Ombres de ce modèle : précédent réglage restauré.');
});
$('object-shadow-profile-redo').addEventListener('click',()=>{
 if(currentSculptLighting()?.autoShadowAnchor===true||!shadowProfileRedo.length)return;
 const next=shadowProfileRedo.pop();
 shadowProfileHistory.push(currentWorldShadowProfiles());
 changeWorldShadowProfiles(next);
 refreshSelectedObjectShadowControlsV1(placedObjects.find(o=>o.id===objectSelectedId));
 status('Ombres de ce modèle : réglage réappliqué.');
});
}
$('object-stair-trace')?.addEventListener('click',()=>{
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  if(!selected||activeSculptObjectCatalog().get(selected.objectDefinitionId)?.kind!=='stairs')return;
  stairTraceMode=!stairTraceMode;
  stairTraceOwnerId=stairTraceMode?selected.id:null;
  stairTraceStart=null;stairTraceGesture=null;
  syncObjectSelectedControls();
  status(stairTraceMode?'Escalier : touche le pied puis le sommet, ou glisse du pied au sommet.':
    'Modification du trajet annulée.');
  scheduleDraw();
});
$('object-stair-reset')?.addEventListener('click',()=>{
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  if(!selected||!selected.overrides.stairTraversal)return;
  stairTraceMode=false;stairTraceStart=null;stairTraceGesture=null;
  const next=updateSculptPreviewObject(placedObjects,selected.id,{stairTraversal:null},activeSculptObjectCatalog());
  if(objectCommit(next)){
    syncObjectSelectedControls();
    status('Passage automatique restauré sur cet escalier · Annuler disponible.');
  }
});
$('object-action').addEventListener('change',()=>{
  if($('object-action').value!=='select'){objectSelectedId=null;interiorArtSelection=null;syncObjectSelectedControls();scheduleDraw();}
});
for(const [control,output,unit] of [['object-scale','object-scale-value',' %'],
  ['object-rotation','object-rotation-value','°']]){
  $(control).addEventListener('input',()=>{$(output).textContent=$(control).value+unit;});
  $(control).addEventListener('change',()=>editSelectedObject(
    control==='object-scale'?{scale:Number($(control).value)/100}:
    {rotationDeg:Number($(control).value)}));
}
for(const [id,bridgeAxis,stairAxis] of [['object-bridge-length','scaleX','scaleY'],['object-bridge-width','scaleY','scaleX']]){
  const control=$(id),output=$(id+'-value');
  control.addEventListener('input',()=>{output.textContent=control.value+' %';});
  control.addEventListener('change',()=>editSelectedObject({
    [[ 'stairs','ramp' ].includes($('object-category').value)?stairAxis:bridgeAxis]:Number(control.value)/100}));
}
for(const [id,direction] of [['object-turn-left',-45],['object-turn-right',45]]){
  $(id).addEventListener('click',()=>{
    const next=(Number($('object-rotation').value)+direction+360)%360;
    $('object-rotation').value=String(next);
    $('object-rotation-value').textContent=next+'°';
    editSelectedObject({rotationDeg:next});
  });
}
$('object-undo').addEventListener('click',()=>{
  if(!objectHistory.length||!allowWorldLinkedObjects(objectHistory.at(-1)))return;
  objectRedo.push(placedObjects);placedObjects=objectHistory.pop();updateObjectCount();syncObjectSelectedControls();
});
$('object-redo').addEventListener('click',()=>{
  if(!objectRedo.length||!allowWorldLinkedObjects(objectRedo.at(-1)))return;
  objectHistory.push(placedObjects);placedObjects=objectRedo.pop();updateObjectCount();syncObjectSelectedControls();
});
refreshObjectOptions();updateObjectCount();
let graphicCatalogReload=Promise.resolve();
function refreshLocalSculptGraphics(){
  const run=async()=>{
    const next=await loadSculptGraphicCatalog(),previous=sculptGraphics;
    try{assertSculptWorldGraphicsAvailableV1(sculptWorldDraft,next);}catch(error){next.dispose();throw error;}
    const refs=[...placedObjects,...(decorativeFringe?.objects??[]),...(outsideAreaSnapshot?.objects??[]),
      ...sculptInteriors.flatMap(i=>i.objects??[]),...objectHistory.flat(),...objectRedo.flat()];
    if(refs.some(o=>o.objectDefinitionId?.startsWith('user.objectdef.')&&!next.catalog.get(o.objectDefinitionId))){
      next.dispose();throw Error('Une ressource personnelle utilisée a disparu. La carte reste ouverte sans modification.');
    }
    const usedSurfaces=[surface,...surfaceHistory,...surfaceRedo,outsideAreaSnapshot?.surface,...sculptInteriors.map(i=>i.surface)].filter(Boolean);
    const materialIds=usedSurfaces.flatMap(s=>[s.baseMaterialId,...s.routes.map(r=>r.materialId),...s.zones.map(z=>z.materialId)]);
    materialIds.push(...[terrain,...sculptInteriors.map(i=>i.terrain)].flatMap(reliefPersonalMaterials));
    if(materialIds.some(id=>id?.startsWith('user.material.')&&!next.materialRegistry.resolve(id))){next.dispose();throw Error('Texture personnelle utilisée manquante ; carte conservée.');}
    sculptGraphics=next;
    availableObjects.splice(0,availableObjects.length,...listSculptPlaceableDefinitions(activeSculptObjectCatalog()).filter(o=>
      !o.id.startsWith('user.objectdef.')||localGraphicPlacementEnabled()));
    for(const id of objectImages.keys())if(id.startsWith('user.object.asset.'))objectImages.delete(id);
    sculptPlayObjectDrawCache.invalidate();sculptNeighborGround.clear();navBridgePlacements=null;navStairProjection=null;
    for(const id of images.keys())if(id.startsWith('user.texture.'))images.delete(id);
    for(const id of surfacePaintImages.keys())if(id.startsWith('user.material.'))surfacePaintImages.delete(id);
    for(const id of Object.keys(sphereWallImages))if(id.startsWith('user.'))delete sphereWallImages[id];
    previous?.dispose();refreshObjectOptions();objectLibraryPicker?.render();refreshPersonalTextureOptions();
    await Promise.all([loadSurfacePaintAssets(),setTheme()]);navTerrainCache=null;scheduleDraw();
  };
  graphicCatalogReload=graphicCatalogReload.catch(()=>{}).then(run);return graphicCatalogReload;
}
if($('graphic-library-import-form'))mountSculptGraphicImport({root:$('graphic-library-import-form'),terrainFamilies:()=>sculptWorldDraft?.terrainFamilies??terrainFamilyRegistry.list(),onLibraryChanged:refreshLocalSculptGraphics,onLayoutRestored:()=>objectLibraryLayoutControls?.reload()});
if($('object-library-tree')){
  objectLibraryPicker=createObjectLibraryPicker({
    root:$('object-library-tree'),search:$('object-library-search'),summary:$('object-library-selected'),
    definitions:availableObjects,getSelected:()=>$('object-definition').value,
    getLayout:()=>objectLibraryLayoutControls?.getLayout(),
    onSelect:def=>{
      // Same controls/handlers used by existing placements and saved objects.
      // A hidden compatibility adapter, not a second authoring palette.
      $('object-category').value=def.kind;
      $('object-category').dispatchEvent(new Event('change',{bubbles:true}));
      $('object-definition').value=def.id;
      $('object-definition').dispatchEvent(new Event('change',{bubbles:true}));
      $('object-library-picker').open=false;
    }
  });
  if(objectLibraryPicker){
    $('object-legacy-selection').hidden=true;
    objectLibraryLayoutControls=createObjectLibraryLayoutControls({root:$('object-library-layout'),getSelected:()=>$('object-definition').value,onChange:()=>objectLibraryPicker.render()});
  }
}
window.__sculptObjectsProbe=()=>Object.freeze({
  active:objectEditing,count:placedObjects.length,selectedId:objectSelectedId,
  interactionState:{ready:objectInteractionStateReady,consumed:savedObjectInteractions.size,pending:!!pendingObjectInteraction},
  terrainRasterBuilds,cachedGround:!!navTerrainCache,
  paintCounts:{...sculptObjectPaintCounts},staticSpriteCache:sculptStaticSpriteCache.stats(),decorPortions:sculptDecorPortions.stats(),decorPortionsEnabled:sculptDecorPortionsEnabled(),neighborWarmup:sculptNeighborWarmup.stats(),neighborGround:{...sculptNeighborGround.stats(),diagnostic:sculptNeighborGroundDiagnostic,activeMaterialId:displayedBaseMaterialId(),activeTexture:!!navTerrainCache?.texture,resolvedMaterialId:resolvedGroundMaterialId,readiness:sculptPlayGroundReadiness,activePrepared:!!navTerrainCache?.preloaded},
  shadowModelCount:currentWorldShadowProfiles().length,
  shadowModelHistoryCount:shadowProfileHistory.length,
  undoCount:objectHistory.length,redoCount:objectRedo.length,
  variantChoices:[...$('object-variant').options].map(o=>o.value),
  definitions:availableObjects.length,
  categories:[...$('object-category').options].map(o=>o.value),
  filteredDefinitions:[...$('object-definition').options].map(o=>o.value),
  objects:placedObjects.map(o=>{
    // Read the SAME cached Image the native object painter actually consumes;
    // PerformanceResourceTiming can be absent for already cached WebPs.
    const placement=resolveWorldObjectPlacements([o],activeSculptObjectCatalog())[0];
    const art=objectImage(placement?.visual?.assetId);
    return {id:o.id,definition:o.objectDefinitionId,
      x:o.transform.x,y:o.transform.y,z:placement?.transform.z??0,rotationDeg:o.transform.rotationDeg,
      scaleX:o.transform.scaleX,scaleY:o.transform.scaleY,
      visualVariantId:o.overrides.visualVariantId,
      visualAssetReady:Boolean(art?.complete&&(art?.naturalWidth??art?.width)>0)};
  }),
  bridgeDimensionsVisible:!$('object-bridge-length-wrap').hidden&&
    !$('object-bridge-width-wrap').hidden,
  bridgeLengthPercent:Number($('object-bridge-length').value),
  bridgeWidthPercent:Number($('object-bridge-width').value),
  exportsIncludeObjects:JSON.parse(serializeSculptPreviewScene(terrain,placedObjects,undefined,[],null,[],null,sculptGraphicContext())).objects.length===placedObjects.length
});

canvas.addEventListener('pointerdown',begin);
canvas.addEventListener('pointermove',stroke);
canvas.addEventListener('pointerup',stop);
canvas.addEventListener('pointercancel',stop);
canvas.addEventListener('pointerleave',()=>{
  if(!drawing&&!precisionDragging){
    // A touch pointer often emits leave immediately on release; clearing the
    // preview here made the sphere brush vanish after every placement.
    if(!selectedMode.startsWith('sphere-'))hoverCell=null;
    scheduleDraw();
  }
});
canvas.addEventListener('lostpointercapture',stop);
canvas.addEventListener('wheel',event=>{
  event.preventDefault();
  const previous=zoom;
  // Gameplay zoom-out uses the Adventure limit; native Tester defaults to 200%.
  // The editor retains its independent .32 scale for authoring large maps.
  const requestedZoom=zoom*(event.deltaY>0?.90:1.1);
  zoom=navigationTesting?sculptPlayableCameraZoom(requestedZoom,sculptMaxDezoom):
    Math.max(.32,Math.min(2.4,requestedZoom));
  const rect=canvas.getBoundingClientRect();
  const mouseX=event.clientX-rect.left,mouseY=event.clientY-rect.top;
  pan.x=mouseX-(mouseX-pan.x)*zoom/previous;
  pan.y=mouseY-(mouseY-pan.y)*zoom/previous;
  if(navigationTesting)centerNavigationCamera();
  else clampSculptEditorCamera();
  $('zoom').value=String(Math.round(zoom*100));scheduleDraw();
},{passive:false});
// Phones: two fingers zoom/pan the editor camera (same model and limits as
// the wheel above); one finger keeps using every existing brush unchanged.
let sculptPinchMark=null;
const sculptTouchCamera=installSculptTouchCameraV1({canvas,
  isEnabled:()=>!navigationTesting,
  getView:()=>({zoom,pan}),
  clampZoom:value=>Math.max(.32,Math.min(2.4,value)),
  applyView:(nextZoom,nextPan)=>{
    zoom=nextZoom;pan.x=nextPan.x;pan.y=nextPan.y;
    clampSculptEditorCamera();
    $('zoom').value=String(Math.round(zoom*100));scheduleDraw();
  },
  // A pinch's first finger may already have painted or placed something:
  // undo exactly that one step, through each editor's own undo path.
  onFirstTouch:()=>{sculptPinchMark=fringeEditing?null:
    {terrain,surface,placedObjects,placedActors};},
  onPinchEnd:()=>{
    const mark=sculptPinchMark;sculptPinchMark=null;
    if(!mark||fringeEditing)return;
    let reverted=false;
    if(terrain!==mark.terrain&&history.at(-1)===mark.terrain){
      history.pop();terrain=mark.terrain;updateHistoryButtons();reverted=true;
    }
    for(const [current,past,future,button] of [
      [()=>surface,surfaceHistory,()=>surfaceRedo,'surface-undo'],
      [()=>placedObjects,objectHistory,()=>objectRedo,'object-undo'],
      [()=>placedActors,actorHistory,()=>actorRedo,'actor-undo']]){
      const key=button==='surface-undo'?'surface':button==='object-undo'?'placedObjects':'placedActors';
      const before=mark[key],added=current();
      if(added===before||past.at(-1)!==before)continue;
      $(button)?.click();
      if(current()===before){if(future().at(-1)===added)future().pop();reverted=true;}
    }
    if(reverted){scheduleDraw();status('Zoom à deux doigts : la carte n’a pas été modifiée');}
  }});
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>selectMode(button.dataset.mode)));
// Convenient presets of the existing continuous native sphere tool.
// They do not create an alternate brush, schema, or collision model.
for(const [id,mode] of [['sculpt-round-column','sphere-hill'],['sculpt-round-cave','sphere-basin']]){
  $(id)?.addEventListener('click',()=>{
    selectMode(mode);
    $('sphere-summit-ratio').value='100';
    $('sphere-summit-ratio').dispatchEvent(new Event('input',{bubbles:true}));
    status(mode==='sphere-hill'?'Colonne ronde : choisis hauteur, rayon et texture des flancs.':'Cavité ronde : choisis profondeur, rayon et texture des flancs.');
  });
}
$('quick-tool').addEventListener('change',()=>selectMode($('quick-tool').value));
$('ramp-cancel').addEventListener('click',()=>{
  rampStart=null;rampEnd=null;rampGesture=null;
  updateRampGuide();status('Pied annulé : touche un nouveau départ plus bas.');
  scheduleDraw();
});
$('quick-level-minus').addEventListener('click',()=>adjustQuickLevel(-1));
$('quick-level-plus').addEventListener('click',()=>adjustQuickLevel(1));
$('radius-minus').addEventListener('click',()=>adjustBrushSize(-.5));
$('radius-plus').addEventListener('click',()=>adjustBrushSize(.5));

$('scenery-fringe-toggle')?.addEventListener('change',()=>{
  // A stale UI or a synthetic event cannot reactivate the retired tool.
  $('scenery-fringe-toggle').checked=false;
  fringeEditing=false;fringeGesture=null;
  updateHistoryButtons();
});
$('mode-ground').addEventListener('click',()=>setEditorKind('ground'));
$('mode-water').addEventListener('click',()=>setEditorKind('water'));
$('mode-objects').addEventListener('click',()=>setObjectEditing(!objectEditing||waypointsEditing));
$('mode-characters')?.addEventListener('click',()=>{
  if(navigationTesting){status('Quitte Tester pour placer des personnages.');return;}
  if(objectEditing&&!waypointsEditing&&actorSubmode){setObjectEditing(false);return;}
  if(!objectEditing||waypointsEditing)setObjectEditing(true);
  setActorSubmode(true);
});
$('actor-encounters-open')?.addEventListener('click',()=>$('mode-encounters')?.click());
$('mode-waypoints')?.addEventListener('click',()=>{
  if(navigationTesting){status('Quitte Tester pour placer les départs et passages.');return;}
  // This selects a distinct palette. All controls are MOVED, and still own
  // the same WorldDocument-backed Portal/Spawn references; no clone or overlay.
  setObjectEditing(!waypointsEditing,{waypoints:true});
  if(waypointsEditing&&sculptWorldDraft&&sculptWorldAreaMounted){
    $('object-waypoints-panel').open=true;
    $('waypoints-palette').scrollTop=0;
  }
});
$('mode-surface').addEventListener('click',()=>setSurfaceEditing(!surfaceEditing));
$('base-ground-shortcut')?.addEventListener('click',()=>{
  setSurfaceEditing(true);
  const details=$('surface-base-settings');if(details)details.open=true;
  syncBaseGroundShortcut();details?.scrollIntoView({block:'nearest'});
});
$('fullscreen-toggle').addEventListener('click',toggleImmersive);
$('palette-toggle').addEventListener('click',()=>{
  const collapsed=document.body.classList.toggle('palette-collapsed');
  $('palette-toggle').setAttribute('aria-expanded',String(!collapsed));
  $('palette-toggle').setAttribute('aria-label',collapsed?'Afficher la palette d’outils':'Réduire la palette d’outils');
  $('palette-toggle').textContent=collapsed?'▾':'▴';
});
document.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement)nativeFullscreenEntered=true;
  else if(nativeFullscreenEntered){
    nativeFullscreenEntered=false;
    if(document.body.classList.contains('sculpt-immersive'))setImmersive(false);
  }
  requestAnimationFrame(fit);
});
$('precision-mode').addEventListener('change',()=>{
  precisionCell=null;precisionDragging=false;
  $('preview-cursor').checked=true;
  spherePreviewDismissed=false;
  if($('precision-mode').checked&&selectedMode.startsWith('sphere-'))
    precisionCell={x:Math.floor(terrain.width/2),y:Math.floor(terrain.height/2)};
  updatePrecisionActions();
  status($('precision-mode').checked?
   'Placement précis : vise, ajuste avec les flèches, puis Appliquer. Aucun geste ne modifie la carte avant confirmation.':
   'Pinceau direct : touche et glisse pour peindre.');
});
$('apply-precision').addEventListener('click',precisionApply);
for(const [id,dx,dy] of [['nudge-left',-1,0],['nudge-up',0,-1],
   ['nudge-down',0,1],['nudge-right',1,0]]){
  $(id).addEventListener('click',()=>{
    if(!precisionCell)return;
    precisionCell={x:Math.max(0,Math.min(terrain.width-1,precisionCell.x+dx)),
      y:Math.max(0,Math.min(terrain.height-1,precisionCell.y+dy))};
    spherePreviewDismissed=false;
    updatePrecisionActions();
  });
}
$('undo').addEventListener('click',undo);
$('redo').addEventListener('click',redo);
window.addEventListener('keydown',event=>{
  if(!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='z'&&event.key.toLowerCase()!=='y')return;
  if(['TEXTAREA','INPUT'].includes(document.activeElement?.tagName))return;
  event.preventDefault();if(event.key.toLowerCase()==='y'||event.shiftKey)redo();else undo();
});
// New scene is a deliberately separate action from "flatten current terrain".
// Everything deleted is explicit in the confirm dialog, with no hidden state.
function setNewMapPanel(open){
  const value=!!open;
  $('new-map-panel').hidden=!value;
  $('new-map-toggle').setAttribute('aria-expanded',String(value));
  if(value){
    $('new-map-width').value=String(terrain.width);
    $('new-map-height').value=String(terrain.height);
    // A WorldArea owns its dimensions. Reset ONLY its authored scene.
    $('new-map-width').disabled=!!sculptWorldDraft;
    $('new-map-height').disabled=!!sculptWorldDraft;
    $('new-map-warning').textContent=sculptWorldDraft
      ?'Vider cette carte sans changer sa taille ni supprimer ses passages. Pour une autre taille, crée une zone dans le panneau Monde.'
      :'Sol plat, sans eau ni objet. La carte actuelle et ses annulations seront effacées.';
    $('world-area-new-map-hint').hidden=!sculptWorldDraft;
    $('new-map-confirm').checked=false;
    $('new-map-create').disabled=true;
    $('new-map-width').focus();
  }else $('new-map-toggle').focus();
}
$('new-map-toggle').addEventListener('click',()=>setNewMapPanel($('new-map-panel').hidden));
$('new-map-cancel').addEventListener('click',()=>setNewMapPanel(false));
$('new-map-confirm').addEventListener('change',()=>{
  $('new-map-create').disabled=!$('new-map-confirm').checked;
});
$('new-map-form').addEventListener('submit',event=>{
  event.preventDefault();
  if(!$('new-map-confirm').checked||!$('new-map-form').reportValidity())return;
  const width=Number($('new-map-width').value),height=Number($('new-map-height').value);
  if(!Number.isInteger(width)||width<8||width>80||
     !Number.isInteger(height)||height<8||height>64)return;
  if(navigationTesting)setNavigationTesting(false);
  if(objectEditing)setObjectEditing(false);
  if(surfaceEditing)setSurfaceEditing(false);
  const blank=createBlankSculptPreviewScene({width,height});
  // The World Builder's document de monde keeps Portal/Spawn and Encounter config.
  // Standalone Sculpt is allowed to start a fresh Encounter scene.
  if(!sculptWorldDraft){
    sculptEncounterConfig=sculptPreviewEncounterConfig;
    sculptExteriorEncounters=Object.freeze({randomEnabled:true});
  }
  sculptEncounterAreaCache=null;
  mountSculptArea(blank);
  refreshSculptEncounterEditor();
  drawing=false;strokeUndo=null;strokePoints=[];lastCell='';
  surfaceStrokePoints=[];surfaceDrawing=false;surfaceGesture=null;roadEditControls?.clear();navLastState='';
  $('json').value='';$('json').hidden=true;
  updatePrecisionActions();setNewMapPanel(false);fit();
  if(sculptWorldDraft)refreshSculptWorldPanel();
  status('Carte vierge créée : '+width+' × '+height+
    ' cases · passages et arrivées du World Builder conservés.');
});
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('new-map-panel').hidden){event.preventDefault();setNewMapPanel(false);}
});
$('reset').addEventListener('click',()=>{
  const old=terrain;terrain=sculptDemo();exampleRoadEnabled=true;$('show-road').disabled=false;
  if(ribbonTextures.road)ribbonTextures.road.visible=$('show-road').checked;
  commitUndo(old);scheduleDraw();
  status('Relief exemple rechargé (36 × 24) ; objets déjà placés conservés');
});
$('flat').addEventListener('click',()=>{
  const old=terrain;
  terrain=createSculptTerrain({width:old.width,height:old.height});
  commitUndo(old);scheduleDraw();
  status('Sol plat : dimensions et objets conservés, eau effacée comme avant');
});
$('fit').addEventListener('click',fit);
$('camera-view').addEventListener('change',()=>{
  fit();
  status($('camera-view').value==='threeQuarter'
    ?'Vue trois-quarts pilote : caméra inclinée ; les hauteurs, collisions et coups de pinceau restent identiques.'
    :'Vue précédente restaurée : aucun changement des données de terrain.');
});
$('material').addEventListener('change',()=>{
  const next=$('material').value;
  if(!themes.includes(next))return;
  if(next.startsWith('user.material.')&&!localGraphicPlacementEnabled())return;
  surfaceCommit(normalizeSculptSurface({...surface,baseMaterialId:next},activeSculptMaterialRegistry()));
  setTheme();
});
$('water-material').addEventListener('change',setWaterMaterial);
function syncLivingWaterControls(){
 if(!livingWaterControls)return;
 $('water-fps').value=String(terrain.waterAnimationFps??8);$('water-foam').value=String(terrain.waterFoamPct??60);
 $('water-fps-value').textContent=$('water-fps').value+' / 16';$('water-foam-value').textContent=$('water-foam').value+' %';
}
if(livingWaterControls){
 for(const [id,suffix] of [['water-fps',' / 16'],['water-foam',' %']]){
  $(id).addEventListener('input',()=>{$(id+'-value').textContent=$(id).value+suffix;});
  $(id).addEventListener('change',()=>{if(sculptPlayActive)return;const previous=terrain;
   terrain=setSculptWaterAnimation(terrain,{fps:Number($('water-fps').value),foamPct:Number($('water-foam').value)});
   commitUndo(previous);syncLivingWaterControls();scheduleDraw();});
 }
 syncLivingWaterControls();
}
mountOrganicReliefControls();
$('rock').addEventListener('change',()=>{navTerrainCache=null;scheduleDraw();});
$('rock-moss').addEventListener('change',()=>{navTerrainCache=null;scheduleDraw();});
$('show-water').addEventListener('change',()=>toggleRibbon('water'));
$('show-road').addEventListener('change',()=>toggleRibbon('road'));
$('preview-cursor').addEventListener('change',scheduleDraw);
$('zoom').addEventListener('input',()=>{
 const old=zoom;
 const desiredZoom=Number($('zoom').value)/100;
 zoom=navigationTesting?sculptPlayableCameraZoom(desiredZoom,sculptMaxDezoom):desiredZoom;
 if(navigationTesting)$('zoom').value=String(Math.round(zoom*100));
 const {width,height}=dimensions();
 pan.x=width/2-(width/2-pan.x)*zoom/old;
 pan.y=height/2-(height/2-pan.y)*zoom/old;
 if(navigationTesting)centerNavigationCamera();
 else clampSculptEditorCamera();
 scheduleDraw();
});
$('sphere-summit-ratio').addEventListener('input',()=>{
  $('sphere-summit-ratio-value').textContent=$('sphere-summit-ratio').value+' %';
  spherePreviewDismissed=false;scheduleDraw();
});
$('sphere-wall-material').addEventListener('change',()=>{spherePreviewDismissed=false;scheduleDraw();});
$('radius').addEventListener('input',()=>{
  $('radius-value').textContent=$('radius').value;
  if(rampToolActive())updateRampGuide();
  scheduleDraw();
});
$('brush-shape').addEventListener('change',()=>{scheduleDraw();status('Forme du pinceau : '+$('brush-shape').selectedOptions[0].textContent);});
$('strength').addEventListener('input',()=>{$('strength-value').textContent=$('strength').value;scheduleDraw();});
$('edge').addEventListener('input',()=>{$('edge-value').textContent=$('edge').value+' %';scheduleDraw();});
$('water-target').addEventListener('input',()=>{
  $('water-target-value').textContent=$('water-target').value;
  syncQuickToolbar();status('Surface d’eau absolue : niveau '+$('water-target').value);scheduleDraw();
});
function changeTarget(level){
 const value=Math.max(selectedMode==='sphere-hill'||selectedMode==='sphere-basin'?1:0,
    Math.min(SCULPT_TERRAIN_MAX_LEVEL,Number(level)));
 $('target').value=String(value);$('target-value').textContent=String(value);
 syncQuickToolbar();status(selectedMode==='sphere-basin'?'Profondeur sphérique : −'+value+' niveaux':
    selectedMode==='sphere-hill'?'Hauteur sphérique : +'+value+' niveaux':
      'Hauteur plateau : niveau '+value+' (bord '+$('edge').value+' %)');scheduleDraw();}
$('target').addEventListener('input',()=>changeTarget($('target').value));
// Frozen V80 retains its historical buttons; the main editor uses the
// quickbar +/- pair and this single exact-value slider instead.
$('level-down')?.addEventListener('click',()=>changeTarget(Number($('target').value)-1));
$('level-up')?.addEventListener('click',()=>changeTarget(Number($('target').value)+1));

// Point projection/inverse is already owned by Camera: snap only the
// authoring input. The snapped endpoints are stored by the ONE WorldArea model.
function interiorWallPointFromEvent(event,from=null){
  const raw=interiorSurfacePoint(event);
  if(!Number.isFinite(raw.x)||!Number.isFinite(raw.y))return null;
  return snapInteriorWallPoint(raw,currentInteriorArea()?.walls??[],{
    grid:14,snapRadius:Math.min(22,14/zoom),from,
    orthogonal:!$('interior-wall-diagonal').checked,
    width:terrain.width*SCULPT_TILE.width,
    height:terrain.height*SCULPT_TILE.height
  });
}
function interiorSurfacePoint(event){
  const raw={...screenToWorldPoint(event)};
  // Invert the projected supporting tile at the actual pointer, retaining
  // sub-cell coordinates. The door sprite and hero stand on this same plane.
  const col=Math.floor(raw.x/SCULPT_TILE.width);
  for(let row=terrain.height-1;row>=0;row--){
    const y=raw.y+sculptHeightAt(terrain,col,row)*SCULPT_TILE.rise;
    if(Math.floor(y/SCULPT_TILE.height)===row){raw.y=y;break;}
  }
  return raw;
}
function interiorDoorPointFromEvent(event){
  const raw=screenToWorldPoint(event);
  if(!Number.isFinite(raw.x)||!Number.isFinite(raw.y))return null;
  return interiorDoorDragPoint(currentInteriorArea(),raw,{
    cellHeight:SCULPT_TILE.height,rise:SCULPT_TILE.rise,
    levelAtRow:(x,row)=>sculptHeightAt(terrain,Math.floor(x/SCULPT_TILE.width),row)
  });
}
function changeRoomFinish(patch){
  if(sculptWorldCurrentInterior())commitWorldInteriorAreaPatch(patch);
  else{
    const entry=currentSculptInterior();if(!entry)return;
    const area=normalizeWorldArea({...entry.area,...patch});
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e===entry?updateSculptInterior(e,{area}):e));
  }
  scheduleDraw();
}
function pickInteriorArt(event){
  const area=currentInteriorArea();
  if(!area?.wallDecorations?.length)return null;
  const start=screenToWorldPoint(event),point={x:start.x,y:start.y+Math.min(...terrain.levels)*SCULPT_TILE.rise};
  const edges=interiorEnvelopeEdges(worldAreaBoundaryPoints(area));
  for(let index=area.wallDecorations.length-1;index>=0;index--){
    const item=area.wallDecorations[index],edge=edges.find(e=>e.index===item.edge);
    const geometry=interiorWallDecorationGeometry(edge,item,objectImage(item.assetId),{
      wallLevels:area.wallLevels??6,rise:SCULPT_TILE.rise,cameraPitch:cameraView().pitch});
    if(interiorWallDecorationContains(geometry,point,4/zoom))return {areaId:area.id,index,item,geometry,start};
  }
  return null;
}
function selectedInteriorArt(){
  const area=currentInteriorArea();
  return area&&interiorArtSelection?.areaId===area.id?area.wallDecorations?.[interiorArtSelection.index]??null:null;
}
function selectInteriorArt(index){
  const area=currentInteriorArea();
  interiorArtSelection=area?.wallDecorations?.[index]?{areaId:area.id,index}:null;
  objectSelectedId=null;syncObjectSelectedControls();scheduleDraw();
}
$('object-wall-size')?.addEventListener('input',()=>{
  $('object-wall-size-value').textContent=$('object-wall-size').value;
});
$('object-wall-size')?.addEventListener('change',()=>{
  const area=currentInteriorArea(),item=selectedInteriorArt();
  if(!area||!item)return;
  const items=[...area.wallDecorations];
  items[interiorArtSelection.index]={...item,size:Number($('object-wall-size').value)};
  changeRoomFinish({wallDecorations:items});syncObjectSelectedControls();
});
function syncRoomSettings(){
  const area=currentInteriorArea();
  if(!area||!$('wall-levels'))return;
  $('room-top').value=$('sphere-top-material').value;
  $('room-flank').value=$('sphere-wall-material').value;
  $('wall-levels').value=$('wall-level-value').textContent=String(area.wallLevels??6);
}
$('wall-levels')?.addEventListener('input',event=>{
  const wallLevels=Number(event.target.value);
  changeRoomFinish({wallLevels});
  $('wall-level-value').textContent=String(wallLevels);
  fit();
});
for(const [a,b] of [['room-flank','sphere-wall-material'],['room-top','sphere-top-material']]){
  for(const [from,to] of [[a,b],[b,a]])$(from)?.addEventListener('change',()=>{
    if(!$(to))return;
    $(to).value=$(from).value;
    loadReliefImages({spheres:[reliefFinish()]});scheduleDraw();
  });
}
for(const button of document.querySelectorAll('[data-room-profile]')){
  button.addEventListener('click',()=>{
    setInteriorInspectorOpen(false);
    selectMode(button.hasAttribute('data-cavity')?'sphere-basin':'sphere-hill');
    $('sphere-summit-ratio').value=button.dataset.roomProfile;
    $('sphere-summit-ratio').dispatchEvent(new Event('input'));
  });
}
for(const key of ['room-grid','room-natural'])$(key)?.addEventListener('click',()=>{
  sculptOrganicRelief=normalizeWorldOrganicReliefV1({version:1,enabled:key==='room-natural',
    settings:sculptOrganicRelief?.settings??RELIEF_PRESETS.natural});
  if(activeInteriorId)changeRoomFinish({organicRelief:sculptOrganicRelief});
  syncOrganicReliefControls();setInteriorInspectorOpen(false);selectMode('plateau');
});
function doorFoot(point,artwork=false,offset=0){
  if(!point)return null;
  const level=sculptNavigationSample(terrain,point.x,point.y,{cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height})?.level??0;
  const y=point.y-level*SCULPT_TILE.rise;
  const anchor=artwork?(offset>0?{x:point.x,y:point.y+offset}:interiorDoorArtworkAnchor(currentInteriorArea(),point)):null;
  return {kind:'point',x:point.x,y,...(anchor?{artX:anchor.x,artY:y+anchor.y-point.y}:{})};
}
function interiorExits(){
  if(!sculptWorldCurrentInterior())return [];
  return worldInteriorHouseDoors(sculptWorldDraft,sculptWorldAreaId)
    .filter(d=>d.rootAreaId===sculptWorldAreaId).map(d=>d.exit);
}
function selectedRoomExit(){
  const exits=interiorExits();
  return exits.find(p=>p.id===$('room-exits')?.value)??exits[0];
}
function accessibleDoor(point,portal=selectedRoomExit()){
  const at=validSculptWorldAuthoringPoint(point);
  if(!circleFitsWorldAreaBoundary(currentInteriorArea(),at.x,at.y,INTERIOR_DOOR_CLEARANCE))
    throw Error('trop près de la limite de la pièce');
  const level=sculptNavigationSample(terrain,at.x,at.y,{cellWidth:28,cellHeight:21});
  if(!level||level.waterDepth>0||sculptSphereAt(terrain,at.x,at.y,5))
    throw Error('eau ou relief circulaire au seuil');
  // Check for a way out of the trigger, including a bend around a nearby
  // corner. Collision World alone decides whether each short step succeeds.
  const world=navigationWorld(),context=navigationContext();
  const radius=portal?.trigger?.radius??currentSculptInterior()?.exitPortal?.trigger?.radius??28;
  const queue=[at],seen=new Set([at.x+','+at.y]);
  for(const from of queue){
    const actor={...from,radius:5,locomotion:{modes:['ground']}};
    for(const [dx,dy] of [[4,0],[0,4],[-4,0],[0,-4]]){
      const x=from.x+dx,y=from.y+dy,key=x+','+y;
      if(seen.has(key)||isBlocked(world,actor,x,y,undefined,context))continue;
      if(Math.hypot(x-at.x,y-at.y)>radius)return at;
      seen.add(key);queue.push({x,y});
    }
  }
  throw Error('aucun passage libre autour du seuil');
}
function verifyRoomExits(){
  const exits=activeInteriorId?[currentSculptInterior().exitPortal]:interiorExits();
  return exits.map((p,i)=>{
    const point=activeInteriorId?p.trigger:resolvePortalWaypoint(sculptWorldDraft,p);
    try{accessibleDoor(point,p);return 'Sortie '+(i+1)+' · seuil libre';}
    catch(error){return 'Sortie '+(i+1)+' inaccessible · '+error.message;}
  }).join(' / ')||'Aucune sortie de bâtiment à cet étage.';
}
$('room-exits')?.addEventListener('change',()=>{updateInteriorDoorControls();scheduleDraw();});
$('room-verify')?.addEventListener('click',()=>{$('room-report').textContent=verifyRoomExits();});
$('room-test')?.addEventListener('click',()=>{
  setInteriorInspectorOpen(false);
  if(!navigationTesting)$('navigation-toggle').click();
});

function updateInteriorDoorControls(){
  const entry=currentSculptInterior();
  const worldDoor=selectedRoomExit(),selector=$('room-exits');
  if(selector){
    const exits=interiorExits();
    $('room-exits-wrap').hidden=exits.length<2;
    selector.replaceChildren(...exits.map((p,i)=>{
      const point=resolvePortalWaypoint(sculptWorldDraft,p);
      return new Option('Sortie '+(i+1)+' · '+Math.round(point.x)+', '+Math.round(point.y),p.id);
    }));
    if(worldDoor)selector.value=worldDoor.id;
  }
  const portal=entry?.exitPortal??worldDoor;
  const allowed=!!portal&&(entry?entry.floorIndex===0:true);
  $('interior-door-move').disabled=!allowed;
  if($('interior-door-south'))$('interior-door-south').disabled=!allowed||currentInteriorArea()?.boundary?.kind==='polygon';
  $('interior-door-asset').disabled=!allowed;
  $('interior-door-asset').value=portal?.visual.assetId??'default';
  $('interior-door-scale').disabled=!allowed;
  $('interior-door-move').setAttribute('aria-pressed',String(interiorDoorMoving));
  $('interior-door-move').classList.toggle('active',interiorDoorMoving);
  const size=Math.round(100*(portal?.visual.scale??.58));
  $('interior-door-scale').value=String(size);
  $('interior-door-scale-value').textContent=size+' %';
  $('interior-door-move').textContent=interiorDoorMoving?
    '✓ Terminer le déplacement':'Déplacer la porte';
}
function setInteriorDoorMoving(on){
  if(on&&interiorConnectorMode)setInteriorConnectorMode(false);
  if(on&&(!(activeInteriorId||sculptWorldCurrentInterior())||
    (sculptWorldCurrentInterior()&&
      worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId)?.rootAreaId!==sculptWorldAreaId)||
    (currentSculptInterior()&&currentSculptInterior().floorIndex!==0)))return;
  if(on){
    if(interiorWallMode)setInteriorWallMode(null);
    if(navigationTesting)setNavigationTesting(false);
    if(objectEditing)setObjectEditing(false);
    if(surfaceEditing)setSurfaceEditing(false);
  }
  if(on&&$('interior-controls-details'))$('interior-controls-details').open=false;
  interiorDoorMoving=!!on;interiorDoorGesture=null;interiorDoorPreview=null;
  document.body.classList.toggle('interior-door-authoring',interiorDoorMoving);
  updateInteriorDoorControls();scheduleDraw();
}
function commitInteriorDoor(point,{scale=null,assetId=null}={}){
  if($('room-door-warning'))$('room-door-warning').textContent='';
  if(Number.isFinite(point.x)){
    try{
      const offset=point.doorArtOffsetY??0,artY=point.y+offset;
      if(offset>0){
        let safe=null,lastError;
        // The visual may cross the edge; find the nearest free interior threshold.
        for(let delta=0;delta<=72;delta+=4){
          try{safe=accessibleDoor({x:point.x,y:point.y-delta});break;}
          catch(error){lastError=error;}
        }
        if(!safe)throw lastError??Error('aucun seuil accessible');
        point={...safe,doorArtOffsetY:Math.min(INTERIOR_DOOR_MAX_ART_OFFSET,artY-safe.y)};
      }else point={...accessibleDoor(point),doorArtOffsetY:0};
    }
    catch(error){
      const warning='Sortie inaccessible · '+error.message+'. Porte inchangée.';
      if($('room-door-warning'))$('room-door-warning').textContent=warning;
      status(warning);scheduleDraw();return;
    }
  }
  if(sculptWorldCurrentInterior()){
    try{
      sculptWorldDraft=changeWorldInteriorDoor(sculptWorldDraft,sculptWorldAreaId,{
        ...point,exitId:selectedRoomExit()?.id,...(scale!==null?{scale}:{}),
        ...(assetId!==null?{assetId}:{})});
      updateInteriorDoorControls();refreshSculptWorldPanel();scheduleDraw();
      status('Porte intérieure modifiée : sortie officielle conservée dans le monde.');
    }catch(error){status('Porte inchangée : '+error.message);}
    return;
  }
  const entry=currentSculptInterior();if(!entry||entry.floorIndex!==0)return;
  const updated=updateSculptInteriorDoor(entry,{...point,
    ...(scale!==null?{scale}:{}),...(assetId!==null?{assetId}:{})});
  sculptInteriors=Object.freeze(sculptInteriors.map(e=>
    e.area.id===entry.area.id?updated:e));
  updateInteriorDoorControls();scheduleDraw();
  status('Porte déplacée/redimensionnée : le Portal et le point d’arrivée sont raccordés.');
}
$('interior-door-asset').addEventListener('change',()=>{
  commitInteriorDoor({},{assetId:$('interior-door-asset').value});
});
$('interior-door-move').addEventListener('click',()=>{
  setInteriorDoorMoving(!interiorDoorMoving);
});
$('interior-door-south')?.addEventListener('click',()=>{
  const area=currentInteriorArea(),portal=currentSculptInterior()?.exitPortal??selectedRoomExit();
  if(!area||!portal||area.boundary?.kind==='polygon')return;
  commitInteriorDoor({...clampInteriorDoorPoint(area,{x:portal.trigger.x,y:area.height}),doorArtOffsetY:INTERIOR_DOOR_CLEARANCE+21});
});
$('interior-door-scale').addEventListener('input',()=>{
  if(!currentInteriorArea())return;
  commitInteriorDoor({}, {scale:Number($('interior-door-scale').value)/100});
});

// Each connector is a canonical Portal/Spawn pair, with editor-only selection.
function interiorConnectorPortals(){
  if(sculptWorldCurrentInterior())
    return worldInteriorFloorPortals(sculptWorldDraft,sculptWorldAreaId);
  return sculptInteriors.flatMap(e=>[e.entryPortal,e.exitPortal])
    .filter(p=>p.sourceAreaId===activeInteriorId&&p.visual.marker==='portal');
}
function updateInteriorConnectorControls(){
  const select=$('interior-connector-link'),previous=select.value;
  const portals=interiorConnectorPortals();
  select.replaceChildren(...(portals.length?portals.map(p=>
    new Option(p.visual.label??p.id,p.id)):
    [new Option('Ajoute d’abord un étage','')]));
  select.value=portals.some(p=>p.id===previous)?previous:(portals[0]?.id??'');
  const chosen=portals.find(p=>p.id===select.value);
  $('interior-connector-place').disabled=!chosen;
  $('interior-connector-asset').disabled=!chosen;
  $('interior-connector-asset').value=chosen?.visual.assetId??'stairs.wood';
  $('interior-connector-rotation').disabled=!chosen;
  $('interior-connector-turn-left').disabled=!chosen;
  $('interior-connector-turn-right').disabled=!chosen;
  $('interior-connector-rotation').value=String(chosen?.visual.rotationDeg??0);
  $('interior-connector-rotation-value').textContent=
    String(chosen?.visual.rotationDeg??0)+'°';
  $('interior-connector-place').setAttribute('aria-pressed',String(interiorConnectorMode));
  $('interior-connector-place').textContent=interiorConnectorMode?
    '✓ Terminer le placement':'📍 Positionner le passage sur la carte';
  $('interior-connector-hint').textContent=chosen?
    'Choisis escalier ou échelle, puis place le passage au doigt.':
    'Ajoute d’abord un étage pour placer un passage.';
}
function setInteriorConnectorMode(on){
  if(on&&(!currentInteriorArea()||!interiorConnectorPortals().length))return;
  if(on){
    if(interiorWallMode)setInteriorWallMode(null);
    if(interiorDoorMoving)setInteriorDoorMoving(false);
    if(navigationTesting)setNavigationTesting(false);
    if(objectEditing)setObjectEditing(false);
    if(surfaceEditing)setSurfaceEditing(false);
  }
  if(on&&$('interior-controls-details'))$('interior-controls-details').open=false;
  interiorConnectorMode=!!on;interiorConnectorGesture=null;interiorConnectorPreview=null;
  document.body.classList.toggle('interior-connector-authoring',interiorConnectorMode);
  updateInteriorConnectorControls();scheduleDraw();
}
$('interior-connector-place').addEventListener('click',()=>{
  setInteriorConnectorMode(!interiorConnectorMode);
});
$('interior-connector-link').addEventListener('change',()=>{
  updateInteriorConnectorControls();scheduleDraw();
});
$('interior-connector-asset').addEventListener('change',()=>{
  const portal=interiorConnectorPortals().find(p=>p.id===$('interior-connector-link').value);
  if(!portal)return;
  try{
    if(sculptWorldCurrentInterior())sculptWorldDraft=
      changeWorldInteriorConnector(sculptWorldDraft,portal.id,{
        x:portal.trigger.x,y:portal.trigger.y,assetId:$('interior-connector-asset').value,
        rotationDeg:portal.visual.rotationDeg??0});
    else sculptInteriors=updateSculptFloorConnector(sculptInteriors,{
      sourceAreaId:activeInteriorId,portalId:portal.id,
      x:portal.trigger.x,y:portal.trigger.y,assetId:$('interior-connector-asset').value});
    updateInteriorConnectorControls();scheduleDraw();
    status('Escalier ou échelle changé, le Portal reste lié au bon étage.');
  }catch(error){status(error.message);}
});
function setInteriorConnectorRotation(degrees){
  const portal=interiorConnectorPortals().find(p=>p.id===$('interior-connector-link').value);
  if(!portal)return;
  try{
    if(sculptWorldCurrentInterior())sculptWorldDraft=
      changeWorldInteriorConnector(sculptWorldDraft,portal.id,{
        x:portal.trigger.x,y:portal.trigger.y,
        assetId:portal.visual.assetId??'stairs.wood',rotationDeg:degrees});
    else sculptInteriors=updateSculptFloorConnector(sculptInteriors,{
      sourceAreaId:activeInteriorId,portalId:portal.id,
      x:portal.trigger.x,y:portal.trigger.y,
      assetId:portal.visual.assetId??'stairs.wood',rotationDeg:degrees
    });
    updateInteriorConnectorControls();scheduleDraw();
  }catch(error){status(error.message);}
}
$('interior-connector-rotation').addEventListener('input',()=>{
  setInteriorConnectorRotation(Number($('interior-connector-rotation').value));
});
$('interior-connector-turn-left').addEventListener('click',()=>{
  setInteriorConnectorRotation((Number($('interior-connector-rotation').value)+315)%360);
});
$('interior-connector-turn-right').addEventListener('click',()=>{
  setInteriorConnectorRotation((Number($('interior-connector-rotation').value)+45)%360);
});
$('interior-wall-material').addEventListener('change',()=>{
  if(sculptWorldCurrentInterior()){
    try{commitWorldInteriorAreaPatch({wallMaterialId:$('interior-wall-material').value});
      status('Texture des murs enregistrée dans la carte intérieure du monde.');}
    catch(error){status(error.message);}
    return;
  }
  const entry=currentSculptInterior();if(!entry)return;
  const area=normalizeWorldArea({...entry.area,wallMaterialId:$('interior-wall-material').value});
  sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===entry.area.id?
    updateSculptInterior(e,{area}):e));
  scheduleDraw();status('Texture des murs enregistrée pour cet étage.');
});
// Wall authoring reads/writes ONLY the canonical WorldArea.walls.
// There is no editor-owned persisted copy and no visual collision shortcut.
function currentSculptInterior(){
  return sculptInteriors.find(e=>e.area.id===activeInteriorId)??null;
}
function currentInteriorArea(){
  return currentSculptInterior()?.area??(sculptWorldCurrentInterior()?sculptWorldArea():null);
}
function commitWorldInteriorAreaPatch(patch){
  const area=sculptWorldArea();
  if(!sculptWorldCurrentInterior()||!sculptWorldAreaMounted||!area)
    throw Error('Intérieur du monde non chargé : modification refusée');
  const updated=normalizeWorldArea({...area,...patch});
  const next=createWorldBuilderDraft({...sculptWorldDraft,
    areas:sculptWorldDraft.areas.map(a=>a.id===area.id?updated:a)});
  const checked=validateWorldBuilderDraft(next);
  if(!checked.valid)throw Error('Intérieur invalide : '+checked.errors.join(', '));
  sculptWorldDraft=createWorldBuilderDraft(checked.document);
  scheduleDraw();
  return updated;
}
function updateInteriorWallControls(){
  const area=currentInteriorArea(),count=area?.walls.length??0;
  $('interior-wall-toggle').disabled=!area;
  $('interior-wall-remove').disabled=!area||count===0;
  $('interior-wall-cancel').disabled=!interiorWallStart;
  $('interior-wall-undo').disabled=!area||!interiorWallHistory.length;
  $('interior-wall-redo').disabled=!area||!interiorWallRedo.length;
  for(const [id,mode] of [['interior-wall-toggle','place'],['interior-wall-remove','remove']]){
    $(id).setAttribute('aria-pressed',String(interiorWallMode===mode));
    $(id).classList.toggle('active',interiorWallMode===mode);
  }
  $('interior-wall-info').textContent=interiorWallStart?
    'Départ choisi : glisse vers la fin ou touche le point suivant.':
    count+' mur(s) · '+(interiorWallMode==='place'?
      'glisse pour tracer · 2 appuis possibles · '+($('interior-wall-diagonal').checked?
        'diagonales libres':'angles droits avec grille'):
      interiorWallMode==='remove'?'touche un mur pour le supprimer':
      'choisis Placer des murs');
}
function setInteriorWallMode(mode){
  if(mode&&interiorConnectorMode)setInteriorConnectorMode(false);
  if(mode&&!currentInteriorArea())return;
  if(mode){
    if(interiorDoorMoving)setInteriorDoorMoving(false);
    if(navigationTesting)setNavigationTesting(false);
    if(objectEditing)setObjectEditing(false);
    if(surfaceEditing)setSurfaceEditing(false);
  }
  if(mode&&$('interior-controls-details'))$('interior-controls-details').open=false;
  interiorWallMode=mode;interiorWallStart=null;interiorWallPreview=null;
  interiorWallGesture=null;
  document.body.classList.toggle('interior-wall-authoring',!!mode);
  updateInteriorWallControls();scheduleDraw();
}
function commitInteriorWalls(walls,{history=true}={}){
  const area=currentInteriorArea();
  if(!area||walls===area.walls||
    JSON.stringify(walls)===JSON.stringify(area.walls))return false;
  if(history){
    interiorWallHistory.push(area.walls);
    if(interiorWallHistory.length>40)interiorWallHistory.shift();
    interiorWallRedo=[];
  }
  if(sculptWorldCurrentInterior())commitWorldInteriorAreaPatch({walls});
  else{
    const entry=currentSculptInterior();
    const updated=normalizeWorldArea({...entry.area,walls});
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===entry.area.id?
      updateSculptInterior(e,{area:updated}):e));
  }
  updateInteriorWallControls();scheduleDraw();
  status('Murs sauvegardés avec cet intérieur · '+walls.length+' segment(s)');
  return true;
}
$('interior-wall-diagonal').addEventListener('change',()=>{
  updateInteriorWallControls();scheduleDraw();
});
$('interior-wall-toggle').addEventListener('click',()=>{
  setInteriorWallMode(interiorWallMode==='place'?null:'place');
});
$('interior-wall-remove').addEventListener('click',()=>{
  setInteriorWallMode(interiorWallMode==='remove'?null:'remove');
});
$('interior-wall-cancel').addEventListener('click',()=>{
  interiorWallStart=null;interiorWallPreview=null;interiorWallGesture=null;
  updateInteriorWallControls();scheduleDraw();
});
$('interior-wall-undo').addEventListener('click',()=>{
  const area=currentInteriorArea();if(!area||!interiorWallHistory.length)return;
  const before=interiorWallHistory.pop();interiorWallRedo.push(area.walls);
  commitInteriorWalls(before,{history:false});
});
$('interior-wall-redo').addEventListener('click',()=>{
  const area=currentInteriorArea();if(!area||!interiorWallRedo.length)return;
  const next=interiorWallRedo.pop();interiorWallHistory.push(area.walls);
  commitInteriorWalls(next,{history:false});
});

// V79 isolated, reversible area authoring. No reload, no alternative camera or
// gameplay collision engine; portal links use WorldArea/Portal v1 throughout.
function captureSculptArea(){
  return {terrain,objects:placedObjects,actors:placedActors,surface,organicRelief:sculptOrganicRelief,
    ...(!sculptWorldDraft&&sculptStandaloneShadowProfiles.length
      ?{objectShadowProfiles:sculptStandaloneShadowProfiles}:{}),
    ...(!sculptWorldDraft&&sculptStandaloneLighting?{lighting:sculptStandaloneLighting}:{}),
    ...(decorativeFringe?{decorativeFringe}:{})};
}
function mountSculptArea(snapshot,{preserveSharedLighting=false}={}){
  // One read-only presentation label; WorldArea/WorldSurface remains sole
  // source of the loaded map and gameplay settings.
  if($('sculpt-map-preset-loaded'))
   $('sculpt-map-preset-loaded').textContent=
     'Carte affichée : zone active (relief, textures, objets). Les réglages de rencontres, passages et héros restent ceux du monde/de la partie.';
  closeNpcDialogue();
  if($('npc-talk'))$('npc-talk').hidden=true;
  terrain=snapshot.terrain;placedObjects=snapshot.objects;placedActors=snapshot.actors;
  surface=snapshot.surface;surfaceGesture=null;surfaceDrawing=false;roadEditControls?.clear();
  if(!sculptWorldDraft&&(!activeInteriorId||snapshot.objectShadowProfiles!==undefined))
    sculptStandaloneShadowProfiles=normalizeWorldObjectShadowProfilesV1(
      snapshot.objectShadowProfiles);
  if(!sculptWorldDraft){shadowProfileHistory=[];shadowProfileRedo=[];
    if(!preserveSharedLighting&&(!activeInteriorId||snapshot.lighting!==undefined))
      sculptStandaloneLighting=normalizeWorldLightingV1(snapshot.lighting);
  }
  sculptLightingPreview=undefined;syncSculptLightingControls();
  sculptOrganicRelief=normalizeWorldOrganicReliefV1(snapshot.organicRelief??snapshot.area?.organicRelief);syncOrganicReliefControls();
  decorativeFringe=snapshot.decorativeFringe??null;
  fringeEditing=false;fringeGesture=null;fringeHistory=[];fringeRedo=[];
  fringeRasterCache.clear();
  if($('scenery-fringe-toggle'))$('scenery-fringe-toggle').checked=false;
  history=[];redoHistory=[];objectHistory=[];objectRedo=[];
  actorHistory=[];actorRedo=[];surfaceHistory=[];surfaceRedo=[];
  objectSelectedId=null;actorSelectedId=null;actorDrag=null;interiorArtGesture=null;interiorArtSelection=null;
  canvas.classList.remove('object-dragging');
  rampStart=null;rampEnd=null;rampGesture=null;hoverCell=null;precisionCell=null;
  navTerrainCache=null;navBridgePlacements=null;navStairProjection=null;
  exampleRoadEnabled=false;$('show-road').checked=false;$('show-road').disabled=true;
  if(ribbonTextures.road)ribbonTextures.road.visible=false;
  updateHistoryButtons();updateObjectCount();updateActorCount();
  updateSurfaceCount();loadSurfacePaintAssets();syncObjectSelectedControls();
  if(!activeInteriorId&&!sculptWorldCurrentInterior()&&
      [...$('material').options].some(option=>option.value===surface.baseMaterialId))
    $('material').value=surface.baseMaterialId;
  if(activeInteriorId||sculptWorldCurrentInterior()){
    const base=interiorFloorMaterials.includes(surface.baseMaterialId)?
      surface.baseMaterialId:'floor.wood.house';
    $('interior-floor-base').value=base;
    if(worldInteriorFloorBase)worldInteriorFloorBase.value=base;
    $('surface-material').value=base;
  }else $('surface-material').value='road.dirt';
  setTheme();
}
let interiorArenaOptions=null,interiorArenaOwner=null;
const interiorArenaControls=mountAreaCombatArenaControlsV1({mode:$('interior-combat-arena-mode'),fixed:$('interior-combat-arena'),status:$('interior-combat-arena-status'),read:()=>currentLocalEncounterSettings(),options:()=>interiorArenaOptions,commit:selection=>{
 if(navigationTesting||sculptPlayRequested||!currentInteriorArea())return;
 const encounters=editAreaCombatArenaSelectionV1(currentLocalEncounterSettings(),selection);
 if(activeInteriorId){const entry=currentSculptInterior();const area=normalizeWorldArea({...entry.area,encounters});sculptInteriors=Object.freeze(sculptInteriors.map(e=>e===entry?updateSculptInterior(e,{area}):e));}
 else sculptExteriorEncounters=encounters;
 sculptEncounterAreaCache=null;scheduleDraw();status('Décor de cet intérieur enregistré dans les réglages de la carte.');
}});
$('interior-combat-arena-panel')?.addEventListener('toggle',async()=>{
 if(!$('interior-combat-arena-panel').open||interiorArenaOptions)return;
 try{interiorArenaOptions=await loadCombatArenaOptionsV1();interiorArenaControls?.refresh();}
 catch(error){$('interior-combat-arena-status').textContent='Catalogue Combat indisponible : '+error.message;}
});
function updateSculptAreaControls(){
 const arenaOwner=activeInteriorId??sculptWorldAreaId;
 if(arenaOwner!==interiorArenaOwner){interiorArenaOwner=arenaOwner;interiorArenaControls?.reset();}else interiorArenaControls?.refresh();
  const entry=sculptInteriors.find(e=>e.area.id===activeInteriorId);
  const worldInterior=!entry&&sculptWorldCurrentInterior();
  const inInterior=!!entry||worldInterior;
  refreshPersonalTextureOptions();
  if(inInterior)syncRoomSettings();
  $('interior-area-bar').hidden=!inInterior;
  if(interiorToolsToggle)interiorToolsToggle.hidden=!inInterior;
  if(!inInterior)setInteriorInspectorOpen(false);
  $('interior-area-return').textContent=worldInterior&&
    !worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId)
      ?'🌍 Retour au Monde':'← Retour extérieur';
  document.body.classList.toggle('sculpt-interior-area',inInterior);
  const worldFloors=worldInterior?worldInteriorFloors(sculptWorldDraft,sculptWorldAreaId):[];
  const worldFloor=worldFloors.find(f=>f.areaId===sculptWorldAreaId);
  $('interior-area-label').textContent=entry?
    '🏠 '+(entry.floorIndex===0?'Rez-de-chaussée':'Étage '+entry.floorIndex)+
      ' · '+entry.buildingId:worldInterior?
    '🏠 '+(worldFloor?.label??'Intérieur')+' · '+(sculptWorldArea()?.label??'Maison'):
    '🏞 Extérieur';
  if(entry){
    const floors=sculptInteriors.filter(e=>e.buildingId===entry.buildingId)
      .sort((a,b)=>a.floorIndex-b.floorIndex);
    const selector=$('interior-level-select');
    selector.replaceChildren(...floors.map(e=>new Option(e.floorIndex===0?
      'Rez-de-chaussée':'Étage '+e.floorIndex,String(e.floorIndex))));
    selector.value=String(entry.floorIndex);
    $('interior-level-add').disabled=floors.length>=SCULPT_INTERIOR_FLOOR_LIMIT||
      sculptInteriors.length>=SCULPT_INTERIOR_LIMIT||
      entry.floorIndex!==floors[floors.length-1].floorIndex;
    // Resizing a lower floor would detach staircase Portals placed on it.
    // Keep all linked portals correct; define its size before creating above.
    $('interior-layout-apply').disabled=false;
  }
  if(entry){
    $('interior-width').value=String(entry.terrain.width);
    $('interior-height').value=String(entry.terrain.height);
    const kind=sculptInteriorShapeId(entry.area);
    $('interior-shape').value=kind==='custom'?'rectangle':kind;
    $('interior-layout-apply').disabled=kind==='custom';
  }
  if(worldInterior){
    // Expose the EXISTING native inspector for a linked WorldArea.
    const selector=$('interior-level-select'),old=selector.value;
    selector.replaceChildren(...worldFloors.map(f=>new Option(f.label,f.areaId)));
    selector.value=worldFloors.some(f=>f.areaId===sculptWorldAreaId)?
      sculptWorldAreaId:(worldFloors[0]?.areaId??'');
    const level=worldFloor?.level??0;
    $('interior-level-add').disabled=worldFloors.length>=SCULPT_INTERIOR_FLOOR_LIMIT||
      level!==worldFloors.length-1||!worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId);
    $('interior-width').value=String(terrain.width);
    $('interior-height').value=String(terrain.height);
    $('interior-width').disabled=false;
    $('interior-height').disabled=false;
    $('interior-layout-apply').textContent='Appliquer forme ou agrandissement';
    const shape=sculptInteriorShapeId(sculptWorldArea());
    $('interior-layout-apply').disabled=shape==='custom';
    $('interior-shape').value=shape==='custom'?'rectangle':shape;
    $('interior-shape').disabled=shape==='custom';
    $('interior-shape-hint').textContent=shape==='custom'?
      'Forme personnalisée déjà enregistrée. Modifie-la depuis World Builder sans l’écraser.':
      'Agrandissement sans déplacer ni supprimer le contenu (rectangle uniquement). Modifie la forme séparément. Maximum 80 × 64 cases.';
    $('interior-wall-material').value=sculptWorldArea()?.wallMaterialId??'plaster';
    // Historical templates are tied to standalone interiors, never copied
    // into the playable world save behind a user's back.
    $('interior-template-save').disabled=true;
    $('interior-template-apply').disabled=true;
    $('interior-template-save').title='Les modèles de pièce sont réservés au Labo isolé';
  }else{
    $('interior-width').disabled=false;
    $('interior-height').disabled=false;
    $('interior-shape').disabled=false;
    $('interior-layout-apply').textContent='Appliquer forme et taille';
    $('interior-shape-hint').textContent=
      "Choisir une forme l'applique directement. Pour la taille, utilise Appliquer.";
    $('interior-template-save').disabled=false;
  }
  $('new-map-toggle').disabled=!!entry;
  const worldInteriorFloorRow=$('world-interior-floor-base-row');
  if(worldInteriorFloorRow)worldInteriorFloorRow.hidden=!worldInterior;
  if(worldInterior&&worldInteriorFloorBase)worldInteriorFloorBase.value=
    interiorFloorMaterials.includes(surface.baseMaterialId)
      ?surface.baseMaterialId:'floor.wood.house';
  for(const option of $('surface-material').options)
    option.disabled=(entry||worldInterior)
      ?!option.value.startsWith('floor.')
      :option.value.startsWith('floor.');
  $('interior-template-apply').disabled=!entry||!$('interior-template-select').value;
  $('object-open-interior').hidden=!!entry||!objectSelectedId||
    activeSculptObjectCatalog().get(placedObjects.find(o=>o.id===objectSelectedId)
      ?.objectDefinitionId)?.kind!=='building';
  updateSculptDoorAction();
  updateInteriorWallControls();updateInteriorDoorControls();updateInteriorConnectorControls();
  if(entry)$('interior-wall-material').value=entry.area.wallMaterialId??'plaster';
  updateInteriorConnectorControls();
  $('interior-door-move').closest('.interior-door-tools').hidden=worldInterior&&
    worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId)?.rootAreaId!==sculptWorldAreaId;
}
function changeSculptArea(nextAreaId,{spawn=null}={}){
  if(activeInteriorId===nextAreaId||(!activeInteriorId&&
     nextAreaId===SCULPT_EXTERIOR_AREA_ID))return;
  const wasTesting=navigationTesting;
  if(wasTesting)setNavigationTesting(false);
  if(objectEditing)setObjectEditing(false);
  if(surfaceEditing)setSurfaceEditing(false);
  setInteriorWallMode(null);setInteriorDoorMoving(false);setInteriorConnectorMode(false);
  interiorWallHistory=[];interiorWallRedo=[];
  if(activeInteriorId){
    const snapshot=captureSculptArea();
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===activeInteriorId?
      updateSculptInterior(e,{...snapshot,area:normalizeWorldArea({...e.area,organicRelief:snapshot.organicRelief})}):e));
  }else{
    outsideAreaSnapshot=captureSculptArea();
  }
  if(nextAreaId===SCULPT_EXTERIOR_AREA_ID){
    if(!outsideAreaSnapshot)throw Error('Extérieur non chargé');
    activeInteriorId=null;mountSculptArea(outsideAreaSnapshot,{preserveSharedLighting:true});
    outsideAreaSnapshot=null;
  }else{
    const entry=sculptInteriors.find(e=>e.area.id===nextAreaId);
    if(!entry)throw Error('Intérieur introuvable');
    activeInteriorId=entry.area.id;
    mountSculptArea(entry,{preserveSharedLighting:true});
  }
  updateSculptAreaControls();refreshSculptEncounterEditor();fit();
  if(wasTesting){
    if(sculptCreatorCameraAngle===null)
      $('navigation-camera-angle').value=activeInteriorId?
        $('interior-camera-angle').value:$('navigation-camera-angle').value;
    else $('navigation-camera-angle').value=String(sculptCreatorCameraAngle);
    $('navigation-camera-angle').dispatchEvent(new Event('input'));
    setNavigationTesting(true);
    if(spawn&&navActor){navActor.x=spawn.x;navActor.y=spawn.y;
      sculptEncounterController?.resetAnchor();sculptEncounterStep();
      navVisualLevel=navHeight();centerNavigationCamera();updateNavigationInfo(true);}
  }
  status(activeInteriorId?'Intérieur lié à cette maison : porte, sol, murs et modèles indépendants.':
    'Extérieur restauré · maison et relief conservés.');
}
async function openSelectedSculptInterior(){
  if(activeInteriorId)return;
  const selected=placedObjects.find(o=>o.id===objectSelectedId);
  const resolved=resolveWorldObjectPlacements(selected?[selected]:[],
    activeSculptObjectCatalog())[0];
  if(resolved?.kind!=='building'){status('Sélectionne une maison avant de modifier son intérieur.');return;}
  if(sculptWorldDraft){
    if(sculptPlayRequested||navigationTesting){status('Passe en édition 2,5D pour lier une maison.');return;}
    try{
      await sculptWorldPersistence.transition(async save=>{
      // Capture the *current* object placement before resolving its one real
      // door. An unsaved preview must never create an orphan Builder link.
      commitCurrentSculptWorldArea();
      const link=linkSculptWorldBuildingInteriorV1(sculptWorldDraft,{
        sourceAreaId:sculptWorldAreaId,buildingId:resolved.id,
        targetAreaId:$('object-world-interior-target')?.value||null,
        width:$('object-world-interior-width')?Number($('object-world-interior-width').value):undefined,
        height:$('object-world-interior-height')?Number($('object-world-interior-height').value):undefined
      });
      // Validate the destination BEFORE replacing the current displayed Area.
      const target=link.document.areas.find(a=>a.id===link.targetAreaId);
      const scene=sculptWorldAreaScene(target,sculptGraphicContext());
      await save(link.document);
      sculptWorldDraft=link.document;
      mountWorldSculptArea(link.targetAreaId,scene);
      $('world-area-portal-panel').open=false;
      status((link.created?'Intérieur créé et lié':'Intérieur lié retrouvé')+
        ' : porte extérieure, arrivée et sortie déjà enregistrées dans World Builder.');
      });
    }catch(error){status('Maison non liée : '+error.message);}
    return;
  }
  let entry=sculptInteriors.find(e=>e.buildingId===resolved.id&&e.floorIndex===0);
  const wanted=sculptInteriorTemplates.find(t=>t.id===$('object-interior-template').value);
  if(!entry){
    if(sculptInteriors.length>=SCULPT_INTERIOR_LIMIT){
      status('Limite de '+SCULPT_INTERIOR_LIMIT+' intérieurs pour cette scène pilote.');return;
    }
    entry=createSculptInteriorArea(resolved,placedObjects);
    if(!entry){status('Bâtiment sans porte canonique : intérieur non créé.');return;}
    if(wanted)entry=applySculptInteriorTemplate(entry,wanted);
    sculptInteriors=Object.freeze([...sculptInteriors,entry]);
  }else if(wanted){
    // Deliberate model selection in house palette updates ONLY this house's
    // WorldArea content; entryPortal still points to its own area + doorAnchor.
    entry=applySculptInteriorTemplate(entry,wanted);
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===entry.area.id?entry:e));
  }
  changeSculptArea(entry.area.id);
}
function updateSculptDoorAction(){
  const button=$('navigation-area-door');
  if(!navigationTesting||!navActor||!sculptInteriors.length){
    button.hidden=true;return;
  }
  const entries=sculptInteriors;
  const external=outsideAreaSnapshot?.objects??placedObjects;
  const current=activeInteriorId??SCULPT_EXTERIOR_AREA_ID;
  const target=sculptInteriorTransition(external,entries,current,navActor);
  button.hidden=!target;
  const portal=sculptInteriorAvailablePortal(external,entries,current,navActor);
  button.textContent=portal?.visual.label?
    (portal.visual.marker==='portal'?'🪜 ':'🚪 ')+portal.visual.label:
    activeInteriorId?'🚪 Sortir':'🚪 Entrer';
  button.setAttribute('aria-label',button.textContent);
}
function refreshSculptTemplateSelector(){
  const select=$('interior-template-select'),current=select.value;
  const houseSelect=$('object-interior-template'),houseCurrent=houseSelect.value;
  houseSelect.replaceChildren(new Option('Pièce libre (ou intérieur déjà lié)',''),
    ...sculptInteriorTemplates.map(item=>new Option(item.name+' · '+item.terrain.width+'×'+item.terrain.height,item.id)));
  houseSelect.value=sculptInteriorTemplates.some(item=>item.id===houseCurrent)?houseCurrent:'';
  select.replaceChildren(new Option('Édition libre (aucun modèle)',''),
    ...sculptInteriorTemplates.map(item=>new Option(item.name,item.id)));
  select.value=sculptInteriorTemplates.some(item=>item.id===current)?current:'';
  $('interior-template-apply').disabled=!activeInteriorId||!select.value;
}
function persistSculptTemplates(){
  try{worldStorage.setItem(SCULPT_INTERIOR_TEMPLATE_STORAGE,
    JSON.stringify(sculptInteriorTemplates));return true;}
  catch{return false;}
}
function loadSculptTemplates(){
  try{sculptInteriorTemplates=normalizeSculptInteriorTemplates(
    JSON.parse(worldStorage.getItem(SCULPT_INTERIOR_TEMPLATE_STORAGE)||'[]'));}
  catch{sculptInteriorTemplates=Object.freeze([]);}
  refreshSculptTemplateSelector();
}
$('interior-level-select').addEventListener('change',async()=>{
  if(sculptWorldCurrentInterior()){
    try{
      await sculptWorldPersistence.transition(async save=>{
      const destination=$('interior-level-select').value;
      if(!worldInteriorFloors(sculptWorldDraft,sculptWorldAreaId)
         .some(f=>f.areaId===destination))throw Error('Étage inexistant');
      commitCurrentSculptWorldArea();
      await save(sculptWorldDraft);
      mountWorldSculptArea(destination);
      status('Étage '+(worldInteriorFloors(sculptWorldDraft,destination)
        .find(f=>f.areaId===destination)?.label??'lié')+' ouvert et sauvegardé.');
      });
    }catch(error){status('Impossible de changer d’étage : '+error.message);
      updateSculptAreaControls();}
    return;
  }
  const entry=currentSculptInterior();if(!entry)return;
  const floorIndex=Number($('interior-level-select').value);
  const target=sculptInteriors.find(e=>e.buildingId===entry.buildingId&&
    e.floorIndex===floorIndex);
  if(target)changeSculptArea(target.area.id);
});
$('interior-level-add').addEventListener('click',async()=>{
  if(sculptWorldCurrentInterior()){
    try{
      await sculptWorldPersistence.transition(async save=>{
      commitCurrentSculptWorldArea();
      const newFloor=addWorldInteriorFloor(sculptWorldDraft,sculptWorldAreaId);
      await save(newFloor.document);
      sculptWorldDraft=newFloor.document;
      mountWorldSculptArea(newFloor.areaId);
      status('Étage créé et relié par vrais passages aller-retour. Place un escalier/une échelle dans le panneau.');
      });
    }catch(error){status('Étage non créé : '+error.message);}
    return;
  }
  const entry=currentSculptInterior();if(!entry)return;
  if(sculptInteriors.length>=SCULPT_INTERIOR_LIMIT){
    status('Nombre de cartes intérieures maximal atteint.');return;
  }
  try{
    const fresh=updateSculptInterior(entry,captureSculptArea());
    const linked=createSculptUpperFloor(fresh);
    sculptInteriors=Object.freeze([
      ...sculptInteriors.map(e=>e.area.id===fresh.area.id?linked.below:e),
      linked.upper
    ]);
    changeSculptArea(linked.upper.area.id);
    status('Étage '+linked.upper.floorIndex+' créé avec montée/descente Portal.'+
      ' Modifie ses murs, son sol et sa taille indépendamment.');
  }catch(error){status(error.message);}
});
$('interior-shape').addEventListener('change',()=>{
  if(currentSculptInterior()||sculptWorldCurrentInterior())
    $('interior-layout-apply').click();
});
$('interior-layout-apply').addEventListener('click',async ()=>{
  if(sculptWorldCurrentInterior()){
    try{
      const width=Number($('interior-width').value),height=Number($('interior-height').value);
      if(width!==terrain.width||height!==terrain.height){
        if($('interior-shape').value!==sculptInteriorShapeId(sculptWorldArea()))
          throw Error('Applique la forme et les dimensions séparément.');
        if(sculptPlayRequested||navigationTesting)throw Error('Passe en édition pour agrandir.');
        await sculptWorldPersistence.transition(async save=>{
          commitCurrentSculptWorldArea();
          const next=growSculptWorldInteriorV1(sculptWorldDraft,sculptWorldAreaId,{width,height});
          const target=next.areas.find(a=>a.id===sculptWorldAreaId);
          const scene=sculptWorldAreaScene(target,sculptGraphicContext());
          await save(next);sculptWorldDraft=next;
          mountWorldSculptArea(target.id,scene);
          status('Intérieur agrandi : '+width+' × '+height+' cases. Contenu et passages conservés.');
        });
        return;
      }
      const area=sculptWorldArea(),shape=$('interior-shape').value;
      const boundary=sculptInteriorBoundary(shape);
      const candidate=normalizeWorldArea({...area,boundary});
      const inside=p=>pointInWorldAreaBoundary(candidate,p.x,p.y);
      if(area.walls.some(w=>!inside(w.a)||!inside(w.b))||
        area.objects.some(o=>!inside(o.transform))||
        area.actors.some(o=>!inside(o))||
        area.spawns.some(p=>!p.anchor&&!inside(p))||
        sculptWorldDraft.portals.some(p=>p.sourceAreaId===area.id&&
          p.trigger?.kind==='point'&&!inside(p.trigger)))
        throw Error('Forme incompatible : déplace les murs, objets, portes ou arrivées situés hors du nouveau sol.');
      commitWorldInteriorAreaPatch({boundary});
      updateSculptAreaControls();fit();
      status('Forme du sol de cet intérieur enregistrée dans la même WorldArea.');
    }catch(error){status('Forme conservée : '+error.message);
      updateSculptAreaControls();}
    return;
  }
  const entry=currentSculptInterior();if(!entry)return;
  if(sculptInteriors.some(e=>e.buildingId===entry.buildingId&&e.floorIndex>entry.floorIndex)&&
    (entry.terrain.width!==Number($('interior-width').value)||
     entry.terrain.height!==Number($('interior-height').value))){
    status('Redimensionnement impossible avec des étages au-dessus. La forme seule reste modifiable.');return;
  }
  try{
    const old={...entry,...captureSculptArea()};
    const next=resizeSculptInterior(old,{width:Number($('interior-width').value),
      height:Number($('interior-height').value),shape:$('interior-shape').value});
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===entry.area.id?next:e));
    mountSculptArea(next);updateSculptAreaControls();fit();
    status('Intérieur '+next.terrain.width+'×'+next.terrain.height+
      ' · forme '+$('interior-shape').value+' · limites WorldArea actives.');
  }catch(error){status(error.message);}
});
$('interior-template-select').addEventListener('change',refreshSculptTemplateSelector);
function setCurrentInteriorBaseMaterial(materialId){
  if(!activeInteriorId&&!sculptWorldCurrentInterior())return;
  if(!interiorFloorMaterials.includes(materialId))return;
  // Single WorldSurface; the existing saveSculptWorldArea owner persists it.
  surface={...surface,baseMaterialId:materialId};
  $('interior-floor-base').value=materialId;
  if(worldInteriorFloorBase)worldInteriorFloorBase.value=materialId;
  loadSurfacePaintAssets();updateSurfaceCount();setTheme();
  status('Sol intérieur choisi : '+materialId+' · conservé dans la WorldArea 2,5D.');
}
$('interior-floor-base').addEventListener('change',()=>
  setCurrentInteriorBaseMaterial($('interior-floor-base').value));
worldInteriorFloorBase?.addEventListener('change',()=>
  setCurrentInteriorBaseMaterial(worldInteriorFloorBase.value));
$('interior-template-save').addEventListener('click',()=>{
  const entry=sculptInteriors.find(e=>e.area.id===activeInteriorId);
  if(!entry)return;
  const name=$('interior-template-name').value.trim();
  if(!name){status('Nomme ton modèle avant de l’enregistrer.');return;}
  if(sculptInteriorTemplates.length>=SCULPT_INTERIOR_TEMPLATE_LIMIT){
    status('Bibliothèque pleine : maximum 32 modèles.');return;
  }
  const ids=new Set(sculptInteriorTemplates.map(t=>t.id));
  let serial=1;while(ids.has('interior-template-'+serial))serial++;
  try{
    const item=createSculptInteriorTemplate(updateSculptInterior(entry,
      captureSculptArea()),{id:'interior-template-'+serial,name});
    sculptInteriorTemplates=normalizeSculptInteriorTemplates([...sculptInteriorTemplates,item]);
    refreshSculptTemplateSelector();
    $('interior-template-select').value=item.id;
    refreshSculptTemplateSelector();
    status(persistSculptTemplates()?'Modèle enregistré sur cet appareil et prêt pour les autres maisons.':
      'Modèle conservé pour cette session : exporte la scène JSON pour le garder.');
  }catch(e){status(e.message);}
});
$('interior-template-apply').addEventListener('click',()=>{
  const entry=sculptInteriors.find(e=>e.area.id===activeInteriorId);
  const template=sculptInteriorTemplates.find(t=>t.id===$('interior-template-select').value);
  if(!entry||!template)return;
  if(navigationTesting)setNavigationTesting(false);
  try{
    const updated=applySculptInteriorTemplate(entry,template);
    sculptInteriors=Object.freeze(sculptInteriors.map(e=>e.area.id===entry.area.id?updated:e));
    mountSculptArea(updated);updateSculptAreaControls();fit();
    status('Modèle « '+template.name+' » appliqué à cette maison, modifiable librement.');
  }catch(e){status(e.message);}
});
$('object-world-interior-target')?.addEventListener('change',()=>{
  $('object-world-interior-size').hidden=!!$('object-world-interior-target').value;
});
$('object-open-interior').addEventListener('click',openSelectedSculptInterior);
$('interior-area-return').addEventListener('click',()=>{
  if(sculptWorldCurrentInterior()){
    if(worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId))
      $('world-area-return-house').click();
    else $('world-area-return').click();
  }
  else changeSculptArea(SCULPT_EXTERIOR_AREA_ID);
});
$('interior-camera-angle').addEventListener('input',()=>{
  $('interior-camera-value').textContent=$('interior-camera-angle').value+'°';
  if(activeInteriorId||sculptWorldCurrentInterior()){navTerrainCache=null;fit();}
});
$('navigation-area-door').addEventListener('click',()=>{
  if(!navActor||!navigationTesting)return;
  const outside=outsideAreaSnapshot?.objects??placedObjects;
  const current=activeInteriorId??SCULPT_EXTERIOR_AREA_ID;
  const transition=sculptInteriorTransition(outside,sculptInteriors,current,navActor);
  if(!transition){updateSculptDoorAction();return;}
  changeSculptArea(transition.currentAreaId,{spawn:transition});
});
$('scene-export').addEventListener('click',()=>{
  const active=captureSculptArea();
  const outdoors=outsideAreaSnapshot??active;
  const entries=activeInteriorId
    ?sculptInteriors.map(e=>e.area.id===activeInteriorId?
      updateSculptInterior(e,active):e):sculptInteriors;
  let scene;
  try{
    scene=JSON.parse(serializeSculptPreviewScene(outdoors.terrain,
      outdoors.objects,outdoors.surface,outdoors.actors,{
        encounterConfig:sculptEncounterConfig,
        exteriorEncounters:sculptExteriorEncounters
      },currentWorldShadowProfiles(),currentSculptAtmosphere(),{...sculptGraphicContext(),organicRelief:outdoors.organicRelief}));
  }catch(error){
    status('Export bloqué : '+error.message);
    return;
  }
  if(entries.length)scene.interiors=serializeSculptInteriors(entries);
  if(sculptInteriorTemplates.length)
    scene.interiorTemplates=normalizeSculptInteriorTemplates(sculptInteriorTemplates);
  $('json').value=JSON.stringify(scene);
  $('json').hidden=false;
  status('Scène 2,5D exportée : extérieur + '+entries.length+' intérieur(s) + reliefs.');
});
$('export').addEventListener('click',()=>{
 $('json').value=serializeSculptTerrain(terrain);$('json').hidden=false;
 status('JSON de hauteur généré : copiez-le pour conserver votre test');
});
$('import').addEventListener('click',()=>{
 try{const imported=importSculptPreviewScene($('json').value,sculptGraphicContext());
  const raw=JSON.parse($('json').value);
  const nextInteriors=importSculptInteriors(raw.interiors??[],imported.objects);
  const incomingTemplates=normalizeSculptInteriorTemplates(raw.interiorTemplates??[]);
  const importedIds=new Set(incomingTemplates.map(t=>t.id));
  const nextTemplates=normalizeSculptInteriorTemplates([
    ...sculptInteriorTemplates.filter(t=>!importedIds.has(t.id)),...incomingTemplates]);
  if(navigationTesting)setNavigationTesting(false);
  sculptInteriors=nextInteriors;outsideAreaSnapshot=null;activeInteriorId=null;
  sculptInteriorTemplates=nextTemplates;refreshSculptTemplateSelector();
  persistSculptTemplates();
  const old=terrain;terrain=imported.terrain;commitUndo(old);
  sculptOrganicRelief=normalizeWorldOrganicReliefV1(imported.organicRelief);syncOrganicReliefControls();
  exampleRoadEnabled=false;$('show-road').checked=false;$('show-road').disabled=true;
  if(ribbonTextures.road)ribbonTextures.road.visible=false;
  placedObjects=imported.objects;objectHistory=[];objectRedo=[];objectSelectedId=null;
  if(!sculptWorldDraft){
    sculptStandaloneShadowProfiles=normalizeWorldObjectShadowProfilesV1(imported.objectShadowProfiles);
    sculptStandaloneLighting=normalizeWorldLightingV1(imported.lighting);sculptLightingPreview=undefined;syncSculptLightingControls();
    shadowProfileHistory=[];shadowProfileRedo=[];
  }
  updateObjectCount();syncObjectSelectedControls();
  placedActors=imported.actors;actorSelectedId=null;actorHistory=[];actorRedo=[];
  updateActorCount();syncActorSelectedControls();
  surface=imported.surface;surfaceHistory=[];surfaceRedo=[];surfaceDrawing=false;surfaceGesture=null;roadEditControls?.clear();
  sculptEncounterConfig=imported.encounterConfig??sculptPreviewEncounterConfig;
  sculptExteriorEncounters=imported.exteriorEncounters;
  sculptEncounterAreaCache=null;
  loadSurfacePaintAssets();updateSurfaceCount();refreshSculptEncounterEditor();
  updateSculptAreaControls();
  fit();status(imported.isScene?
    'Scène complète importée : objets et relief'+
      (nextInteriors.length?' · '+nextInteriors.length+' intérieur(s) 2,5D':''):
    'Relief ancien importé (sans objets)');}
 catch(e){status(e.message);}
});
$('json-toggle').addEventListener('click',()=>{$('json').hidden=!$('json').hidden;});
// Both viewport resize and fullscreen callbacks reuse the single fit owner.
window.addEventListener('resize',fit);
function rampPreviewValidForProbe(){
  const from=rampStart??rampGesture?.origin;
  const to=rampEnd??(from&&hoverCell?rampPointFromCell(hoverCell):null);
  return from&&to?appendSculptTerrainRamp(terrain,{
    x:from.x,y:from.y,endX:to.x,endY:to.y,width:rampWidth()})!==terrain:null;
}
window.__sculptLabProbe=(screenPoint=null)=>Object.freeze({
  probedCell:screenPoint?screenToCell({clientX:screenPoint.x,clientY:screenPoint.y}):null,
  surfaceEditing,precisionDragging,faceCount:sculptFaces(terrain).length,
  organicReliefActive:lastRenderStats?.organicReliefActive===true,organicReliefPatchCount:lastRenderStats?.organicReliefPatchCount??0,organicReliefSegmentCount:lastRenderStats?.organicReliefSegmentCount??0,organicReliefDryCornerCount:lastRenderStats?.organicReliefDryCornerCount??0,organicReliefMode:lastRenderStats?.organicReliefMode??'',organicReliefFallbackReason:lastRenderStats?.organicReliefFallbackReason??'',organicReliefSeparatedWater:lastRenderStats?.organicReliefSeparatedWater===true,organicReliefWetContactCount:lastRenderStats?.organicReliefWetContactCount??0,organicReliefWetCornerCount:lastRenderStats?.organicReliefWetCornerCount??0,organicReliefNativeEdgeCount:lastRenderStats?.organicReliefNativeEdgeCount??0,organicReliefBlocked:lastRenderStats?.organicReliefBlocked??'',
  sphereCount:terrain.spheres?.length??0,spheres:(terrain.spheres??[]).map(f=>({...f})),
  terrainRampCount:terrain.ramps?.length??0,ramps:(terrain.ramps??[]).map(f=>({...f})),
  activeAreaId:activeInteriorId??SCULPT_EXTERIOR_AREA_ID,
  interiorCount:sculptInteriors.length,
  interiorWallCount:currentInteriorArea()?.walls.length??0,
  interiorWallMode,interiorWallPending:!!interiorWallStart,
  interiorDoorArtwork:currentInteriorArea()?doorFoot(currentSculptInterior()?.exitPortal.trigger??selectedRoomExit()?.trigger,true,currentSculptInterior()?.exitPortal.visual?.doorArtOffsetY??selectedRoomExit()?.visual?.doorArtOffsetY):null,
  interiorWallDecorations:currentInteriorArea()?.wallDecorations??[],
  interiorWallArtScreen:currentInteriorArea()?(()=>{
    const area=currentInteriorArea(),view=cameraView(),edges=interiorEnvelopeEdges(worldAreaBoundaryPoints(area));
    return (area.wallDecorations??[]).map(item=>{
      const g=interiorWallDecorationGeometry(edges.find(e=>e.index===item.edge),item,objectImage(item.assetId),{wallLevels:area.wallLevels??6,rise:SCULPT_TILE.rise,cameraPitch:view.pitch});
      if(!g)return null;
      const p=sculptCameraProject(view,g.x,g.y-Math.min(...terrain.levels)*SCULPT_TILE.rise);
      return {x:pan.x+p.x*zoom,y:pan.y+p.y*zoom,travelY:Math.max(0,g.lift-g.height)*view.pitch*zoom,travelX:Math.abs(g.dx)*(g.length-g.width)/g.length*zoom};
    });
  })():[],
  gameDoorVisible:!$('navigation-area-door').hidden,
  gameDoorInPlayfield:canvas.parentElement.contains($('navigation-area-door')),
  currentInteriorBuildingId:sculptInteriors.find(e=>e.area.id===activeInteriorId)?.buildingId??null,
  interiorAreaBarVisible:!$('interior-area-bar').hidden,
  interiorTemplateCount:sculptInteriorTemplates.length,
  interiorFloorId:$('interior-floor-base').value,
  interiorWallMaterial:currentSculptInterior()?.area.wallMaterialId??null,
  interiorConnectorMode,interiorConnectorCount:interiorConnectorPortals().length,
  interiorConnectorRotation:Number($('interior-connector-rotation').value),
  heroScreen:navActor?(()=>{
    const projected=sculptCameraProject(cameraView(),navActor.x,
      navActor.y-(navVisualLevel??navHeight())*SCULPT_TILE.rise);
    return {x:pan.x+projected.x*zoom,y:pan.y+projected.y*zoom};
  })():null,
  interiorShape:currentSculptInterior()?.area.boundary?.kind??null,
  interiorTemplateSelected:$('interior-template-select').value,
  interiorAngle:Number($('interior-camera-angle').value),
  rampStart:!!rampStart,rampGestureActive:!!rampGesture,
  rampGuideVisible:!$('ramp-guide').hidden,
  rampGuideText:$('ramp-step').textContent,
  rampPreviewValid:rampPreviewValidForProbe(),
  sphereMaterialAssets:{rock:cliffHDLoaded,grass:!!sphereWallImages.grass,
    earth:!!sphereWallImages.earth},
  terrainRasterBuilds,cachedGround:!!navTerrainCache,
  sphereGuideVisible:!spherePreviewDismissed&&selectedMode.startsWith('sphere-')&&
    ($('precision-mode').checked?!!precisionCell:!!hoverCell),
  summitRatio:Number($('sphere-summit-ratio').value)/100,
  wallMaterial:$('sphere-wall-material').value,
  objects:placedObjects.length,objectEditing,objectCategory:$('object-category').value,
  paintedRoutes:surface.routes.length,paintedZones:surface.zones.length,
  width:terrain.width,height:terrain.height,materialId:displayedBaseMaterialId(),
  cameraView:$('camera-view').value,
  cameraAngle:Number($('navigation-camera-angle').value),
  liveCameraPitch:cameraView().pitch,navigationTesting,
  cameraPan:{...pan},
  waterMaterialId:$('water-material').value,
  levelSpread:new Set(terrain.levels).size,zoom,
  previewCells:previewSummary?.cells??0,editorKind,
  brushSize:Number($('radius').value),brushShape:$('brush-shape').value,quickTool:$('quick-tool').value,
  canvasTop:canvas.getBoundingClientRect().top,canvasHeight:canvas.getBoundingClientRect().height,
  viewportHeight:window.innerHeight,
  immersiveMode:document.body.classList.contains('sculpt-immersive'),
  paletteCollapsed:document.body.classList.contains('palette-collapsed'),
  advancedOpen:$('sculpt-settings').open,
  precisionMode:$('precision-mode').checked,
  precisionTarget:precisionCell?{...precisionCell}:null,
  faceRuns:lastRenderStats?.faceRuns??0,waterCells:lastRenderStats?.waterCells??0,
  paintedCells:lastRenderStats?.paintedCells??0,
  roadCells:lastRenderStats?.roadCells??0,waterVisible:!!ribbonTextures.water?.visible,
  roadVisible:!!ribbonTextures.road?.visible,exampleRoadEnabled,
  authoredWaterCells:terrain.waterLevels.filter(v=>v>=0).length,
  wetCells:terrain.waterLevels.filter((v,i)=>v>terrain.levels[i]).length,
  centerWaterDepth:sculptWaterAt(terrain,Math.floor(terrain.width/2),Math.floor(terrain.height/2)),
  centerRoundness:terrain.roundness[Math.floor(terrain.height/2)*terrain.width+Math.floor(terrain.width/2)],
  undoCount:history.length,redoCount:redoHistory.length,
  highestLevel:Math.max(...terrain.levels),lowestLevel:Math.min(...terrain.levels),target:Number($('target').value),edge:Number($('edge').value)});

/* World Builder 2.5D: same world document v3 owns every WorldArea, Portal,
 * Spawn, paint, placement and relief. This pane edits only the selected Area.
 * The existing renderer and Collision World remain the ONLY movement owners.
 */
function sculptWorldArea(){
  return sculptWorldDraft?.areas.find(a=>a.id===sculptWorldAreaId)??null;
}
function worldOutboundPortals(){
  return sculptWorldDraft?.portals.filter(p=>p.sourceAreaId===sculptWorldAreaId)??[];
}
// Editor-only target awaiting a tap. The document du monde is not changed until
// placement has passed the native terrain/collision checks.
let sculptWorldPendingPassageTarget=null;
// UI selection/drag ONLY: real coordinates remain in Portal.trigger and Area.spawns.
let selectedWaypointKey=null,waypointDrag=null;
const waypointKey=marker=>marker.kind==='exit'
  ?'portal:'+marker.portalId:'spawn:'+marker.spawnId;
function pickedVisibleWaypoint(point){
  if(!sculptWorldDraft||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
  let winner=null,nearest=Infinity;
  for(const marker of markersForSculptWorldArea(sculptWorldDraft,
    sculptWorldAreaId,{testing:false,showHidden:true})){
    const level=sculptGroundLevelAt(marker.x,marker.y);
    const distance=Math.hypot(point.x-marker.x,
      point.y-(marker.y-level*SCULPT_TILE.rise));
    if(distance<nearest&&distance<=Math.max(24/Math.max(.6,zoom),marker.radius)){
      nearest=distance;winner=marker;
    }
  }
  return winner;
}
function syncObjectWaypoints(){
  const panel=$('object-waypoints-panel');
  if(!panel)return;
  const available=!!sculptWorldDraft&&sculptWorldAreaMounted&&!navigationTesting;
  panel.hidden=!available;
  const standaloneHint=$('object-waypoints-unavailable');
  if(standaloneHint)standaloneHint.hidden=available||navigationTesting;
  // No extra marker inspector: the same WorldDocument selector is rendered in this tab.
  if(!available)return;
  const markers=markersForSculptWorldArea(sculptWorldDraft,sculptWorldAreaId,{testing:false,showHidden:true});
  const selected=$('object-waypoint-select'),old=selectedWaypointKey??selected.value;
  selected.replaceChildren(...markers.map(marker=>{
    const label=marker.kind==='exit'?(marker.door?'🚪 Entrée / sortie · ':'🟡 Sortie vers ')+marker.label:
      marker.isInitial?'🟣 Départ du monde':'🔵 Arrivée depuis '+marker.label;
    return new Option(label,waypointKey(marker));
  }));
  if(markers.some(marker=>waypointKey(marker)===old))selected.value=old;
  selectedWaypointKey=selected.value||null;
  const current=markers.find(marker=>waypointKey(marker)===selectedWaypointKey);
  const appearancePanel=$('object-waypoint-appearance');
  appearancePanel.hidden=current?.kind!=='exit';
  if(current?.kind==='exit'){
    const portal=sculptWorldDraft.portals.find(p=>p.id===current.portalId);
    const mode=portal?.visual?.visible!==true?'hidden':
      portal.visual.marker==='shadow'?'shadow':
      portal.visual.marker==='texture'?'texture':'ring';
    $('object-waypoint-marker-mode').value=mode;
    $('object-waypoint-marker-radius').value=String(portal.trigger.radius);
    $('object-waypoint-marker-texture-row').hidden=mode!=='texture';
    const texture=$('object-waypoint-marker-texture');
    const preferred=portal?.visual?.textureMaterialId;
    if([...texture.options].some(o=>o.value===preferred))texture.value=preferred;
  }
  if(current?.kind==='exit')$('world-area-portal-select').value=current.portalId;
  else if(current?.spawnId)$('world-area-spawn-select').value=current.spawnId;
  const targetSelect=$('object-waypoint-target'),former=targetSelect.value;
  const targets=sculptWorldDraft.areas.filter(a=>a.id!==sculptWorldAreaId&&
    a.kind==='exterior'&&a.spawns?.length);
  targetSelect.replaceChildren(...targets.map(a=>new Option(a.label??a.id,a.id)));
  if(targets.some(a=>a.id===former))targetSelect.value=former;
  $('object-waypoint-create-button').disabled=!targets.length;
  $('object-waypoint-place').textContent=sculptWorldPortalPlacement===
    (current?.kind==='exit'?'portal':'spawn')
      ?'✕ Annuler le placement':'📍 Placer le repère sur la carte';
  $('object-waypoint-place').disabled=!current||
    (current.kind==='exit'
      ?!current.door&&sculptWorldDraft.portals.find(p=>p.id===current.portalId)?.trigger?.kind!=='point'
      :!!sculptWorldArea()?.spawns.find(p=>p.id===current.spawnId)?.anchor);
  $('object-waypoint-destination').disabled=current?.kind!=='exit';
  // Every incoming Portal is selectable, even when historical maps reused
  // the same Spawn and therefore painted only one arrival ring.
  const arrivals=describeWorldAreaIncomingPortalsForEditorV1(
    sculptWorldDraft,sculptWorldAreaId);
  const arrivalsPanel=$('object-waypoint-arrivals');
  arrivalsPanel.hidden=!arrivals.length;
  const arrivalSelect=$('object-waypoint-arrival-select'),prior=arrivalSelect.value;
  arrivalSelect.replaceChildren(...arrivals.map(link=>
    new Option(link.label+(link.shared?' · arrivée partagée':''),link.portalId)));
  if(arrivals.some(link=>link.portalId===prior))arrivalSelect.value=prior;
  const arrival=arrivals.find(link=>link.portalId===arrivalSelect.value);
  $('object-waypoint-arrival-place').disabled=!arrival?.editable;
  $('object-waypoint-arrival-info').textContent=!arrival?'Aucune entrée reliée à cette carte.':
    !arrival.editable?'Cette arrivée est liée à une porte : modifie la porte propriétaire.':
    arrival.shared?'Ce point est partagé avec une autre entrée ou le départ du monde : une arrivée indépendante sera créée pour ce chemin.':
    'Cette arrivée appartient à ce chemin : place-la au bord de la carte où le héros doit apparaître.';
  $('object-waypoint-feedback').textContent=!current?'Aucun repère ici : crée un passage.':
    $('object-waypoint-place').disabled?'Ce point est attaché à un bâtiment : règle sa porte.':
    'Touche son cercle sur la carte puis glisse-le, ou utilise « Placer ».';
}
function sculptWorldStatus(message,error=false){
  const output=$('world-area-portal-status');
  if(output){output.textContent=message;output.style.color=error?'#ffd1bd':'#b2ece2';}
  status(message);
}
function currentWorldPortal(){
  const id=$('world-area-portal-select')?.value;
  return worldOutboundPortals().find(p=>p.id===id)??worldOutboundPortals()[0]??null;
}
function selectedWorldSpawn(){
  const area=sculptWorldArea();
  return area?.spawns.find(p=>p.id===$('world-area-spawn-select')?.value)??null;
}
function refreshSculptWorldPanel(){
  const panel=$('world-area-portal-panel');
  if(!sculptWorldDraft||!panel)return;
  const area=sculptWorldArea();if(!area)return;
  // The old coordinate-heavy inspector remains available to existing code,
  // but the official authoring controls now live visibly under Objets.
  panel.hidden=true;
  $('world-area-current-name').textContent=(area.siteKind==='dungeon'?'🗝 ':'🏞 ')+
    (area.label??area.id);
  $('world-area-current-kind').textContent=(area.kind==='interior'
    ?'Instance / donjon':'Région extérieure')+' · '+terrain.width+' × '+terrain.height+' cases';
  const houseReturn=worldInteriorHouseExit(sculptWorldDraft,area.id);
  $('world-area-return-house').hidden=!houseReturn;
  const targetSelect=$('world-area-passages-target'),
        priorTarget=targetSelect.value,
        targetAreas=sculptWorldDraft.areas.filter(other=>other.id!==area.id&&
          other.kind==='exterior'&&other.spawns?.length);
  targetSelect.replaceChildren(...targetAreas.map(other=>
    new Option(other.label??other.id,other.id)));
  if(targetAreas.some(other=>other.id===priorTarget))targetSelect.value=priorTarget;
  $('world-area-passages-create').disabled=!targetAreas.length;
  $('world-area-passages-create').textContent=
    sculptWorldPortalPlacement==='new-portal'?'✕ Annuler la création du passage':
      '＋ Créer un passage aller-retour';
  const choices=worldOutboundPortals(),portalSelect=$('world-area-portal-select'),
        previous=portalSelect.value;
  portalSelect.replaceChildren(...choices.map(p=>{
    const target=sculptWorldDraft.areas.find(a=>a.id===p.targetAreaId);
    return new Option('🚪 → '+(target?.label??p.targetAreaId),p.id);
  }));
  if(choices.some(p=>p.id===previous))portalSelect.value=previous;
  const portal=currentWorldPortal(),hasPortal=!!portal;
  const portalIsFree=hasPortal&&(portal.trigger.kind==='point'||!!buildingDoorCounterpart(sculptWorldDraft,portal));
  for(const id of ['world-area-portal-place','world-area-portal-save',
    'world-area-portal-x','world-area-portal-y'])$(id).disabled=!portalIsFree;
  for(const id of ['world-area-portal-label','world-area-portal-label-save'])
    $(id).disabled=!hasPortal;
  const destination=portal&&sculptWorldDraft.areas.find(a=>a.id===portal.targetAreaId);
  const targetSpawn=destination?.spawns.find(s=>s.id===portal.targetSpawnId);
  $('world-area-portal-direction').textContent=portal
    ?'🟡 SORTIE depuis '+(area.label??area.id)+' → '+
      (destination?.label??destination?.id??'zone indisponible')+
      ' · 🔵 ARRIVÉE : '+(targetSpawn?.id??'point introuvable')+
      (portalIsFree?' · position libre':' · passage attaché à une porte')
    :'Aucun passage ici. Choisis une carte de destination, puis place la sortie sur le terrain.';
  $('world-area-edit-destination').disabled=!destination;
  const waypoint=portalIsFree?resolvePortalWaypoint(sculptWorldDraft,portal):null;
  $('world-area-portal-x').value=waypoint?String(waypoint.x):'';
  $('world-area-portal-y').value=waypoint?String(waypoint.y):'';
  $('world-area-portal-label').value=portal?.visual?.label??'';
  const spawnOptions=describeWorldAreaSpawnsForEditorV1(sculptWorldDraft,sculptWorldAreaId);
  const selector=$('world-area-spawn-select'),selected=selector.value;
  selector.replaceChildren(...spawnOptions.map(spawn=>new Option(spawn.label,spawn.id)));
  if(spawnOptions.some(spawn=>spawn.id===selected))selector.value=selected;
  const spawnOption=spawnOptions.find(spawn=>spawn.id===selector.value)??null;
  const spawnEditable=spawnOption?.editable===true&&!!spawnOption.point;
  for(const id of ['world-area-spawn-place','world-area-spawn-save',
    'world-area-spawn-x','world-area-spawn-y'])$(id).disabled=!spawnEditable;
  $('world-area-spawn-x').value=spawnOption?.point?String(Math.round(spawnOption.point.x)):'';
  $('world-area-spawn-y').value=spawnOption?.point?String(Math.round(spawnOption.point.y)):'';
  $('world-area-spawn-select-start').disabled=area.id!==sculptWorldDraft.initialAreaId;
  $('world-area-spawn-info').textContent=!spawnOption
    ?'Aucun point de départ ou d’arrivée défini pour cette zone.'
    :!spawnOption.editable
      ?'Point lié à une porte : sa position appartient au bâtiment et se règle dans Objets > Porte, pas avec un Spawn libre.'
      :spawnOption.initial
        ?'★ Départ principal du monde : déplace-le ici ou directement sur le terrain.'
        :'Point d’arrivée libre : position modifiable sur le terrain.';
  $('world-area-portal-place').textContent=
    sculptWorldPortalPlacement==='portal'?'✕ Annuler le déplacement de sortie':
      '📍 Déplacer la sortie sur la carte';
  $('world-area-spawn-place').textContent=
    sculptWorldPortalPlacement==='spawn'?'✕ Annuler le déplacement du point':
      (spawnOption?.initial?'📍 Déplacer le départ sur la carte':'📍 Déplacer ce point sur la carte');
  $('world-area-marker-pick').textContent=
    sculptWorldPortalPlacement==='select'?'✕ Annuler la sélection':
      '🎯 Sélectionner un repère sur la carte';
  syncObjectWaypoints();
  updateSculptWorldPortalAction();
  scheduleDraw();
}
function validSculptWorldAuthoringPoint(point){
  if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||
     point.x<10||point.y<10||
     point.x>terrain.width*SCULPT_TILE.width-10||
     point.y>terrain.height*SCULPT_TILE.height-10)
    throw Error('Position en dehors de la carte');
  const sample=sculptNavigationSample(terrain,point.x,point.y,
    {cellWidth:SCULPT_TILE.width,cellHeight:SCULPT_TILE.height});
  if(!sample||sample.waterDepth>0)
    throw Error('Place le passage sur un sol sec et accessible');
  const actor={x:point.x,y:point.y,radius:5,locomotion:{modes:['ground']}};
  if(isBlocked(navigationWorld(),actor,point.x,point.y,undefined,navigationContext()))
    throw Error('Passage bloqué par le relief, un mur ou un objet');
  return {x:Math.round(point.x),y:Math.round(point.y)};
}
function commitSculptWorldPortal(point){
  const portal=currentWorldPortal();
  if(!portal)throw Error('Aucun passage à placer dans cette zone');
  if(portal.trigger.kind!=='point'&&!buildingDoorCounterpart(sculptWorldDraft,portal))
    throw Error('Ce passage est ancré à une porte : modifie son bâtiment propriétaire');
  const existingPoint=resolvePortalWaypoint(sculptWorldDraft,portal);
  if(existingPoint&&point.x===existingPoint.x&&point.y===existingPoint.y)return;
  const position=interiorExits().some(p=>p.id===portal.id)?accessibleDoor(point,portal):validSculptWorldAuthoringPoint(point);
  sculptWorldDraft=placeSculptWorldPortal(sculptWorldDraft,portal.id,position);
  refreshSculptWorldPanel();
  if(sculptWorldCurrentInterior())updateInteriorDoorControls();
  sculptWorldStatus('Sortie enregistrée à X '+position.x+', Y '+position.y+
    (buildingDoorCounterpart(sculptWorldDraft,portal)?' · même point pour le retour.':' · destination et arrivée inchangées.'));
}
function commitSculptWorldSpawn(point){
  const spawn=selectedWorldSpawn();
  if(!spawn)throw Error('Aucun Spawn sélectionné dans cette zone');
  if(spawn.anchor)throw Error('Ce Spawn est ancré à une porte : modifie la porte dans le bâtiment propriétaire');
  const position=validSculptWorldAuthoringPoint(point);
  sculptWorldDraft=placeSculptWorldSpawn(
    sculptWorldDraft,sculptWorldAreaId,spawn.id,position);
  refreshSculptWorldPanel();
  sculptWorldStatus((spawn.id===sculptWorldDraft.initialSpawnId&&
    sculptWorldAreaId===sculptWorldDraft.initialAreaId?'Départ initial':'Arrivée')+
    ' enregistré à X '+position.x+', Y '+position.y+'.');
}
// A return into the current map should start just INSIDE its source exit,
// not at the first Spawn or in the exit trigger. Validate with the one native
// collision owner. If no offset is safe, keep the already-validated exit point
// and allow the editor to move its own arrival afterwards.
function suggestedSculptReturnArrivalPoint(point){
  const area=sculptWorldArea();
  if(!area)return point;
  const towards=(value,center,distance)=>
    value+Math.sign(center-value)*Math.min(distance,Math.abs(center-value));
  for(const offset of [66,48,30,0]){
    const candidate={x:towards(point.x,area.width/2,offset),
      y:towards(point.y,area.height/2,offset)};
    try{return validSculptWorldAuthoringPoint(candidate);}catch{ /* next candidate */ }
  }
  return validSculptWorldAuthoringPoint(point);
}
function applySculptWorldPointerPlacement(point){
  if(!sculptWorldPortalPlacement)return;
  const mode=sculptWorldPortalPlacement;
  sculptWorldPortalPlacement=null;
  try{
    if(mode==='new-portal'){
      // One atomic authoring action: no orphan Portal if the tap is invalid.
      const target=sculptWorldPendingPassageTarget;
      sculptWorldPendingPassageTarget=null;
      if(!target)throw Error('Choisis une carte de destination');
      const position=validSculptWorldAuthoringPoint(point);
      let next=connectWorldAreas(sculptWorldDraft,{
        sourceAreaId:sculptWorldAreaId,targetAreaId:target,returnPortal:true,
        sourceExitPoint:position,
        returnArrivalPoint:suggestedSculptReturnArrivalPoint(position)
      });
      const portal=next.portals.find(p=>p.sourceAreaId===sculptWorldAreaId&&
        p.targetAreaId===target&&p.trigger.kind==='point');
      if(!portal)throw Error('Passage déjà lié à une porte : ouvre le bâtiment associé');
      next=placeSculptWorldPortal(next,portal.id,position);
      sculptWorldDraft=next;
      refreshSculptWorldPanel();
      $('world-area-portal-select').value=portal.id;
      selectedWaypointKey='portal:'+portal.id;
      syncObjectWaypoints();
      sculptWorldStatus('Passage aller-retour créé : chaque entrée possède son point d’arrivée. Le retour est placé près de cette sortie ; ouvre la carte cible pour placer l’autre arrivée.');
    }else if(mode==='portal')commitSculptWorldPortal(point);
    else if(mode==='spawn')commitSculptWorldSpawn(point);
    else if(mode==='select'){
      const marker=pickSculptWorldEditorMarkerV1(sculptWorldDraft,
        sculptWorldAreaId,point,{radius:36});
      if(!marker)throw Error('Aucun repère proche de ce point. Zoome sur un cercle SORTIE / ARRIVÉE / DÉPART.');
      if(marker.kind==='exit')$('world-area-portal-select').value=marker.portalId;
      else $('world-area-spawn-select').value=marker.spawnId;
      $('world-area-portal-panel').open=true;
      sculptWorldStatus('Repère '+(marker.kind==='exit'?'SORTIE':marker.isInitial?'DÉPART':'ARRIVÉE')+
        ' sélectionné. Choisis Déplacer pour repositionner.');
    }
  }catch(error){sculptWorldStatus(error.message,true);}
  refreshSculptWorldPanel();
}
// Reuse the official Material Registry image resolver: this map holds only
// resolved Canvas images, never asset URLs or a second texture collection.
const sculptPortalMarkerPictures=new Map();
function sculptPortalMarkerTexture(materialId){
  const material=registry.resolve(materialId);
  if(material?.kind!=='surface'||!material.assets?.base)return null;
  if(!sculptPortalMarkerPictures.has(materialId)){
    sculptPortalMarkerPictures.set(materialId,null);
    imageFor(materialId).then(image=>{
      if(image){sculptPortalMarkerPictures.set(materialId,image);scheduleDraw();}
    }).catch(()=>{});
  }
  return sculptPortalMarkerPictures.get(materialId);
}
// Only the Portal HUD preview is cached. The actual traversal still validates
// the destination independently, so no stale readiness can permit entry.
// Same resources as the zone itself: an imported building must not close the passage.
const sculptPortalPreviewReadiness=createSculptPlaySceneReadinessCacheV1(area=>sculptWorldAreaScene(area,sculptGraphicContext()));
let sculptMountedWorldScene=null;
function sculptNeighborContext(){
 return {world:sculptWorldDraft,sourceId:sculptWorldAreaId,activeScene:sculptMountedWorldScene,
  catalog:activeSculptObjectCatalog(),materialRegistry:activeSculptMaterialRegistry()};
}
const sculptNeighborWarmup=createSculptNeighborWarmupV1({
 // Every direct exit of the current zone (bounded), nearest Portal first,
 // each with its own asset budget so one large neighbor cannot starve the others.
 maxAreas:6,maxAssets:24,maxAssetsPerArea:48,
 rank(portal,context){
  const point=resolvePortalWaypoint(context.world,portal);
  if(!point||!navActor)return Infinity;
  return Math.hypot(point.x-navActor.x,point.y-navActor.y);
 },
 // No forced timeout: never interrupt a busy rendering frame to speculate.
 schedule:callback=>typeof window.requestIdleCallback==='function'
  ?window.requestIdleCallback(callback):setTimeout(()=>callback({timeRemaining:()=>5}),200),
 isCurrent:context=>navigationTesting&&sculptPlayActive&&!sculptPortalLoading&&
  !npcDialogueOpen&&!sculptPendingEncounter&&
  context.world===sculptWorldDraft&&context.sourceId===sculptWorldAreaId&&
  context.catalog===activeSculptObjectCatalog()&&context.materialRegistry===activeSculptMaterialRegistry(),
 canPrepareVisual:()=>!navActor?.moving&&Math.hypot(navigationInput().x,navigationInput().y)<=.13,
 prepare(area,context){
  const scene=sculptWorldAreaScene(area,{catalog:context.catalog,materialRegistry:context.materialRegistry});
  const assets=[],seen=new Set();
  const add=(type,id,kind)=>{
   if(!id)return;
   const key=type+':'+id+':'+(kind??'');
   if(seen.has(key))return;
   seen.add(key);assets.push({key,type,id,kind});
  };
  if(area.kind==='exterior'&&!terrainHasWater(scene.terrain)&&sculptDecorAuditParams.get('auditNeighborGround')!=='off'&&sculptDecorAuditParams.get('auditAreaPreload')!=='off')
   assets.push({key:'ground:'+area.id,type:'ground',scene});
  add('material',scene.surface.baseMaterialId,'surface');
  const surfaces=[scene.surface]; // C9: archived fringe is never prewarmed.
  for(const surface of surfaces)for(const feature of [...surface.routes,...surface.zones]){
   const meta=[...SCULPT_SURFACE_MATERIALS,...personalSurfaceChoices()].find(m=>m.id===feature.materialId);
   if(meta)add('material',meta.id,meta.assetKind);
  }
  const waterIds=sculptWaterMaterialCells(scene.terrain);
  for(let i=0;i<waterIds.length;i++)if(scene.terrain.waterLevels[i]>scene.terrain.levels[i])
   add('water',waterIds[i]);
  for(const o of resolveWorldObjectPlacements(scene.objects,context.catalog))
   add('object',o.visual?.assetId);
  return {scene,assets};
 },
 prepareVisual(area,scene,context){
  if(area.kind!=='exterior'||sculptWorldCurrentInterior()||!sculptDecorPortionsEnabled()||sculptDecorAuditParams.get('auditAreaPreload')==='off'||sculptDecorAuditParams.get('auditNeighborRaster')==='off')return true;
  // P4a: only static dry ground, small enough for a single idle native paint.
  // Animated/wet/oversized destinations retain the established loading path.
  const groundAssets=sculptNeighborGroundAssets.get(scene.surface);
  const enabled=sculptDecorAuditParams.get('auditNeighborGround')!=='off',dry=!terrainHasWater(scene.terrain),roadVisible=!!ribbonTextures.road?.visible;
  const ready=!!groundAssets&&groundAssets.registry===context.materialRegistry;
  sculptNeighborGroundDiagnostic={areaId:area.id,enabled,dry,roadVisible,ready,texture:!!groundAssets?.texture};
  // A successfully resolved null texture is the native solid-colour fallback,
  // not a missing promise. Its exact null key cannot match a textured raster.
  if(enabled&&ready&&dry&&!roadVisible&&(!context.materialRegistry.require(scene.surface.baseMaterialId,'surface').assets?.base||groundAssets.texture)){
   const organic=scene.organicRelief?.enabled?scene.organicRelief.settings:null;
   const input=sculptGroundInputs(scene.terrain,scene.surface,groundAssets.texture,scene.surface.baseMaterialId,organic,Boolean(scene.decorativeFringe));
   const {keys,paintRefs}=sculptGroundExactKey(input);
   const missing=sculptGroundPaintIds(scene.surface).filter((id,i)=>!paintRefs[i]);
   const animated=materialFrames.maxFps([input.texture,...paintRefs]);
   sculptNeighborGroundDiagnostic={...sculptNeighborGroundDiagnostic,missing,animated};
   if(!missing.length&&!animated){
    const w=Math.ceil((scene.terrain.width*SCULPT_TILE.width+36)*input.scale);
    const h=Math.ceil((scene.terrain.height*SCULPT_TILE.height+SCULPT_TERRAIN_MAX_LEVEL*SCULPT_TILE.rise+38)*input.scale);
    const cells=scene.terrain.width*scene.terrain.height,bytes=w*h*4;
    sculptNeighborGroundDiagnostic={...sculptNeighborGroundDiagnostic,bytes,cells};
    if(sculptNeighborGround.prepare(keys,{bytes,cells,build:()=>buildSculptGroundRaster(input)}))return false;
   }
  }
  const portal=context.world.portals.find(p=>p.enabled===true&&p.sourceAreaId===context.sourceId&&p.targetAreaId===area.id);
  const spawn=area.spawns.find(s=>s.id===portal?.targetSpawnId);if(!spawn)return true;
  const projection=cameraView(),scale=sculptDecorRasterScale();
  const {width,height}=dimensions();
  const level=sculptHeightAt(scene.terrain,Math.floor(spawn.x/SCULPT_TILE.width),Math.floor(spawn.y/SCULPT_TILE.height))+
    sculptSoftLiftAt(scene.terrain,spawn.x,spawn.y);
  const point=sculptCameraProject(projection,spawn.x,spawn.y-level*SCULPT_TILE.rise);
  // Conservative arrival envelope; never change the canonical camera or mount
  // a hidden scene. Actual draw/arrival validates the exact raster signature.
  const viewport={minX:point.x-width/zoom,maxX:point.x+width/zoom,minY:point.y-height/zoom,maxY:point.y+height/zoom};
  const objects=sculptPlayObjectDrawCache.get(scene.objects,{playing:true});
  // The neighbour is prepared with ITS OWN ambiance (a map may differ from the world).
  const neighborLighting=resolveAreaLightingV1(context.world,area);
  const {keys,describe}=sculptDecorPlanInputs(scene.terrain,projection,scale,neighborLighting?.enabled===true?neighborLighting:null);
  return sculptDecorPortions.prepareNeighbor(objects,keys,describe,{scale,viewport,resolveImage:resolveSculptDecorArt});
 },
 pruneVisual(scenes){const terrains=scenes.map(scene=>scene.terrain);sculptDecorPortions.pruneNeighbors(terrains);sculptNeighborGround.prune(terrains);},
 async load(task,context){
  // Use only the renderer's existing memoized sources; no duplicate bytes.
  if(task.type==='ground'){
   const [texture]=await Promise.all([imageFor(task.scene.surface.baseMaterialId),loadSurfacePaintAssets(task.scene.surface)]);
   if(context.materialRegistry===activeSculptMaterialRegistry()){
     const required=context.materialRegistry.require(task.scene.surface.baseMaterialId,'surface').assets?.base;
     if(required&&!texture)throw Error('Préchargement du sol incomplet : '+task.scene.surface.baseMaterialId);
     sculptNeighborGroundAssets.set(task.scene.surface,{texture,registry:context.materialRegistry});
   }
  }else if(task.type==='object')await waitForSculptVisualImageV1(objectImage(task.id),{optional:true});
  else if(task.type==='water')await loadAnimatedSurfaceAtlas(task.id);
  else await imageFor(task.id,task.kind);
 }
});

function sculptWorldPortalAtHero(){
  if(!navigationTesting||!navActor||!sculptWorldDraft)return null;
  return findTriggeredPortal(sculptWorldDraft,sculptWorldAreaId,navActor);
}
function updateSculptWorldPortalAction(){
  const button=$('world-portal-traverse');
  if(!button)return;
  const exits=worldOutboundPortals().filter(p=>p.enabled===true);
  const canConnect=!sculptPlayActive&&!exits.length&&playableExteriorArea(sculptWorldArea());
  button.hidden=!navigationTesting||!sculptWorldDraft||
    (!exits.length&&!canConnect)||!!sculptPendingEncounter;
  if(button.hidden)return;
  // This action never teleports: it can explicitly create missing canonical
  // Portals, then the player must physically walk into their true hitboxes.
  if(canConnect){
    button.disabled=false;
    button.textContent='🔗 Créer un passage vers une autre zone';
    button.title='Créer un vrai Portal aller-retour sans déplacer les cartes';
    return;
  }
  const portal=sculptWorldPortalAtHero();
  button.disabled=!portal;
  if(portal){
    const target=sculptWorldDraft.areas.find(a=>a.id===portal.targetAreaId);
    // Preview once per immutable area and its enclosing draft, instead of
    // importing/normalizing the full destination on EVERY walking frame.
    // The actual transition keeps its own independent validation.
    const readiness=sculptPortalPreviewReadiness(target,sculptWorldDraft);
    if(!readiness.ok){
      if(!sculptPlayActive&&portal.trigger?.kind==='point'&&playableExteriorArea(sculptWorldArea())){
        button.disabled=false;
        button.textContent='🔗 Réparer ce passage';
        button.title='Destination ancienne/incompatible : réparation confirmée au toucher';
      }else{
        button.disabled=true;
        button.textContent='🚪 Passage impossible en 2,5D';
        button.title='Zone cible non compatible : '+readiness.error;
      }
      return;
    }
    if(isManualBuildingPortal(sculptWorldDraft,portal)){
      button.hidden=false;button.disabled=false;
      const champion=currentChampionIdentity(portal);
      button.textContent=champion?'⚔ Entrer dans l’arène':target.kind==='interior'?'🚪 Entrer':'🚪 Sortir';
      button.title='Clique pour franchir cette porte';
    }else button.hidden=true; // Inter-map crossing remains automatic.
    return;
  }else{
    button.hidden=true;
    button.title='Marche dans la zone de sortie pour changer de carte';
  }
}
function drawSculptWorldPortalMarkers(){
  if(!sculptWorldDraft)return;
  // Markers are a read-only projection of the same Portal.trigger / Spawn
  // coordinates used by findTriggeredPortal and applyPortalTransition.
  const markers=markersForSculptWorldArea(sculptWorldDraft,sculptWorldAreaId,{
    testing:navigationTesting,showHidden:!navigationTesting,selectedPortalId:currentWorldPortal()?.id
  });
  if(!markers.length)return;
  ctx.save();
  if(navigationTesting){
    const view=cameraView();
    ctx.transform(1,view.shear,0,view.pitch,0,0);
  }
  for(const marker of markers){
    const ghost=waypointDrag?.key===waypointKey(marker)?waypointDrag.preview:null;
    const {x,y}=ghost??marker,radius=marker.radius;
    const selected=selectedWaypointKey===waypointKey(marker);
    const level=sculptGroundLevelAt(x,y);
    const viewY=y-level*SCULPT_TILE.rise;
    const exit=marker.kind==='exit',arrival=marker.kind==='arrival'&&!marker.isInitial;
    const color=exit&&!marker.visibleInPlay?'#93a2ae':exit?'#ffd77a':arrival?'#71d4ff':'#dba7ff';
    const title=marker.door?'PORTE · ':exit&&!marker.visibleInPlay?'SORTIE MASQUÉE → ':exit?'SORTIE → ':arrival?'ARRIVÉE ← ':'DÉPART · ';
    const name=(marker.label??'').slice(0,35);
    const caption=title+name;
    // Authoring still shows the real hitbox; Jouer only shows the chosen art.
    if(exit&&marker.visibleInPlay&&['shadow','texture'].includes(marker.appearance)){
      let image=null;
      if(marker.appearance==='texture'&&marker.textureMaterialId)
        image=sculptPortalMarkerTexture(marker.textureMaterialId);
      if(image){
        ctx.drawImage(image,x-radius,viewY-radius,radius*2,radius*2);
      }else{
        ctx.save();
        const gradient=ctx.createRadialGradient(x,viewY,1,x,viewY,Math.max(2,radius));
        gradient.addColorStop(0,'rgba(0,0,0,.94)');
        gradient.addColorStop(.55,'rgba(6,4,10,.78)');
        gradient.addColorStop(1,'rgba(8,6,10,0)');
        ctx.fillStyle=gradient;ctx.beginPath();
        ctx.ellipse(x,viewY,radius,Math.max(7,radius*.65),0,0,Math.PI*2);
        ctx.fill();ctx.restore();
      }
      if(navigationTesting)continue;
    }
    // This ring is EXACTLY the real Portal trigger radius, not an enlarged
    // fake interaction zone. A separate fixed-screen-size label stays legible.
    ctx.beginPath();ctx.arc(x,viewY,radius,0,Math.PI*2);
    ctx.fillStyle=exit?'rgba(255,215,122,.20)':arrival
      ?'rgba(113,212,255,.20)':'rgba(219,167,255,.20)';
    ctx.strokeStyle=color;ctx.lineWidth=(selected?3.6:2.6)/Math.max(zoom,.3);
    if(exit&&!marker.visibleInPlay)ctx.setLineDash([6,4]);
    ctx.fill();ctx.stroke();ctx.setLineDash([]);
    if(selected){
      ctx.beginPath();ctx.arc(x,viewY,radius+4/Math.max(zoom,.3),0,Math.PI*2);
      ctx.strokeStyle='#f1fff7';ctx.lineWidth=1.3/Math.max(zoom,.3);ctx.stroke();
    }
    const size=12/Math.max(zoom,.3);
    const pad=5/Math.max(zoom,.3),height=20/Math.max(zoom,.3);
    ctx.font='bold '+size+'px sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const width=ctx.measureText(caption).width+2*pad;
    const centerY=viewY-radius-height/2-8/Math.max(zoom,.3);
    ctx.fillStyle='rgba(9,30,41,.92)';
    ctx.fillRect(x-width/2,centerY-height/2,width,height);
    ctx.strokeStyle=color;ctx.lineWidth=1/Math.max(zoom,.3);
    ctx.strokeRect(x-width/2,centerY-height/2,width,height);
    ctx.fillStyle='#f8fbff';ctx.fillText(caption,x,centerY);
  }
  ctx.restore();
}
function snapshotCurrentSculptWorldArea(){
  if(!sculptWorldDraft||!sculptWorldAreaId)return null;
  if(!sculptWorldAreaMounted)throw Error('Zone 2,5D non chargée : aucune scène démo ne doit remplacer la WorldArea');
  // Scene-saving validates the WorldDocument before it returns. Always feed
  // the latest family encounter edits into that FIRST validation, otherwise a
  // just-created family can still appear with stale, empty elements and block
  // the save even though the editor shows the author-selected elements.
  const updated=saveSculptWorldArea({
    ...sculptWorldDraft,encounterConfig:sculptEncounterConfig
  },sculptWorldAreaId,captureSculptArea(),sculptGraphicContext());
  const areas=updated.areas.map(a=>a.id===sculptWorldAreaId
    ?{...a,encounters:sculptExteriorEncounters}:a);
  // One EncounterConfig on the whole document, same Builder commands.
  return createWorldBuilderDraft({
    ...updated,areas,encounterConfig:sculptEncounterConfig
  });
}
function commitCurrentSculptWorldArea(){
  const snapshot=snapshotCurrentSculptWorldArea();
  if(snapshot)sculptWorldDraft=snapshot;
  return snapshot;
}
let sculptMapQuestEditor=null;
function mountWorldSculptArea(areaId,validatedScene=null){
  sculptWorldAreaMounted=false;
  const area=sculptWorldDraft?.areas.find(a=>a.id===areaId);
  if(!area)throw Error('WorldArea cible absente');
  document.querySelector('header h1').textContent='World Builder · '+(area.label??'Carte');
  document.querySelector('header p').textContent='Un seul monde · deux panneaux · '+area.width/28+' × '+area.height/21+' cases';
  // Use the already validated destination scene after a real Portal. Rebuilding
  // it two or three times on the same transition blocks Android's render thread.
  const scene=validatedScene??sculptWorldAreaScene(area,sculptGraphicContext());
  sculptMountedWorldScene=scene;
  sculptWorldAreaId=areaId;
  activeInteriorId=null;sculptInteriors=Object.freeze([]);
  outsideAreaSnapshot=null;
  mountSculptArea(scene);
  if(sculptPlayRequested)applyConfirmedQuestProjection();
  if($('scenery-fringe-panel'))$('scenery-fringe-panel').hidden=true;
  // The Encounter editor follows the selected Area's actual terrain family.
  // It edits the same single saved EncounterConfig, never a local duplicate.
  selectedSculptEncounterFamilyId=surface.baseTerrainFamilyId;
  sculptWorldAreaMounted=true;
  sculptExteriorEncounters=area.encounters;
  sculptEncounterConfig=sculptWorldDraft.encounterConfig;
  syncExplorationHudControls();syncExplorationRenderControls();
  syncTutorialControls();
  sculptPaintFamilyManuallyChosen=false;
  refreshSculptTerrainFamilySelectors();
  sculptEncounterAreaCache=null;
  if(area.kind==='exterior'){
    if([...$('material').options].some(o=>o.value===area.surface.baseMaterialId))
      $('material').value=area.surface.baseMaterialId;
  }
  updateSculptAreaControls();
  // In native Jouer all authoring panels are hidden. Rebuilding their element
  // lists, thumbnails and portal selectors on every area switch used to
  // synchronously delay the next painted gameplay frame.
  if(!sculptPlayRequested){
    refreshSculptEncounterEditor();
    refreshSculptWorldPanel();
    sculptMapQuestEditor?.refresh();
    sculptLightingPreview=undefined;syncSculptLightingControls();
    setTheme(); // Editor-only refresh; mountSculptArea already loaded the texture.
  }
  fit();
}
// One readiness gate for the existing Sculpt art/image promises, never a
// second map loader. It is called only when the native gameplay cover is shown.
let sculptPlayGroundReadiness=null;
async function awaitSculptPlayArtReady(signal){
  const check=()=>signal?.throwIfAborted();
  check();
  const readinessStart=performance.now();
  await Promise.all([setTheme(),loadSurfacePaintAssets(),initialRibbonImagesReady,initialSphereImagesReady]);
  check();
  const baseId=displayedBaseMaterialId();
  const base=activeSculptMaterialRegistry().require(baseId,'surface');
  if(resolvedGroundMaterialId!==baseId||(base.assets?.base&&!currentTexture))await setTheme();
  check();
  if(resolvedGroundMaterialId!==baseId||(base.assets?.base&&!currentTexture)){
    throw Error('Sol de base non chargé : '+baseId+' ('+(base.assets?.base??'couleur')+')');
  }
  const artReadyMs=performance.now()-readinessStart;
  const objects=resolveWorldObjectPlacements(placedObjects,activeSculptObjectCatalog());
  // Placements contain definition IDs, not visual IDs. Resolve using the
  // canonical catalog before waiting for the native memoized image source.
  await waitForSculptVisualSetV1([...new Set(objects.map(o=>o.visual?.assetId)
    .filter(Boolean))].map(id=>objectImage(id)));
  check();
  const visibleDoors=[...placedObjects].map(o=>
    interiorVisualImages.get(o.visual?.assetId)).filter(Boolean);
  await waitForSculptVisualSetV1(visibleDoors);
  // Atlas images are optional visual enhancements; if unavailable,
  // fall back to the same existing terrain renderer after they settle.
  await Promise.all([
    waitForSculptVisualImageV1(cliffAtlasLoader,{optional:true}),
    waitForSculptVisualImageV1(cliffHDLoader,{optional:true})
  ]);
  check();
  // navigationBackground already validates the exact terrain, texture,
  // material settings and scale. Do not discard a valid active raster here.
  const rasterStart=performance.now();
  const remembered=sculptPlayRequested?await restoreSculptGround():null;
  check();
  sculptGroundHeld=false;
  // The native ground raster and decor preparation share the existing
  // loading owner. No authored map mutation or second renderer.
  const snapshot=navigationBackground();
  if(remembered&&!remembered.restored)rememberSculptGround(remembered,snapshot);
  const rasterMs=performance.now()-rasterStart;
  await prewarmSculptActiveArea(signal);
  check();
  sculptPlayGroundReadiness={areaId:sculptWorldAreaId,materialId:baseId,texture:!!currentTexture,artReadyMs,rasterMs,totalMs:performance.now()-readinessStart};
  scheduleDraw();
  // First final paint is after decoded assets, not before their load callbacks.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
}
const zoneLoadingImages=readCaptureLoadingArtSceneV1({
 href:location.href,scene:'zone',origin:location.origin
});
const zoneLoadingArtCycle=createCaptureLoadingArtCycleV1(zoneLoadingImages);
let sculptPortalLoading=false;
// The native Portal remains the sole loading owner. Capture only receives a
// validated presentation signal to hide its own HUD and parent Shell return.
function reportScopedPlayZoneLoadingV1(visible){
  if(!sculptPlayActive||!playOptions?.sessionId||window.parent===window)return;
  window.parent.postMessage({
    schema:'gensrpg.exploration.play.loading.v1',
    sessionId:playOptions.sessionId,visible
  },window.location.origin);
}
async function traverseSculptWorldPortal(sourcePoint=null){
  if(sculptPortalLoading||(!sculptPlayActive&&sculptWorldPersistence?.transitioning))return;
  let portal=sculptWorldPortalAtHero();
  if(!portal){
    if(sculptPlayActive)return; // Gameplay never creates a Portal.
    if(worldOutboundPortals().some(p=>p.enabled===true)||
       !playableExteriorArea(sculptWorldArea())||!navigationTesting)return;
    if(!window.confirm('Cette carte n’a pas de sortie. Créer des Portals aller-retour vers une autre région jouable ? '+ 
        'Le héros devra rejoindre le cercle SORTIE pour traverser. Les anciennes zones seront conservées.'))return;
    try{
      const document=commitCurrentSculptWorldArea();
      const repaired=makePlayableZoneRoute(document,{
        selectedAreaId:sculptWorldAreaId,initializeEncounters:true
      });
      sculptWorldDraft=repaired.document;
      sculptEncounterConfig=sculptWorldDraft.encounterConfig;
      refreshSculptEncounterEditor();
      refreshSculptWorldPanel();
      sculptWorldStatus('✓ Sortie créée sur le chemin. Rejoins le cercle SORTIE pour changer de zone.');
    }catch(error){sculptWorldStatus('Raccord refusé : '+error.message,true);}
    return;
  }
  if(sculptPlayActive&&questProgressionClient?.enabled&&(pendingQuestArrival||!objectInteractionStateReady)){
    showSculptObjectInteractionNotice('Progression en cours de vérification.');
    if(pendingQuestArrival)requestObjectInteractionState();
    return;
  }
  if(sculptPlayActive&&questProgressionClient?.portalAllowed(portal.id)===false){
    const gate=questProgressionClient.blockedGate(portal.id);
    showQuestLockBanner(questProgressionClient.blockedMessage(portal.id),gate?testerGateHintV1(sculptWorldDraft,gate):'');return;
  }
  // Tester meets the same quest locks as a real game (unless the author unticks them).
  if(!sculptPlayActive&&navigationTesting&&sculptWorldDraft&&$('navigation-quest-locks')?.checked!==false){
    const gate=testerQuestLocks.closedPortalGate(sculptWorldDraft,portal.id);
    if(gate){
      showQuestLockBanner(gate.blockedMessage,testerGateHintV1(sculptWorldDraft,gate));return;
    }
  }
  const overlay=sculptPlayActive?$('play-area-loading'):null;
  let crossfade=null;
  const source=sculptPlayActive?{areaId:sculptWorldAreaId,scene:sculptMountedWorldScene,
    x:sourcePoint?.x??navActor.x,y:sourcePoint?.y??navActor.y}:null;
  if(source&&!persistPlayNavigationCheckpoint(source))return;
  sculptPortalLoading=true;
  try{
    const fadeSource=explorationSoundtrack.state==='playing'||explorationSoundtrack.state==='starting';
    explorationSoundtrack.beginAreaTransition();
  if(overlay){
    overlay.hidden=false;
    reportScopedPlayZoneLoadingV1(true);
    const sceneArt=zoneLoadingArtCycle.next();
    if(sceneArt){
      // A complete, uncropped foreground on top of the same artwork filling
      // the margins; neither author title nor creature silhouette is cut.
      overlay.style.backgroundImage='url("'+sceneArt+'"),linear-gradient(180deg,#07151d40 20%,#07151ddc 100%),url("'+sceneArt+'")';
      overlay.style.backgroundPosition='center';
      overlay.style.backgroundSize='contain, 100% 100%, cover';
      const idx=zoneLoadingImages.indexOf(sceneArt);
      const ordered=[...zoneLoadingImages.slice(idx),...zoneLoadingImages.slice(0,idx)];
      if(ordered.length>1)crossfade=mountCaptureLoadingArtCrossfadeV1({
        host:overlay,images:ordered,documentRef:window.document,windowRef:window
      });
    }
    // Yield a real painted frame BEFORE the expensive destination mount.
    await withSculptReadinessDeadlineV1(()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0))));
  }
    // Give the native volume ramp real time before synchronous terrain preparation.
    if(fadeSource)await new Promise(resolve=>setTimeout(resolve,450));
    let target=sculptWorldDraft.areas.find(a=>a.id===portal.targetAreaId);
    let validatedTargetScene=null;
    try{validatedTargetScene=(sculptPlayActive?sculptNeighborWarmup.get(target,sculptNeighborContext()):null)??sculptWorldAreaScene(target,sculptGraphicContext());}
    catch(error){
      if(sculptPlayActive||portal.trigger?.kind!=='point'||!playableExteriorArea(sculptWorldArea()))throw error;
      if(!window.confirm('Cette sortie mène à une ancienne zone non jouable en 2,5D. '+ 
          'Réparer les passages vers les cartes compatibles et activer les rencontres non configurées ? '+ 
          'La zone historique, ses dimensions et ses objets resteront intacts.'))return;
      const current=commitCurrentSculptWorldArea();
      const repaired=makePlayableZoneRoute(current,{
        selectedAreaId:sculptWorldAreaId,initializeEncounters:true
      });
      sculptWorldDraft=repaired.document;
      sculptEncounterConfig=sculptWorldDraft.encounterConfig;
      portal=sculptWorldDraft.portals.find(p=>p.id===portal.id);
      if(!portal)throw Error('Portal réparé introuvable');
      target=sculptWorldDraft.areas.find(a=>a.id===portal.targetAreaId);
      validatedTargetScene=sculptWorldAreaScene(target,sculptGraphicContext());
    }
    // The SAME runtime Portal resolver used by the 2D world document.
    // Gameplay may traverse existing Portals but cannot commit an authored map.
    const document=sculptPlayActive?sculptWorldDraft:commitCurrentSculptWorldArea();
    const transition=applyPortalTransition(document,{
      currentAreaId:sculptWorldAreaId,x:navActor.x,y:navActor.y
    },portal);
    if(!transition)throw Error('Portal / Spawn cible invalide');
    // The destination was validated before we released the current Area.
    // In Jouer, reuse that exact pure scene projection instead of building
    // it THREE times during one Portal transition (Android main-thread stalls).
    // Editor repair can change document bytes, so it always revalidates once.
    const destinationScene=sculptPlayActive&&transition.currentAreaId===target.id
      ?validatedTargetScene
      :sculptWorldAreaScene(document.areas.find(a=>a.id===transition.currentAreaId),sculptGraphicContext());
    if(!destinationScene)throw Error('Scene de destination invalide');
    const remembered=sculptPlayActive&&await sculptGroundStore.has(sculptGroundSlot(transition.currentAreaId));
    const mountDestination=()=>{
      sculptGroundHeld=remembered;
      const canReturn=sculptPlayActive&&target.kind==='exterior'&&sculptWorldArea()?.kind==='exterior'&&
        document.portals.some(p=>p.enabled===true&&p.sourceAreaId===target.id&&p.targetAreaId===sculptWorldAreaId);
      if(canReturn&&sculptDecorAuditParams.get('auditAreaPreload')!=='off'&&sculptDecorAuditParams.get('auditReturnRaster')!=='off')
        sculptDecorPortions.retainActiveForReturn(destinationScene.terrain);
      if(navigationTesting)setNavigationTesting(false,{keepMusic:true});
      mountWorldSculptArea(transition.currentAreaId,destinationScene);
      if(sculptPlayActive)sculptNeighborWarmup.rememberActive(sculptNeighborContext());
      setNavigationTesting(true,{keepMusic:true});
    };
    // Tester is an authoring transition: acknowledge the current WorldDocument
    // before releasing its map. Jouer never writes authored data.
    if(sculptPlayActive)mountDestination();
    else await sculptWorldPersistence.transition(async save=>{
      await save(document);
      mountDestination();
    });
    if(!navActor)throw Error('Zone de destination non praticable');
    if(sculptPlayActive){
      const arrival={...navActor,x:transition.x,y:transition.y};
      if(isBlocked(navigationWorld(),arrival,arrival.x,arrival.y,undefined,navigationContext()))
        throw Error('Spawn cible bloqué par le relief ou un objet');
    }
    navActor.x=transition.x;navActor.y=transition.y;
    navActor.moving=false;
    sculptEncounterController?.resetAnchor();
    navVisualLevel=navHeight();
    centerNavigationCamera();updateNavigationInfo(true);scheduleDraw();
    if(sculptPlayActive){
      await withSculptReadinessDeadlineV1(awaitSculptPlayArtReady);
      const questArrival=questProgressionClient?.enabled&&playOptions?.sessionId&&source?.areaId!==sculptWorldAreaId?
        {requestId:crypto.randomUUID(),fromAreaId:source.areaId,toAreaId:sculptWorldAreaId,portalId:portal.id}:null;
      if(!persistPlayNavigationCheckpoint({areaId:sculptWorldAreaId,x:navActor.x,y:navActor.y,...(questArrival?{questArrival}:{})}))
        throw Error('Arrivée non enregistrée');
      if(questArrival)pendingQuestArrival=questArrival.requestId;
    }
    if(!sculptPlayActive&&source===null&&sculptWorldDraft)testerQuestLocks.areaChanged(sculptWorldDraft,portal.sourceAreaId,portal.targetAreaId);
    if(sculptPlayActive&&questProgressionClient?.enabled){
      // The state request reconciles the durable native receipt even after reload.
      // Do not send a second independent arrival command or event identity.
      requestObjectInteractionState();
      scheduleQuestRespawnRefresh();
    }
    sculptWorldStatus('Passage franchi : '+sculptWorldArea().label+
      ' · arrivée par Spawn '+portal.targetSpawnId);
    const feedback=$('world-portal-feedback');
    // The native Portal button is the single persistent travel indicator.
    // A completed arrival is already shown by the new world; avoid a second
    // persistent success banner in Capture play. Errors remain visible.
    feedback.textContent='✓ Arrivée : '+(sculptWorldArea().label??sculptWorldAreaId);
    feedback.dataset.error='false';feedback.hidden=Boolean(sculptPlayActive);
    updateChampionArenaIdentity();
  }catch(error){
    if(source){
      try{
        if(sculptWorldAreaId!==source.areaId||!navigationTesting||!navActor){
          if(navigationTesting)setNavigationTesting(false,{keepMusic:true});
          mountWorldSculptArea(source.areaId,source.scene);
          setNavigationTesting(true,{keepMusic:true});
        }
        if(!navActor)throw Error('Acteur source indisponible');
        navActor.x=source.x;navActor.y=source.y;navActor.moving=false;
        navKeys.clear();sculptEncounterController?.resetAnchor();navVisualLevel=navHeight();
        centerNavigationCamera();updateNavigationInfo(true);scheduleDraw();
      }catch(rollbackError){console.error('Retour source impossible, checkpoint source conservé',rollbackError);}
    }
    sculptWorldStatus('Passage indisponible : '+error.message,true);
    const feedback=$('world-portal-feedback');
    feedback.textContent='Passage bloqué : '+error.message;
    feedback.dataset.error='true';feedback.hidden=false;
  }finally{
    if(overlay){
      if(navigationTesting&&navActor){releaseSculptGround();await arriveInSculpt3D(4000);}
      crossfade?.dispose();
      overlay.hidden=true;
      reportScopedPlayZoneLoadingV1(false);
    }
    sculptPortalLoading=false;sculpt3DArriving=false;
    releaseSculptGround();
    // Only the committed destination (or the restored source on rollback) owns the music.
    if(navigationTesting&&navActor)explorationSoundtrack.finishAreaTransition(sculptWorldArea()?.music,{allowPlayback:!sculptEncounterHost?.active});
    else explorationSoundtrack.stop();
  }
}
function persistPlayNavigationCheckpoint(explicitPosition=null){
  // pagehide receives an Event, not an authorized transition commit.
  const explicit=explicitPosition&&typeof explicitPosition.areaId==='string';
  if(sculptPortalLoading&&!explicit)return false;
  if(!sculptPlayActive||!navigationTesting||!navActor||!sculptWorldDraft)return false;
  try{
    const committed=playPositionWriter({
      currentAreaId:explicit?explicitPosition.areaId:sculptWorldAreaId,
      x:explicit?explicitPosition.x:navActor.x,y:explicit?explicitPosition.y:navActor.y,
      ...(explicit&&explicitPosition.questArrival?{questArrival:explicitPosition.questArrival}:{})
    });
    // An opt-in scoped consumer may observe the SAME canonical checkpoint.
    // The notification is never allowed to change the result of a save.
    try{
      emitExplorationPlayNavigationCommittedV1({
        target:window,navigation:committed
      });
    }catch(error){
      console.warn('Navigation du joueur enregistrée, notification indisponible',error);
    }
    const output=$('play-save-status');
    if(output){
      // A successful automatic checkpoint must not repeatedly toast over the map.
      // Errors remain visible through the existing native status owner.
      output.textContent=sculptPlayActive&&playOptions?'':'Partie enregistrée';
      output.dataset.error='false';
    }
    if($('play-location'))$('play-location').textContent='🌍 '+
      (sculptWorldArea()?.label||sculptWorldAreaId);
    return true;
  }catch(error){
    const output=$('play-save-status');
    if(output){output.textContent='Sauvegarde impossible : '+error.message;output.dataset.error='true';}
    console.error('Checkpoint de navigation refusé :',error);
    return false;
  }
}
async function installScopedSculptEncounters(world,allowedCreatureIds){
  if(!allowedCreatureIds?.length||!window.frameElement)return;
  let ready;
  try{
    ready=await requestAdventureCombatHostV1(window.frameElement,sculptCombatSessionId,'ready');
  }catch(error){
    console.warn('Rencontres Aventure indisponibles :',error.message);
    return;
  }
  if(ready?.ready!==true)return;
  const context={
    storage:window.sessionStorage,sessionId:sculptCombatSessionId,worldId:world.id,
    authorSha:sculptEncounterSourceBundle.authorSha,engineSha:sculptEncounterSourceBundle.engineSha,
    allowedCreatureIds
  };
  const party=readScopedAdventurePlayingPartyV1(context);
  if(!party)return;
  const release=await acquireAdventureEncounterLeaseV1(window.navigator.locks,sculptCombatSessionId);
  if(!release)throw Error('Cette partie Aventure est déjà ouverte dans un autre onglet');
  window.addEventListener('pagehide',release,{once:true});
  scopedEncounter={context,party,release,armed:false};
}
async function recoverScopedSculptEncounter(pending){
  if(!pending)return;
  if(pending.snapshot.context.areaId!==navigationEncounterArea().id||
     pending.returnState.areaId!==navigationEncounterArea().id)
    throw Error('Zone du combat en attente différente de la sauvegarde');
  if(pending.snapshot.opponents.some(member=>!scopedEncounter.context.allowedCreatureIds.includes(member.creatureId)))
    throw Error('Le combat en attente concerne un adversaire hors Bestiaire autorisé');
  if(pending.result){
    const receipt=await commitScopedSculptEncounter(pending);
    if(!consumeCombatResult(sculptCombatStorage,{sessionId:sculptCombatSessionId,receipt}))
      throw Error('Le journal du combat en attente n’a pas été acquitté');
    if(scopedEncounter.terminal){
      finishSculptEncounter(pending);
      return;
    }
    status('Résultat du combat récupéré · exploration reprise');
    return;
  }
  if(!sculptEncounterController.restore(pending.snapshot.encounterId))
    throw Error('Le combat en attente ne peut pas être rouvert');
  presentSculptEncounter(pending.snapshot,true);
}
async function installSculptPlayMode(access=sculptWorldAccess){
  if(!sculptPlayRequested)return;
  document.body.classList.add('sculpt-play-mode');
  const fail=error=>{
    releaseSculptGround();
    document.body.classList.add('sculpt-play-unavailable','sculpt-immersive');
    $('play-start-error').hidden=false;
    $('play-start-error-message').textContent=error.message;
    $('sculpt-play-boot-mask')?.setAttribute('hidden','');
    document.documentElement.classList.remove('sculpt-play-booting');
    if(playOptions&&window.parent!==window)window.parent.postMessage({
      schema:'gensrpg.exploration.play.failed.v1',
      sessionId:playOptions.sessionId,message:error.message
    },window.location.origin);
    console.error('Lancement Jouer refusé :',error);
  };
  try{
    const world=playOptions?await resolveScopedPlayWorldV1({
      storage:worldStorage,universeId:sculptUniverseId,sessionId:playOptions.sessionId,
      legacyStorage:window.localStorage,
      loadCandidates:async id=>{
        const author=access??await openSculptAuthoringAccess();
        const draft=await author.readDraft();
        if(draft?.id===id){
          // Direct lab play can start from an unarchived exact draft.
          const fingerprint=playWorldFingerprint(draft);
          const key=explorationPlayNavigationKey(playOptions.sessionId);
          const saved=JSON.parse(worldStorage.getItem(key)??(sculptUniverseId!==null?window.localStorage.getItem(key):null));
          if(fingerprint===saved?.worldFingerprint)return [draft];
        }
        return author.readPlayCandidates(id);
      }
    }):await access.readDraft();
    if(!world)throw Error('Aucun monde enregistré : crée-le dans World Builder avant de jouer.');
    assertSculptWorldGraphicsAvailableV1(world,sculptGraphics);
    const checkpoint=readExplorationPlay(worldStorage,world,playOptions);
    if(!checkpoint)throw Error('Aucune partie : reviens à Nouvelle partie.');
    // GenSRPG sends ONLY a short-lived projection of the true Combat
    // Bestiary. The native Exploration provider retains every actual
    // creature/element/spawnChance definition, and never invents an entry.
    // Without a grant, keep *all* real-play encounters disabled.
    if(playOptions&&sculptEncounterSourceBundle&&sculptEncounterSource){
      const ids=readScopedAdventurePublishedEncountersV1({
        storage:window.sessionStorage,
        sessionId:playOptions.sessionId,worldId:world.id,
        authorSha:sculptEncounterSourceBundle.authorSha,
        engineSha:sculptEncounterSourceBundle.engineSha
      });
      sculptEncounterCatalog=createCaptureCreatureCatalogProvider(
        sculptEncounterSource,{allowedCreatureIds:ids??[]});
      sculptPlayPublishedCount=ids?.length??0;
      await installScopedSculptEncounters(world,ids);
      if(ids===null)
        console.warn('Rencontres GenSRPG verrouillées : autorisation du Bestiaire officiel absente');
    }
    // Single world, scene, camera, renderer and collision authority: NO new
    // scene graph, competing world graph or authored area copy in save.
    freezeSculptPlayWorldV1(world); // Only the validated gameplay document, never the author draft.
    sculptWorldDraft=world;
    questWorldFingerprint=checkpoint.worldFingerprint;
    pendingQuestArrival=checkpoint.questArrival?.requestId??null;
    if(world.questProgression||world.areas.some(a=>a.objects.some(o=>['pickup','destroy'].includes(o.overrides?.interaction?.action))))
     questProgressionClient=createQuestProgressionClientV1({world,sessionId:playOptions?.sessionId,worldFingerprint:questWorldFingerprint,
      resolveAssetName:id=>activeSculptObjectCatalog().get(id)?.label??null});
    sculptEncounterConfig=world.encounterConfig;
    document.body.classList.add('world-area-editing');
    sculptGroundHeld=await sculptGroundStore.has(sculptGroundSlot(checkpoint.currentAreaId));
    mountWorldSculptArea(checkpoint.currentAreaId);
    // Selection is owned by GenSRPG, visual definitions/media by Exploration.
    // A missing grant preserves old standalone/Jouer saves. A requested but
    // missing/corrupted hero MUST fail visibly, never silently use demo art.
    if(playOptions){
      const selectedId=readScopedAdventureHeroSelectionV1({
        storage:window.sessionStorage,
        sessionId:playOptions.sessionId,worldId:world.id
      });
      if(selectedId)await installAuthoredHeroMapActor(selectedId);
      sculptPlayHeroDisplayName=readScopedAdventureHeroDisplayNameV1({
        storage:window.sessionStorage,
        sessionId:playOptions.sessionId,worldId:world.id
      });
    }
    await ensureDefaultHeroMapActor();
    playPositionWriter=createExplorationPlayProgressWriter(worldStorage,world,playOptions);
    sculptPlayActive=true;
    sculptNeighborWarmup.rememberActive(sculptNeighborContext());
    setImmersive(true);
    setNavigationTesting(true);
    if(!navigationTesting||!navActor)
      throw Error('Aucun emplacement de marche praticable dans cette carte.');
    const pending=scopedEncounter?readCombatHandoff(sculptCombatStorage,{sessionId:sculptCombatSessionId}):null;
    let point={...navActor,x:pending?.returnState.x??checkpoint.x,y:pending?.returnState.y??checkpoint.y};
    let recoveredPosition=false;
    if(isBlocked(navigationWorld(),point,point.x,point.y,undefined,navigationContext({restoring:true}))){
      if(pending)throw Error('Position du combat en attente bloquée : journal conservé.');
      const fallback=navigationSpawn();
      if(!fallback)throw Error('Position sauvegardée bloquée : aucun emplacement praticable.');
      point=fallback;recoveredPosition=true;
    }
    navActor.x=point.x;navActor.y=point.y;navActor.moving=false;
    navVisualLevel=navHeight();
    centerNavigationCamera();updateNavigationInfo(true);scheduleDraw();
    if(pending)await recoverScopedSculptEncounter(pending);
    if(scopedEncounter?.terminal)return;
    if(scopedEncounter)scopedEncounter.armed=true;
    if(scopedEncounter?.armed&&!navTrainerArrivalPending)navTrainerReadinessPending=true;
    // C4: only Exploration renders the guests. The Capture parent can
    // notify this same-origin window of RLS-verified visual positions.
    if(playOptions&&checkpoint.worldFingerprint){
     sculptPeerProjection=createExplorationPeerVisualProjectionV1({
      sessionId:playOptions.sessionId,
      worldId:world.id,worldFingerprint:checkpoint.worldFingerprint
     });
     window.addEventListener(EXPLORATION_PEER_SNAPSHOT_EVENT_V1,
      acceptExplorationPeerSnapshot);
     const peerReady=Object.freeze({
      schema:EXPLORATION_PEER_RECEIVER_READY_EVENT_V1,version:1,
      sessionId:playOptions.sessionId,worldId:world.id,
      worldFingerprint:checkpoint.worldFingerprint
     });
     window.__sculptPeerReceiverReadyV1=peerReady;
     window.dispatchEvent(new CustomEvent(
      EXPLORATION_PEER_RECEIVER_READY_EVENT_V1,{detail:peerReady}
     ));
     window.addEventListener('pagehide',()=>{
      window.removeEventListener(EXPLORATION_PEER_SNAPSHOT_EVENT_V1,
       acceptExplorationPeerSnapshot);
      sculptPeerProjection?.dispose();sculptPeerProjection=null;
      window.__sculptPeerReceiverReadyV1=null;
     },{once:true});
    }
    requestObjectInteractionState();updateNpcInteraction();updateSculptObjectInteraction();
    $('play-menu-button').hidden=false;
    // Capture already presents the selected world outside the playfield.
    // Keep the location read-only for standalone Explorer, not as a second HUD.
    $('play-location').hidden=Boolean(playOptions);
    $('play-location').textContent='🌍 '+(sculptWorldArea()?.label||sculptWorldAreaId);
    const returnToTitle=()=>{
      if(!persistPlayNavigationCheckpoint())return false;
      if(playOptions&&window.parent!==window){
        window.parent.postMessage({
          schema:'gensrpg.exploration.play.return-title.v1',
          sessionId:playOptions.sessionId
        },window.location.origin);
      }else window.location.assign(playOptions?
        './play.html?adventureSession='+encodeURIComponent(playOptions.sessionId):
        './play.html');
      return true;
    };
    $('play-menu-button').addEventListener('click',()=>{
      if(playOptions&&window.parent!==window){
        // One native Explorer menu trigger. The Capture parent owns menu
        // presentation, fullscreen, result UI and the existing return contract.
        window.parent.postMessage({
          schema:'gensrpg.exploration.play.open-menu.v1',
          sessionId:playOptions.sessionId,
          areaLabel:sculptWorldArea()?.label??sculptWorldAreaId,
          view:sculpt3D.settings()
        },window.location.origin);
      }else returnToTitle();
    });
    // Only this Exploration owner can commit the navigation position before
    // its Capture host closes the native iframe. No fake pagehide or direct DOM call.
    window.addEventListener('message',event=>{
      if(event.origin!==window.location.origin||event.source!==window.parent||
         event.data?.sessionId!==playOptions?.sessionId)return;
      if(event.data.schema==='gensrpg.capture.v2.save-and-title.v1')
        returnToTitle();
      else if(event.data.schema==='gensrpg.capture.v2.party-refresh.v1'&&
              scopedEncounter&&!sculptPendingEncounter){
        const latest=readScopedAdventurePlayingPartyV1(scopedEncounter.context);
        if(latest){
          const recovered=scopedEncounter.party.active.hp===0&&latest.active.hp!==0;
          scopedEncounter.party=latest;
          if(recovered&&!navTrainerArrivalPending)navTrainerReadinessPending=true;
        }
      }
    });
    window.addEventListener('pagehide',persistPlayNavigationCheckpoint,{once:true});
    window.__sculptPlayProbe=()=>Object.freeze({
      active:sculptPlayActive,worldId:sculptWorldDraft?.id??null,
      heroDefinitionId:sculptPlayHeroDefinitionId,
      heroDisplayName:sculptPlayHeroDisplayName,
      heroVisualPrepared:!!navigationActorPreparer.get(navigationActorVisual.assetId),
      areaId:sculptWorldAreaId,playing:navigationTesting,
      decorPortionsEnabled:sculptDecorPortionsEnabled(),
      areaPreload:sculptAreaPreloadStatus,
      creatorCameraAngle:sculptCreatorCameraAngle,
      zoomAdjustable:!$('navigation-camera-zoom').disabled,
      actor:navActor?{x:navActor.x,y:navActor.y}:null,
      remoteActors:sculptPeerProjection?.forArea(sculptWorldAreaId).length??0,
      remoteActorPaints:explorationPeerPaints,
      editorHidden:$('mode-ground').getClientRects().length===0,
      menuVisible:!$('play-menu-button').hidden
    });
    // The same native image/cache owner controls readiness. Do not send
    // "play.ready" while terrain, routes or visible object art can still pop in.
    await withSculptReadinessDeadlineV1(awaitSculptPlayArtReady);
    if(recoveredPosition&&!persistPlayNavigationCheckpoint())throw Error('Position récupérée non enregistrée');
    await arriveInSculpt3D(9000);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const cover=$('sculpt-play-boot-mask');
      if(cover)cover.hidden=true;
      document.documentElement.classList.remove('sculpt-play-booting');
      sculpt3DArriving=false;
      if(playOptions&&window.parent!==window)window.parent.postMessage({
        schema:'gensrpg.exploration.play.ready.v1',
        sessionId:playOptions.sessionId,worldId:world.id,
        areaId:sculptWorldAreaId
      },window.location.origin);
    }));
  }catch(error){
    scopedEncounter?.release();
    scopedEncounter=null;
    sculptPlayActive=false;
    fail(error);
  }
}
export async function installSculptWorldAreaEditing(access=sculptWorldAccess){
  if(new URLSearchParams(window.location.search).get('worldAssembler')!=='1')return;
  document.body.classList.add('world-area-editing');
  $('world-workspace-tabs').hidden=false;
  // Preserve the single canonical preset library after moving the waypoint
  // inspector to Objets. A hidden legacy panel must never hide card presets.
  $('object-controls').appendChild($('sculpt-map-preset-panel'));
  $('sculpt-map-preset-panel').open=false;
  $('world-area-portal-panel').open=false;
  const requestedAreaId=new URLSearchParams(window.location.search).get('areaId');
  // The handoff is intentionally consumed once. On a page refresh we
  // restore from the SAME canonical world document saved by World Builder,
  // never from an independent Sculpt scene or parallel WorldGraph.
  let transfer=null,initialSaved=null,loadError=null,confirmedDeparture=false;
  try{
    if(sculptUniverseId!==null&&!(await access.list()).length)
      throw Error('Univers sans WorldDocument natif : aucune scène historique ouverte');
    initialSaved=await access.readDraft();
    transfer=await access.readHandoff();
    if(transfer&&initialSaved&&JSON.stringify(createWorldBuilderDraft(transfer.document))!==JSON.stringify(createWorldBuilderDraft(initialSaved)))
      throw Error('Transfert de carte périmé : reviens au monde enregistré, aucune carte modifiée');
    if(!transfer&&initialSaved&&requestedAreaId&&initialSaved.areas.some(a=>a.id===requestedAreaId))
      transfer={document:initialSaved,areaId:requestedAreaId};
    if(transfer)assertSculptWorldGraphicsAvailableV1(transfer.document,sculptGraphics);
  }catch(error){loadError=error;transfer=null;}
  if(!transfer){
    const unavailable=$('world-area-unavailable');
    unavailable.hidden=false;
    $('world-area-unavailable-message').textContent=
      (loadError?loadError.message+' · ':'Le contexte World Builder est absent. ')+
      'Reviens au panneau Monde pour sélectionner une carte.';
    $('world-area-unavailable-return').addEventListener('click',()=>
      window.location.assign('./world-assembler.html'+(sculptUniverseId?'?universe='+encodeURIComponent(sculptUniverseId):'')));
    $('world-area-unavailable-create').addEventListener('click',()=>
      window.location.assign('./world-assembler.html?createArea=1'+(sculptUniverseId?'&universe='+encodeURIComponent(sculptUniverseId):'')));
    document.body.classList.add('world-area-unavailable');
    sculptWorldStatus('Session World Builder absente. Retourne au constructeur de mondes.',true);
    return;
  }
  sculptWorldDraft=transfer.document;sculptWorldAreaId=transfer.areaId;
  // Exactly the same owner/transport seam as World Builder. Presets and
  // gameplay checkpoints retain their own existing storage keys.
  sculptWorldPersistence=createSculptWorldPersistenceV1({initialDocument:initialSaved,
    commit:(document,expected)=>access.saveDraft(document,expected),
    commitOnUnload:access.durable?null:(document,expected)=>access.saveDraftOnUnload(document,expected),
    onTransition:active=>{if(access.durable)document.body.inert=active;}});
  const externalBackup=installWorldExternalBackupPanelV1({root:window,captureDocument:()=>{
    // Never snapshot live play/navigation or a failed mount as authored data.
    if(!sculptWorldAreaMounted||sculptPlayRequested||navigationTesting)return null;
    return snapshotCurrentSculptWorldArea();
  }});
  window.addEventListener('pagehide',()=>externalBackup.dispose(),{once:true});
  $('world-area-portal-panel').hidden=false;
  $('new-map-toggle').disabled=false; // dimensions locked inside confirmation, scene reset allowed
  $('import').disabled=true; // standalone Sculpt scene cannot replace a world document
  $('new-map-toggle').textContent='🗺 Réinitialiser carte';
  $('new-map-toggle').title='Créer une carte vierge de même taille sans supprimer les passages';
  // This is a *download*, never a second saved world, autosave key or
  // alternative Portal graph. Even an invalid Portal must not cost an hour
  // of terrain editing. Preserve the raw identities and all other Areas.
  function downloadWorldSculptRecovery(){
    if(!sculptWorldAreaMounted)throw Error('Aucune WorldArea éditée à récupérer');
    const snapshot=snapshotSculptWorldAreaForRecovery(
      sculptWorldDraft,sculptWorldAreaId,captureSculptArea(),sculptGraphicContext());
    const recovery={...snapshot,
      areas:snapshot.areas.map(a=>a.id===sculptWorldAreaId
        ?{...a,encounters:sculptExteriorEncounters}:a),
      encounterConfig:sculptEncounterConfig};
    const json=JSON.stringify(recovery,null,2)+'\n';
    const blob=new Blob([json],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    const worldId=String(recovery.id??'monde').replace(/[^a-z0-9_-]+/gi,'-');
    const name=worldId+'.world-recovery.json';
    try{
      link.href=url;link.download=name;document.body.append(link);link.click();
    }finally{
      link.remove();URL.revokeObjectURL(url);
    }
    return name;
  }
  function persistCurrentWorldSculpt(){
    // A legacy WorldArea which could not be mounted is read-only. Its canonical
    // original world data is persisted intact; the independent demo canvas is NEVER
    // serialized into the user's zone.
    if(sculptWorldAreaMounted)commitCurrentSculptWorldArea();
    // The single world document is written into its canonical storage key.
    // No independent map/scene key or duplicate portal owner is introduced.
    return sculptWorldDraft;
  }
  async function saveAndReturnWorldArea({newArea=false}={}){
    if(sculptWorldPersistence.transitioning)return;
    try{
      await sculptWorldPersistence.transition(async save=>{
      await save(persistCurrentWorldSculpt());
      await access.writeHandoff(sculptWorldDraft,sculptWorldAreaId);
      confirmedDeparture=true;
      window.location.assign('./world-assembler.html?return=1&portalUi=compact1&marker=visible2&maps=presets3'+
        (newArea?'&createArea=1':'')+(sculptUniverseId?'&universe='+encodeURIComponent(sculptUniverseId):''));
      });
    }catch(error){
      confirmedDeparture=false;
      let message='Enregistrement bloqué : '+error.message;
      try{
        const file=downloadWorldSculptRecovery();
        message+=' · Copie de secours '+file+' téléchargée (NON validée). '+
          'Conserve ce fichier et ne ferme pas la carte avant de le vérifier.';
      }catch(recoveryError){
        message+=' · Export de secours impossible : '+recoveryError.message+
          '. Garde cette page ouverte et utilise Exporter scène JSON.';
      }
      sculptWorldStatus(message,true);
      const feedback=$('world-portal-feedback');
      feedback.textContent=message;
      feedback.dataset.error='true';feedback.hidden=false;
    }
  }
  $('world-area-unavailable-return').addEventListener('click',()=>saveAndReturnWorldArea());
  $('world-area-unavailable-create').addEventListener('click',()=>saveAndReturnWorldArea({newArea:true}));
  $('world-area-return').addEventListener('click',()=>saveAndReturnWorldArea());
  $('world-area-return-house').addEventListener('click',async()=>{
    try{
      const house=worldInteriorHouseExit(sculptWorldDraft,sculptWorldAreaId);
      if(!house)throw Error('Cette zone ne possède pas de porte extérieure liée');
      await sculptWorldPersistence.transition(async save=>{
      await save(persistCurrentWorldSculpt());
      mountWorldSculptArea(house.outsideAreaId);
      status('Retour extérieur : carte maison retrouvée, portes et étages conservés.');
      });
    }catch(error){sculptWorldStatus('Retour impossible : '+error.message,true);}
  });
  $('world-workspace-world').addEventListener('click',()=>saveAndReturnWorldArea());
  $('world-workspace-return-float').addEventListener('click',()=>saveAndReturnWorldArea());
  $('world-area-create-another').addEventListener('click',()=>saveAndReturnWorldArea({newArea:true}));
  // The header World Builder link must never silently discard pending edits.
  document.querySelector('.world-entry-links a[href="./world-assembler.html"]')
    ?.addEventListener('click',event=>{
      event.preventDefault();
      saveAndReturnWorldArea();
    });
  // Texture choices come from the ONE official material registry. No URLs
  // entered by hand and no duplicate asset library inside the portal tool.
  const textures=registry.list().filter(m=>m.kind==='surface'&&m.assets?.base&&
    resolveMaterialAsset(m.assets.base));
  $('object-waypoint-marker-texture').replaceChildren(...textures.map(m=>new Option(m.label,m.id)));
  $('object-waypoint-marker-mode').addEventListener('change',()=>{
    $('object-waypoint-marker-texture-row').hidden=
      $('object-waypoint-marker-mode').value!=='texture';
  });
  $('object-waypoint-marker-save').addEventListener('click',()=>{
    if(!selectedWaypointKey?.startsWith('portal:'))return;
    try{
      const mode=$('object-waypoint-marker-mode').value;
      sculptWorldDraft=setSculptWorldPortalAppearance(sculptWorldDraft,
        selectedWaypointKey.slice(7),{
          mode,textureMaterialId:$('object-waypoint-marker-texture').value,
          radius:Number($('object-waypoint-marker-radius').value)
        });
      refreshSculptWorldPanel();scheduleDraw();
      sculptWorldStatus('Apparence enregistrée : '+(mode==='hidden'?'invisible en jeu':
        mode==='shadow'?'ombre noire':mode==='texture'?'texture du catalogue':'cercle classique')+
        (isManualBuildingPortal(sculptWorldDraft,sculptWorldDraft.portals.find(p=>p.id===selectedWaypointKey.slice(7)))
          ?'. Passage manuel à proximité.':'. Le passage automatique reste actif.'));
    }catch(error){sculptWorldStatus(error.message,true);}
  });
  $('object-waypoint-select').addEventListener('change',()=>{
    selectedWaypointKey=$('object-waypoint-select').value;
    syncObjectWaypoints();scheduleDraw();
  });
  $('object-waypoint-place').addEventListener('click',()=>{
    const key=selectedWaypointKey;
    if(!key)return;
    const mode=key.startsWith('portal:')?'portal':'spawn';
    sculptWorldPortalPlacement=sculptWorldPortalPlacement===mode?null:mode;
    if(sculptWorldPortalPlacement){
      if(mode==='portal')$('world-area-portal-select').value=key.slice(7);
      else $('world-area-spawn-select').value=key.slice(6);
      sculptWorldStatus('Touche le sol pour placer ce repère. Aucun X/Y à saisir.');
    }else sculptWorldStatus('Placement annulé, rien n’a été déplacé.');
    refreshSculptWorldPanel();
  });
  $('object-waypoint-create-button').addEventListener('click',()=>{
    $('world-area-passages-target').value=$('object-waypoint-target').value;
    $('world-area-passages-create').click();
    if(sculptWorldPortalPlacement==='new-portal')
      sculptWorldStatus('Touche l’emplacement de la sortie, retour créé automatiquement.');
  });
  $('object-waypoint-destination').addEventListener('click',()=>{
    if(!selectedWaypointKey?.startsWith('portal:'))return;
    $('world-area-portal-select').value=selectedWaypointKey.slice(7);
    $('world-area-edit-destination').click();
  });
  $('object-waypoint-arrival-select').addEventListener('change',syncObjectWaypoints);
  $('object-waypoint-arrival-place').addEventListener('click',()=>{
    if(navigationTesting){
      sculptWorldStatus('Quitte Tester avant de déplacer une arrivée.',true);return;
    }
    const id=$('object-waypoint-arrival-select').value;
    const arrival=describeWorldAreaIncomingPortalsForEditorV1(
      sculptWorldDraft,sculptWorldAreaId).find(link=>link.portalId===id);
    if(!arrival||!arrival.editable){
      sculptWorldStatus('Arrivée non déplaçable : choisis un passage libre.',true);return;
    }
    try{
      // Split a legacy shared Spawn ONLY on explicit authoring action.
      // No other incoming Portal, saved world-start or building door is moved.
      const next=arrival.shared?
        ensureWorldPortalIndependentArrivalV1(sculptWorldDraft,id):sculptWorldDraft;
      const targetPortal=next.portals.find(portal=>portal.id===id);
      if(!targetPortal||targetPortal.targetAreaId!==sculptWorldAreaId)
        throw Error('Cette arrivée ne correspond plus au passage sélectionné');
      // The decorative fringe captures pointer taps ahead of waypoint placement.
      // Leave its brush mode cleanly before asking for an arrival location.
      if(fringeEditing){
        fringeEditing=false;
        $('scenery-fringe-toggle').checked=false;
        updateHistoryButtons();
      }
      sculptWorldDraft=next;
      $('world-area-spawn-select').value=targetPortal.targetSpawnId;
      selectedWaypointKey='spawn:'+targetPortal.targetSpawnId;
      sculptWorldPortalPlacement='spawn';
      refreshSculptWorldPanel();
      sculptWorldStatus('🔵 Arrivée depuis '+arrival.label.slice(7)+
        ' : touche le sol à l’endroit où le héros doit apparaître. Les autres arrivées restent inchangées.');
    }catch(error){sculptWorldStatus(error.message,true);}
  });
  $('world-area-portal-select').addEventListener('change',refreshSculptWorldPanel);
  $('world-area-spawn-select').addEventListener('change',refreshSculptWorldPanel);
  $('world-area-passages-create').addEventListener('click',()=>{
    if(navigationTesting){sculptWorldStatus('Quitte Tester pour créer un passage.',true);return;}
    if(sculptWorldPortalPlacement==='new-portal'){
      sculptWorldPortalPlacement=null;sculptWorldPendingPassageTarget=null;
      refreshSculptWorldPanel();sculptWorldStatus('Création annulée. Aucun passage ajouté.');return;
    }
    const target=$('world-area-passages-target').value;
    if(!sculptWorldDraft.areas.some(a=>a.id===target&&a.kind==='exterior'&&a.spawns?.length)){
      sculptWorldStatus('Choisis une destination jouable avec un point d’arrivée.',true);return;
    }
    // A decorative-brush gesture otherwise captures the tap first.
    // Leave authored fringe and its undo stack untouched.
    if(fringeEditing){
      fringeEditing=false;
      $('scenery-fringe-toggle').checked=false;
      updateHistoryButtons();
    }
    sculptWorldPendingPassageTarget=target;
    sculptWorldPortalPlacement='new-portal';
    $('world-area-portal-panel').open=false;
    refreshSculptWorldPanel();
    sculptWorldStatus('Touche le sol à l’endroit où placer la sortie vers la carte choisie.');
  });
  $('world-area-marker-pick').addEventListener('click',()=>{
    if(navigationTesting){sculptWorldStatus('Quitte Tester avant de sélectionner un repère.',true);return;}
    sculptWorldPortalPlacement=sculptWorldPortalPlacement==='select'?null:'select';
    if(sculptWorldPortalPlacement)$('world-area-portal-panel').open=false;
    refreshSculptWorldPanel();
    sculptWorldStatus(sculptWorldPortalPlacement
      ?'Touche un cercle SORTIE, ARRIVÉE ou DÉPART pour le sélectionner.':'Sélection annulée.');
  });
  $('world-area-spawn-select-start').addEventListener('click',()=>{
    if(sculptWorldAreaId!==sculptWorldDraft.initialAreaId){
      sculptWorldStatus('Ouvre d’abord la zone marquée ★ Départ dans le World Builder.',true);return;
    }
    try{
      // A door-linked old start remains intact; add an automatically-ID'd
      // movable initial Spawn rather than detaching the building's doorway.
      sculptWorldDraft=ensureFreeWorldInitialSpawnV1(sculptWorldDraft);
      refreshSculptWorldPanel();
      $('world-area-spawn-select').value=sculptWorldDraft.initialSpawnId;
      sculptWorldPortalPlacement='spawn';
      $('world-area-portal-panel').open=false;
      refreshSculptWorldPanel();
      sculptWorldStatus('★ Touche le nouveau départ sur la carte jouable (terrain sec).');
    }catch(error){sculptWorldStatus(error.message,true);}
  });
  $('world-area-edit-destination').addEventListener('click',async()=>{
    const portal=currentWorldPortal();
    if(!portal){sculptWorldStatus('Sélectionne d’abord une sortie.',true);return;}
    try{
      await sculptWorldPersistence.transition(async save=>{
      await save(persistCurrentWorldSculpt());
      const target=portal.targetAreaId;
      if(!sculptWorldDraft.areas.some(a=>a.id===target))throw Error('Zone cible indisponible');
      await access.writeHandoff(sculptWorldDraft,target);
      const url=new URL(window.location.href);
      url.searchParams.set('worldAssembler','1');
      url.searchParams.set('areaId',target);
      // Editor focus only: the paired door is the effective arrival owner.
      const reverse=buildingDoorCounterpart(sculptWorldDraft,portal);
      url.searchParams.delete('arrivalPortalId');
      url.searchParams.delete('arrivalSpawnId');
      if(reverse)url.searchParams.set('arrivalPortalId',reverse.id);
      else url.searchParams.set('arrivalSpawnId',portal.targetSpawnId);
      confirmedDeparture=true;
      window.location.assign(url.href);
      });
    }catch(error){confirmedDeparture=false;sculptWorldStatus('Zone cible : '+error.message,true);}
  });
  for(const [id,mode] of [
    ['world-area-portal-place','portal'],['world-area-spawn-place','spawn']]){
    $(id).addEventListener('click',()=>{
      if(navigationTesting){sculptWorldStatus('Quitte le mode Tester avant de poser le point.',true);return;}
      sculptWorldPortalPlacement=sculptWorldPortalPlacement===mode?null:mode;
      if(sculptWorldPortalPlacement)$('world-area-portal-panel').open=false;
      refreshSculptWorldPanel();
      sculptWorldStatus(sculptWorldPortalPlacement
        ?'Touche directement l’emplacement voulu sur le terrain 2,5D.'
        :'Placement annulé.');
    });
  }
  $('world-area-portal-label-save').addEventListener('click',()=>{
    const portal=currentWorldPortal();
    if(!portal){sculptWorldStatus('Aucun passage à nommer dans cette zone',true);return;}
    try{
      sculptWorldDraft=setSculptWorldPortalLabel(sculptWorldDraft,portal.id,
        $('world-area-portal-label').value);
      refreshSculptWorldPanel();
      sculptWorldStatus('Nom du repère SORTIE enregistré sur le Portal.');
    }catch(error){sculptWorldStatus(error.message,true);}
  });
  $('world-area-portal-save').addEventListener('click',()=>{
    try{commitSculptWorldPortal({
      x:Number($('world-area-portal-x').value),
      y:Number($('world-area-portal-y').value)
    });}catch(error){sculptWorldStatus(error.message,true);}
  });
  $('world-area-spawn-save').addEventListener('click',()=>{
    try{commitSculptWorldSpawn({
      x:Number($('world-area-spawn-x').value),
      y:Number($('world-area-spawn-y').value)
    });}catch(error){sculptWorldStatus(error.message,true);}
  });
  // Durable editing never relies on an asynchronous pagehide transaction.
  // Observe completed authoring interactions; canonical capture excludes play.
  let scheduleInitialWorldSave=()=>{};
  if(access.durable){
    const output=$('world-storage-status');output.hidden=false;
    const autosave=installSculptWorldAutosaveV1({persistence:sculptWorldPersistence,root:window,
      capture:()=>snapshotCurrentSculptWorldArea(),
      canSave:()=>sculptWorldAreaMounted&&!navigationTesting&&!sculptPlayRequested,
      onState:(state,error)=>{output.textContent=state==='saved'?'✓ Carte sauvegardée':state==='error'?
        '⚠ Enregistrement non confirmé : '+error.message:'Modifications à enregistrer…';}});
    const edited=()=>{if(sculptWorldAreaMounted&&!sculptPlayRequested&&!navigationTesting&&!sculptWorldPersistence.transitioning)autosave.schedule();};
    scheduleInitialWorldSave=edited;
    for(const event of ['pointerup','change','input','click','keyup'])document.addEventListener(event,edited);
    window.addEventListener('beforeunload',event=>{
      // A confirmed explicit departure has saved the exact snapshot and
      // validated the handoff. The transition blocks further input.
      if(confirmedDeparture)return;
      let dirty=sculptWorldPersistence.busy;
      if(!dirty&&sculptWorldAreaMounted&&!navigationTesting){
        try{dirty=JSON.stringify(snapshotCurrentSculptWorldArea())!==JSON.stringify(sculptWorldPersistence.confirmed);}
        catch{dirty=true;}
      }else if(!dirty)dirty=autosave.pending;
      if(dirty){event.preventDefault();event.returnValue='';}
    });
    window.addEventListener('pagehide',()=>{autosave.dispose();for(const event of ['pointerup','change','input','click','keyup'])document.removeEventListener(event,edited);},{once:true});
  }else{
    // Legacy synchronous owner only, until the coordinated cutover.
    window.addEventListener('pagehide',()=>{
      try{if(!sculptWorldPersistence.busy)sculptWorldPersistence.flushOnUnload(persistCurrentWorldSculpt());}
      catch(error){console.warn('WorldArea non sauvegardée au changement de page :',error);}
    },{once:true});
  }
  try{
    mountWorldSculptArea(transfer.areaId);
    const questRoot=$('map-quick-quest'),questButton=$('mode-quests');
    sculptMapQuestEditor=mountWorldQuickQuestV1({
      root:questRoot,readAreaId:()=>sculptWorldAreaId,
      readWorld:()=>snapshotCurrentSculptWorldArea(),catalog:activeSculptObjectCatalog(),
      apply:async command=>{
        if(!sculptWorldAreaMounted||sculptPlayRequested||navigationTesting)throw Error('Édition de carte inactive.');
        return sculptWorldPersistence.transition(async save=>{
          const next=command(snapshotCurrentSculptWorldArea());
          await save(next);sculptWorldDraft=next;return true;
        });
      }
    });
    questButton.hidden=false;
    questButton.addEventListener('click',()=>{
      if(questRoot.open){questRoot.open=false;return;}
      questRoot.hidden=false;questRoot.open=true;
    });
    questRoot.addEventListener('toggle',()=>{
      questRoot.hidden=!questRoot.open;
      questButton.setAttribute('aria-expanded',String(questRoot.open));
    });
    const zoneRoot=$('map-zone-events'),zoneButton=$('mode-zone-events');
    if(zoneRoot&&zoneButton){
      sculptMapZoneEditor=mountSculptZoneEventsV1({
        root:zoneRoot,readWorld:()=>sculptWorldDraft,
        readAreaId:()=>activeInteriorId??sculptWorldAreaId,
        listCreatures:()=>sculptEncounterCatalog?.listCreatures()??[],
        listTrainers:()=>npcActorsWithDefinitions().filter(a=>a.npc?.kind==='trainer')
          .map((a,i)=>({id:a.id,label:a.npc.name||'Dresseur '+(i+1)})),
        redraw:scheduleDraw,notify:status,
        apply:async command=>{
          if(!sculptWorldAreaMounted||sculptPlayRequested||navigationTesting)throw Error('Édition de carte inactive.');
          return sculptWorldPersistence.transition(async save=>{
            const next=command(snapshotCurrentSculptWorldArea());
            await save(next);sculptWorldDraft=next;return true;
          });
        }
      });
      zoneButton.hidden=false;
      zoneButton.addEventListener('click',()=>{
        if(zoneRoot.open){zoneRoot.open=false;return;}
        questRoot.open=false;zoneRoot.hidden=false;zoneRoot.open=true;
      });
      zoneRoot.addEventListener('toggle',()=>{
        zoneRoot.hidden=!zoneRoot.open;
        zoneButton.setAttribute('aria-expanded',String(zoneRoot.open));
      });
    }
    const arrivalParams=new URL(window.location.href).searchParams;
    if(arrivalParams.get('tool')==='encounters')setSculptEncounterEditorOpen(true);
    const arrivalId=arrivalParams.get('arrivalSpawnId');
    const arrivalPortal=worldOutboundPortals().find(p=>p.id===arrivalParams.get('arrivalPortalId')&&buildingDoorCounterpart(sculptWorldDraft,p));
    const selectedArrival=sculptWorldArea().spawns.find(p=>p.id===arrivalId);
    if(arrivalPortal){
      $('world-area-portal-select').value=arrivalPortal.id;
      selectedWaypointKey='portal:'+arrivalPortal.id;
      sculptWorldPortalPlacement='portal';
      $('world-area-portal-panel').open=false;
      refreshSculptWorldPanel();
      sculptWorldStatus('Touche le terrain pour déplacer le repère partagé de la porte (entrée et sortie).');
    }else if(selectedArrival&&!selectedArrival.anchor){
      $('world-area-spawn-select').value=selectedArrival.id;
      sculptWorldPortalPlacement='spawn';
      $('world-area-portal-panel').open=false;
      refreshSculptWorldPanel();
      sculptWorldStatus('Touche le terrain pour placer l’arrivée de ce passage. La destination est déjà reliée.');
    }else if(selectedArrival?.anchor){
      sculptWorldStatus('Arrivée liée à une porte : modifie sa position sur le bâtiment.',true);
    }else sculptWorldStatus('WorldArea '+sculptWorldArea().label+
      ' chargée : place ses passages, teste-les, puis enregistre le monde.');
    // Mount may materialize a newly created area's canonical terrain. Commit
    // that initial projection through the same autosave even without a click.
    // Unchanged documents are skipped by the existing autosave coordinator.
    scheduleInitialWorldSave();
  }catch(error){
    // A legacy/oversized Area must not display the separate demo terrain as if
    // it were the user's editable map; navigation remains possible.
    document.body.classList.add('world-area-unavailable');
    $('world-area-portal-panel').hidden=true;
    $('new-map-toggle').disabled=true;
    $('world-area-unavailable').hidden=false;
    $('world-area-unavailable-message').textContent=
      'Cette ancienne zone ('+sculptWorldArea().width+' × '+sculptWorldArea().height+
      ' unités) ne peut pas encore s’ouvrir en 2,5D. '+error.message+
      ' Son contenu n’a pas été modifié. Reviens au Monde, ou crée une nouvelle carte de taille compatible.';
    sculptWorldStatus('Zone non ouvrable en 2,5D : '+error.message+
      ' · carte et liens conservés, retour au Monde disponible.',true);
  }
  window.__sculptWorldProbe=()=>Object.freeze({
    inspectorOpen:$('world-area-portal-panel').open,
    fullscreenActive:document.body.classList.contains('sculpt-immersive'),
    fullscreenActionVisible:!$('fullscreen-toggle').hidden,
    enabled:!!sculptWorldDraft,areaId:sculptWorldAreaId,
    areaKind:sculptWorldArea()?.kind??null,
    siteKind:sculptWorldArea()?.siteKind??null,
    areaCount:sculptWorldDraft?.areas.length??0,
    portalCount:sculptWorldDraft?.portals.length??0,
    outgoing:worldOutboundPortals().map(p=>({id:p.id,targetAreaId:p.targetAreaId,
      trigger:p.trigger})),
    spawns:sculptWorldArea()?.spawns??[],
    terrainWidth:terrain.width,terrainHeight:terrain.height,
    editable:sculptWorldAreaMounted,
    storagePending:sculptWorldPersistence.busy,
    durableStorage:access.durable,
    traverseVisible:!$('world-portal-traverse').hidden,
    placementMode:sculptWorldPortalPlacement
  });
}

// Local templates are versioned snapshots of the existing Sculpt scene, not
// an alternative document de monde. Reusing them always enters the regular editor.
function installSculptMapPresetPalette(){
  const gallery=$('sculpt-map-preset-gallery');
  // The frozen V80 layout has no authored map-preset palette.
  // Preserve its editor without a second interface or hidden DOM clones.
  if(!gallery)return;
  const presetStatus=(message,error=false)=>{
    const label=$('sculpt-map-preset-status');
    label.textContent=message;label.style.color=error?'#ffccbb':'#b7f2d6';
    status(message);
  };
  function refresh(selectedId){
    try{
      const official=builtinSculptMapPresets(),personal=readSculptMapPresets(worldStorage);
      const library=[...official,...personal];
      const previous=selectedId??gallery.dataset.selectedId;
      renderSculptMapPresetChoicesV1({
        gallery,official,personal,
        selectedId:previous
      });
      const available=!!gallery.dataset.selectedId;
      $('sculpt-map-preset-apply').disabled=!available;
      $('sculpt-map-preset-export').disabled=!available;
      const local=personal.some(p=>p.id===gallery.dataset.selectedId)&&
        !official.some(p=>p.id===gallery.dataset.selectedId);
      $('sculpt-map-preset-delete').disabled=!local;
      $('sculpt-map-presets-clear').disabled=personal.length===0;
      $('sculpt-map-preset-count').textContent=personal.length+' carte(s) personnelle(s)';
      return library;
    }catch(error){presetStatus(error.message,true);return [];}
  }
  const selected=()=>listAvailableSculptMapPresets(worldStorage).find(p=>p.id===gallery.dataset.selectedId);
  gallery.addEventListener('change',()=>{
    // Preserve card focus while reflecting the chosen template. Rebuilding
    // all buttons on every tap hides keyboard focus on mobile/desktop.
    for(const card of gallery.querySelectorAll('.map-preset-card'))
      card.setAttribute('aria-pressed',String(card.dataset.presetId===gallery.dataset.selectedId));
    const available=!!gallery.dataset.selectedId;
    $('sculpt-map-preset-apply').disabled=!available;
    $('sculpt-map-preset-export').disabled=!available;
    const official=builtinSculptMapPresets();
    $('sculpt-map-preset-delete').disabled=!readSculptMapPresets(worldStorage)
      .some(p=>p.id===gallery.dataset.selectedId)||official.some(p=>p.id===gallery.dataset.selectedId);
    const preset=selected();
    presetStatus(preset
      ?'Modèle « '+preset.name+' » sélectionné, mais pas encore chargé sur la carte.'
      :'Aucun modèle choisi. La carte affichée reste inchangée.');
  });
  $('sculpt-map-preset-save').addEventListener('click',()=>{
    try{
      const name=$('sculpt-map-preset-name').value.trim();
      if(builtinSculptMapPresets().some(p=>p.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr')))
        throw Error('Ce nom appartient à un modèle fourni : choisis un nouveau nom pour ta copie.');
      const existing=readSculptMapPresets(worldStorage)
        .find(p=>p.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'));
      if(existing&&!window.confirm('Remplacer le préset « '+existing.name+' » ?'))return;
      const preset=saveSculptMapPreset(worldStorage,captureSculptArea(),name);
      refresh(preset.id);
      presetStatus('Carte « '+preset.name+' » enregistrée. Réutilisable dans le World Builder.');
    }catch(error){presetStatus(error.message,true);}
  });
  $('sculpt-map-preset-delete').addEventListener('click',()=>{
    try{
      const personal=readSculptMapPresets(worldStorage);
      const preset=personal.find(p=>p.id===gallery.dataset.selectedId);
      if(!preset)throw Error('Choisis une carte personnelle : les cartes fournies sont protégées.');
      if(!window.confirm('Supprimer uniquement ta carte locale « '+preset.name+
        ' » de cet appareil ? Aucun monde ou sauvegarde ne sera effacé.'))return;
      deleteSculptMapPreset(worldStorage,preset.id);
      refresh('');
      presetStatus('Carte personnelle « '+preset.name+' » supprimée de cet appareil.');
    }catch(error){presetStatus(error.message,true);}
  });
  $('sculpt-map-presets-clear').addEventListener('click',()=>{
    try{
      const personal=readSculptMapPresets(worldStorage);
      if(!personal.length){presetStatus('Aucune carte personnelle à retirer.');return;}
      if(!window.confirm('Supprimer les '+personal.length+
        ' cartes personnelles enregistrées sur CET appareil ? Cela ne touche ni aux cartes fournies, ni à tes mondes, ni à tes sauvegardes. Exporte au besoin tes modèles avant de continuer.'))return;
      const count=clearPersonalSculptMapPresets(worldStorage);
      refresh('');
      presetStatus(count+' carte(s) personnelle(s) supprimée(s). Les cartes fournies sont intactes.');
    }catch(error){presetStatus(error.message,true);}
  });
  $('sculpt-map-preset-apply').addEventListener('click',()=>{
    try{
      const preset=selected();
      if(!preset)throw Error('Choisis une carte enregistrée');
      const scene=importSculptPreviewScene(preset.scene);
      if(sculptWorldDraft&&(scene.terrain.width!==terrain.width||
          scene.terrain.height!==terrain.height))
        throw Error('Préset de taille différente : crée plutôt une nouvelle zone depuis ce préset dans le World Builder.');
      if(!window.confirm('Remplacer le relief, les textures et les assets de cette carte par le préset « '+preset.name+' » ?'))return;
      if(navigationTesting)setNavigationTesting(false);
      if(objectEditing)setObjectEditing(false);
      if(surfaceEditing)setSurfaceEditing(false);
      mountSculptArea(scene);
      if(!sculptWorldDraft){
        // A map template does not carry gameplay Encounter settings.
        sculptEncounterConfig=sculptPreviewEncounterConfig;
        sculptExteriorEncounters=Object.freeze({randomEnabled:true});
      }
      sculptEncounterAreaCache=null;refreshSculptEncounterEditor();
      fit();
      if($('sculpt-map-preset-loaded'))
        $('sculpt-map-preset-loaded').textContent=
          'Carte affichée : « '+preset.name+' » CHARGÉE · relief, textures et objets du modèle. Les passages, les rencontres et le héros de la partie restent indépendants.';
      presetStatus('Carte « '+preset.name+' » chargée et affichée. Les réglages de la zone restent conservés séparément.');
    }catch(error){presetStatus(error.message,true);}
  });
  $('sculpt-map-preset-export').addEventListener('click',()=>{
    try{
      const preset=selected();if(!preset)throw Error('Choisis un préset à exporter');
      const blob=new Blob([JSON.stringify(preset,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=preset.name.replace(/[^a-z0-9-_]+/gi,'-')+'.map-preset.json';
      document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
      presetStatus('Préset JSON exporté.');
    }catch(error){presetStatus(error.message,true);}
  });
  $('sculpt-map-preset-import').addEventListener('change',async event=>{
    const input=event.currentTarget,file=input.files?.[0];if(!file)return;
    try{
      const imported=importSculptMapPreset(await file.text());
      const existing=readSculptMapPresets(worldStorage).find(p=>
        p.name.toLocaleLowerCase('fr')===imported.name.toLocaleLowerCase('fr'));
      if(existing&&!window.confirm('Remplacer le préset « '+existing.name+' » ?'))return;
      if(builtinSculptMapPresets().some(p=>p.name.toLocaleLowerCase('fr')===imported.name.toLocaleLowerCase('fr')))
        throw Error('Le nom de ce préset est réservé à une carte fournie : renomme le préset avant import.');
      const saved=addImportedSculptMapPreset(worldStorage,imported);
      refresh(saved.id);presetStatus('Préset « '+saved.name+' » importé.');
    }catch(error){presetStatus('Import refusé : '+error.message,true);}
    finally{input.value='';}
  });
  refresh();
}

selectMode('dig');
setEditorKind('ground');
if(window.matchMedia?.('(pointer: coarse)').matches){
  $('precision-mode').checked=true;
}
updatePrecisionActions();
updateHistoryButtons();updateSurfaceCount();loadSculptTemplates();setTheme();
initialRibbonImagesReady=setupRibbons();initialSphereImagesReady=loadSphereWallImages();
// All synchronously declared renderer/world/camera owners now exist. Asynchronous
// images arriving earlier will be included in this first canonical draw.
sculptBootReady=true;fit();
// The SAME canonical Portal action must be wired in both World Builder Tester
// and native scoped Jouer. The former editor-only registration left an
// enabled-looking door button inert in real play.
// Frozen V80 does not include the WorldArea Portal button. Modern Sculpt
// keeps its canonical action; the legacy editor must still boot completely.
$('world-portal-traverse')?.addEventListener('click',()=>traverseSculptWorldPortal());
if($('graphic-library-import-form')||sculptPlayRequested||new URLSearchParams(location.search).get('worldAssembler')==='1'){
  try{await refreshLocalSculptGraphics();}
  catch(error){status('Bibliothèque personnelle indisponible : '+error.message);}
}
await installSculptWorldAreaEditing();
if(document.documentElement.classList.contains('sculpt-world-editor-booting')){
  const finishEditorBoot=()=>document.documentElement.classList.remove('sculpt-world-editor-booting');
  // An unavailable Area already hides the canvas. Remove the blocking loading
  // mask synchronously so its real recovery actions can receive pointer input.
  if(document.body.classList.contains('world-area-unavailable'))finishEditorBoot();
  else if(sculptWorldAreaMounted)requestAnimationFrame(()=>requestAnimationFrame(finishEditorBoot));
}
installSculptPlayMode();
installSculptMapPresetPalette();
