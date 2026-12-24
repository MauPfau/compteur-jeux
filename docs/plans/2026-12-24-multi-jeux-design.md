# Compteur multi-jeux : document de conception

Date : 2026-12-24. Statut : **validé par le propriétaire le 2026-12-24**. Points 1 et 2 de la section 11 confirmés le même jour.

Légende : (owner) = décidé par le propriétaire ; (Claude) = choix proposé, à corriger si besoin.

## 1. But

Aujourd'hui l'app ne compte que le Tarot. Elle doit devenir un compteur pour plusieurs jeux dont le suivi des points est pénible à la main. Une page d'entrée demande à quoi on joue, puis chaque jeu a sa saisie et calcule les points tout seul.

Premiers jeux ajoutés : Uno, Skull King, Coinche et Harmonies (avec ses extensions Pulse et Crescendo). D'autres pourront suivre.

## 2. Ce qu'on fait, ce qu'on ne fait pas

**Objectifs**
- (owner) Une page d'accueil qui demande le jeu.
- (owner) Chaque jeu vit indépendamment : ses joueurs, ses parties, ses stats, sa sauvegarde.
- (owner) Ajouter un jeu est un travail de développement, fait dans ce projet.
- Ajouter un jeu ne demande que d'écrire ce qui lui est propre, sans toucher aux autres jeux.

**Hors périmètre**
- Pas de compteur libre où l'utilisateur crée son propre jeu.
- Pas de joueurs ni de statistiques partagés entre les jeux.
- Pas de compte, pas de serveur, pas de partage.

**Ce qui serait un échec**
- Perdre ou modifier une partie de Tarot existante.
- Changer la façon de compter ou de saisir au Tarot.
- Devoir réinstaller l'app sur le téléphone.

## 3. Contraintes

- HTML, CSS et JavaScript simples, sans dépendance ni étape de construction, comme aujourd'hui.
- L'app reste installable, utilisable hors ligne et publiée à la même adresse (`https://maupfau.github.io/compteur-tarot/`).
- Tout nouveau fichier de `css/`, `js/` ou `icons/` est ajouté à la liste `ASSETS` de `sw.js` (contrôlé par `scripts/check.mjs`).
- Publier sur `main` demande toujours l'accord du propriétaire.

## 4. Approches étudiées

| Approche | Pour | Contre |
|---|---|---|
| **1. Écrans communs, données séparées** (choisie par le propriétaire) | Une correction profite à tous les jeux ; chaque ajout reste petit ; données du Tarot intactes | Il faut d'abord réorganiser le code du Tarot |
| 2. Une mini-app complète par jeu | On touche très peu au Tarot ; premier jeu plus rapide | Chaque correction d'un écran commun est à refaire dans chaque jeu |
| 3. Joueurs et données partagés entre jeux | Une seule liste de joueurs | Conversion des données existantes, plus de travail, besoin absent |

## 5. Ce que voit l'utilisateur

### Page d'accueil

```
┌──────────────────────────────┐
│      Compteur de points      │
│       À quoi on joue ?       │
│                              │
│  ┌──────────┐  ┌──────────┐  │
│  │  Tarot   │  │   Uno    │  │
│  │ 12 part. │  │ En cours │  │
│  └──────────┘  └──────────┘  │
│  ┌──────────┐  ┌──────────┐  │
│  │  Skull   │  │ Coinche  │  │
│  │   King   │  │          │  │
│  └──────────┘  └──────────┘  │
│  ┌──────────┐                │
│  │ Harmonies│                │
│  └──────────┘                │
└──────────────────────────────┘
```

- Chaque tuile affiche « Partie en cours » s'il y en a une, sinon le nombre de parties.
- (Claude) Toucher une tuile ouvre l'accueil de ce jeu, où « Reprendre la partie » est déjà en haut. Il n'y a pas de bouton « Reprendre » général sur la page d'accueil.
- Seuls les jeux terminés et publiés apparaissent. Pas de tuile « bientôt ».

### Dans un jeu

