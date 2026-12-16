# Notes de version

Le numéro de version est dans le fichier `VERSION` (format MAJEUR.MINEUR.CORRECTIF) :
- CORRECTIF (1.1.0 → 1.1.1) : correction de bug ;
- MINEUR (1.1.0 → 1.2.0) : nouvelle fonction ;
- MAJEUR (1.1.0 → 2.0.0) : grand changement.

## 2.3.0
- Langues : français, anglais et néerlandais. Choix à la première ouverture (étape 1 de l’assistant) ou en bas de page (FR · EN · NL). Par défaut, la langue du téléphone (néerlandais, français, sinon anglais).
- Noms des postes traduits à l’affichage (Éléphant / Elephant / Olifant, etc.) ; les équipes enregistrées ne changent pas.
- Ressources : règles en néerlandais (KBHB indoor, Sportief reglement Hockey Vlaanderen outdoor) et en anglais (règles FIH) ; les vidéos et le Start 2 Coach restent en français, marqués (FR).

## 2.2.1
- Onglet Plan : bouton « Tableau noir » (à côté de « Autre proposition ») qui ouvre le tableau noir du type de match (indoor ou outdoor).

## 2.2.0
- Assistant de première ouverture en 3 étapes : 1) club et statistiques, 2) se connecter, créer un compte ou continuer sans compte, 3) nom de l’équipe et prénoms des joueurs (niveau et postes ensuite dans « Mes équipes »). « Quitter l’assistant » à chaque étape. Si le compte a déjà des équipes, l’assistant s’arrête après la connexion.
- Plus d’équipe d’exemple (U11G-2 et ses 10 joueuses) à la première ouverture : on part d’une équipe vide « Mon équipe ».

## 2.1.1
- Choix de la couleur : les noms de clubs ne sont plus indiqués à côté des couleurs.
- Première ouverture sur téléphone : la fenêtre de bienvenue ne dépassait plus de l’écran (on ne voyait que le bas). Elle est maintenant courte : choix du club (les couleurs et le cri de club suivent automatiquement, avec aperçu immédiat) et accord pour les statistiques. Couleur et cri se changent ensuite dans « Mon profil » ou « Confidentialité ». La fenêtre défile si l’écran est très petit.
- Choisir un club connu (Orée, Rasante, White Star, Ombrage, Racing) sélectionne aussi sa couleur dans les formulaires.
- « Passer en production » et « Revenir à une version » relancent le déploiement sur le nouveau code, pour que le site de production soit bien mis à jour.
- Règles Firestore : en-tête mis à jour (version 2.1.0, cri de club) ; contenu inchangé.

## 2.1.0
- Nouvel onglet « Ressources » (après Saison), avec un sélecteur Indoor / Outdoor.
- Ressources outdoor : vidéo des règles expliquées par un papa.
- « Mon cri de club » remplace le champ « Nom du club » (création de compte, profil, bienvenue) : il s’affiche sous le titre. Pré-rempli avec « <club>! On va tout gagner ! », modifiable à volonté. Règles Firestore mises à jour (champ `cry`).
- Tableau noir en plein écran (fond blanc, terrain bleu comme dans le reste de l’application ; en indoor, les pions ont la forme du poste — éléphant, lion, étoile, casque de gardien — en vert pour nous et en rouge pour les adversaires) : postes de l’équipe, gardien, balle et adversaires à déplacer au doigt ou à la souris ; dessin de flèches ; « Remettre en place ». Terrain vertical sur téléphone, horizontal sur grand écran.
- Liens : règles de la fédération (indoor ARBH, règlement sportif LFH 2025-2026 en outdoor), vidéos indoor (règles et positionnement), document Start 2 Coach de la LFH.
- Mon profil : retrait du bloc « Accès gestionnaire ».

## 2.0.1
- Buteuses : colonnes « Matchs joués » et « Buts / match » (matchs joués sur le terrain uniquement ; un match joué comme gardien ne compte pas).
- Titre « Pimp-my-coach » en blanc pour les clubs autres que l’Orée.
- Mon profil : bloc « Accès gestionnaire » avec le projet Firebase utilisé, l’identifiant à copier, le diagnostic et un bouton « Vérifier à nouveau ».

