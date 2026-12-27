# Lessons

Traps met in this project: `YYYY-MM-DD: what went wrong. What to do instead.` Delete what is no longer true.

2026-12-27: Le lien vers les règles de la FIDE, pris dans des résultats de recherche, répondait 404. Ouvrir chaque lien (code 200) avant de le mettre dans une page Règles.
2026-12-27: Session ouverte dans le dossier parent : le navigateur intégré ne trouve pas `.claude/launch.json` du projet. Lancer `node scripts/serve.mjs 8123` et ouvrir l'adresse ; un autre port donne aussi des données séparées de celles de localhost:8080.
2026-12-27: Panneau caché, une fenêtre <dialog> fermée reste dans la page sans l'attribut `open`. Dans un script d'essai, chercher les boutons dans `dialog[open]`, sinon on clique dans l'ancienne.
2026-12-26: Au `hashchange`, js/app.js redessine la page avant les écouteurs des écrans (sur `window`, l'ordre d'inscription compte, pas `capture`). Un écran qui enregistre en étant quitté doit appeler `render()` ensuite, sinon la page suivante montre les anciennes données.
2026-12-26: Un ajout à l'écran de partie commun (js/views/game.js) ne se voit pas à 7 Wonders Duel ni à Magic, qui ont le leur (`gameView`). Essayer chaque jeu de `GAMES`.
2026-12-26: Un écran de saisie qui s'enregistre quand on le quitte effaçait ce qu'une autre page venait d'enregistrer, même sans rien toucher. Comparer la saisie à ce que l'écran affichait en s'ouvrant, pas aux données actuelles. Pour l'essayer : deux pages dans le navigateur, l'une dans une iframe.
2026-12-25: Feuille FFT publiée avec des colonnes + écrasées : un tableau à largeur automatique réduit à presque rien une colonne sans valeur. Pour des colonnes régulières, `table-layout: fixed`, et essayer aussi une partie courte où des joueurs n'ont rien dans une colonne.
2026-12-24: Avec plusieurs doigts posés, le navigateur n'envoie pas de `click`. Sur un écran partagé, compter l'appui au `pointerup` (js/games/magic/press.js), et garder `click` pour le clavier et les lecteurs d'écran.
2026-12-24: Une erreur de saisie se place dans `.sticky-action`, au-dessus du bouton (`problemBox` de js/views/dealform.js) : ailleurs, elle finit hors de l'écran sur les longs formulaires.
2026-12-24: Changer CACHE dans sw.js à chaque publication, même sans nouveau fichier : le cache hors ligne est alors refait d'un bloc. Mettre à jour le numéro dans tests/sw.test.js.
2026-12-24: Le texte français du livret d'Harmonies dit « emplacement vide le plus bas » pour une carte Animal, mais son exemple illustré (total 63) montre le plus grand nombre découvert. Vérifier un barème sur les exemples chiffrés et les images, pas seulement sur le texte extrait d'un PDF.
2026-12-24: Une page de saisie restée ouverte garde un formulaire périmé (elle n'est pas redessinée quand une autre page écrit). Les règles qui protègent les données doivent être dans js/store.js, pas seulement dans l'écran.
2026-12-24: GitHub Pages sert les fichiers avec `max-age=600`. Un service worker qui remplit son cache sans `cache: 'reload'` peut y mettre d'anciens fichiers, et l'app s'ouvre vide hors ligne. Essayer les mises à jour avec un serveur qui envoie un max-age : scripts/serve.mjs envoie `no-cache` et cache ce défaut.
2026-12-24: Les caches du navigateur sont partagés par tous les sites de maupfau.github.io. L'ancien sw.js supprimait aussi ceux des autres sites à chaque installation. Ne supprimer que les caches dont le nom commence par `compteur-`.
2026-12-24: Panneau du navigateur intégré caché = pas d'image dessinée, donc l'événement `close` des <dialog> n'arrive pas et une confirmation semble bloquée. Dans un script d'essai, émettre `close` soi-même.
2026-12-24: Une cellule de tableau `position: sticky` avec un z-index passe par-dessus le bouton collé en bas. Garder `isolation: isolate` sur .score-wrap.
2026-12-19: Le navigateur intégré garde des données de test sur localhost:8080. Avant d'injecter ou de supprimer des parties pour un test, copier la clé « compteur-tarot » de localStorage et la remettre après.
2026-12-19: Les données sont dans localStorage, partagé par toutes les pages ouvertes de l'app (onglet + app installée). Ne jamais écrire dans le stockage pendant un simple affichage, et relire le stockage avant chaque modification (store.sync).
2026-12-19: Le service worker met en cache la liste ASSETS de sw.js. Tout nouveau fichier css/, js/ ou icons/ doit y être ajouté : `node scripts/check.mjs` (dans verify) le signale sinon.
2026-12-19: Pour tester l'app dans le navigateur intégré, un simple changement de hash ne recharge pas le JavaScript : faire location.reload() après une modification de code.
2026-12-24: Le navigateur intégré de Claude refuse d'installer le service worker (« unknown error when fetching the script »), en ligne comme en local, alors que le fichier est valide. Vérifier la mise à jour et le mode hors ligne avec Edge sans fenêtre (`msedge --headless=new --remote-debugging-port`, profil temporaire) ou sur le téléphone.
