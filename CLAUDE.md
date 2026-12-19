# CLAUDE.md : labo Exploration `laboratoire_dynamique_exploration-`

Charte : `docs/LAB_CHARTE.md`. Travail en cours : `docs/LAB_CURRENT_WORK.md`. Tests : `npm test` (`node --test`) et `npm run check`.

## Contexte du projet GenSrpG / Monster Capture

Projet de jeu tactique (PWA) de l'auteur `slyen4425-cloud`. Réponds en français, simplement et directement.

| Dépôt | Rôle |
|---|---|
| `Zombicide-40k` (le Hub) | PWA publique, pins, tests de publication, GitHub Pages |
| `GenSrpg_labo_combat_dynamique` | Labo Combat : créatures, compétences, bestiaire, éditeur. La branche `global-assets` porte le catalogue officiel d'assets |
| `laboratoire_dynamique_exploration-` | Labo Exploration : quêtes, monde, carte, PNJ |
| `GenSrpg_core` | **En standby : ne pas l'utiliser** |

## Règles de travail

- Lis d'abord la charte de ce dépôt (chemin plus bas), puis `docs/*CURRENT_WORK.md`.
- Toujours une branche à part, puis une PR. Jamais de push direct sur `main`, jamais de réécriture d'historique.
- Fusionner seulement quand les contrôles (CI) sont verts **et** après l'accord de l'auteur pour tout ce qui change la PWA publique.
- Ne pas toucher à un autre dépôt que celui de la tâche sans l'accord explicite de l'auteur.
- L'auteur teste directement dans la PWA : dis-lui précisément quoi tester. Ne dis jamais « c'est en ligne » sans l'avoir vérifié, et dis ce que tu n'as pas pu tester.
- Vérifie que ce que tu commits est bien sur la branche poussée (pas de HEAD détaché) avant d'ouvrir la PR.

## Médias : pas de gros binaire dans Git

- Les médias restent dans une Release GitHub. Git ne garde que le pin `release-packs/<pack>.json` (tailles, SHA-256) dans le Hub.
- À la publication de la PWA, les fichiers sont téléchargés, vérifiés par empreinte, puis copiés dans le site. Le navigateur ne peut pas lire une Release directement (CORS). Modèle de référence : Polocendre V8.
- Une Release déjà publiée dans un des dépôts de l'auteur est une source valide : ne lui demande pas de la ré-uploader.
- Une session Claude ne peut **pas** créer ni modifier une Release (HTTP 403).
- Le site publié a un budget de **900 Mo** (test de budget). Ne jamais le relever sans l'accord de l'auteur ; cherche d'abord des doublons.
- Les IDs idle animés suivent la convention `...-idle-opponent-gif-v1`.

## Spécifique au labo Exploration

- Le système de quêtes vit dans `src/world/quest-progression-v1.js` et `world-quest-progression-v1.js`, l'éditeur dans `src/builder/world-quick-quest-*.js` et `sculpt-lab.html` (voir `docs/LAB_QUEST_PROGRESSION_V1.md`).
- La PWA consomme ce labo par un SHA épinglé dans le Hub : un changement ici n'apparaît dans le jeu qu'après une publication du Hub (avec l'accord de l'auteur).
