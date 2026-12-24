# Magic, app companion : document de conception

Date : 2026-12-24. Statut : **proposition validée par le propriétaire le 2026-12-24** (« ce que tu as proposé est pas mal »). Les points marqués (Claude) sont des choix à corriger si besoin.

## 1. But

(owner) Ajouter Magic à l'app, comme une app companion : suivre en direct les points de vie de chacun pendant la partie, au lieu d'additionner des points à la fin.

**Objectifs** : un seul téléphone posé au milieu de la table remplace une app companion ; les parties, joueurs, stats et sauvegardes marchent comme pour les autres jeux.

**Hors périmètre** : recherche de cartes (demande internet), construction de decks, tournois, chronomètre, plusieurs téléphones reliés, monarque et autres marqueurs que ceux cités ici.

**Ce qui serait un échec** : perdre une partie en cours en fermant l'app ; un changement de vie raté ou impossible à annuler ; modifier les cinq jeux existants.

## 2. Contraintes

- HTML, CSS et JavaScript simples, sans dépendance, hors ligne, même adresse. Publication seulement avec l'accord du propriétaire.
- Les écrans communs ne citent aucun jeu : ce qui est propre à Magic passe par des ajouts facultatifs au type de jeu.
- `docs/charte-rendu.md` : une couleur et un emblème à lui. Emblème dessiné pour l'app : ni logo ni symbole de mana de l'éditeur.

## 3. Approches étudiées

| Approche | Pour | Contre |
|---|---|---|
| **1. Écran de partie propre à Magic, et chaque changement rangé comme une « action » dans les données communes** (retenue) | Annuler = retirer la dernière action ; partie gardée à chaque appui ; journal, import, export et protections existants réutilisés | Quelques ajouts facultatifs aux écrans communs |
| 2. Faire entrer Magic dans le tableau de manches actuel | Presque rien à construire | Inutilisable en direct, donc contraire au but |
| 3. Mini-app séparée, avec ses propres données | Liberté totale | Historique, joueurs, stats et sauvegarde à refaire |

(Claude) Choix technique fait par Claude : le propriétaire parle de résultat, pas de technique.

## 4. Ce que voit l'utilisateur

### Nouvelle partie

- 2 à 6 joueurs, dans l'ordre autour de la table.
- Mode **Commander** (40 points de vie) ou **Classique** (20). Les points de vie de départ restent modifiables (1 à 999).
- Pour chaque joueur choisi, un champ **Deck** facultatif (30 caractères). En Commander, une case **2 commandants**.

### Partie en cours

```
┌─────────────┬─────────────┐
│  Léa (↻)    │  Tom (↻)    │   ↻ = tourné vers
│  −  34  +   │  −  40  +   │       le joueur
├─────────── ⋯ ─────────────┤   ⋯ = outils
│  −  21  +   │  −  12  +   │
│  Max        │  Zoé  ☠ 3   │
└─────────────┴─────────────┘
```

- Plein écran, sans onglets. L'écran du téléphone reste allumé tant que cette page est affichée, si le navigateur le permet.
- Zones tournées vers les joueurs : à 2, 3 et 4, celles du haut sont à l'envers ; à 5 et 6, celles de gauche et de droite sont tournées vers les côtés. Avec un nombre impair, la dernière zone prend toute la largeur.
- **Vie** : toucher la moitié gauche ou droite d'une zone fait −1 ou +1 ; un appui long fait −10 ou +10, et se répète. Des appuis rapprochés (moins de 2 secondes) forment un seul changement, affiché un instant (« −5 »). La vie peut devenir négative.
- **Toucher le nom** ouvre le détail du joueur : poison, blessures reçues de chaque commandant, nombre de fois où il a lancé le sien (taxe affichée : +2 par lancer), et « Éliminer ».
- Des blessures de commandant retirent aussi les points de vie, en un seul changement. Chaque commandant est compté séparément, y compris les deux d'un même joueur, et le commandant du joueur lui-même.
- **Élimination** : à 0 point de vie, 10 poisons ou 21 blessures d'un même commandant, un bouton « Éliminer » apparaît dans la zone, avec la raison. Rien n'est fait sans l'appui. Un joueur éliminé est grisé et peut revenir.
- **Fin** : quand il reste un joueur, l'app propose de terminer. On peut aussi terminer plus tôt, en touchant le gagnant, ou plusieurs noms pour un match nul (joueurs hors jeu compris, car les derniers peuvent perdre en même temps).

### Outils (bouton central)

Annuler le dernier changement (en disant lequel), tirer le premier joueur, dé à 6 et à 20 faces, pile ou face, journal des changements, terminer, supprimer, retour à l'accueil du jeu.

### Partie terminée

Classement (gagnant, puis les autres du dernier au premier éliminé), decks, journal, « Rouvrir » et « Supprimer ».

### Ailleurs

- **Accueil de l'app** : la tuile montre les points de vie de la partie en cours.
- **Stats par joueur** : parties jouées et gagnées, victoires en Commander et en Classique, puis parties et victoires par deck. Seules les parties terminées comptent pour les victoires ; un match nul n'est une victoire pour personne.
- **Règles** : étapes du tour, façons de perdre, particularités de Commander, mots-clés courants. Résumé écrit pour l'app, avec un lien vers les règles officielles.

## 5. Données

Clé `compteur-magic`, même forme que les autres jeux. Options : `mode`, `life`, `decks` et `partners` (par joueur). Une « donne » est une **action** :

| Action | Champs |
|---|---|
| `life`, `poison` | `playerId`, `n` (entier non nul) |
| `damage` | `playerId` (qui reçoit), `fromId`, `slot` (0 ou 1), `n` |
| `cast` | `playerId`, `slot`, `n` |
| `out`, `back` | `playerId` |
| `winner` | `winnerIds` : un gagnant, ou plusieurs pour un match nul |

- L'état affiché est toujours recalculé depuis les actions. « Annuler » retire la dernière. Des appuis alternés de plusieurs joueurs forment un changement par joueur ; le dernier touché passe en dernier.
- `winner` ne compte que si la partie est terminée : une partie rouverte reprend normalement.

## 6. Ajouts facultatifs au type de jeu

`compute` (remplace le calcul commun), `gameView` (écran de partie), `liveText` (texte de la tuile), `options.clean` (ne garde que les réglages des joueurs de la partie, et suit leur identifiant à l'import) ; et la vue des réglages reçoit les joueurs choisis.

## 7. Terminé quand

- Les tests et `scripts/check.mjs` passent, sans changer les résultats attendus des autres jeux.
- À 2, 3, 4, 5 et 6 joueurs, les zones tiennent dans un écran de 360 × 640 sans défilement ni texte coupé, en clair et en sombre.
- Une partie de Commander à 4 va de la création au gagnant ; fermer et rouvrir l'app en cours de route ne perd rien.
- Un export s'importe avec ses decks et ses actions, même si un joueur de même nom existe déjà.
- README et mémoire à jour.

## 8. Laissé au développement

Disposition fine, textes, dessin de l'emblème, teinte exacte (contraste contrôlé par les tests).

## Sources

- [Commander 2018, notes officielles (Wizards)](https://magic.wizards.com/en/articles/archive/feature/commander-2018-edition-release-notes-2018-07-27) : 40 points de vie, 21 blessures, taxe, deux commandants comptés séparément.
- Apps comparées : [Lifetap](https://play.google.com/store/apps/details?id=com.lifetap), [Lotus](https://apps.apple.com/app/id1498057193).
