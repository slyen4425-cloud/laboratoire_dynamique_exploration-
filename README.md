> **RÈGLE BLOQUANTE — décision auteur du 13 décembre 2026.** [Charte centrale, règle 0 bis / PR #834](https://github.com/slyen4425-cloud/Zombicide-40k/pull/834) : tout nouveau média officiel Monster Capture destiné au jeu doit être déposé d'abord dans les Releases du Hub `slyen4425-cloud/Zombicide-40k`, pack versionné inférieur à 2 Gio avec manifeste (provenance, chemins, tailles, SHA-256). Aucun nouveau binaire de distribution dans Git ordinaire, y compris global-assets ; seuls code, catalogues et références. Sources privées et archives auteur protégées, anciens médias actifs conservés. Le propriétaire métier transmet au publisher ; vérifier labo, PWA réelle, cache, CI et même manifeste Windows/Android avant livraison. Si échec, corriger le transport, jamais un dépôt Git de secours ni service payant. Le pilote de transport est publié, le raccord PWA reste à certifier.

# GenSrpG — Laboratoire Exploration

Laboratoire isolé consacré au moteur d'exploration libre de **Monster Capture / GenSrpG**.

Objectif : déplacement fluide sans cases comme autorité, monde continu, génération/édition de cartes, interactions et raccord futur au combat Capture.

## Position architecturale

Ce dépôt est un laboratoire indépendant, mais son architecture doit rester compatible avec la charte du projet principal `slyen4425-cloud/Zombicide-40k`.

Il ne constitue pas un cinquième module de jeu. À terme, son rôle cible est un sous-système de **Monster Capture**, typiquement :

`Capture -> Exploration -> Encounter contract -> Capture Combat`

Le laboratoire ne modifie jamais directement :
- `slyen4425-cloud/Zombicide-40k` ;
- `slyen4425-cloud/GenSrpg_labo_combat_dynamique`.

Tout raccord inter-dépôts passe par un contrat documenté et une intégration dédiée ultérieure.

## Gouvernance obligatoire

Avant toute reprise, lire dans cet ordre :

1. `docs/LAB_CHARTE.md`
2. `docs/LAB_DEVELOPMENT_RULES.md`
3. `docs/LAB_ROADMAP.md`
4. `docs/LAB_CURRENT_WORK.md`
5. `docs/LAB_COORDINATION.md`
6. `docs/LAB_MODULE_OWNERSHIP.md`
7. `docs/LAB_ARCHITECTURE.md`
8. `docs/LAB_TECHNICAL_GUARDRAILS.md`
9. `docs/LAB_CHECKPOINT_POLICY.md`
10. `docs/LAB_MANUAL_TEST_GATE.md`
11. `docs/LAB_INTEGRATION_CONTRACT.md`

## Règle de reprise

Un nouveau fil doit pouvoir reprendre le chantier à partir de :
- la charte ;
- `LAB_CURRENT_WORK.md` ;
- le checkpoint indiqué dans ce fichier.

Ne jamais repartir uniquement de la mémoire d'une conversation.
