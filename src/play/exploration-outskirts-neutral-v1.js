// Neutral native models for the scenery around a map in the 3D view. They only
// complete a map that has too few trees, bushes or stones of its own.
const NEUTRAL=[
 [/snow|ice|neige|glace/,['tree.snow.fir_tiered_01','tree.snow.broadleaf_oak_01','rock.gray.tall_spire.01']],
 [/volcan|lava|ash/,['rock.volcanic.dark_spire.01','rock.volcanic.stacked_blocks.01']],
 [/sand|desert|sable/,['rock.desert.layered_plateau.01','rock.desert.cracked_cluster.01']],
 [/./,['tree.forest.oak.01','tree.forest.pine.01','decor.genesis.bush_green.01','decor.genesis.grass_tuft.01','rock.gray.tall_spire.01','rock.moss.split_cluster.01']]
];
const known=new Map(); // asked at every frame
export function explorationOutskirtsNeutralV1(materialId,definitionOf){
 if(known.has(materialId))return known.get(materialId);
 const names=NEUTRAL.find(([ground])=>ground.test(materialId||'-'))[1];
 const models=names.map(name=>definitionOf('objectdef.'+name)).filter(Boolean).map(({kind,visual,baseSize})=>
  Object.freeze({kind,assetId:visual.assetId,width:baseSize.width,height:baseSize.height}));
 known.set(materialId,models);return models;
}