- Mêmes cinq onglets qu'aujourd'hui : Parties, Joueurs, Stats, Règles, Sauvegarde. Ils ne concernent que le jeu ouvert.
- L'onglet Parties porte le nom du jeu et un bouton retour « ‹ » vers le choix du jeu.
- (Claude) Quand le score visé est atteint (ou après la 10e manche au Skull King), l'app l'annonce et propose de terminer. Elle ne termine jamais seule : on peut continuer ou corriger une erreur.
- (Claude) Le score visé (Uno, Coinche) se règle en créant la partie.

### Nom de l'app

(Claude) L'app s'appelle « Compteur de points », et « Compteur » sous l'icône. L'icône, l'adresse et l'identifiant de l'app ne changent pas : c'est la même app installée qui se met à jour. Le téléphone peut mettre du temps à afficher le nouveau nom.

## 6. Les jeux

Dans tous les jeux, le plus haut total gagne.

### Tarot

Aucun changement de barème, de saisie, de stats ni de règles. Seuls le titre de l'accueil (« Tarot ») et le bouton retour changent.

### Uno

- **Joueurs** : 2 à 10. **Score visé** : 500, modifiable.
- **Saisie d'une manche** : qui a fini, puis les points restés dans la main de chacun des autres. Un champ par joueur, avec des boutons « +20 » (+2, Inversion, Passe) et « +50 » (Joker, +4) pour additionner sans calcul mental. La manche se valide quand tous les champs sont remplis ; 0 est accepté.
- **Calcul** : le gagnant de la manche marque la somme des points des autres ; les autres marquent 0.
- **Stats par joueur** : parties jouées et gagnées, manches gagnées (nombre et %), plus grosse manche, points laissés en main en moyenne.
- (Claude) La variante où chacun cumule ses propres points et où le plus bas gagne n'est pas prévue.

Exemple : A finit, B a 27, C a 50 → A +77, B 0, C 0.

### Skull King

- **Joueurs** : 2 à 8. **10 manches.** La manche n distribue n cartes ; à 8 joueurs, les manches 9 et 10 se jouent à 8 cartes.
- **Saisie en deux temps** :
  1. avant de jouer, le pari de chacun (0 au nombre de cartes). La manche est enregistrée « en cours » : on peut fermer l'app et y revenir ;
  2. après la manche, les plis faits et les bonus de chacun. Le pari reste corrigeable (Harry le Géant permet de le changer de 1).
- **Calcul** (barème officiel) :

| Cas | Points |
|---|---|
| Pari de 1 ou plus, réussi | +20 par pli |
| Pari de 1 ou plus, raté | −10 par pli d'écart |
| Pari 0 réussi | +10 × cartes distribuées |
| Pari 0 raté | −10 × cartes distribuées |

- **Bonus**, comptés seulement si le pari est réussi :

| Bonus | Points |
|---|---|
| 14 jaune, violet ou vert | +10 chacun |
| 14 noir | +20 |
| Sirène prise par un Pirate | +20 chacune |
| Pirate pris par le Skull King | +30 chacun |
| Skull King pris par une Sirène | +40 |
| Alliance de Butin (pas à 2 joueurs) | +20 à chacun des deux alliés, seulement si **les deux** ont réussi leur pari |

- **Pari de Rascal** (10 ou 20) : gagné si le pari est réussi, perdu sinon. C'est le seul bonus qui peut coûter des points.
- **Contrôles** : total des plis supérieur au nombre de cartes = refusé. Total inférieur = simple avertissement, car le Kraken ou la Baleine blanche peuvent annuler un pli ; pas d'avertissement à 2 joueurs, où le fantôme Barbe Grise gagne aussi des plis. Un joueur sans pli ne peut pas avoir de bonus de capture (14, Sirène, Pirate, Skull King).
- **Égalité en tête après la manche 10** : l'app propose une manche supplémentaire, avec autant de cartes que la manche 10.
- **Suppression** : seule la dernière manche peut être supprimée, pour ne pas décaler les autres. Toutes peuvent être corrigées.
- **Stats par joueur** : parties jouées et gagnées, paris réussis (nombre et %), paris 0 tentés et réussis, meilleure et pire manche, meilleur score de partie.
- (Claude) Hors périmètre : barème alternatif « Rascal » et nombre de manches variable.

