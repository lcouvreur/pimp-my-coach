# Pimp-my-coach — mise en place de la version 2.0.0

À faire **dans chaque projet Firebase** (test, puis production après le passage en production).

## 1. Nouvelles règles
Firestore Database › Règles › remplacer tout par le contenu de `firestore.rules` › **Publier**.

## 2. Activer l'identifiant anonyme
Authentication › Mode de connexion › **Ajouter un fournisseur** › **Anonyme** › Activer › Enregistrer.
Sans cela, les statistiques des utilisateurs non inscrits et l'envoi de messages sans compte ne fonctionnent pas.

## 3. Vous déclarer gestionnaire (page Admin)
1. Dans l'application **de l'environnement concerné** (site de test pour le projet de test, production pour le projet de production), connectez-vous, ouvrez le menu du compte › **Mon profil**, et copiez l'**identifiant technique** (bouton Copier). L'identifiant est différent dans chaque projet.
2. Firebase › Firestore Database › Données › **Commencer une collection** › identifiant de la collection : `config`.
3. Identifiant du document : `admin`.
4. Ajoutez un champ `uids`, type **array** (tableau), avec une valeur de type **string** : collez votre identifiant technique. Enregistrer.
5. Dans l'application : Mon profil › **Vérifier à nouveau**. L'onglet **Admin** apparaît ; sinon, le message indique la cause.

Le document `config/admin` ne peut pas être modifié depuis l'application : seul un accès à la console Firebase permet d'ajouter un gestionnaire.

## 4. Vérifier
- Page Contact (bas de page) : envoyer un message de test, il apparaît dans Admin › Messages.
- Créer un compte de test : il apparaît dans Admin › Utilisateurs.
