# Loup-Garou, assistant du meneur : document de conception

Date : 2026-12-26. Statut : **validée par le propriétaire le 2026-12-26**. Plan de l'étape 1 : `docs/plans/2026-12-26-loup-garou-etape-1.md`. (owner) = demandé ou choisi par le propriétaire ; (Claude) = proposition, à corriger si besoin.

## 1. But

(owner) Ajouter les Loups-Garous de Thiercelieux à l'app, comme app companion pour le maître de jeu, où l'on peut tout noter.

(Claude) Ce que l'on cherche : ne plus jongler entre sa mémoire et un papier, et ne pas se tromper dans l'ordre d'appel ni dans les effets qui se croisent.

**Objectifs**

- (owner) Le maximum d'extensions officielles : base, Personnages, Le Village, Nouvelle Lune.
- (owner) Après la distribution des cartes, le meneur fait le tour de la table et note le rôle de chacun.
- (owner) Un assistant : l'app guide et propose les conséquences ; le meneur valide ou corrige.
- (owner) Trois étapes, chacune jouable.

**Hors périmètre** : distribuer les rôles par téléphone, relier plusieurs téléphones, minuteur, sons, compter les voix une à une, conseiller une composition équilibrée.

**Ce qui serait un échec**

- Un rôle visible par un joueur : tuile d'accueil, liste des parties, écran laissé allumé.
- Une app qui bloque le meneur quand il improvise ou joue une règle maison.
- Une nuit plus lente qu'avec un papier.
- Perdre une partie en cours, ou modifier les neuf jeux existants.

## 2. Contraintes

- HTML, CSS et JavaScript simples, sans dépendance, hors ligne. Publication seulement avec l'accord du propriétaire.
- Les écrans communs ne citent aucun jeu : ce qui est propre au Loup-Garou passe par des ajouts facultatifs au type de jeu.
- `docs/charte-rendu.md` : une couleur et un emblème à lui, dessiné pour l'app, sans logo ni illustration de l'éditeur.
- Règles résumées avec nos mots, jamais recopiées.
- Règles de référence : livret du **Pacte** (voir Sources), lu en entier. Il réunit la base et les trois extensions.

## 3. Approches étudiées

| Approche | Pour | Contre |
|---|---|---|
| **A. Assistant** (retenue par le propriétaire) : l'app guide la nuit, propose les conséquences, le meneur valide | Évite les oublis quand les pouvoirs se croisent ; le meneur garde la main | La plus longue à construire |
| B. Aide-mémoire : ordre d'appel et rappels, le meneur note les effets | Simple, jamais fausse | Les oublis restent possibles |
| C. Arbitre : l'app applique toutes les règles seule | Rien à calculer | Bloque dès qu'on improvise |

(Claude) Technique : comme à Magic, chaque geste est une « action » dans le journal de la partie, et tout l'état est recalculé depuis ce journal. Annuler retire la dernière action ; fermer l'app ne perd rien.

## 4. Les trois étapes

| Étape | Contenu |
|---|---|
| **1. Base et Personnages** | 29 personnages, Capitaine, amoureux, nuit et jour guidés, fin de partie, stats, règles |
| **2. Le Village** | 14 bâtiments, Vagabonds, Pyromane, Corbeau |
| **3. Nouvelle Lune** | Cartes Événement, Garde Champêtre, Gitane |

Chaque étape a son propre plan, sa vérification et son accord de publication. Une partie enregistrée à une étape reste lisible aux suivantes.

## 5. Ce que voit le meneur (étape 1)

### Nouvelle partie

- Joueurs choisis avec l'écran commun, **dans l'ordre de la table, dans le sens des aiguilles d'une montre**. L'ordre compte : plusieurs pouvoirs regardent les voisins.
- 5 joueurs au moins, et autant que de cartes disponibles : 43 à l'étape 1, 47 avec toutes les extensions. (Claude) Sous 8, un simple avertissement : le jeu est prévu pour 8 ou plus.
- **Cartes en jeu** : un compteur par personnage, limité au nombre de cartes de la boîte, regroupé par camp. Un résumé reste visible : « 12 cartes pour 12 joueurs · 3 loups ». Avec le Voleur, il en faut 2 de plus.
- La partie commence quand le compte est bon.

