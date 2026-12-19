# Lessons

Traps met in this project: `YYYY-MM-DD: what went wrong. What to do instead.` Delete what is no longer true.

2026-12-19: Le navigateur intégré garde des données de test sur localhost:8080. Avant d'injecter ou de supprimer des parties pour un test, copier la clé « compteur-tarot » de localStorage et la remettre après.
2026-12-19: Les données sont dans localStorage, partagé par toutes les pages ouvertes de l'app (onglet + app installée). Ne jamais écrire dans le stockage pendant un simple affichage, et relire le stockage avant chaque modification (store.sync).
2026-12-19: Le service worker met en cache la liste ASSETS de sw.js. Tout nouveau fichier css/, js/ ou icons/ doit y être ajouté : `node scripts/check.mjs` (dans verify) le signale sinon.
2026-12-19: Pour tester l'app dans le navigateur intégré, un simple changement de hash ne recharge pas le JavaScript : faire location.reload() après une modification de code.
2026-12-19: Le navigateur intégré de Claude refuse d'installer le service worker sur l'adresse GitHub Pages (« unknown error when fetching the script »), alors que le fichier est valide et qu'il s'installe en local. Vérifier le mode hors ligne sur un vrai Chrome ou sur le téléphone.
