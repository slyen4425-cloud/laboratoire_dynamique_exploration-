# Vue 3D de la carte

Option d'affichage. Le 2,5D reste natif et par défaut : la 3D n'est téléchargée que si la carte ou le joueur la demande.

## Choix de la vue
Dans l'ordre : choix du joueur sur son appareil, vue par défaut de l'univers (Créateur de l'univers dans la PWA, `gensrpg.exploration.universe-view3d.v1:<univers>`), réglage de la carte (`explorationRender`), puis 2,5D. En aventure, le choix se fait dans le menu ☰ de la PWA, qui écrit le même stockage ; seuls les boutons de caméra restent à l'écran. En test de carte et dans Exploration seul, les boutons restent à l'écran.

## Principe
- `src/play/exploration-3d-controller-v1.js` : boutons, choix du joueur, chargement à la demande.
- `src/play/exploration-3d-snapshot-v1.js` : lit la partie en cours. Déplacements, passages et dialogues restent ceux d'Exploration.
- `src/render3d/` : le dessin. `solid` (aspect commun), `ground`, `trees`, `tree-models` et `snow-trees`, `houses`, `props`, `bridges`, `stairs`, `doors`, `rocks`, `objects` (quel objet a un modèle, et sa pose), `view`.
- Les modèles sont construits par code et peints avec les images du jeu. Un objet sans modèle garde son image. Les créatures restent plates (choix de l'auteur).
- Style : ne jamais dénaturer le dessin (`docs/LAB_CHARTE.md`, 6.11 bis).
- Poids : rester petit. Outils communs réutilisés entre objets, aucune image en double, aucun gros binaire dans Git.
- Hauteur par objet : `overrides.lift3d`, en pourcentage d'un étage (-200 à 200, 0 non enregistré). Éditeur : objet sélectionné > « 🧊 Hauteur en vue 3D », pour l'objet, le modèle ou la catégorie. Affichage 3D seulement ; sur un pont, le héros suit. Les escaliers et rampes sont des pentes du sol et n'ont pas ce réglage.
- Escaliers : les dix modèles 2,5D (`stairs`) sont posés sur la pente que monte le héros ; il se tient sur les marches. Collisions inchangées. Les anciens escaliers restent une pente du sol.
- Sans scintillement : bords découpés adoucis (alpha to coverage, canevas opaque), images et feuillages de même profondeur légèrement décalés de façon fixe.
- Héros caché : le décor reste plein et le héros est redessiné par-dessus à 55 %, là où quelque chose le cache, en 3D comme en 2,5D. Réglage par univers `seeThrough` (Créateur de l'univers), actif par défaut ; seul `false` est enregistré.
- Les anciens dessins de face de la maison rouge, de la chaumière bleue et de l'auberge dorée prennent en 3D le modèle de leur version 2,5D ; leurs images 2.5D ne changent pas. « Maison bois et pierre » (carte Forêt 1) est une variante de couleurs du même modèle : tuiles rousses, murs de pierre, mousse et lierre.
- Trois petites maisons à entrée couverte (`doors`), validées par l'auteur : volume posé sur leur dessin, plus une petite image de murs par maison (40 Ko en tout). Elles sont devenues des bâtiments de l'éditeur de carte (collision, intérieur) et gardent leurs identifiants.
- Arbres enneigés : les 20 validés par l'auteur (24/12/2026). Les six conifères (`snow-conifers`) sont des jupes peintes empilées, avec une seule cime et une image commune ; le saule est fait de mèches (120 Ko d'images pour les sept). Les deux arbres nus n'utilisent que leur image du catalogue ; les onze feuillus et tordus (`snow-trees`) ont un tronc en relief, de la neige sur le bois et un feuillage riche (bouquets, petites feuilles, cœur sombre) en un seul dessin par espèce (1,2 Mo d'images en tout, environ 100 Ko par espèce, chargées seulement si l'arbre est sur la carte).
- Maisons rondes enneigées (`round-houses`) : maison champignon et maison de terre, tournées d'après le profil du dessin. Le toit reprend la vue de dos du catalogue ; seul le mur déroulé est une image ajoutée (50 Ko par maison). 
- Pagode, tente nordique et tour de guet enneigées (`snow-houses`), validées par l'auteur (24/12/2026) : murs remis à plat dans une seule image par maison (130 Ko en tout), toits de neige construits par code. Celles qui n'ont pas de modèle gardent leur image.
- Buissons, fleurs, herbes et prairies (`plants`), validés par l'auteur (24/12/2026) : 28 modèles faits de ses dessins, affichés avec les arbres 3D (« Arbres 3D »), groupés et pliant au vent de la carte. Sans collision, comme en 2.5D. Images : 23 petites planches (0,5 Mo en tout), chacune chargée seulement si la carte contient la plante ; les herbes, le muguet et les digitales réutilisent le dessin du jeu.
- Village japonais (`japan-houses`, `japan-trees`), validé par l'auteur (24/12/2026) : temple, maison, quatre glycines, érable rouge, sapin et bambous. Ce sont aussi de nouveaux objets 2.5D (dossiers « Maisons · Japon » et « Arbres · Japon », images dans `manifest.japan-village.v1.json`). Bâtiments : mêmes outils que les maisons enneigées, une planche de 60 Ko chacun. Arbres : mêmes outils que les arbres enneigés, sans neige ; les glycines ajoutent des grappes. Rocher fleuri (`flower-rock`) : pierres en facettes tirées du contour dessiné, fougères et fleurs sur plans croisés fixes ; seules les pierres bloquent.
- Moulin (`windmill`), validé par l'auteur (24/12/2026) : tour, toit, lierre et buissons en volume, trois images (200 Ko). Les ailes tournent avec le vent de la carte (arrêtées si le vent est désactivé) et ne bloquent personne ; seule la tour a une emprise au sol. L'éolienne garde son image animée.
- Rochers (`rocks`) : six modèles validés par l'auteur, une ligne de données par rocher, peints avec l'image du catalogue (aucune image ajoutée). Les autres rochers gardent leur image.
- Collisions (`footprint`) : en 3D, le héros s'arrête aussi à l'emprise au sol des modèles (murs, tronc, caisse) et à un volume arrondi pour les objets restés en image. Cela s'ajoute aux contacts 2,5D et ne vaut que pour la marche : une position atteinte en 3D reste valable en 2,5D, dans une sauvegarde ou au retour d'un combat. Un objet sans collision en 2,5D n'en a pas en 3D.
- Falaises : en 2,5D, le sol caché derrière une falaise est interdit à la marche. En 3D ce sol se voit, donc cette limite (`projectionRise`) vaut 0 pendant la marche, et aussi quand on restaure une position (sauvegarde, retour de combat). De retour en 2,5D, le héros peut toujours ressortir par le nord.
- Tour de la carte (`surroundings`) : le sol continue chaque bord vers l'extérieur puis descend en pente douce vers un niveau commun ; l'image du sol s'y répète en miroir, sans couture, un peu plus sombre. Une rivière continue quelques cases puis se ferme. Décor seulement : personne n'y marche.
- Décor autour de la carte (`outskirts`) : arbres, buissons et rochers pris sur la carte, complétés par des modèles neutres selon le sol (`exploration-outskirts-neutral-v1.js`), toujours aux mêmes places. Si l'eau ne sort pas par tous les côtés, un ruisseau longe le côté le plus calme, avec un pont dans le prolongement du chemin qui sort. Réglage par monde « Décor autour de la carte » : aucun, peu, normal, beaucoup (`explorationRender.outskirts`). Aucune collision, aucun effet en 2,5D.
- Village japonais, ouvrages (`japan-works`) : pont arqué, ponton, murs, portails, torii, lanternes, puits et clôture de bambou, validés par l'auteur le 24/12/2026. Bois, pierre et laque sont peints par le code ; seuls le mur, la porte et deux caractères sont des images. Le héros suit la courbe du pont arqué. On passe sous le torii et le portique ouvert.
- Village japonais, suite (`japan-town`) : boutique, auberge, tour de la cloche, forge, puis portes, cloisons, fenêtre ronde, paravent et estrade, validés par l'auteur le 24/12/2026. Une seule vue 2,5D chacun. Façades et panneaux sont sa peinture, redressée. Décors fixes : les portes ne s'ouvrent pas. Les pièces communes (bois, tuiles, toit) sont dans `japan-workshop` ; une tuile n'a que sa moitié visible, pour rester légère.
- Eau (`water`) : les images animées du 2,5D, avec la même teinte de profondeur, la rive et l'écume réglée par la carte. La rive et l'écume suivent la distance à la vraie berge arrondie (`explorationShore3DV1`), pas les cases. Deux eaux voisines se fondent ; dans un bassin peint, un petit reste d'eau jamais peinte (moins de 30 %) prend l'eau qui l'entoure.
- Roches des hauteurs : les falaises reprennent la roche de la carte et la paroi ou le dessus choisis relief par relief (`reliefMaterials`), les collines rondes leur flanc et leur sommet, avec les mêmes images que le 2,5D.
- Changement de carte : sous l'écran de chargement, la vue 3D est préparée en entier avant d'être montrée (`arrive`), donc pas de passage par le 2,5D. Les intérieurs restent en 2,5D.
- Objet en miroir : ses copies sont groupées à part, sinon le contour sombre passerait devant le modèle.
- Personnages et créatures : images droites, agrandies en hauteur pour garder à l'écran les proportions du dessin malgré la caméra plongeante.

## Idées notées, à voir plus tard (sylvain, 23/12/2026)
Rien de ceci n'est construit.
- Formes 3D toutes faites (maison, pont, caisse…) que le créateur habille avec ses propres images : un gabarit par forme, taille réglable, dans l'éditeur.
- Import de modèles `.glb` par le créateur, avec une limite de poids.
- Pas de code écrit par les joueurs.

## Collines et creux doux
- Éditeur : Terre > « Colline douce », « Creux doux », « Effacer colline ou creux doux ». Hauteur et taille réglables ; glisser enchaîne des collines en crête.
- Données : `terrain.softHills` (absent des cartes qui n'en ont pas). Il faut un sol plat et sec sous toute la colline ; les pinceaux de hauteur et d'eau n'y touchent plus ensuite.
- 2,5D : `render/sculpt-soft-hills-v1.js` ombre le sol déjà peint puis le fait glisser le long de la pente. 3D : la hauteur s'ajoute au maillage du sol.
- Collisions inchangées : le héros monte librement. Le rayon minimal (40 px par niveau) empêche la pente 2,5D de se replier.
- Météo : `lighting.weather` (`precipitation` none/rain/snow, `intensityPct`, `windPct`), à côté de la brume, par carte ou pour tout le monde ; `windPct` 0 = vent désactivé (case « Vent » décochée) ; l'état par défaut (sec, vent 20) n'est pas enregistré. En 3D le vent balance les feuillages et plie les conifères et le saule ; en 2,5D il ne pousse que la pluie et la neige.
