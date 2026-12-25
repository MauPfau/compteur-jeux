# Tarot : nombre de donnes prévu et feuille de marque FFT (conception)

Approuvée par le propriétaire le 2026-12-25. Demandes venues de joueurs.

## But
- Savoir quand la partie s'arrête : choisir un nombre de donnes en la créant.
- Relire et vérifier les scores comme sur papier : la feuille de marque de la FFT.

Tarot seulement. Hors sujet : n° de table, n° de position, visa des joueurs, partage ou impression dédiée, changement du nombre de donnes en cours de partie.

## Approches
1. **Un onglet de plus, « Feuille FFT »** (choisie par le propriétaire) : le tableau actuel ne change pas.
2. Remplacer le tableau actuel : on perdrait la case colorée du preneur et « gagnée de 11 ».
3. Une page à part : plus d'allers-retours pour comparer.

## Nombre de donnes
- Champ « Nombre de donnes (facultatif) » à la création. Vide = comme avant. Sinon un nombre entier supérieur à zéro.
- Pendant la partie : « 5 donnes sur 12 ». Sans nombre prévu, rien de plus à l'écran.
- Quand il est atteint, l'app l'annonce et propose de terminer, sans terminer seule ; on peut encore ajouter une donne.
- Fixé à la création. Les anciennes parties et sauvegardes restent valables, sans nombre prévu.

## Feuille FFT
- Onglets : Scores | Feuille FFT | Courbe.
- Une ligne par donne (numéro et contrat), deux colonnes (+ et −) par joueur, points sans signe dans la bonne colonne, case vide sinon.
- Ligne Total : somme de chaque colonne. Ligne Bilan : total + moins total −, avec son signe, dans la colonne + s'il est positif et − s'il est négatif.
- Toucher une ligne ouvre la donne, comme dans l'onglet Scores ; partie terminée = lecture seule.
- À 3 et 4 joueurs la feuille tient à 360 px de large ; à 5 elle défile dans son cadre, première colonne fixe.
- Le + et le − ne reposent pas sur la seule couleur : ils sont écrits en tête de colonne.

## Positions à la table (ajout approuvé le 2026-12-25)
- Case « Positions à la table (facultatif) » à la création, à 4 joueurs seulement ; fixées ensuite, comme le nombre de donnes.
- Proposées dans l'ordre de la table et le sens du jeu : Nord, Ouest, Sud, Est. Choisir une place prise échange les deux joueurs.
- Feuille FFT : une ligne « Position » et les colonnes dans l'ordre Nord, Sud, Est, Ouest. Scores et Courbe ne changent pas.
- Écarté : l'attribution automatique sans correction, fausse si les joueurs sont touchés dans l'autre sens.

## Contraintes
- Les écrans communs ne citent aucun jeu : le type de jeu déclare ce qu'il propose.
- Charte de rendu : docs/charte-rendu.md. La clé `compteur-tarot` et tests/fixtures/tarot-v1.json ne changent pas.

## Vérification
L'exemple complet du règlement FFT (5 donnes) doit redonner les totaux 318/764, 1746/400, 360/750, 270/780 et les bilans −446, 1346, −390, −510.

## Laissé à la réalisation
Noms internes, largeurs exactes, formulation des messages.
