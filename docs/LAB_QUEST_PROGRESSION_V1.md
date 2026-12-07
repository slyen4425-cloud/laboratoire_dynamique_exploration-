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

## Collecte d'assets et remise au PNJ (extension 07/12)
- L'action `pickup` (données auteur normalisées dans ce lot) appartient aux propriétés de l'interaction de l'objet placé, avec quantité et réapparition (jamais, délai, sortie de zone). Le catalogue d'objets reste unique. Le compilateur `compileWorldQuestProgressionV1` produit les entrées `pickups` de la définition runtime à partir du WorldDocument, jamais une seconde liste à éditer.
- `assetQuestItemIdV1(objectDefinitionId)` fournit une référence d'inventaire dérivée, namespacée `asset:`; plusieurs fleurs du même modèle alimentent la même pile. Le propriétaire Aventure doit résoudre la référence vers le nom et visuel canoniques et accepter l'attribution dans sa transaction. Aucune copie PNG, création de fiche manuelle ni inventaire local.
- `pickup` exige une interaction validée par l'hôte (placement réel, proximité, état courant, horloge fiable). La proposition `grantPickup` + disparition + progression est atomique. `worldPickupAvailableV1` donne une lecture pure, utilisée ultérieurement par rendu, interaction et collision; un échec d'inventaire ne doit jamais masquer l'objet.
- `areaChanged` est émis uniquement après transition réelle réussie par le Portal existant ; remet à disposition les placements configurés dans la zone quittée. Les délais utilisent les timestamps fournis, pas de minuterie globale. Les collectes rares restent absentes dans cette sauvegarde.
- `turnInItems` optionnel : vérifie la quantité possédée lors de la validation, consomme les objets et attribue la récompense dans une seule transaction. Les objectifs de collecte V1 comptent les collectes effectuées après acceptation ; prise en compte des stocks préexistants à étudier en mode distinct.
- **Stockage des créatures** : futur action d'objet `creatureStorage` ; configuration dans le même formulaire, pas d'éditeur supplémentaire. Équipe max. six, captures excédentaires vers réserve, accès depuis objets configurés, réserve commune au monde de la sauvegarde. Ce chantier est réservé au propriétaire Aventure : aucun stockage parallèle ni implémentation dans le socle de quêtes.
- Tests ajoutés : 3 fleurs même définition/placements distincts, remise avec stock insuffisant, transaction, rejeu, réapparition par délai et sortie de zone, nouvelle partie. La normalisation WorldDocument et la compilation des placements sont raccordées et testées par round-trip. Le handler d'interaction historique refuse explicitement les pickups avant raccord de l'hôte Aventure (pas de fausse attribution ni de consommation locale). La véritable transaction Aventure, la visibilité/collision, le rendu inventaire et l'éditeur demeurent NON GREEN.

## Formulaire de récupération — auteur (07/12)
- Dans le volet Interaction existant : « Récupérer cet objet », quantité (1 par défaut), réapparition (jamais par défaut), délai visible uniquement si choisi. Pas de sélecteur d'objet d'inventaire ni d'ID manuel. Les anciens réglages Fouiller, Examiner et Repos sont conservés.
- Le formulaire utilise `editSelectedObject` / `updateSculptPreviewObject` et le commit/undo existants, par placement et par zone. La normalisation canonique conserve les réglages au round-trip WorldDocument.
- Test du contrôleur : sélection, réglages conditionnels, sauvegarde, changement de zone avec même ID de placement, retour et quantité invalide. Validation navigateur/téléphone encore requise. Le formulaire annonce explicitement que la récupération en jeu attend le raccord officiel ; aucun succès simulé de collecte n'est exposé par le handler historique.

