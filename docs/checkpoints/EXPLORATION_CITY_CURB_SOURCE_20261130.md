# Trottoir Ville — correctif candidat NON GREEN
START 46b99f9f38af13993f0d19563a19125dc7a008f0. Auteur : cassures et mauvais raccord du trottoir, bordures historiques validées.
- Audit de la bande déposée 512x128 : alpha visible y25..103 ; colonnes 0 et 384 presque entièrement transparentes, bord de blocs arrondis ; aucun profil dédié. Défaut de préparation avéré, la contribution de la géométrie réelle de la capture reste à confirmer.
- Propriétaire unique : renderer RoadBorder V3 existant, contour et données WorldSurface inchangés. Déclaration du profil dans le catalogue, correction alpha locale et bornée des coupures verticales de la source lors du décodage. Aucune modification des autres styles, aucune régénération de source.
- Régression numérique et vraie image WebP rendue en Chromium dans la même scène de courbes que le bois approuvé. Preview PNG CI. Exiger CI verte puis recette auteur dans le véritable labo avant PWA.
- Hors périmètre : modification du moteur de route, import des bordures personnelles, objets, eau et sauvegardes.