### Tour de table

```
Tour de table · 4 sur 12        Masquer
Chloé                          ‹ Retour
[ Voyante ]      [ Sorcière ]
[ Loup-Garou ×2 ] [ Villageois ×3 ]
```

- Un joueur à la fois, dans l'ordre. Seules les cartes restantes sont proposées. Un appui note le rôle et passe au suivant.
- Les cas particuliers se règlent à la fin du tour : 2 cartes du centre (Voleur), 3 cartes du Comédien, groupe de chacun (Abominable Sectaire).
- On peut élire le Capitaine maintenant ou plus tard.

### Nuit

```
Nuit 2 · 9 vivants     Masquer · Outils
La Sorcière (Léa) se réveille
Victime des loups : Paul
[ Sauver Paul ]
[ Empoisonner… ]
[ Ne rien faire ]
Ensuite : Joueur de Flûte
Annuler                       Suivant ›
```

- Une étape par écran : qui appeler, quoi demander, puis les joueurs à toucher. Les choix impossibles sont grisés avec leur raison (« déjà protégé la nuit dernière »), mais un appui long permet de passer outre.
- L'app donne la réponse à transmettre : rôle vu par la Voyante, « oui » ou « non » pour le Renard.
- **Passer** saute une étape. Un personnage mort ou privé de pouvoir n'est plus appelé.
- (Claude) L'écran est sombre toute la nuit, quel que soit le thème, pour ne pas éclairer le visage du meneur. Il reste allumé si le téléphone le permet.

### Matin

- L'app propose le bilan : « Paul est mort (loups). Léa meurt de chagrin (amoureux). » Chaque mort peut être retirée ou ajoutée avant de valider.
- Elle enchaîne sur ce qui en découle : tir du Chasseur, succession du Capitaine, grognement de l'ours.

### Jour

- Rappels du jour, seulement s'il y en a : qui ne vote pas, voix double du Capitaine, présence de l'Ange au premier vote.
- **Éliminer par vote** : toucher le joueur, ou « Égalité », ou « Personne ». L'app propose alors l'effet voulu (Idiot gracié, Bouc Émissaire, Servante Dévouée, second vote du Juge Bègue).
- **Autre mort** : à tout moment, avec une raison libre.

### À tout moment

- **Joueurs** : la table dans l'ordre, avec rôle, camp, état (vivant, amoureux, charmé, infecté, protégé, Capitaine…) et une **note libre** par joueur.
- **Corriger** : changer un rôle, un camp, un état ou faire revenir un joueur.
- **Journal** : tout ce qui s'est passé, nuit par nuit. **Annuler** retire la dernière action, en disant laquelle.
- **Masquer** : écran noir avec le seul mot « Loup-Garou ». Un appui long le rouvre.

### Fin

- L'app signale une victoire possible et propose les gagnants ; **le meneur décide**, peut corriger la liste ou continuer.
- Écran final : camp gagnant, rôles de tous, récit nuit par nuit. « Rouvrir », « Supprimer » et (Claude) **« Rejouer »**, avec les mêmes joueurs et les mêmes cartes.

### Ailleurs

- **Tuile et liste des parties** : « Nuit 2 · 9 vivants », jamais un rôle ni un nom de mort, tant que la partie n'est pas terminée.
- **Stats par joueur** : parties jouées et gagnées, par camp et par personnage, nombre de fois mort la première nuit. Seules les parties terminées comptent.
- **Règles** : une fiche courte par personnage, avec un lien vers le livret officiel.

## 6. Règles retenues (étape 1)

### Ordre d'appel

**Première nuit** : Voleur, Comédien, Cupidon, Amoureux, Voyante, Renard, Juge Bègue, Deux Sœurs, Trois Frères, Enfant Sauvage, Chien-Loup, Salvateur, Loups-Garous (la Petite Fille peut épier), Infect Père des Loups, Grand-Méchant-Loup, Sorcière, Joueur de Flûte, joueurs charmés.

