# Ville — candidat NON GREEN
Base : 1df4045342a8fa538b18a723aa59afd8d0e40a05. Sources auteur déposées sur main : PNG 95 sprites et ZIP textures/bordures. Empreintes Git vérifiées. Mairie et gare absentes du pack approuvé, non inventées. Les 95 sprites restent PNG RGBA natifs (le ZIP WebP n'a pas été déposé), sans conversion, agrandissement ni découpe supplémentaire.
- 21 modèles de bâtiments en 3 orientations distinctes, 32 props, 7 modules de trottoir ; entrées natives classées Ville. Dimensions proportionnelles aux sources ; visuels uniquement, pas de collision ou portail inventé.
- 6 matériaux path, 7 surfaces, bande automatique de trottoir beige. Réutilisation des registres et du renderer canoniques. Conservation des choix pour routes courbes.
- Extraction contrôlée depuis les deux ZIP sources ; aucune duplication d'archives dans Pages. Aucun changement au moteur eau, sauvegarde, cache ou interactions.
- À vérifier : tests CI, affichage réel et raccords de la bande, collision/échelle souhaitée, import/export monde, budget Pages et raccord PWA distinct. Ne pas déclarer GREEN avant validation.

## Extension demandée par l'auteur : aucun visuel codé en dur dans les règles du moteur
Les nouveaux choix natifs sont projetés depuis les métadonnées du pack, sans liste HTML dupliquée. Les chemins personnels existants restent issus du registre composé et les courbes acceptent tout matériau de type path. Catalogue de bordures natif séparé du renderer. À terme : importer des bandes personnelles, fournir un résolveur d'assets partagé et préserver leurs références dans les sauvegardes/export monde. Ne pas présenter cet import de bordures comme déjà disponible. Les restrictions existantes des textures personnelles hors carte principale restent à traiter dans un lot dédié.

## CI 11eb3ee — 1658/1664
Extraction exacte réussie (116 fichiers, 8 851 764 octets). Six échecs : ordre de priorité plain/mountain et inventaires historiques des matériaux/bâtiments. Correctif : ordre historique conservé ; couverture exacte des identifiants et chemins par union des manifestes ; tests supplémentaires de résolution, intégrité et valeurs par défaut. En attente de la CI du nouveau SHA.
