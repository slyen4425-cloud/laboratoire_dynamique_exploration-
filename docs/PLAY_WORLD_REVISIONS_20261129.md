# Reprise de partie — révisions immuables du monde (NON GREEN)
START e391a52d9da0f159113768d31de4a383cda3d00b (R13 déjà fusionnée).
Checkpoint checkpoint/exploration-before-play-world-revisions-20261129.
Branche work/exploration-play-world-revisions-20261129.
Retour auteur 29/11 : reprendre une partie même après modification du monde; conserver les autres parties et mondes. Voir GenSRPG #295 et #508; récupération #699 distincte.

## Périmètre C1
Exploration reste propriétaire de WorldDocument et de ses révisions figées. Le serializer/importer natif reste l'unique contrat de document. C1 prépare un dépôt append-only de révisions par SHA-256 et liaison immuable universe/session. Aucun gameplay, état de navigation, règle ou asset dupliqué. Pas de suppression ni migration automatique. Les données sont dans IndexedDB sur la même origine. Base physique dédiée aux instantanés historiques, car la base auteur actuelle lit getAll pour ses commandes et ne doit ni charger les instantanés de jeu ni subir un changement de version de schéma pendant le chantier. Ce n'est pas une seconde autorité sur les brouillons. Aucun accès aux données auteur depuis C1. Les sessions ne copient pas les médias. La validation des ressources et la politique de rétention restent à réaliser.

## Coordination
R14 #592 : renderer, caches, sculpt-lab-main.js, scripts perf, CI. C1 ne touche aucun de ces chemins, ni les fichiers partagés de journal en cours d'édition. Aucun raccord Capture ni PWA, aucun changement de pin. Ne pas modifier la branche de l'autre fil. Une étape ultérieure devra convenir de la lecture de la révision dans Jouer au point de montage du WorldDocument, après rebase/relecture du diff R14, sans modifier le cache ou le préchargement. Capture reste propriétaire de sa progression; ne jamais réécrire le checkpoint pour faire correspondre une carte différente.

## Gates
C1 : canonicalisation/empreinte, déduplication, liaison durable et isolée des sessions/univers, refus d'écrasement, relecture et vérification, échec fermé sans fallback. Tests de contrat et test IndexedDB réel à exécuter avant validation. C2 : raccord unique de Jouer + restauration d'anciennes sessions seulement si leur empreinte correspond exactement à une version conservée. C3 : Capture + progression cohérente, ressources historiques, export de secours et vrai E2E nouvelle partie/reprise après édition et mise à jour. C4 : source/publisher PWA séparés, CI exacte + preuve HTTPS + recette utilisateur. Ne pas déclarer GREEN sur le seul C1.