**Nuits suivantes** : Comédien, Voyante, Renard, Salvateur, Loups-Garous, Loup-Garou Blanc (une nuit sur deux, à partir de la deuxième), Infect Père des Loups, Grand-Méchant-Loup, Sorcière, Joueur de Flûte, joueurs charmés.

- (propriétaire) Les amoureux se réveillent juste après Cupidon. Le livret du Pacte les appelle après le Renard.
- (Claude) Le livret oublie le Chien-Loup dans sa liste : placé après l'Enfant Sauvage.
- (Claude) Le livret appelle le Montreur d'Ours la première nuit sans rien lui demander : étape supprimée, puisque le meneur connaît déjà les rôles.
- (Claude) Les Deux Sœurs et les Trois Frères peuvent se concerter une nuit sur deux : étape proposée, facile à passer.

### Personnages

« Loup » désigne ici tout joueur qui joue avec les loups : cartes Loup, Chien-Loup qui a choisi ce camp, Enfant Sauvage transformé, joueur infecté.

| Personnage (cartes) | Ce que l'app retient ou propose |
|---|---|
| Simple Loup-Garou (4) | Victime commune de la nuit, jamais un loup |
| Grand-Méchant-Loup (1) | Seconde victime, tant qu'aucun Loup, Enfant Sauvage ou Chien-Loup n'est mort |
| Infect Père des Loups (1) | Une fois : la victime n'est pas tuée, elle devient loup et garde son pouvoir de nuit |
| Simple Villageois (9), Villageois-Villageois (1) | Aucun pouvoir ; le second est connu de tous |
| Voyante (1) | Affiche le rôle du joueur désigné |
| Cupidon (1) | Deux amoureux : si l'un meurt, l'autre aussi. Couple de camps opposés : ils gagnent seuls ensemble |
| Sorcière (1) | Une potion de guérison et une de mort, une fois chacune, utilisables la même nuit |
| Chasseur (1) | Tire sur un joueur dès qu'il meurt, même de chagrin |
| Petite Fille (1) | Bouton « Surprise » : elle meurt à la place de la victime. Le Salvateur ne la protège pas |
| Salvateur (1) | Protège des loups pour la nuit, lui compris, jamais le même joueur deux nuits de suite. Ne protège ni de l'infection ni du charme |
| Ancien (1) | Survit à la première attaque des loups. Tué par le vote, la Sorcière ou le Chasseur : tous les villageois perdent leurs pouvoirs |
| Bouc Émissaire (1) | Meurt en cas d'égalité, puis choisit qui votera le lendemain |
| Idiot du Village (1) | Désigné par le vote : gracié et révélé, mais ne vote plus. S'il était Capitaine, la charge disparaît |
| Deux Sœurs (2), Trois Frères (3) | Se reconnaissent la première nuit |
| Renard (1) | Désigne un joueur : l'app regarde aussi ses deux voisins vivants et répond. Aucun loup : pouvoir perdu |
| Montreur d'Ours (1) | Le matin, l'app dit de grogner si un voisin vivant est loup, ou toujours s'il est infecté |
| Juge Bègue (1) | Son signe est noté la première nuit ; un second vote, une fois |
| Chevalier à l'Épée Rouillée (1) | Dévoré : le premier loup vivant à sa gauche meurt la nuit suivante |
| Voleur (1) | Peut prendre une des 2 cartes du centre ; obligé si ce sont deux loups |
| Servante Dévouée (1) | Après un vote, peut prendre la carte de l'éliminé avant qu'elle soit révélée, sauf si elle est amoureuse. Pouvoir remis à neuf, anciens effets effacés, infection gardée |
| Comédien (1) | 3 cartes choisies par le meneur, jamais des loups ; chaque nuit il peut en utiliser une, qui est ensuite retirée |
| Enfant Sauvage (1) | Choisit un modèle ; si celui-ci meurt, il devient loup |
| Chien-Loup (1) | Choisit son camp la première nuit, définitivement |
| Loup-Garou Blanc (1) | Une nuit sur deux, peut tuer un loup. Gagne seul survivant |
| Ange (1) | La partie commence par un jour. Gagne s'il meurt au premier tour, sinon devient Simple Villageois |
| Joueur de Flûte (1) | Charme deux joueurs par nuit, jamais lui-même. Gagne quand tous les autres vivants sont charmés. Infecté : simple loup |
| Abominable Sectaire (1) | Le village est coupé en deux groupes ; gagne quand l'autre groupe est éliminé. Infecté : simple loup |

