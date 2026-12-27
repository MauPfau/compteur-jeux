# Fiche de chaque jeu sur la page de choix (conception et plan)

Approuvée par le propriétaire le 2026-12-27. « (Claude) » marque un choix proposé par Claude, à corriger au besoin.

## But
Savoir ce que fait l'app pour un jeu, depuis la page « À quoi on joue ? », sans ouvrir le jeu.

Lecture de Claude, non corrigée : surtout pour quelqu'un qui découvre l'app, et pour distinguer un compteur de points d'une app companion.

Hors sujet : les règles des jeux (onglet « Règles »), une visite guidée de l'app.

Ce serait raté si : toucher une tuile n'ouvrait plus le jeu directement, ou si un jeu ajouté plus tard n'avait pas de fiche.

## Approches
1. **Bouton « i » visible sur chaque tuile** (choisie par le propriétaire) : se découvre seul, marche au doigt, à la souris et au clavier. Coût : un rond de plus par tuile.
2. Tooltip : demande un survol, impossible au doigt.
3. Appui long : rien ne l'annonce, et sur un lien Android ouvre déjà le menu du navigateur.
4. Texte toujours visible : 11 tuiles plus hautes, pour un texte lu une fois.

## Ce qu'on voit
- « i » en haut à droite de la tuile, zone à toucher de 44 px. Le reste de la tuile ouvre le jeu comme avant.
- Fiche aux couleurs du jeu : nom, « Compteur de points » ou « App companion », nombre de joueurs, une phrase, 2 ou 3 points forts, « Fermer » et « Ouvrir ».
- Fermeture : « Fermer », touche retour ou Échap, appui à côté.

## Dans la durée (demandé par le propriétaire le 2026-12-27)
- Tout jeu ajouté a sa fiche : un test échoue sinon.
- Une modification majeure d'un jeu oblige à vérifier si sa fiche doit changer : règle écrite dans `CLAUDE.md`, un test ne peut pas en juger.

## Plan
- [x] `tests/about.test.js` : chaque jeu de `GAMES` a un champ `about` complet et court ; texte du nombre de joueurs.
- [x] Champ `about: {companion?: true, text: string, points: string[]}` dans chaque `js/games/<id>/index.js`, décrit dans `js/games.js`. Le nombre de joueurs vient de `players` (Claude : pas de doublon à tenir à jour).
- [x] `js/views/about.js` : `playersText(players)`, `kindText(about)`, `openAbout(root, type)`. La fenêtre est ajoutée dans la page, donc elle disparaît avec elle.
- [x] Bouton dans `js/views/choice.js`, à côté du lien et non dedans (un bouton dans un lien n'est pas valide). Styles dans `css/app.css`.
- [x] `sw.js` : nouveau fichier dans `ASSETS`, cache v23. README et mémoire.
- [x] Essai dans le navigateur : 320 px, téléphone, ordinateur, clair et sombre, avec et sans partie en cours.
