# Bibliothèque d'arènes — lot C0 (NON GREEN)

Direction validée le 8 décembre 2026. START dcb7cecd398c1710ec2733e749f84d27e3046c32. Branche work/exploration-combat-arena-library-20261208.

- Combat reste propriétaire du catalogue et du rendu; Exploration conserve uniquement les associations par WorldDocument.
- Associations multiples par identifiant de texture exact, avec famille de terrain en repli; tirage uniforme entre références disponibles. Une arène peut appartenir à plusieurs groupes. Aucun ID d'asset inventé, aucune image recopiée.
- Anciennes cartes sans association inchangées. Import/export des associations testé. Le sélecteur pur n'est pas encore raccordé au runtime.
- Prochain raccord sur les contrats existants: intérieur > bâtiment > carte > texture > famille > défaut monde > secours Combat. Tirage unique figé dans le snapshot; vérifier le plafond actuel de quatre références du handoff, préserver le repli historique. Ne pas modifier les chances de rencontre ni les tirages de rareté.
- UI Créateur / Bibliothèque d'arènes: sections repliables Naturelles, Temples, Personnelles, miniature, prévisualisation, sélection multiple des textures, import PNG/WebP/JPEG et ZIP validé, persistance des médias et export portable; aucune Object URL persistée. Définir un contrat partagé avec Combat avant raccord; éviter une deuxième bibliothèque d'images.
- Les 25 fonds validés sont à déposer dans la source canonique Combat avant raccord; garder les cinq anciens. Association des dix bâtiments par défaut modifiable, sans toucher aux gardiens, récompenses ou quêtes.
- PR #649 et #655 laissées intactes; runs actifs quêtes 48087887619, 48087887602, 48087887563 non interrompus. Aucun asset, aucun changement de publication ou PWA.
- Gate: tests unitaires, import/export réel, catalogue résolvable, recette navigateur PC/mobile, CI et SHA Pages exact. Ce lot de fondation ne constitue pas une fonctionnalité livrée.
