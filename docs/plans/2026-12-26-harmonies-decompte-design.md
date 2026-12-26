# Harmonies : décompte par catégorie et feuille du jeu (conception)

Approuvée par le propriétaire le 2026-12-26. Demande faite le 2026-12-26, après un premier essai de l'app avec le vrai jeu.
« (Claude) » marque un choix proposé par Claude, à corriger au besoin.

## But
- Compter une catégorie à la fois pour toute la table, au lieu de remplir une feuille entière par joueur.
- Saisir des points déjà additionnés : l'app demande aujourd'hui trop de détails (nombre d'arbres et de montagnes de chaque taille, etc.).
- Garder la saisie carte par carte pour les animaux, jugée pratique.
- Afficher un résultat qui ressemble à la feuille de décompte du jeu.

Lecture de Claude, non confirmée : le but est de compter vite, à voix haute, autour de la table.

Hors sujet : 7 Wonders, qui garde sa saisie par joueur ; la photo ou la lecture automatique d'une feuille ; le calcul des points à partir des jetons.

Ce serait raté si : la saisie demandait encore de compter des jetons, une case oubliée passait pour un zéro, ou les parties déjà enregistrées changeaient de score.

## Approches
1. **Une catégorie par écran, tous les joueurs ensemble** (choisie par le propriétaire). Grandes cases, peu d'erreurs, enregistrement au passage ; jusqu'à 9 écrans courts.
2. Écrire directement dans la feuille : tout est visible, mais les cases sont petites sur un téléphone, surtout à 4 joueurs et avec les cartes Animal.

## Saisie
```
Arbres                 1 / 8
Taille 1, 2, 3 : 1, 3, 7 points
J.   [ 18 ]
L.   [  2 ]
M.   [  9 ]
[ Précédent ]  [ Suivant : Montagnes ]
```
- Ordre de la feuille du jeu : Arbres, Montagnes, Champs, Bâtiments, Eau, Animaux, puis selon les réglages Sanctuaires, Esprit, Murmures.
- Joueurs dans l'ordre de la table. Une case de points par joueur, clavier numérique ; « Entrée » passe à la case suivante.
- **Animaux** : une case par carte, « + » en ajoute une, la somme du joueur s'affiche à côté. Vider une case retire la carte. (Claude) **Sanctuaires** : pareil, une case de points par sanctuaire, comme sur la feuille du jeu.
- (Claude) Une ligne grise rappelle le barème de la catégorie, avec les valeurs propres aux faces B, C et D quand elles diffèrent, puisque l'app ne calcule plus ces points.
- (Claude) **Case vide = pas encore compté**, 0 = zéro point. On peut passer à la suite en laissant une case vide. Pour les animaux et les sanctuaires, valider l'écran sans carte veut dire « aucune », donc 0.
- Suivant, Précédent et le retour à la feuille enregistrent l'écran. Fermer l'app fait perdre au plus l'écran en cours.
- Après la dernière catégorie, on arrive sur la feuille.
- Valeurs acceptées : entiers de 0 à 99 par carte ou sanctuaire, de 0 à 200 pour les autres cases. Sinon un message clair s'affiche, le texte tapé reste et rien n'est enregistré.

## Écran de la partie
- Tant qu'il manque des cases : « Catégories comptées : 3 sur 8 », et un bouton « Commencer le décompte » ou « Continuer : Bâtiments » qui ouvre la première catégorie incomplète. La même avancée s'affiche sur la carte de la partie en cours, à l'accueil du jeu.
- Quand tout est compté : le classement en haut, comme aujourd'hui, puis la feuille et « Terminer la partie ». Terminer est impossible avant.
- Égalité en tête : l'app demande toujours le nombre de cubes Animal posés.

La feuille, un bloc par joueur, deux côte à côte sur un téléphone, quatre de front si la largeur le permet :
```
┌─────── J. ───────┐
│  18 │  16 │  15  │   colonne 1 : Arbres, Montagnes, Champs, Bâtiments, Eau
│   7 │  13 │      │   colonne 2 : une case par carte Animal
│   0 │  16 │      │   colonne 3 : Sanctuaires, Esprit, Murmures
│   0 │  15 │      │
│   5 │   2 │   4  │
│  30 +  62 +  19  │
│      = 111       │
└──────────────────┘
```
- Couleurs de la feuille du jeu : vert, gris, jaune, rouge, bleu, orange pour les animaux, violet pour les Murmures. Symboles dessinés pour l'app, jamais ceux de l'éditeur.
- (Claude) Une légende sous les blocs donne le nom de chaque symbole : ni la couleur ni le dessin ne suffisent seuls.
- (Claude) Sans extension, la troisième colonne disparaît.
- (Claude) L'Esprit a sa propre case dans la troisième colonne : la feuille photographiée n'en montre pas clairement la place.
- Toucher une case ouvre sa catégorie ; « Enregistrer » ramène à la feuille. Partie terminée = lecture seule, il faut la rouvrir.
- (Claude) Avant la fin du décompte, sous-totaux et total portent sur ce qui est déjà compté et s'affichent en gris.

## Ce qui disparaît
- Les compteurs par taille, par nombre de champs, de bâtiments, etc.
- (Claude) Le choix de la face du plateau à la création : il ne sert plus au calcul. La ligne s'appelle « Eau » dans tous les cas. Restent les cases Esprits, Sanctuaires et Murmures, qui décident des catégories affichées.
- (Claude) « Effacer cette feuille » : on corrige une case, ou on supprime la partie.

## Données déjà enregistrées
- Les anciennes parties et sauvegardes (éléments comptés, face du plateau) gardent exactement leurs scores, s'affichent dans la nouvelle feuille et montrent toujours leur face.
- Les ouvrir n'écrit rien. En corriger une montre ses points et enregistre la partie sous la nouvelle forme, sans changer les autres scores.
- Une partie en cours de décompte s'exporte et se réimporte avec ses cases vides. Une partie terminée avec une case vide est refusée à l'import.
- La clé `compteur-harmonies` ne change pas.

## Statistiques
Mêmes chiffres qu'aujourd'hui. Seule la feuille complète d'un joueur compte dans ses moyennes et son meilleur score.

## Contraintes
- Les écrans communs ne citent aucun jeu ; 7 Wonders garde sa saisie et son tableau.
- Charte `docs/charte-rendu.md` : contraste d'au moins 4,5 en clair et en sombre, zones à toucher de 44 px, pas de défilement horizontal à 320 px. À compléter : sur cette feuille, les couleurs désignent des catégories, et non des gains ou des pertes.
- Aucune dépendance. Nouveaux fichiers dans `ASSETS`, nouveau numéro de cache.
- La page Règles garde son barème ; le README décrit la nouvelle saisie.

## Vérification
- La feuille photographiée par le propriétaire (3 joueurs, avec Sanctuaires et Murmures) doit redonner ses sous-totaux et totaux :

| | Arbres, Montagnes, Champs, Bâtiments, Eau | Animaux | Sanctuaire | Murmures | Total |
|---|---|---|---|---|---|
| J. | 18, 7, 0, 0, 5 = 30 | 16, 13, 16, 15, 2 = 62 | 15 | 4 | 111 |
| L. | 2, 10, 5, 10, 11 = 38 | 15, 12, 4 = 31 | 12 | 16 | 97 |
| M. | 9, 6, 15, 10, 8 = 48 | 13, 12, 13, 12 = 50 | 15 | 4 | 117 |

- Une partie enregistrée par la version actuelle, sur chacune des faces A à D, garde ses scores.
- Décompte interrompu, app rechargée, puis repris à la bonne catégorie.
- Contrôle à l'écran à 320, 360 et 412 px, à 2, 3 et 4 joueurs, en clair et en sombre.

## Laissé à la réalisation
Forme des données, noms internes, dessin des symboles, teintes et largeurs exactes, formulation des rappels de barème.
