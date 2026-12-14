> **RÈGLE BLOQUANTE — décision auteur du 13 décembre 2026.** [Charte centrale, règle 0 bis / PR #834](https://github.com/slyen4425-cloud/Zombicide-40k/pull/834) : tout nouveau média officiel Monster Capture destiné au jeu doit être déposé d'abord dans les Releases du Hub `slyen4425-cloud/Zombicide-40k`, pack versionné inférieur à 2 Gio avec manifeste (provenance, chemins, tailles, SHA-256). Aucun nouveau binaire de distribution dans Git ordinaire, y compris global-assets ; seuls code, catalogues et références. Sources privées et archives auteur protégées, anciens médias actifs conservés. Le propriétaire métier transmet au publisher ; vérifier labo, PWA réelle, cache, CI et même manifeste Windows/Android avant livraison. Si échec, corriger le transport, jamais un dépôt Git de secours ni service payant. Le pilote de transport est publié, le raccord PWA reste à certifier.

# GenSrpG Exploration — Règles de développement strictes

## Règle 0 absolue — toute publication doit être compacte et vérifiable

Le lot est bloqué si un même site contient plusieurs copies des assets Combat/Capture, si la taille du site dépasse 900 Mio non compressés, si le rapport de taille par dossier manque ou si le SHA public HTTPS n'est pas contrôlé. Supprimer les doublons de livraison, pas les sources, en conservant les URLs utiles et en documentant les redirections. Ne pas masquer un timeout Pages par un retry, ni déclarer GREEN sur CI seulement. Voir LAB_CHARTE « RÈGLE 0 CRITIQUE ».

## Règle 0 — ne jamais casser un système validé pour en ajouter un autre

Un nouvel élément utilise l'autorité existante ou un contrat public. Il ne recrée pas silencieusement un système concurrent.

## 1. 1 lot = 1 branche = 1 périmètre

Aucun lot fonctionnel ne mélange :
- moteur ;
- UI ;
- assets ;
- migration ;
- autre domaine ;
sauf si le contrat du lot l'exige explicitement.

## 2. Pas de développement direct sur main

Toujours :
checkpoint start -> work branch -> tests -> checkpoint GREEN.

## 3. Déclarer avant de coder

Chaque lot documente :
- module/domaine ;
- propriétaire ;
- systèmes réutilisés ;
- fonctions gelées ;
- tests ;
- risques ;
- hors périmètre.

## 4. Une autorité unique

Pas de second moteur de :
- position ;
- collision ;
- caméra ;
- génération ;
- rencontre ;
- sauvegarde ;
- assets.

## 5. Core pur

Les fonctions métier restent indépendantes du DOM quand cela est possible.

Input et renderer sont des adapters.

## 6. Pas de mécanisme global de réparation

Interdits :
- observer global ;
- heartbeat ;
- retry permanent ;
- wrapper en chaîne ;
- scan DOM général ;
- timer pour maintenir l'autorité.

## 7. Cycle de vie explicite

Tout composant temporaire doit pouvoir se démonter proprement.

## 8. Contrats versionnés

Tout échange inter-système durable possède un schéma/version :
- WorldDocument ;
- ExplorationSave ;
- CaptureEncounterSnapshot ;
- CaptureCombatResult.

## 9. Règles gameplay configurables

Pas de nombre magique autoritaire dans le moteur lorsqu'il s'agit d'une décision de jeu.

Les paramètres vivent dans une configuration normalisée.

## 10. Tests du chemin réel

Tester :
input -> mouvement -> collision -> état,
pas seulement une fonction isolée.

Pour la génération :
seed + config -> world model.

Pour la reprise :
save -> reload -> état équivalent.

## 11. Tests de frontière

Tester aussi ce que le module n'a PAS le droit de faire :
- ne pas piloter le Shell ;
- ne pas modifier Dungeon/Survie/PvP ;
- ne pas recalculer les stats Core ;
- ne pas posséder le moteur Combat Capture ;
- Builder ne modifie pas le runtime directement.

## 12. Mobile-first

Toute UI/interaction doit être validée sur smartphone avant GREEN.

## 13. Régressions

Pas de rustine.
Reproduire -> diagnostiquer -> corriger la cause -> garder le test.

## 14. Diff minimal

Si un correctif ciblé touche trop de domaines, arrêter et auditer.

## 15. Règle de gel

Tout checkpoint GREEN protège ses invariants.

Un lot ultérieur qui les touche doit le déclarer et relancer les sentinelles.

## 16. Publication

CI rouge = publication interdite.

Une preview ne remplace pas le test mobile quand le comportement tactile/visuel est concerné.

## 17. Critère de fin

Un lot n'est fini que si :
- autorité claire ;
- tests verts ;
- documentation à jour ;
- CI verte ;
- validation utilisateur si nécessaire ;
- checkpoint GREEN créé.
