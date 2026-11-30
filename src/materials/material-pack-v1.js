export const MATERIAL_PACK_SCHEMA_VERSION = 1;

export const materialPackV1 = Object.freeze({
  schemaVersion: MATERIAL_PACK_SCHEMA_VERSION,
  id: 'forest-core-v1',
  surfaceTransition: Object.freeze({
    mode: 'feather',
    method: 'smooth-mask',
    widthRatio: 0.18,
    minWidth: 6,
    maxWidth: 64,
    steps: 7,
    edgeOpacity: 0,
    blurRatio: 0.58
  }),
  materials: Object.freeze([
    Object.freeze({
      id: 'grass.forest',
      kind: 'surface',
      terrainFamilyId: 'forest',
      label: 'Herbe cartoon',
      assets: Object.freeze({
        base: 'texture.grass.forest.base.01',
        variants: Object.freeze([
          'texture.grass.forest.base.02'
        ]),
        edge: null,
        decals: Object.freeze([
          'decal.forest.leaves.01',
          'decal.forest.roots.01'
        ])
      }),
      render: Object.freeze({
        baseColor: '#536247',
        variationColors: Object.freeze([
          'rgba(111,92,57,0.14)',
          'rgba(70,90,48,0.16)',
          'rgba(91,78,50,0.12)'
        ]),
        detailSpacing: 260,
        decalSpacing: 230,
        decalDensity: 0.42,
        decalMinSize: 48,
        decalMaxSize: 82,
        decalOpacity: 0.36
      })
    }),
    Object.freeze({
      id: 'ground.dirt',
      kind: 'surface',
      terrainFamilyId: 'plain',
      label: 'Terre',
      assets: Object.freeze({
        base: null,
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#7f6546',
        variationColors: Object.freeze([
          'rgba(107,78,48,0.18)',
          'rgba(151,116,72,0.14)',
          'rgba(83,68,48,0.13)'
        ]),
        detailSpacing: 180,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.sand',
      kind: 'surface',
      terrainFamilyId: 'sand',
      label: 'Sable',
      assets: Object.freeze({
        base: 'texture.ground.sand.stylized.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#c9ad73',
        variationColors: Object.freeze([
          'rgba(226,201,142,0.17)',
          'rgba(171,140,82,0.13)',
          'rgba(239,220,169,0.12)'
        ]),
        detailSpacing: 200,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.snow',
      kind: 'surface',
      terrainFamilyId: 'snow',
      label: 'Neige',
      assets: Object.freeze({
        base: 'texture.ground.snow.stylized.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#dce6e8',
        variationColors: Object.freeze([
          'rgba(255,255,255,0.18)',
          'rgba(181,207,215,0.13)',
          'rgba(218,232,237,0.15)'
        ]),
        detailSpacing: 220,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.forest_floor',
      kind: 'surface',
      terrainFamilyId: 'forest',
      label: 'Sol de forêt',
      assets: Object.freeze({
        base: 'texture.ground.forest_floor.stylized.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#40572e',
        variationColors: Object.freeze([
          'rgba(67,95,42,0.16)',
          'rgba(83,66,38,0.12)',
          'rgba(45,74,35,0.14)'
        ]),
        detailSpacing: 220,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    // Expose the already-shipped grass variant as an explicit brush option.
    // Both images retain the same forest encounter family.
    Object.freeze({
      id: 'grass.forest.alt',
      kind: 'surface',
      terrainFamilyId: 'forest',
      label: 'Herbe cartoon · variante 2',
      assets: Object.freeze({
        base: 'texture.grass.forest.base.02',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#536247',
        variationColors: Object.freeze(['rgba(111,92,57,0.12)','rgba(70,90,48,0.14)']),
        detailSpacing: 260, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.mountain_rock',
      kind: 'surface',
      terrainFamilyId: 'mountain',
      label: 'Montagne rocheuse',
      assets: Object.freeze({
        base: 'texture.ground.mountain_rock.stylized.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#887f70',
        variationColors: Object.freeze([
          'rgba(116,107,92,0.16)',
          'rgba(151,138,115,0.12)',
          'rgba(91,86,77,0.14)'
        ]),
        detailSpacing: 210,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.volcanic_ash_lava',
      kind: 'surface',
      terrainFamilyId: 'volcano',
      label: 'Sol cendre & lave',
      assets: Object.freeze({
        base: 'texture.ground.volcanic_ash_lava.stylized.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#4d4039',
        variationColors: Object.freeze([
          'rgba(80,66,59,0.16)',
          'rgba(111,72,54,0.12)',
          'rgba(49,45,43,0.15)'
        ]),
        detailSpacing: 200,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'grass.forest.tall', kind: 'surface', terrainFamilyId: 'forest',
      label: 'Haute herbe',
      assets: Object.freeze({base: 'texture.grass.forest.tall.01', variants: Object.freeze([]), edge: null, decals: Object.freeze([])}),
      render: Object.freeze({baseColor: '#44842e',variationColors:Object.freeze([]),
        detailSpacing:0,decalSpacing:0,decalDensity:0,decalMinSize:0,decalMaxSize:0,decalOpacity:0})
    }),
    Object.freeze({
      id: 'grass.forest.flowers', kind: 'surface', terrainFamilyId: 'forest',
      label: 'Herbe fleurie',
      assets: Object.freeze({base: 'texture.grass.forest.flowers.01', variants: Object.freeze([]), edge: null, decals: Object.freeze([])}),
      render: Object.freeze({baseColor: '#538b35',variationColors:Object.freeze([]),
        detailSpacing:0,decalSpacing:0,decalDensity:0,decalMinSize:0,decalMaxSize:0,decalOpacity:0})
    }),
    Object.freeze({
      id: 'ground.snow.rocky', kind: 'surface', terrainFamilyId: 'snow',
      label: 'Neige rocheuse',
      assets: Object.freeze({base: 'texture.ground.snow.rocky.01', variants: Object.freeze([]), edge: null, decals: Object.freeze([])}),
      render: Object.freeze({baseColor: '#cbdbe8',variationColors:Object.freeze([]),
        detailSpacing:0,decalSpacing:0,decalDensity:0,decalMinSize:0,decalMaxSize:0,decalOpacity:0})
    }),
    Object.freeze({
      id: 'ground.dirt.textured', kind: 'surface', terrainFamilyId: 'plain',
      label: 'Terre naturelle',
      assets: Object.freeze({base: 'texture.ground.dirt.textured.01', variants: Object.freeze([]), edge: null, decals: Object.freeze([])}),
      render: Object.freeze({baseColor: '#7f4827',variationColors:Object.freeze([]),
        detailSpacing:0,decalSpacing:0,decalDensity:0,decalMinSize:0,decalMaxSize:0,decalOpacity:0})
    }),
    Object.freeze({
      id: 'ground.volcanic.rocky', kind: 'surface', terrainFamilyId: 'volcano',
      label: 'Sol volcanique rocheux',
      assets: Object.freeze({base: 'texture.ground.volcanic.rocky.01', variants: Object.freeze([]), edge: null, decals: Object.freeze([])}),
      render: Object.freeze({baseColor: '#352b2a',variationColors:Object.freeze([]),
        detailSpacing:0,decalSpacing:0,decalDensity:0,decalMinSize:0,decalMaxSize:0,decalOpacity:0})
    }),
    Object.freeze({
      id: 'ground.sea',
      kind: 'surface',
      label: 'Mer bleue',
      assets: Object.freeze({
        base: 'texture.water.clear_blue.stylized.01',
        variants: Object.freeze([]), edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#3d8fb7', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'ground.road',
      kind: 'surface',
      label: 'Chemin de terre',
      assets: Object.freeze({
        base: 'texture.road.dirt.center.01',
        variants: Object.freeze([]), edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#99734b', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'floor.wood.house',
      kind: 'surface',
      label: 'Plancher bois clair',
      assets: Object.freeze({
        base: 'texture.floor.wood.oak.01',
        variants: Object.freeze([]),
        edge: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#7d5d3d',
        variationColors: Object.freeze([
          'rgba(112,78,47,0.18)',
          'rgba(151,112,70,0.14)',
          'rgba(78,54,35,0.12)'
        ]),
        detailSpacing: 150,
        decalSpacing: 0,
        decalDensity: 0,
        decalMinSize: 0,
        decalMaxSize: 0,
        decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'floor.wood.dark', kind: 'surface', label: 'Plancher bois foncé',
      assets: Object.freeze({
        base: 'texture.floor.wood.dark.01', variants: Object.freeze([]),
        edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#4d2e20', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'floor.tile.light', kind: 'surface', label: 'Carrelage clair',
      assets: Object.freeze({
        base: 'texture.floor.tile.light.01', variants: Object.freeze([]),
        edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#d9d7cf', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'floor.tile.sandstone', kind: 'surface', label: 'Carrelage pierre beige',
      assets: Object.freeze({
        base: 'texture.floor.tile.sandstone.01', variants: Object.freeze([]),
        edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#ba9162', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'floor.concrete.gray', kind: 'surface', label: 'Béton gris',
      assets: Object.freeze({
        base: 'texture.floor.concrete.gray.01', variants: Object.freeze([]),
        edge: null, decals: Object.freeze([])
      }),
      render: Object.freeze({
        baseColor: '#92908e', variationColors: Object.freeze([]),
        detailSpacing: 0, decalSpacing: 0, decalDensity: 0,
        decalMinSize: 0, decalMaxSize: 0, decalOpacity: 0
      })
    }),
    Object.freeze({
      id: 'road.dirt',
      kind: 'path',
      label: 'Chemin de terre',
      assets: Object.freeze({
        center: 'texture.road.dirt.center.01',
        edge: 'transition.road.dirt_to_grass_forest.edge.01',
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerEdgeColor: '#4c4436',
        innerEdgeColor: '#746044',
        centerColor: '#9a7a52',
        highlightColor: '#b99a6b',
        outerEdgePadding: 18,
        innerEdgePadding: 10,
        highlightRatio: 0.08,
        highlightOpacity: 0.28
      })
    }),
    Object.freeze({
      id: 'water.forest_stream',
      kind: 'water',
      label: 'Rivière de forêt',
      assets: Object.freeze({
        center: 'texture.water.forest_stream.center.01',
        bank: 'transition.water.forest_stream_to_grass_forest.bank.01',
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerBankColor: '#3f4a37',
        innerBankColor: '#5c6748',
        waterColor: '#3f7b91',
        highlightColor: '#8fc0cb',
        outerBankPadding: 20,
        innerBankPadding: 10,
        highlightRatio: 0.1,
        highlightOpacity: 0.3
      })
    }),
    Object.freeze({
      id: 'water.clear_blue',
      kind: 'water',
      label: 'Eau claire bleue',
      assets: Object.freeze({
        center: 'texture.water.clear_blue.stylized.01',
        bank: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerBankColor: '#55705c',
        innerBankColor: '#78936f',
        waterColor: '#39aee5',
        highlightColor: '#d7f8ff',
        outerBankPadding: 20,
        innerBankPadding: 10,
        highlightRatio: 0.08,
        highlightOpacity: 0.18
      })
    }),
    Object.freeze({
      id: 'water.turquoise',
      kind: 'water',
      label: 'Eau turquoise',
      assets: Object.freeze({
        center: 'texture.water.turquoise.stylized.01',
        bank: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerBankColor: '#4a766d',
        innerBankColor: '#72a78e',
        waterColor: '#21c5c0',
        highlightColor: '#ddfff5',
        outerBankPadding: 20,
        innerBankPadding: 10,
        highlightRatio: 0.08,
        highlightOpacity: 0.18
      })
    }),
    Object.freeze({
      id: 'water.canyon_turquoise',
      kind: 'water',
      label: 'Canyon · eau turquoise à berges claires',
      assets: Object.freeze({
        center: null, // V5: eliminate tile repeats; canyon paints one opaque continuous color
        bank: null, // Canyon uses continuous vector banks; no sprite strip loaded
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        ribbonMode: 'continuous-stroke',
        outerBankColor: '#91b1a0',
        innerBankColor: '#c6eddf',
        waterColor: '#209bb9',
        highlightColor: '#ddfcf3',
        outerBankPadding: 38,
        innerBankPadding: 16,
        highlightRatio: 0.09,
        highlightOpacity: 0.20
      })
    }),
    Object.freeze({
      id: 'water.swamp',
      kind: 'water',
      label: 'Eau sombre / marais',
      assets: Object.freeze({
        center: 'texture.water.swamp.stylized.01',
        bank: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerBankColor: '#354936',
        innerBankColor: '#506542',
        waterColor: '#205c5c',
        highlightColor: '#91c5b0',
        outerBankPadding: 20,
        innerBankPadding: 10,
        highlightRatio: 0.08,
        highlightOpacity: 0.16
      })
    }),
    Object.freeze({
      id: 'water.lava',
      kind: 'water',
      label: 'Lave',
      assets: Object.freeze({
        center: 'texture.water.lava.stylized.01',
        bank: null,
        decals: Object.freeze([])
      }),
      render: Object.freeze({
        outerBankColor: '#2f211d',
        innerBankColor: '#5f3023',
        waterColor: '#e84a14',
        highlightColor: '#ffd34e',
        outerBankPadding: 22,
        innerBankPadding: 10,
        highlightRatio: 0.06,
        highlightOpacity: 0.24
      })
    }),
    // Additive packs must never displace the historical family defaults.
  Object.freeze({"id":"road.city.asphalte_granule","kind":"path","label":"Asphalte granuleux","assets":{"center":"texture.road.city.asphalte_granule.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#56534f","innerEdgeColor":"#56534f","centerColor":"#56534f","highlightColor":"#56534f","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"road.city.paves_arrondis","kind":"path","label":"Pavés arrondis","assets":{"center":"texture.road.city.paves_arrondis.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#9a8d79","innerEdgeColor":"#9a8d79","centerColor":"#9a8d79","highlightColor":"#9a8d79","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"road.city.asphalte_standard","kind":"path","label":"Asphalte standard","assets":{"center":"texture.road.city.asphalte_standard.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#59595c","innerEdgeColor":"#59595c","centerColor":"#59595c","highlightColor":"#59595c","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"road.city.asphalte_fissure","kind":"path","label":"Asphalte fissuré","assets":{"center":"texture.road.city.asphalte_fissure.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#5e5b5b","innerEdgeColor":"#5e5b5b","centerColor":"#5e5b5b","highlightColor":"#5e5b5b","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"road.city.beton_urbain","kind":"path","label":"Béton urbain","assets":{"center":"texture.road.city.beton_urbain.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#aaa397","innerEdgeColor":"#aaa397","centerColor":"#aaa397","highlightColor":"#aaa397","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"road.city.paves_routiers","kind":"path","label":"Pavés routiers","assets":{"center":"texture.road.city.paves_routiers.01","edge":null,"decals":[]},"render":{"outerEdgeColor":"#9b9489","innerEdgeColor":"#9b9489","centerColor":"#9b9489","highlightColor":"#9b9489","outerEdgePadding":0,"innerEdgePadding":0,"highlightRatio":0,"highlightOpacity":0},"editor":{"paint":true,"group":"Ville"},"terrainFamilyId":"road"}),
  Object.freeze({"id":"ground.city.dalles_pierre_beige","kind":"surface","label":"Dalles pierre beige","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.dalles_pierre_beige.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#a39a84","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.dalles_beton","kind":"surface","label":"Dalles béton","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.dalles_beton.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#a29d93","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.paves_brique_rouge","kind":"surface","label":"Pavés brique rouge","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.paves_brique_rouge.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#a3634f","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.gravier_vegetal","kind":"surface","label":"Gravier végétal","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.gravier_vegetal.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#85836a","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.trottoir_grandes_dalles","kind":"surface","label":"Trottoir grandes dalles","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.trottoir_grandes_dalles.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#b7ad9f","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.trottoir_petites_dalles","kind":"surface","label":"Trottoir petites dalles","terrainFamilyId":"plain","assets":{"base":"texture.ground.city.trottoir_petites_dalles.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#a69b90","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  Object.freeze({"id":"ground.city.sol_rocheux_herbe_verte","kind":"surface","label":"Sol rocheux herbe verte","terrainFamilyId":"mountain","assets":{"base":"texture.ground.city.sol_rocheux_herbe_verte.01","variants":[],"edge":null,"decals":[]},"render":{"baseColor":"#818c54","variationColors":[],"detailSpacing":0,"decalSpacing":0,"decalDensity":0,"decalMinSize":0,"decalMaxSize":0,"decalOpacity":0},"editor":{"paint":true,"group":"Ville"}}),
  ]),
  transitions: Object.freeze([]),
  decals: Object.freeze([])
});