Exemples du livret : 3 pariés et 3 faits → +60 ; 2 pariés et 4 faits → −20 ; pari 0 réussi en manche 7 → +70 ; pari 0 raté en manche 9 → −90.

### Coinche

- **Joueurs** : exactement 4, choisis dans l'ordre autour de la table. Les équipes sont 1 et 3 contre 2 et 4, affichées avant de commencer. Le tableau et la courbe montrent les **deux équipes**.
- **Score visé** : 1000, modifiable.
- **Saisie d'une donne** : preneur, contrat (80 à 240 par 10, ou capot), normal / coinché / surcoinché, points faits par les preneurs ou par la défense (0 à 162, dix de der compris), belote (aucune, équipe 1 ou équipe 2), annonces (aucune, ou l'équipe dont les annonces comptent et leur total), capot réalisé par les preneurs. Avec un capot réalisé ou un contrat capot, les points ne sont pas demandés.
- **Contrat réussi** si les deux conditions sont réunies (points exacts, avant arrondi, belote et annonces comprises) :
  1. les preneurs atteignent le contrat (ou font les 8 plis pour un capot demandé) ;
  2. les preneurs ont strictement plus de points que la défense.
- **Calcul** (règlement de la Fédération Française de Belote) :

| Cas | Preneurs | Défense |
|---|---|---|
| Réussi | leurs points + belote + annonces + contrat | leurs points + belote + annonces |
| Réussi, coinché ×2 ou surcoinché ×4 | (160 + belote + toutes les annonces + contrat) × 2 ou 4 | sa belote seulement |
| Chuté | leur belote seulement | 160 + belote + toutes les annonces + contrat |
| Chuté, coinché ou surcoinché | leur belote seulement | (160 + belote + toutes les annonces + contrat) × 2 ou 4 |

- « belote » = 20 pour l'équipe qui l'a, 0 sinon. Elle est imprenable. « contrat » vaut 250 pour un capot demandé.
- **Annonces** (owner) : tierce 20, cinquante 50, cent ou carré d'As, 10, Rois ou Dames 100, carré de 9 150, carré de Valets 200. À la table, une seule équipe voit les siennes comptées, celle qui a la plus forte. « Toutes les annonces » veut dire qu'elles vont à l'équipe qui marque, même si c'est l'autre qui les avait.
- (Claude) Avec les annonces, on peut demander plus de 180. L'app va jusqu'à 240 : le capot vaut 250 et rien ne passe au-dessus.
- **Capot réalisé par les preneurs**, demandé ou non : leurs points valent 252, et les annonces de la défense leur reviennent. Si c'est coinché ou surcoinché, 250 remplace 160.
- Le score de chaque équipe est arrondi à la dizaine la plus proche (84 → 80, 85 → 90).
- **Stats par joueur** : parties jouées et gagnées, prises, prises réussies (nombre et %), contrats coinchés réussis et chutés, capots réalisés, meilleure donne de son équipe.
- (Claude) Hors périmètre : comparaison des annonces entre les deux équipes (elle se fait à la table), renonce, sans atout, tout atout et générale. La couleur d'atout n'est pas demandée, car elle ne change pas les points.
- (Claude) La règle « on ne gagne pas la partie grâce à une belote seule » est rappelée dans la page Règles, pas contrôlée par l'app.

Exemples, qui deviendront des tests :

| Donne | Preneurs | Défense |
|---|---|---|
| Contrat 100, 110 faits | 210 | 50 |
| Contrat 80, 85 faits | 170 | 80 |
| Contrat 80, 120 faits, belote en défense | 200 | 60 |
| Contrat 90, 89 faits | 0 | 250 |
| Contrat 80, 81 partout (égalité = chute) | 0 | 240 |
| Contrat 80, 82 faits, belote en défense (100 contre 82) | 0 | 260 |
| Contrat 100 coinché, 110 faits, belote preneurs | 560 | 0 |
| Contrat 100 coinché, 70 faits, belote preneurs | 20 | 520 |
| Capot demandé et réussi, belote preneurs | 520 | 0 |
| Capot non demandé, contrat 120 | 370 | 0 |
| Capot demandé et chuté | 0 | 410 |
| Contrat 100, 80 faits, tierce preneurs | 200 | 80 |
| Contrat 100, 110 faits, tierce en défense | 210 | 70 |
| Contrat 100, 110 faits, cent en défense (152 contre 110) | 0 | 360 |
| Contrat 120, 60 faits, cinquante preneurs | 0 | 330 |
| Contrat 100 coinché, 110 faits, tierce en défense | 560 | 0 |
| Contrat 100 coinché, 70 faits, tierce preneurs | 0 | 560 |
| Capot non demandé, contrat 120, cinquante en défense | 420 | 0 |
| Capot demandé et chuté, cent preneurs | 0 | 510 |
| Contrat 200, 110 faits, cent preneurs | 410 | 50 |

