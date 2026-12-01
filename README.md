# Pimp-my-coach

Application de gestion des changements, du temps de jeu et des feuilles de match pour les équipes de hockey du Royal Orée.

| Environnement | Branche | Adresse | Données |
|---|---|---|---|
| Production | `main` | `https://PSEUDO.github.io/pimp-my-coach/` | projet Firebase de production |
| Test | `dev` | `https://PSEUDO.github.io/pimp-my-coach/dev/` | projet Firebase de test |

- `app/` : l'application (page, service hors connexion, icônes).
- `config/prod.js`, `config/dev.js` : configuration Firebase de chaque environnement.
- `VERSION` : numéro de la version ; `CHANGELOG.md` : notes de version.
- `.github/workflows/` : déploiement automatique (prod et test), passage en production, retour arrière.
- `firestore.rules` : règles d'accès aux données (à coller dans chaque projet Firebase).

Voir `GUIDE-VERSIONS.md` pour la mise en place et l'utilisation.