## 2.0.0 — ouverture à tous les clubs
- Inscription : nom ou surnom, club (liste des clubs belges ou « Autre ») et couleur dominante (bleu Orée, vert La Rasante, rouge White Star, jaune Ombrage, noir Racing). Le nom ou surnom remplace l’e-mail en haut de l’écran.
- Sur téléphone, le compte s’affiche au-dessus du titre.
- Menu du compte : « Mon profil », « Contacter le gestionnaire » et « Supprimer mon compte » (mot de passe + saisie de SUPPRIMER).
- Onglet Plan : bouton « Effacer la préparation » avec confirmation.
- Première ouverture : choix du club et de la couleur, et accord pour les statistiques anonymes (modifiable dans « Confidentialité », en bas de page).
- Statistiques d’usage : identifiant anonyme avec accord, converti en compte lors de l’inscription.
- Page Contact (bas de page) : signaler un bug ou demander une amélioration.
- Page Admin, visible seulement par le gestionnaire : utilisateurs, coordonnées des inscrits, utilisation, messages.
- Règles Firebase mises à jour (profils, statistiques, messages, admin) : à coller dans les deux projets.

## 1.6.1
- Correction : la zone « Partager avec un autre coach » se met à jour dès la connexion au compte (le bouton de création de code n’apparaissait pas toujours).

## 1.6.0
- Réglages de l’équipe : case « Avec gardien(ne) », réglée séparément pour l’indoor et l’outdoor. Sans gardien, tous les joueurs présents tournent sur le terrain ; le terrain compte un joueur de moins (ajoutez un poste si besoin).

## 1.5.0 — sécurité
- Toutes les données reçues (synchronisation, fichiers importés, appareil) sont contrôlées avant affichage : plus d’injection de code possible par un coach invité, plus de plantage sur une donnée abîmée.
- Politique de sécurité du contenu (CSP) ; le code est dans un fichier séparé.
- Partage : codes d’invitation aléatoires de 24 caractères, créés et révoqués par le propriétaire ; l’identifiant d’équipe ne permet plus de rejoindre une équipe.
- Règles d’accès : seul le propriétaire gère les membres et supprime un match ; un membre peut quitter l’équipe.
- La déconnexion efface les équipes de l’appareil (elles restent dans le compte).
- Nouveaux comptes : mot de passe d’au moins 10 caractères et e-mail de vérification.
- Publication : numéro de version contrôlé, actions GitHub figées par empreinte.

## 1.4.0
- Bulles « i » à côté des titres : une explication de chaque encadré s’ouvre d’un clic.
- Feuille de match : champ libre « Commentaires sur le match », visible et modifiable dans l’historique.
- Briefing : consignes de l’équipe écrites dans « Mes équipes » (une version indoor, une version outdoor), affichées sous forme de liste numérotée dans l’onglet Plan.

## 1.3.0
- Feuille de match : bouton « Clôturer le match » qui enregistre la feuille et la range dans l’historique.
- Historique « Les matchs » : chaque match se rouvre avec « Ouvrir » pour modifier la date, l’adversaire, le type, le score, les PC et les buts, ou pour le supprimer.

## 1.2.0
- Nouvel onglet « Mes équipes » : nom, niveau et postes préférés des joueurs, réglages et partage de l’équipe.
- « Préparer » ne garde que le match et les présences du jour (cases à cocher, boutons Tous / Aucun).
- Compte en haut à droite : bouton « Login » ; une fois connecté, menu avec « Changer le mot de passe » et « Se déconnecter ».
- But de l’Orée : un seul bouton ouvre une fenêtre avec les prénoms (terrain puis banc), puis « But sur PC » ou « But en jeu ».
- Site de test : mis à jour automatiquement à chaque envoi sur dev, sans réglage d’environnement dans GitHub.

## 1.1.0
- Versions : environnement de test (dev) et de production séparés, passage en production en un clic, retour à une version précédente.
- Le numéro de version est affiché en bas de page.
- Bandeau « Nouvelle version prête » : la mise à jour se fait quand vous le décidez, jamais pendant un match.
- Protection de l'historique : format des données versionné, conversion automatique des anciennes données, aucune donnée supprimée lors d'une mise à jour.

## 1.0.0
- Changements de joueurs avec temps de jeu égal, mode en direct, feuilles de match, statistiques de saison.
- Plusieurs équipes, formats de jeu réglables, synchronisation entre appareils, partage entre coachs, fonctionnement hors connexion.