Le site de la FFB et son règlement en PDF ne concordent pas partout (capot chuté, belote). Ce document suit le PDF, qui est cohérent.

### Harmonies

- **Joueurs** : 2 à 4. Pas de manches : on compte **une seule fois, à la fin de la partie**, avec une feuille de score par joueur.
- **À la création de la partie**, on choisit ce avec quoi on joue ; la feuille ne montre que les lignes utiles :
  - face du plateau : A, B, C ou D (la même pour tous ; C et D viennent de Crescendo) ;
  - Esprits de la nature : oui ou non ;
  - Sanctuaires (Crescendo) : oui ou non ;
  - Murmures (Crescendo) : oui ou non.
- **Pulse** ajoute des cartes Animal mais ne change pas le comptage : elle se joue sans réglage particulier.
- **Saisie** : on touche un joueur, on compte ses éléments sur la table, et l'app calcule. Les feuilles se remplissent dans n'importe quel ordre, sont enregistrées une par une et restent corrigeables. Le classement s'affiche quand elles sont toutes remplies.

| Ligne | Ce qu'on saisit | Points |
|---|---|---|
| Arbres | nombre d'arbres de taille 1, 2 et 3 | faces A, B, C : 1 / 3 / 7 ; face D : 2 / 4 / 9, sans compter ceux sur une case aride |
| Montagnes | nombre de montagnes de taille 1, 2 et 3 **qui en touchent une autre** | 1 / 3 / 7 |
| Champs | nombre de champs d'au moins 2 jetons | 5 chacun ; face D : 6, si au moins un jeton est sur une case ordinaire |
| Bâtiments | nombre de bâtiments entourés d'assez de couleurs | faces A, B, D : 5 avec 3 couleurs ou plus ; face C : 8 avec 4 couleurs ou plus |
| Eau, faces A, C, D | longueur de la plus longue rivière, par le plus court chemin | 1 → 0, 2 → 2, 3 → 5, 4 → 8, 5 → 11, 6 → 15, puis +4 par jeton |
| Eau, face B | nombre d'îles (au moins 1) | 5 chacune |
| Cartes Animal | points de chaque carte, une valeur par carte | somme |
| Esprit de la nature | points indiqués par la carte, 0 si le cube n'est pas posé | tels quels |
| Sanctuaires complétés | pour chacun, nombre de cases voisines (0 à 6) dont le jeton du dessus est de l'une de ses 2 couleurs | 3 par case |
| Murmures | nombre de cubes seuls, nombre de cubes partageant la case d'un Animal ou d'un Esprit | 2 / 5 |

- Chaque ligne rappelle sa condition en quelques mots, adaptée à la face choisie, pour éviter d'ouvrir le livret.
- **Égalité en tête** : l'app demande le nombre de cubes Animal posés aux joueurs concernés ; le plus grand nombre l'emporte. Si l'égalité persiste, la victoire est partagée.
- **Écran de partie** : le tableau montre une ligne par catégorie et une colonne par joueur, comme le bloc de score. Il n'y a pas d'onglet Courbe, puisqu'il n'y a pas de manches.
- **Stats par joueur** : parties jouées et gagnées, meilleur score, score moyen, points moyens par catégorie.
- (Claude) L'Esprit de la nature se saisit en points : l'app ne connaît pas l'effet de chaque carte.
- (Claude) Hors périmètre : le mode solo et ses soleils. Le livret de Crescendo ne donne pas les soleils des faces C et D.

Exemples des livrets, qui deviendront des tests :

