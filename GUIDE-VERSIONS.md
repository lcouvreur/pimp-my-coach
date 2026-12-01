# Pimp-my-coach — versions, test et production

## Le principe

| | Test (dev) | Production |
|---|---|---|
| Branche GitHub | `dev` | `main` |
| Adresse | `…github.io/pimp-my-coach/dev/` | `…github.io/pimp-my-coach/` |
| Données | projet Firebase **de test** | projet Firebase **de production** (vrais matchs) |
| Repère visuel | bandeau orange « Environnement de test » | aucun bandeau |

Le cycle d'une nouvelle version :

1. **Claude** envoie la nouvelle version sur la branche `dev`. Le site de test se met à jour tout seul en 1 à 2 minutes.
2. **Vous** testez sur l'adresse `/dev/`, avec des données de test.
3. **Vous** cliquez sur **Passer en production**. La production devient exactement la version testée. Elle reçoit un numéro de version (ex. `v1.2.0`) et une note de version.
4. En cas de problème, **Revenir à une version** remet une version précédente en production en un clic.

**L'historique des matchs ne dépend pas des versions.** Les données sont dans Firebase, pas dans les fichiers de l'application. Publier une version, ou revenir en arrière, ne touche jamais aux équipes ni aux matchs.

---

## Mise en place (une seule fois, environ 30 minutes)

### 1. Deux projets Firebase

Si vous avez déjà suivi `GUIDE-INSTALLATION.md`, votre projet existant devient la **production**. Il suffit de créer le projet de **test**.

Pour chaque projet (`pimp-my-coach` et `pimp-my-coach-dev`), suivez l'étape 1 de `GUIDE-INSTALLATION.md` :

- activer la connexion par e-mail ;
- créer la base Firestore (eur3, mode production) ;
- coller les règles de `firestore.rules` ;
- créer l'application Web et copier sa configuration.

Collez ensuite la configuration :

- du projet de production dans `config/prod.js` ;
- du projet de test dans `config/dev.js`.

### 2. Le dépôt GitHub

1. Créez un dépôt **Public** nommé `pimp-my-coach`, ou utilisez le vôtre. D'anciens fichiers à la racine peuvent rester : seuls les dossiers `app/` et `config/` servent à construire le site.
2. **Add file › Upload files** : glissez le contenu de ce dossier, puis **Commit changes**.
   - Le glisser-déposer ignore le dossier `.github`. Créez ses fichiers un par un avec **Add file › Create new file**.
   - Tapez le nom `.github/workflows/deploy.yml`, collez le contenu du fichier, puis **Commit changes**.
   - Faites de même pour `dev.yml`, `promote.yml` et `rollback.yml`.
3. Créez la branche de test : bouton **main** (en haut à gauche de la liste des fichiers) › tapez `dev` › **Create branch: dev from main**.
4. **Settings › Pages › Build and deployment › Source** : choisissez **GitHub Actions**.
5. Onglet **Actions** › **Déployer le site** › **Run workflow**. Après 1 à 2 minutes, les deux adresses fonctionnent.
6. Dans **chaque** projet Firebase : **Authentication › Paramètres › Domaines autorisés** › ajoutez `VOTRE-PSEUDO.github.io`.

### 3. Me donner accès au dépôt (pour que je pousse les mises à jour)

1. Dans claude.ai : **Personnaliser › Connecteurs › GitHub** › connectez votre compte (connectez-vous d'abord sur github.com dans le même navigateur).
2. Si GitHub vous le demande, autorisez l'application Claude sur le dépôt `pimp-my-coach`.
3. Dites-moi ensuite le nom exact du dépôt (ex. `votre-pseudo/pimp-my-coach`).

Je n'écris **que sur la branche `dev`**. Le passage en production reste toujours votre décision.

---

## Quand les règles d'accès changent

Certaines versions modifient aussi `firestore.rules`. La note de version le signale. Dans ce cas, avant de tester :

1. Ouvrez le fichier `firestore.rules` dans GitHub (branche `dev`), cliquez sur l'icône **Copier**.
2. Firebase, projet **de test** › **Firestore Database › Règles** › remplacez tout › **Publier**.
3. Après le passage en production, faites de même dans le projet **de production**.

## Au quotidien

### Tester une nouvelle version

- Ouvrez `https://VOTRE-PSEUDO.github.io/pimp-my-coach/dev/`.
- Le bandeau orange indique le numéro de version en test (ex. `v1.2.0-dev.a1b2c3d`).
- Créez un compte de test (il peut avoir le même e-mail) et essayez avec de fausses équipes. Les vraies données ne sont pas visibles ici.
- Vous pouvez aussi l'installer comme application. Elle apparaît à côté de l'application de production, avec ses propres données.

### Passer en production

1. Onglet **Actions** › **Passer en production** › **Run workflow** › **Run workflow**.
2. En 2 à 3 minutes :
   - la production devient la version testée ;
   - un numéro `v…` est créé ;
   - une note de version est publiée (onglet **Releases**).
3. Sur les appareils, le bandeau **« Une nouvelle version est prête »** apparaît. Cliquez sur **Recharger** quand vous le voulez, **pas pendant un match**. Rien n'est forcé.

Le bouton refuse de s'exécuter si le numéro de version n'a pas changé. C'est voulu : chaque version en production a un numéro unique.

### Revenir à une version précédente

Onglet **Actions** › **Revenir à une version** › **Run workflow** › tapez le numéro (ex. `1.1.0`) › **Run workflow**.

### Voir la version utilisée

Le numéro est affiché en bas de chaque page (ex. `v1.2.0`).

---

## Comment l'historique est protégé

- **Données séparées du code.** Les équipes et les matchs sont dans Firebase. Une mise à jour ne remplace que les fichiers de l'application.
- **Format des données numéroté.** Chaque équipe et chaque match porte le numéro de format qui l'a écrit (`schema`).
- **Conversion automatique.** Quand une version change le format, elle contient une conversion de l'ancien vers le nouveau format. La conversion **ajoute** des informations et **n'en supprime jamais**. Les anciens matchs sont convertis à la lecture, puis réenregistrés dans le nouveau format.
- **Protection contre les anciennes versions.** Un téléphone pas encore mis à jour ne réécrit jamais des données enregistrées par une version plus récente. L'équipe s'affiche en **lecture seule**, avec un message invitant à recharger l'application.
- **Données de test séparées.** Les essais sur `/dev/` utilisent un autre projet Firebase. Un bug en test ne peut pas toucher les vrais matchs.
- **Sauvegarde manuelle.** **Saison › Exporter** reste disponible pour garder une copie dans OneDrive. Faites-le avant une version majeure (ex. `2.0.0`).