**Capitaine** : élu, sa voix compte double, il départage une égalité et désigne son successeur en mourant.

**Victoires** : le village quand il n'y a plus de loup ; les loups quand ils sont seuls ; les amoureux de camps opposés quand il ne reste qu'eux ; les solitaires selon leur but ; personne s'il n'y a aucun survivant. Un joueur mort gagne avec son camp.

### Points flous du livret, tranchés ici

(Claude) L'app propose, le meneur peut toujours faire autrement.

- **Ange** : une page dit « premier tour » (vote ou première nuit), une autre « premier vote » seulement. Retenu : premier vote ou première nuit.
- **Égalité, avec Capitaine et Bouc Émissaire** : l'app propose d'abord que le Capitaine départage, et le Bouc Émissaire en second choix. Sans Capitaine, c'est le Bouc Émissaire qui meurt.
- **Ancien visé par l'Infect Père des Loups** à la première attaque : pas d'infection, et sa première vie est utilisée.
- **Deux victimes la même nuit** (Grand-Méchant-Loup) : la Sorcière n'en sauve qu'une, et la protection du Salvateur vaut contre les deux attaques.
- **Pouvoirs perdus après la mort de l'Ancien** : concernent le camp du village, pas les ambigus passés du côté des loups ni les solitaires.

## 7. Étape 2 : Le Village