| Cas | Points |
|---|---|
| Arbres : un de taille 1, un de taille 2 | 4 |
| Montagnes reliées : une de taille 3, trois de taille 1 | 10 |
| 2 champs, 2 bâtiments | 10 et 10 |
| Rivière de 6, rivière de 7 | 15 et 19 |
| 4 îles (face B) | 20 |
| Feuille complète du livret : paysages 4 + 10 + 10 + 10 + 19, animaux 5 + 10 + 4 + 12 + 16 + 16 | 116 |
| La même avec un Esprit à 14 | 130 |
| Sanctuaire avec 4 cases voisines de ses couleurs | 12 |
| 1 Murmure seul, 1 Murmure partagé | 7 |

## 7. Comment c'est construit

### Organisation des fichiers

```
js/app.js               adresses, barre d'onglets
js/games.js             la liste des jeux
js/store.js             joueurs, parties, sauvegarde : commun, configuré par jeu
js/results.js           totaux, évolution, classement : commun
js/ui.js                petits outils d'affichage
js/views/               écrans communs : choix du jeu, accueil d'un jeu, nouvelle partie,
                        joueurs, partie, courbe, sauvegarde
js/games/<jeu>/         propre à chaque jeu : index, calcul, saisie, stats, règles
```

Le Tarot déménage dans `js/games/tarot/` sans changement de calcul.

### Ce que chaque jeu fournit

| Élément | Rôle |
|---|---|
| Identité | identifiant pour l'adresse, nom affiché, clé de stockage, mot employé (« donne » ou « manche ») |
| Joueurs | minimum et maximum, texte d'aide |
| Déroulé | des manches successives, ou une feuille de score par joueur (Harmonies) |
| Options de partie | score visé par défaut, modules et face du plateau (Harmonies), ou rien |
| Camps | un par joueur, ou deux équipes (Coinche) ; ce sont les colonnes du tableau et les lignes de la courbe |
| Donne | nettoyer, vérifier, calculer le score par camp, remplacer les identifiants des joueurs à l'import |
| Donne en attente | dire si une manche attend ses résultats (Skull King) |
| Ligne du tableau | titre, détail, case mise en valeur |
| Fin de partie | dire si la fin est atteinte et pourquoi ; dire si une nouvelle manche est possible |
| Départage | rien, ou une valeur à demander en cas d'égalité (Harmonies) |
| Suppression d'une donne | n'importe laquelle, ou seulement la dernière |
| Affichage des scores | avec ou sans signe + |
| Écrans propres | saisie, stats, règles |

Les écrans communs ne contiennent aucun cas particulier du type « si c'est la Coinche ». Un besoin nouveau passe par ce tableau.

### Données

- Une clé de stockage par jeu : `compteur-tarot` (**inchangée, même format, même version**), `compteur-uno`, `compteur-skullking`, `compteur-coinche`, `compteur-harmonies`.
- Même forme pour tous : joueurs, parties, donnes, partie en cours. Une partie peut avoir en plus des options (score visé, modules joués). Au jeu d'Harmonies, chaque « donne » est la feuille d'un joueur, et il y en a une au plus par joueur. Rien n'est ajouté aux parties de Tarot.
- Les scores ne sont pas stockés, ils sont recalculés, comme aujourd'hui. Une feuille d'Harmonies garde les éléments comptés, pas les points. Une manche de Skull King garde son nombre de cartes, dont dépend le calcul.
- Une manche en attente ne compte pas dans les totaux. Tant qu'elle existe, on ne peut ni en commencer une autre, ni terminer la partie : le bouton principal devient « Saisir les résultats ».
- Les protections actuelles valent pour tous les jeux : relecture avant chaque écriture, données illisibles mises de côté, affichage sans écriture.

### Sauvegarde

- Un fichier par jeu : `compteur-<jeu>-sauvegarde-AAAA-MM-JJ.json`.
- Importer le fichier d'un autre jeu est refusé avec un message clair (« C'est une sauvegarde de Uno »).
- Les fichiers Tarot déjà exportés restent acceptés.

### Adresses

- `#/` = choix du jeu ; `#/tarot`, `#/tarot/partie/<id>`, `#/uno/stats`, etc.
- Les anciennes adresses (`#/partie/<id>`, `#/stats`…) renvoient vers le Tarot.

