# Échecs, app companion : document de conception

Date : 2026-12-27. Statut : **validée par le propriétaire le 2026-12-27**. (owner) = demandé par le propriétaire ; (Claude) = choix de Claude, à corriger si besoin.

## 1. But

(owner) Une app companion pour jouer aux échecs, avec une horloge comme dans les autres applis d'échecs. (Claude) Compris comme : on joue sur un vrai échiquier, et le téléphone remplace la pendule.

**Objectifs** : lancer une partie en quelques appuis, une pendule fiable, et le résultat rangé dans l'historique et les stats, comme pour les autres jeux.

**Hors périmètre** : noter les coups (owner) ; échiquier à l'écran, ordinateur adverse, classement Elo, cadences à plusieurs périodes (40 coups en 90 min…), son (Claude).

**Ce qui serait un échec** : un temps faux ; un appui raté ou impossible à annuler ; une partie perdue en fermant l'app ; un changement dans les autres jeux.

## 2. Contraintes

- HTML, CSS et JavaScript simples, sans dépendance, hors ligne. Publication seulement avec l'accord du propriétaire.
- Les écrans communs ne citent aucun jeu. `docs/charte-rendu.md` : une couleur et un emblème à lui, dessiné pour l'app.

## 3. Approches étudiées

| Approche | Pour | Contre |
|---|---|---|
| **1. Un onzième jeu, avec son propre écran de partie, sur le modèle de Magic** (retenue, Claude) | Joueurs, historique, stats, sauvegarde et écran allumé déjà là | La pendule elle-même est à construire |
| 2. Une pendule seule, sans joueurs ni historique | Plus rapide à faire | Aucune trace des parties ; n'importe quelle appli le fait déjà |
| 3. Une app séparée | Liberté totale | Tout à refaire, et une deuxième app à installer |

## 4. Ce que voit l'utilisateur

### Nouvelle partie

- Deux joueurs. Le premier touché a les Blancs ; un bouton inverse les couleurs, un autre les tire au sort.
- **Cadence** (owner : temps standards par défaut, ajustables) :

| Blitz | Rapide | Lente |
|---|---|---|
| 3 min + 2 s | **10 min** (déjà choisie) | 30 min |
| 5 min | 10 min + 5 s | 30 min + 20 s |
| 5 min + 3 s | 15 min + 10 s | |

- Sous les cadences, deux champs toujours visibles : **minutes par joueur** (1 à 180) et **secondes ajoutées par coup** (0 à 60). Toucher une cadence les remplit ; on peut ensuite les changer.
- Case **« Temps différents »** : les deux champs existent alors pour chaque joueur.
- (Claude) Ce sont les cadences proposées par Lichess, sans 1 min, 2 min + 1 s et 3 min sec : trop courtes pour déplacer de vraies pièces. Elles restent possibles à la main. 3 min + 2 s et 15 min + 10 s sont les cadences des championnats du monde de blitz et de rapide.

### Partie en cours

```
┌───────────────────┐
│    (à l'envers)   │
│  Tom · Noirs 4:12 │
├─ Pause ── Outils ─┤
│  Léa · Blancs     │
│       3:47        │  ← son temps descend
└───────────────────┘
```

- Plein écran, sans onglets, écran du téléphone gardé allumé. Le téléphone se pose à côté de l'échiquier, une moitié vers chaque joueur ; « Retourner » (Outils) échange les moitiés.
- **Départ** : les Noirs touchent leur moitié, le temps des Blancs descend.
- **Après son coup**, chacun touche sa moitié : son temps s'arrête, ses secondes s'ajoutent, celui de l'autre part. Toucher la moitié de l'adversaire ne fait rien.
- La moitié active est en couleur. Le nombre de coups s'affiche. Sous 20 secondes (Claude), le temps passe en couleur d'alerte avec les dixièmes.
- **Pause** : par le bouton, ou d'office quand l'app passe à l'arrière-plan ou se ferme. On reprend en touchant « Reprendre » ; le trait n'a pas changé.
- **Outils** (mettent en pause) : annuler le dernier appui, corriger le temps d'un joueur, modifier la cadence, retourner, terminer, supprimer, retour à l'accueil du jeu.

### Fin de partie

- « Terminer » : gagnant par **mat** ou **abandon**, ou **nulle** (accord, pat, autre).
- **Temps à zéro** : la pendule s'arrête, le téléphone vibre, et l'app propose trois choix : défaite au temps ; nulle, car l'adversaire n'a plus de quoi mater ; continuer en ajoutant du temps. L'app ne voit pas l'échiquier, les joueurs décident.
- **Partie terminée** : résultat, cadence, coups, temps restants, puis « Revanche » (mêmes joueurs, même cadence, couleurs inversées), « Rouvrir » et « Supprimer ».

### Ailleurs

- **Tuile de l'accueil** : « Léa 3:47 · Tom 4:12 ».
- **Stats par joueur**, parties terminées : victoires, nulles, défaites ; les mêmes avec les Blancs et avec les Noirs ; victoires par mat, abandon et temps.
- **Règles** : aide-mémoire écrit pour l'app (roque, prise en passant, promotion, cas de nulle, usage de la pendule) et lien vers les règles de la FIDE.

## 5. Données

Clé `compteur-echecs`. Réglages : `whiteId`, et par joueur `minutes` et `increment`. Comme à Magic, une « donne » est une action :

| Action | Champs |
|---|---|
| `move` | `playerId`, `spent` : temps de réflexion en millisecondes |
| `think` | `playerId`, `spent` : temps déjà écoulé au moment d'une pause, sans coup joué |
| `adjust` | `playerId`, `n` : correction en millisecondes |
| `result` | `winnerId` ou null (nulle), `how` : mat, abandon, temps, accord, pat, autre |

- Temps restant = départ + secondes ajoutées × coups + corrections − temps écoulé, toujours recalculé. Changer la cadence en cours de partie décale donc les deux temps ; refusé si l'un tomberait à zéro ou moins.
- Le temps se mesure par différence d'horloge, jamais en comptant des tics : un affichage ralenti ne fausse rien.
- Rien n'est écrit pendant que le temps descend, seulement à un appui ou à une pause. Si le téléphone coupe l'app sans prévenir, seule la réflexion en cours est perdue.

## 6. Terminé quand

- Les tests et `scripts/check.mjs` passent, sans changer les résultats des autres jeux.
- Les deux moitiés tiennent dans 360 × 640 sans défilement, en clair et en sombre.
- Sur 5 minutes, l'écart avec une horloge de référence est de moins de 0,1 seconde, pause comprise.
- Une partie va de la création à la revanche ; fermer l'app en pleine réflexion puis la rouvrir la retrouve en pause, au bon temps.
- Un export s'importe avec ses couleurs, ses cadences et ses résultats.
- README et mémoire à jour.

## 7. Laissé au développement

Disposition fine, textes, dessin de l'emblème, teinte exacte (contraste contrôlé par les tests).

## Sources

- [FIDE, annexe sur le rapide](https://rcc.fide.com/?p=876) : au temps, la partie est nulle si l'adversaire ne peut mater par aucune suite de coups légaux.
- [Wikipédia, Fast chess](https://en.wikipedia.org/wiki/Fast_chess) : blitz jusqu'à 10 min, rapide entre 10 et 60 min ; cadences des championnats du monde.
- [Lichess, liste des cadences proposées](https://github.com/lichess-org/lila/blob/master/modules/pool/src/main/PoolList.scala), lue le 2026-12-27.
