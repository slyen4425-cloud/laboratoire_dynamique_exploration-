# Quêtes et progression V1 — contrat du socle (NON GREEN)

## Propriétaires
- Exploration : règles de scénario, objectifs, prérequis, projection des verrous sur les références existantes.
- World Builder : auteur du WorldDocument et sélecteur visuel de références. Pas encore raccordé.
- Aventure : identité et sauvegarde de partie, inventaire, application transactionnelle des récompenses et consommations.
- Combat : résultat officiel de la rencontre. Seule une victoire confirmée peut émettre `victory`.
- Portal / Collision World : demeurent seuls responsables de la traversée et de la collision. Un verrou est une décision de scénario, jamais une seconde géométrie.

## API pure
`normalizeQuestProgressionV1` valide les définitions ; `mintProgressionIdV1` génère les nouveaux IDs.
`newQuestProgressionStateV1` crée l'état initial ; `readQuestProgressionStateV1` relit un état compatible.
`applyQuestProgressionV1` propose un nouvel état et des effets. L'hôte doit les appliquer ensemble dans une transaction idempotente et abandonner les deux en cas d'échec. Ne pas publier un état de quête terminé avant réussite de sa récompense. L'inventaire passé expose uniquement `quantityOf(itemId)`. L'hôte émet les événements après validation des actions et conserve un identifiant stable pour chaque événement rejoué.
`questStatusV1` et `progressionTargetBlockedV1` fournissent les projections de lecture pour UI et moteurs existants.

## Règles V1
- Une quête est acceptée explicitement auprès du donneur, puis ses objectifs sont traités dans l'ordre. Validation facultative auprès d'un PNJ désigné. Les événements antérieurs à l'acceptation ne comptent pas rétroactivement pour les objectifs.
- Un verrou cible un objet placé, un acteur placé ou un Portal ; ouverture persistante par interaction ou automatique. Conditions : inventaire, quête terminée, verrou ouvert, événement fiable enregistré (dont victoire sur le gardien), groupes toutes/une seule.
- Une clé peut être conservée ou consommée à l'ouverture. Pas de consommation automatique sans interaction. Aucune récompense ni consommation appliquée dans ce module.
- Les verrous sont persistants ; une nouvelle partie crée un état indépendant. Le monde auteur n'est jamais muté.
- Le contrôle de cycles est conservateur : un cycle explicite de prérequis est refusé, même si une branche alternative pourrait théoriquement le résoudre.
- Pas de logique de proximité, d'animation, de dialogue ni de journal dans le socle. Le raccord doit valider les références de placement qualifiées (zone + placement si nécessaire), les catalogues officiels et le WorldDocument compatible. Un changement de carte ne doit pas créer un second état.

## Scénarios de validation du raccord (à faire)
1. PNJ : accepter/refuser, chercher un objet, revenir, obtenir la récompense une fois.
2. Obstacle : message court si bloqué ; clé ou quête débloque ; collision et rendu changent ensemble.
3. Gardien : victoire réelle sur cette instance ; défaite/fuite/une autre créature ne débloque rien.
4. Traversée aller/retour, sauvegarde/reprise, nouvelle partie sans progression.
5. Éditeur : simple nom + objectif + choix de PNJ ; options avancées repliées ; sélecteurs sans saisie d'ID.
6. Journal joueur lisible en paysage sur téléphone, dialogues courts, aucun tableau imposé.

Le premier lot n'est pas jouable : aucun branchement au runtime ni publication. Le contrat de transaction et les tests de chemin réel sont obligatoires avant intégration.