### Affichage à plus de 5 joueurs

- Courbe : les joueurs 6 à 10 reprennent les cinq couleurs, en trait pointillé, y compris dans la légende.
- Tableau : il défile de côté et la première colonne reste visible.

### Mise à jour hors ligne

Le nom du cache de `sw.js` change, pour que les anciens fichiers déplacés soient retirés.

## 8. Livraison

Un plan de réalisation par lot. Chaque lot est utilisable seul et publié après accord du propriétaire.

1. **Base et Uno** : page d'accueil, réorganisation du Tarot, nouveau nom, Uno. L'Uno est le plus simple : il valide la base.
2. **Skull King** : ajoute la saisie en deux temps.
3. **Coinche** : ajoute les équipes.
4. **Harmonies** : ajoute la feuille de score de fin de partie, avec les modules de Crescendo.

Les lots 2, 3 et 4 ne dépendent pas les uns des autres : leur ordre peut changer.

Le lot 1 ne construit pas d'avance ce qui ne sert qu'aux lots suivants (manche en attente, équipes, feuille de score, départage).

## 9. Terminé quand

**À chaque lot**
- `npm test` et `node scripts/check.mjs` passent. Les tests actuels du Tarot restent, avec les mêmes résultats attendus ; seuls les chemins des fichiers et la création du magasin de données peuvent y changer.
- Les exemples de la section 6 pour le jeu livré sont des tests qui passent.
- Les écrans sont vérifiés à taille téléphone, en clair et en sombre.
- README et mémoire du projet sont à jour.

**Lot 1**
- Des données de Tarot enregistrées avec la version actuelle s'ouvrent avec les mêmes parties, totaux et stats, et le contenu stocké n'est pas modifié par la simple ouverture.
- Une sauvegarde Tarot exportée avant la mise à jour s'importe.
- Une partie d'Uno à 2 et à 10 joueurs va de la création au classement final.
- Après la mise à jour, l'app s'ouvre hors ligne.

**Lot 2** : une manche dont seuls les paris sont saisis survit à la fermeture de l'app.

**Lot 3** : le tableau, la courbe et le classement affichent les deux équipes, et les stats restent par joueur.

**Lot 4** : une partie se compte de bout en bout sur chacune des quatre faces, avec et sans chaque module ; la feuille ne montre que les lignes utiles ; une égalité en tête se départage aux cubes.

## 10. Laissé au développement

Mise en forme des tuiles, textes des pages Règles (résumés écrits pour l'app, avec un lien officiel), disposition précise des écrans de saisie, noms des fonctions.

## 11. À confirmer par le propriétaire

1. **Coinche** : barème FFB ci-dessus. **Confirmé par le propriétaire le 2026-12-24 : avec les annonces.**
2. **Skull King** : les bonus des cartes avancées (Butin, Rascal) sont inclus. **Confirmé par le propriétaire le 2026-12-24.**
3. **Uno** : le gagnant marque les points des autres, premier à 500.
4. **Harmonies** : les deux extensions de 2026 sont prises en compte, Pulse (sans effet sur le comptage) et Crescendo. Le mode solo est laissé de côté.

## Sources

- Skull King : [livret officiel, Grandpa Beck's Games](https://cdn.shopify.com/s/files/1/0565/3230/4053/files/sk_rulebook_optimized.pdf)
- Coinche : [règlement FFB (PDF)](https://www.ffbelote.org/wp-content/uploads/2015/11/REGLES-DE-LA-BELOTE-COINCHEE.pdf), [page FFB](https://www.ffbelote.org/regles-coinche/)
- Uno : [notice Mattel](https://service.mattel.com/instruction_sheets/42885-0920_Uno_30th_Instr.pdf)
- Harmonies : [livret du jeu de base (PDF)](https://cdn.svc.asmodee.net/production-libellud/uploads/2024/03/HAR_Rules_FR.pdf), [livret de Crescendo (PDF)](https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/08/HC_RULES_FR_compressed.pdf), [règles de Pulse (PDF)](https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/07/HARMONIES_PULSE_RULES_ML.pdf)
