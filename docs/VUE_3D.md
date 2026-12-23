# Vue 3D de la carte

Option d'affichage. Le 2,5D reste natif et par défaut : la 3D n'est téléchargée que si la carte ou le joueur la demande.

## Principe
- `src/play/exploration-3d-controller-v1.js` : boutons, choix du joueur, chargement à la demande.
- `src/play/exploration-3d-snapshot-v1.js` : lit la partie en cours. Déplacements, collisions, passages et dialogues restent ceux d'Exploration.
- `src/render3d/` : le dessin. `solid` (aspect commun), `ground`, `trees` et `tree-models`, `houses`, `props`, `bridges`, `stairs`, `doors`, `objects` (quel objet a un modèle, et sa pose), `view`.
- Les modèles sont construits par code et peints avec les images du jeu. Un objet sans modèle garde son image. Les créatures restent plates (choix de l'auteur).
- Poids : rester petit. Outils communs réutilisés entre objets, aucune image en double, aucun gros binaire dans Git.
- Hauteur par objet : `overrides.lift3d`, en pourcentage d'un étage (-200 à 200, 0 non enregistré). Éditeur : objet sélectionné > « 🧊 Hauteur en vue 3D », pour l'objet, le modèle ou la catégorie. Affichage 3D seulement ; sur un pont, le héros suit. Les escaliers et rampes sont des pentes du sol et n'ont pas ce réglage.
- Escaliers : les dix modèles 2,5D (`stairs`) sont posés sur la pente que monte le héros ; il se tient sur les marches. Collisions inchangées. Les anciens escaliers restent une pente du sol.
- Sans scintillement : bords découpés adoucis (alpha to coverage, canevas opaque), images et feuillages de même profondeur légèrement décalés de façon fixe, et voile régulier autour du héros au lieu de pointillés. Les petites plantes n'ont pas de voile.
- Trois petites maisons à entrée couverte (`doors`), validées par l'auteur : volume posé sur leur dessin, plus une petite image de murs par maison (40 Ko en tout). Elles sont devenues des bâtiments de l'éditeur de carte (collision, intérieur) et gardent leurs identifiants.
- Personnages et créatures : images droites, agrandies en hauteur pour garder à l'écran les proportions du dessin malgré la caméra plongeante.

## Idées notées, à voir plus tard (sylvain, 23/12/2026)
Rien de ceci n'est construit.
- Formes 3D toutes faites (maison, pont, caisse…) que le créateur habille avec ses propres images : un gabarit par forme, taille réglable, dans l'éditeur.
- Import de modèles `.glb` par le créateur, avec une limite de poids.
- Pas de code écrit par les joueurs.