- À la création, « Jouer avec les bâtiments » ajoute Pyromane et Corbeau aux cartes, et un second tour de table : un bâtiment ou un baluchon de Vagabond par joueur. Cette identité-là est publique.
- **Usage unique**, noté et grisé ensuite : Confesseur (voit une carte), Rebouteux (rend un pouvoir unique déjà utilisé), Barbier (tue un joueur de jour, et meurt si ce n'était pas une carte Loup ; l'Ancien tué ainsi fait aussi perdre les pouvoirs), Châtelain (gracie un condamné).
- **Permanents** : Fermiers (élisent le Capitaine entre eux dès le deuxième tour ; plus de Capitaine quand le dernier meurt), Institutrice (empêche jusqu'à deux joueurs de voter, ne vote jamais), Boulanger (ouvre les yeux juste après les loups), Bailli (donne un bâtiment libre à un Vagabond).
- **Tavernier** : ni dévoré ni visé par le vote. L'app demande après chaque élimination s'il avait voté contre l'éliminé ; si oui, il perd sa protection.
- **Vagabonds** : à l'abri de l'Institutrice, du Barbier, du Corbeau et du Pyromane.
- **Pyromane** : brûle un bâtiment, une fois ; l'occupant devient Vagabond. Si c'est celui de la victime des loups, elle survit et le premier loup à sa droite meurt.
- **Corbeau** : deux voix de plus contre un joueur au prochain vote, rappelées de jour. (Claude) Le livret le place avant les loups dans une liste, après dans sa fiche ; sans effet sur le jeu, la liste est suivie. Corbeau puis Pyromane passent donc avant le Salvateur.

## 8. Étape 3 : Nouvelle Lune

- À la création, « Jouer avec les événements » ajoute la Gitane, et la charge de Garde Champêtre, donnée par le Capitaine.
- Chaque matin sauf le premier, une étape « Événement » : toucher la carte tirée, ou passer. L'app affiche son rappel et la garde en vue pendant sa durée : immédiate, le lendemain, ou permanente.
- **Garde Champêtre** : reçoit des cartes choisies avant la partie et décide chaque matin d'en annoncer une ou non. **Gitane** : choisit la question d'une carte Spiritisme et le joueur qui la posera le lendemain.
- (Claude) L'app rappelle l'effet des événements, elle ne l'applique pas toute seule : le meneur note le résultat avec « Autre mort » ou « Corriger ».
- **À fournir par le propriétaire avant cette étape** : des photos des 36 cartes. Le livret n'en montre que quelques-unes. Sans elles, l'app propose un titre libre et une durée. Ce n'est pas bloquant pour les étapes 1 et 2.
- (Claude) Les autres variantes du livret ne sont pas gérées. Clair de lune, Murs-murs, « En tout cas, c'est sûrement pas lui ! » et la Communauté des hameaux se jouent sans rien changer à l'app. Double « je », Fête de la moisson, Peste noire et Fascination lycanthropique changent trop de règles.

## 9. Données

Type de jeu `loupgarou`, clé `compteur-loupgarou`, même forme que les autres jeux. Options : cartes en jeu, et extensions utilisées. Une « donne » est une **action** :

| Action | Sert à |
|---|---|
| `role` | rôle d'un joueur au tour de table |
| `setup` | cartes du Comédien, groupes (les cartes du centre se déduisent) |
| `night` | début d'une nuit |
| `step` | étape de nuit validée : personnage, joueurs désignés, choix ; ou étape passée |
| `dawn` | bilan du matin validé : morts et raisons |
| `vote` | résultat d'un vote : éliminé, égalité, personne, gracié |
| `death` | mort hors vote et hors nuit (Chasseur, autre raison) |
| `captain` | élection ou succession |
| `voters` | votants du lendemain, choisis par le Bouc Émissaire |
| `fix` | correction d'un rôle, d'un camp ou d'un état |
| `note` | note libre d'un joueur (200 caractères) |
| `end` | camp gagnant et liste des gagnants |

- L'étape en cours, les vivants, les potions restantes, etc. ne sont jamais enregistrés : ils se déduisent du journal.
- Seule la dernière action se retire (`removable: 'last'`). Les contrôles à l'enregistrement portent sur la forme (joueur connu, rôle connu), **jamais sur les règles du jeu** : sinon une règle maison serait refusée, ou une vieille sauvegarde ne s'importerait plus.
- Les données des personnages (nom, camp, nombre de cartes, moments d'appel) tiennent dans un seul fichier, séparé des effets et de l'affichage.
- (Claude) Taille estimée : 20 à 30 Ko pour une longue partie. À mesurer à l'étape 1, car le stockage est partagé avec les autres jeux.

## 10. Ajouts aux écrans communs

L'existant suffit pour l'écran de partie, le calcul, la tuile, l'accueil et les réglages (`gameView`, `compute`, `liveText`, `homeText`, `options`). À vérifier pendant l'étape 1 : le choix de 20 joueurs ou plus reste confortable sur l'écran « Nouvelle partie ». L'écran toujours allumé de Magic passe dans les fichiers communs.

## 11. Terminé quand (étape 1)

- Les tests et `scripts/check.mjs` passent, sans changer les résultats attendus des autres jeux.
- Chaque personnage a au moins un test de son effet ; les croisements aussi : amoureux et Chasseur, Ancien et Sorcière, Salvateur et infection, Servante et rôle à pouvoir, Enfant Sauvage dont le modèle meurt, Capitaine tué avec son amoureux.
- Une partie à 12 joueurs va du tour de table à la victoire ; fermer et rouvrir l'app à n'importe quelle étape ne perd rien.
- Tant que la partie n'est pas terminée, un test vérifie qu'aucun rôle n'apparaît dans la tuile ni dans la liste des parties.
- Chaque étape de nuit tient sans défilement sur 360 × 640 à 12 joueurs, et reste utilisable à 20.
- Une partie s'exporte et s'importe ; README, CLAUDE.md et liste hors ligne à jour.

## 12. Laissé au développement

Disposition fine, textes, dessin de l'emblème, teinte exacte (contraste contrôlé par les tests), découpage des fichiers.

## Sources

- [Le Pacte des Loups-Garous de Thiercelieux, livret officiel (PDF)](https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2023/07/WerewolvesThePact_FR_Rules.pdf) : personnages (p. 8 à 15), bâtiments (p. 16 à 18), Nouvelle Lune (p. 19 à 23), ordre d'appel (p. 24).
- [Jeu de base, fiche Play-in](https://www.play-in.com/fr/produit/202736/les-loups-garous-de-thiercelieux) : 8 à 18 joueurs.
