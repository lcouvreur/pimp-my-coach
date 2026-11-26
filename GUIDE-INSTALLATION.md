# Pimp-my-coach — guide d'installation

Durée : environ 25 minutes, une seule fois. Tout est gratuit.

Le programme est une **application web installable** : une icône sur l'écran d'accueil (Android, iPhone) et sur le bureau (PC). Elle fonctionne **sans Internet** au bord du terrain et **synchronise** les données dès que le réseau revient.

Deux services gratuits sont nécessaires :

- **Firebase** (Google) : garde les équipes et les matchs, et les synchronise entre vos appareils.
- **GitHub Pages** : héberge l'application à une adresse internet fixe.

---

## Étape 1 — Firebase (synchronisation)

1. Allez sur <https://console.firebase.google.com> et connectez-vous avec un compte Google.
2. Cliquez sur **Créer un projet**. Nom : `pimp-my-coach`. Google Analytics : **désactivé**. Cliquez sur **Créer**.
3. Menu de gauche **Créer › Authentication** › **Commencer** › onglet **Mode de connexion** › **Adresse e-mail/Mot de passe** › **Activer** › **Enregistrer**.
4. Menu de gauche **Créer › Firestore Database** › **Créer une base de données**.
   - Emplacement : **eur3 (europe-west)**.
   - Mode : **production**.
5. Dans Firestore, onglet **Règles** : effacez tout, collez le contenu du fichier `firestore.rules`, puis cliquez sur **Publier**.
6. Cliquez sur la roue dentée › **Paramètres du projet** › en bas, **Vos applications** › icône **Web `</>`**.
   - Nom : `pimp-my-coach`. Ne cochez pas « Firebase Hosting ». Cliquez sur **Enregistrer l'application**.
   - Copiez le bloc `firebaseConfig = { ... }` affiché.
7. Ouvrez le fichier `config.js` avec le Bloc-notes. Remplacez `null` par le bloc copié. Le résultat doit ressembler à ceci :

```js
window.PMC_FIREBASE = {
  apiKey: "AIza...",
  authDomain: "pimp-my-coach-xxxx.firebaseapp.com",
  projectId: "pimp-my-coach-xxxx",
  storageBucket: "pimp-my-coach-xxxx.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

Ces informations ne sont pas secrètes. Ce sont les règles de l'étape 5 qui protègent les données : seuls les comptes membres d'une équipe peuvent la lire ou la modifier.

---

## Étape 2 — GitHub Pages (hébergement)

1. Créez un compte sur <https://github.com>. Le pseudo choisi apparaîtra dans l'adresse de l'application.
2. Cliquez sur **New repository**. Nom : `pimp-my-coach`. Visibilité : **Public**. Cliquez sur **Create repository**.
3. Cliquez sur le lien **uploading an existing file**. Glissez **tous les fichiers** de ce dossier, y compris le `config.js` modifié. Cliquez sur **Commit changes**.
4. Allez dans **Settings › Pages**.
   - Source : **Deploy from a branch**.
   - Branche : **main**, dossier **/ (root)**.
   - Cliquez sur **Save**.
5. Après une à deux minutes, l'application est disponible à l'adresse :
   `https://VOTRE-PSEUDO.github.io/pimp-my-coach/`
6. Dans Firebase, allez dans **Authentication › Paramètres › Domaines autorisés** › **Ajouter un domaine** › `VOTRE-PSEUDO.github.io`.

---

## Étape 3 — Installer sur vos appareils

Ouvrez l'adresse de l'application **avec le réseau**, puis :

- **Android (Chrome)** : bouton **Installer l'application** en haut de la page, ou menu **⋮ › Installer l'application**.
- **iPhone (Safari)** : bouton **Partager** › **Sur l'écran d'accueil**.
- **PC Windows (Chrome ou Edge)** : bouton **Installer l'application**, ou icône d'installation dans la barre d'adresse.

Sur chaque appareil, allez dans l'onglet **Saison › Synchronisation**.

- La première fois : **Créer un compte** (e-mail et mot de passe).
- Ensuite, sur les autres appareils : **Se connecter** avec le **même** e-mail.

Ouvrez l'application une fois avec le réseau après l'installation. Ensuite, elle fonctionne sans Internet.

---

## Utilisation

- **Plusieurs équipes** : liste « Équipe » en haut de la page › **Nouvelle équipe**. Le format (postes, nombre de joueurs sur le terrain) se règle dans **Préparer › Réglages de l'équipe**.
- **Partager une équipe avec un autre coach** : dans **Préparer › Réglages de l'équipe**, copiez le **code de l'équipe** et envoyez-le. L'autre coach installe l'application, crée son compte, puis saisit le code dans **Rejoindre une équipe**.
- **Sauvegarde** : **Saison › Exporter** télécharge un fichier de l'équipe. Vous pouvez le ranger dans OneDrive. **Importer** recharge ce fichier, y compris un fichier exporté de l'ancienne version de l'application.
- **Hors connexion** : le badge en haut indique « Hors ligne ». Tout continue de fonctionner, et les données sont envoyées dès le retour du réseau.

---

## Mettre à jour l'application

Quand vous recevez une nouvelle version de `index.html` :

1. Dans GitHub, ouvrez le dépôt `pimp-my-coach`.
2. Cliquez sur **Add file › Upload files**, glissez le nouveau fichier, puis **Commit changes**.

Les appareils reçoivent la nouvelle version à la prochaine ouverture avec réseau. Vos données ne sont pas touchées.

---

## Bon à savoir

- **Coût** : gratuit. Le plan gratuit de Firebase (Spark) suffit très largement pour quelques équipes.
- **Données des enfants** : utilisez seulement les **prénoms**. Les données sont stockées chez Google (Firebase, en Europe) et ne sont visibles que par les comptes membres de l'équipe.
- **Mot de passe oublié** : bouton **Mot de passe oublié** dans l'onglet Saison.
- **Problème de connexion** (« Connexion impossible ») : vérifiez l'étape 1.3 (méthode e-mail activée) et l'étape 2.6 (domaine autorisé).