## Adaptateurs de progression — 07/12
- Les références objet/acteur sont dérivées de leur type, zone et identifiant de placement existants (`worldProgressionPlacementRefV1`). Deux objets portant le même identifiant local sur deux cartes ne sont jamais confondus. Les Portals gardent leur identifiant canonique. Les références aux espèces et aux items restent validées par leurs propriétaires.
- La compilation du scénario vérifie les cibles réelles du WorldDocument. Le gate d'export World Builder refuse une référence manquante. Les objets portant des ancres de navigation ne sont pas supprimés : utiliser un verrou Portal. Un obstacle amovible ne peut pas être simultanément un pickup.
- `projectWorldQuestAreaV1` est une projection pure de l'état **confirmé** pour les listes d'objets/acteurs : absence après collecte ou ouverture, réapparition selon la règle. Le même résultat doit alimenter rendu et collision existants, sans modifier la carte source. À recalculer lors d'un commit, changement de zone ou échéance de réapparition, pas à chaque frame.
- `proposeWorldPickupV1` réutilise la requête de proximité Sculpt existante (rayon, même niveau, vrai placement de la zone courante) avant la proposition transactionnelle. Le handler historique reste fermé sans autorisation explicite.
- `resolveWorldQuestPortalIntentV1` vérifie le verrou puis délègue à `applyPortalTransition` pour la destination native, sans altérer la paire de portes. Le contrôleur de navigation doit d'abord sélectionner le Portal réel ; l'hôte ne confirme le changement de zone qu'après le succès de la transition.
- Tests ajoutés : projection d'un véritable obstacle du catalogue dans le résolveur de collision, gardiens et identités locales, ouverture de Portal via sa géométrie native, proximité/altitude, refus des doublons, immutabilité du WorldDocument et contrôle d'export. Ce sont des adaptateurs testables, **pas encore un raccord au runtime Sculpt actif**. Aucune transaction Aventure, disparition visuelle en jeu ou publication n'est revendiquée.

## Reprise après les publications parallèles (07/12)
- Réconciliation de la branche avec main 1ea231d5, sans modification de main : commit de fusion 173f634d (parents e7544433 et 1ea231d5). La seule superposition métier dans sculpt-lab.html a conservé le CSS du thème des dialogues et le formulaire de pickup. Les deux historiques sont préservés.
- `createQuestProgressionTransactionV1` : adaptateur de transaction par session, monde et révision, snapshot de l'inventaire lu par le propriétaire, proposition pure, commit atomique délégué, relecture obligatoire de l'état réellement sauvegardé. Une demande concurrente est refusée ; un échec ou un accusé sans état confirmé ne masque pas un objet. L'hôte doit garantir une révision comparable et un snapshot cohérent ; l'adaptateur ne remplace ni l'hôte ni sa sauvegarde.
- `questJournalV1` et `questActorOffersV1` : données de présentation compactes (actives, prêtes à rendre, terminées ; objectif courant ; disponibilité de la remise vérifiée dans l'inventaire). Les quêtes verrouillées ne sont pas proposées. Aucun journal graphique ou dialogue joueur raccordé à ce stade.
- Création rapide dans le **World Assembler actif** : volet repliable « Quêtes et progression », nom, PNJ, objectif et cible issue des éléments réellement placés. Collecte, dialogue, victoire sur gardien et visite de zone ; retour au PNJ et remise optionnels ; récompense monnaie et quête précédente dans les options avancées. Les identifiants sont générés automatiquement. Plusieurs placements d'une même définition récupérable produisent une seule option. Le chemin apply/validation/persist existant est utilisé. Les autres définitions sont conservées. Première version auteur : ajout et lecture de la liste, édition multi-objectifs et verrous détaillés encore à faire.
- Tests ajoutés : échec/absence de commit, concurrence, confirmation et rejeu, vue du journal, disponibilité chez le PNJ, création simple et chaînée, conservation des définitions et sélection de ressources. La CI du candidat exact et le contrôle visuel PC/téléphone restent requis.
- Le dépôt Aventure (Zombicide-40k) a seulement été consulté pour préparer la frontière d'intégration. Aucune modification hors branche Exploration. Le runtime Sculpt actif ne consomme pas encore la transaction ; l'inventaire, la sauvegarde, le rendu/collision actif, la réception du résultat Combat et les dialogues/journal en jeu restent à raccorder. NON GREEN.
