# Sources de l'application

- `app.fr.js` : code de l'application, textes en français (source principale).
- `core.js` : algorithme des changements.
- `i18n/` : traduction anglais / néerlandais au moment du build.
  - `tr1.py` … `tr5.py` : traductions (texte français → anglais, néerlandais).
  - `i18n.js` : remplace chaque texte français par une recherche dans la table ; `prelude.js` contient la table et le choix de la langue.

Build : `node i18n/i18n.js build app.fr.js tr.json out.js i18n/extra.json` (tr.json est produit à partir des fichiers tr*.py),
puis `app/app.js` = core.js + out.js dans un bloc `{ }`. Un texte sans traduction reste en français.
