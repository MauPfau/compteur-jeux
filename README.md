# Compteur de points

Une web app pour compter les points pendant une soirée jeux. Au démarrage, elle demande à quoi on joue. Elle s'installe sur un téléphone Android comme une vraie application et fonctionne sans réseau.

| Jeu | Joueurs | Barème |
|---|---|---|
| **Tarot** | 3, 4 ou 5 | officiel, Fédération Française de Tarot (FFT) |
| **Uno** | 2 à 10 | officiel, Mattel ; premier à 500 points, modifiable |
| **Skull King** | 2 à 8 | officiel, Grandpa Beck's Games ; 10 manches |
| **Coinche** | 4, en deux équipes | officiel, Fédération Française de Belote (FFB), avec annonces ; premier à 1 000 points, modifiable |
| **Harmonies** | 2 à 4 | officiel, Libellud, avec ou sans les extensions Pulse et Crescendo ; décompte par catégorie, comme sur la feuille du jeu |
| **7 Wonders** | 3 à 7 | officiel, Repos Production, avec ou sans les extensions Leaders, Cities et Armada ; une feuille de score par joueur |
| **7 Wonders Duel** | 2 | officiel, Repos Production, avec ou sans les extensions Panthéon et Agora ; aux points ou par suprématie |
| **Magic** | 2 à 6 | app companion : points de vie suivis en direct, en Commander ou en Classique |
| **Zombicide** (2e édition) | 1 à 6 | app companion : progression des survivants d'une session à l'autre, campagne Fort Hendrix ou jeu de base |
| **Loup-Garou** (Thiercelieux) | 5 à 43 | app companion du meneur : rôles de chacun, nuit guidée étape par étape, votes et victoire ; jeu de base et extension Personnages |
| **Échecs** | 2 | app companion : le téléphone remplace la pendule, avec ou sans secondes ajoutées par coup |

Chaque jeu est indépendant : ses joueurs, ses parties, ses statistiques et sa sauvegarde.

**Ouvrir l'app : https://maupfau.github.io/compteur-jeux/**

## Ce qu'elle fait

Pour tous les jeux (7 Wonders Duel, Magic, Zombicide, Loup-Garou et les Échecs ont leur propre écran de partie, décrit plus bas) :

- **Bouton « i »** sur chaque tuile de la page de tous les jeux : ce que fait l'app pour ce jeu, et à combien on joue.
- **Bouton « Jeux »** en haut de chaque onglet, pour revenir à la page de tous les jeux.
- **Résultat affiché avant de valider**, et correction possible : touche une ligne du tableau pour la modifier ou la supprimer, les totaux se recalculent.
- **Fin de partie** : classement final. Une partie terminée reste dans l'historique et peut être rouverte.
- **Réglages modifiables pendant la partie** (extension oubliée, score visé…) : bouton « Modifier les réglages » de l'écran de partie, ou menu « Outils » à Magic. Ce qui est déjà noté est gardé ; un changement qui le contredit est refusé.
- **Courbe** de l'évolution des scores au fil de la partie (sauf à Harmonies et à 7 Wonders, qui se comptent en une fois).
- **Statistiques par joueur**, **règles** résumées avec le lien vers la notice officielle, et **sauvegarde** dans un fichier.
- **Thème clair ou sombre**, selon le réglage du téléphone.

Au Tarot :

- **Parties à 3, 4 ou 5 joueurs**, avec l'appel au Roi à 5 (et le cas du preneur qui joue seul).
- **Nombre de donnes** facultatif, choisi en créant la partie. L'app affiche l'avancement (« 5 donnes sur 12 »), annonce la fin et propose de terminer ; on peut quand même ajouter une donne.
- **Saisie d'une donne** : preneur, contrat (Prise, Garde, Garde sans, Garde contre), partenaire, nombre de bouts et points de l'attaque ou de la défense, plus les primes : petit au bout, poignées et chelem.
- **Donneur** facultatif pour chaque donne : une fois noté, l'app propose le joueur suivant à la donne d'après (dans le sens Nord, Ouest, Sud, Est si la partie se joue par positions). Il s'affiche dans le tableau des scores et ne change pas les points.
- **Résultat affiché avant de valider** : « Garde gagnée de 11 », le détail du calcul et les points de chaque joueur.
- **Barème FFT complet** : (25 + écart) × coefficient, petit au bout, poignées, chelem, demi-point au camp gagnant, répartition à 3, 4 et 5 joueurs. La somme des scores d'une donne vaut toujours zéro.
- **Feuille FFT** : un onglet présente les scores comme la feuille de marque de la FFT, avec une colonne + et une colonne − par joueur, le total et le bilan.
- **Parties par positions**, à 4 joueurs : une case à cocher en créant la partie, et Nord, Ouest, Sud et Est jouent à la place de joueurs nommés. Les colonnes de la Feuille FFT suivent l'ordre Nord, Sud, Est, Ouest. Ces parties comptent dans les statistiques générales, pas dans celles par joueur. Les parties d'avant, où chaque nom avait sa position, restent affichées telles quelles.
- **Vert ou rouge pendant la saisie** : dès que les bouts et les points sont entrés, l'app colore le bloc et écrit « Contrat rempli de 11 » ou « Contrat chuté de 4 ».
- **La partie en chiffres**, sous la courbe : contrats remplis, changements de meneur, plus gros gain, plus belle remontée, et pour chaque joueur ses prises remplies, ses donnes en tête et sa meilleure donne.
- **Statistiques générales** : donnes jouées, part et réussite de chaque contrat, réussite selon le nombre de bouts, moyenne des points de l'attaque, records et primes.
- **Statistiques par joueur** : parties jouées et gagnées, prises réussies par contrat, records, petits au bout, poignées, chelems.

À l'Uno :

- **Saisie d'une manche** : qui a fini, puis les points restés dans la main des autres. Les boutons « +20 » et « +50 » additionnent les cartes spéciales.
- **Score visé** choisi en créant la partie (500 par défaut). L'app annonce quand il est atteint et propose de terminer.
- **Statistiques** : parties et manches gagnées, plus grosse manche, points laissés en main en moyenne.

Au Skull King :

- **Saisie en deux temps** : les paris avant de jouer, puis les plis et les bonus. Entre les deux, tu peux fermer l'app : la manche attend ses résultats.
- **Bonus** : 14, Sirènes, Pirates, Skull King, cartes Butin et mise Rascal. L'app ne compte que ceux auxquels chacun a droit.
- **Contrôle des plis** : un total impossible est refusé, un total trop faible est signalé.
- **Fin de partie** annoncée après 10 manches ; en cas d'égalité en tête, une manche de plus est proposée. Seule la dernière manche peut être supprimée, toutes peuvent être corrigées.
- **Statistiques** : paris tenus, paris 0 tentés et réussis, meilleure et pire manche, meilleur score de partie.

À la Coinche :

- **Équipes** formées par l'ordre autour de la table : le 1er joue avec le 3e, le 2e avec le 4e. Tableau, courbe et classement se lisent par équipe.
- **Saisie d'une donne** : preneur, contrat (80 à 240, ou capot), coinché ou surcoinché, points d'une des deux équipes, belote et annonces.
- **Annonces** : choisis l'équipe qui a la plus forte, puis touche chacune des siennes. L'app fait le total et l'ajoute au bon camp, même si le contrat chute.
- **Fin de partie** : si les deux équipes dépassent le score visé, la plus haute gagne ; à égalité, une donne de plus est proposée.
- **Statistiques par joueur** : prises réussies, contrats coinchés, capots, meilleure donne.

À Harmonies :

- **Une catégorie à la fois**, pour toute la table : arbres, montagnes, champs, bâtiments, eau, puis animaux. On saisit des points déjà additionnés, sauf pour les animaux et les sanctuaires, notés un par un. Un rappel du barème s'affiche sur chaque écran.
- **Décompte interrompu** : chaque écran est enregistré quand on passe au suivant, et l'app reprend à la première catégorie incomplète. Une case vide n'est pas un zéro : il faut taper 0.
- **Feuille du jeu** : le résultat reprend la feuille de décompte, un bloc par joueur avec ses couleurs, ses sous-totaux et son total. Touche une case pour la corriger.
- **Réglages de la partie** : Esprits de la nature, Sanctuaires et Murmures, et la face du plateau (A, la rivière ; B, les îles ; C, centre vide ; D, cases arides), facultative et gardée pour mémoire, sans effet sur les points.
- **Égalité en tête** : l'app demande le nombre de cubes Animal posés pour départager.
- **Statistiques** : parties gagnées, meilleur score, score moyen, points moyens par ligne.

À 7 Wonders :

- **Une feuille par joueur**, remplie à la fin de la partie. On saisit les points de chaque couleur de cartes, l'app calcule le trésor (dettes comprises), le militaire et la science.
- **Science** : indique le nombre de chaque symbole. L'app place elle-même les symboles « au choix » là où ils rapportent le plus. Avec Leaders, une case compte Aristote.
- **Réglages de la partie** : Leaders, Cities et Armada. La feuille ne montre que les lignes utiles.
- **Égalité en tête** : départagée toute seule par le nombre de pièces.
- **Statistiques** : parties gagnées, meilleur score, score moyen, points moyens par ligne.

À 7 Wonders Duel :

- **Un seul résultat par partie**, saisi à la fin sur une page commune aux deux joueurs. L'enregistrer termine la partie ; on peut le corriger ensuite.
- **Fin de partie** : aux points, ou par suprématie militaire, scientifique ou politique (avec Agora). Pour une suprématie, il suffit d'indiquer qui a gagné.
- **Aux points** : l'app convertit les pièces et les Grands Temples, et départage une égalité par les points bleus.
- **Réglages de la partie** : Panthéon et Agora. La page ne montre que les lignes utiles.
- **Statistiques** : victoires par type, meilleur score, score moyen et points moyens par ligne (parties aux points seulement).

À Magic :

- **Téléphone au milieu de la table** : une zone par joueur, tournée vers lui. L'écran reste allumé pendant la partie, si le téléphone le permet.
- **Points de vie** : touche la moitié gauche ou droite de ta zone pour −1 ou +1 ; reste appuyé pour −10 ou +10. Des appuis qui se suivent comptent pour un seul changement.
- **Touche ton nom** pour le poison, les blessures reçues de chaque commandant (elles retirent aussi les points de vie) et la taxe de ton commandant. Un joueur peut avoir deux commandants.
- **Élimination** : l'app la signale à 0 point de vie, 10 poisons ou 21 blessures d'un même commandant, mais c'est toujours vous qui décidez. Un joueur éliminé peut revenir.
- **Outils** : annuler le dernier changement, tirer le premier joueur, dés, pile ou face, et le journal de tous les changements.
- **Statistiques** : victoires par joueur, par mode et par deck. **Règles** : un aide-mémoire du tour et des mots-clés courants.

À Zombicide :

- **Une campagne** remplace la partie : Fort Hendrix ou jeu de base, 1 à 6 survivants choisis parmi le jeu de base, Fort Hendrix et The Seven, ou ajoutés par leur nom.
- **Un bilan à la fin de chaque mission**, un survivant à la fois : debout, K.-O., mort ou absent, niveaux Orange et Rouge atteints, récompense, hauts faits. Pour chaque carte de matériel, tu dis si elle est gardée ou perdue. Un résumé s'affiche avant de valider.
- **Bilan interrompu** : ferme l'app quand tu veux, elle reprend au survivant suivant. Les fiches ne changent qu'à la validation.
- **Fiche de chaque survivant** : expérience, paliers, compétences, actions bonus, matériel et hauts faits. Elle se corrige à la main.
- **Mort et remplaçant** : le remplaçant repart de zéro et reprend les hauts faits du mort.
- **Dernière entrée** : elle peut être corrigée (un bilan) ou retirée ; les fiches se recalculent. Touche une mission de l'historique pour revoir son résumé.
- **Statistiques** : missions et survivants perdus par joueur, missions, niveaux Rouge et morts par personnage.
- **À vérifier** : les paliers et les compétences viennent d'une autre extension au même système, Washington Z.C. Le jeu de base ne prévoit aucune progression : c'est une règle maison.

Au Loup-Garou (le téléphone reste dans les mains du meneur) :

- **Cartes en jeu** choisies en créant la partie, parmi les 29 personnages ; toucher un nom montre son pouvoir. L'app compte les cartes et les loups, et complète avec des Simples Villageois. Elles ne changent plus une fois le tour de table commencé ; un rôle mal noté se corrige dans « Outils ».
- **Tour de table** après la distribution : le meneur regarde la carte de chacun et la touche. Seules les cartes restantes sont proposées.
- **Nuit guidée** : l'app donne l'ordre d'appel, saute les personnages absents et montre quoi demander. Écran sombre, une étape à la fois, avec le chemin de toute la nuit en haut : ce qui est fait, où on en est, ce qui reste.
- **Bilan du matin** proposé d'après la nuit : protections, potions, infection, chagrin d'amour. Le meneur corrige avant de valider.
- **Jour** : liste des joueurs avec leur personnage, vote, égalité, Capitaine, tir du Chasseur, Servante Dévouée, Idiot du Village, et rappels utiles (l'ours grogne, qui n'a plus le droit de voter…).
- **L'app propose, le meneur décide** : un choix déconseillé est grisé, mais un appui long le prend quand même.
- **Outils** : notes par joueur, corrections, journal, autre mort. Le bouton **Défaire** retire la dernière action, autant de fois que tu veux. **Masquer** cache tout l'écran d'un geste.
- **Fin de partie** : victoire proposée, rôles de tous, récit nuit par nuit, et « Rejouer » avec les mêmes joueurs et les mêmes cartes.
- **Statistiques** : victoires par joueur, par camp et par personnage.
- **Pas encore là** : les extensions Nouvelle Lune et Le Village, et les variantes du livret qui changent les règles.

Aux Échecs :

- **Téléphone à côté de l'échiquier** : une moitié d'écran par joueur, tournée vers lui. L'écran reste allumé pendant la partie, si le téléphone le permet.
- **Cadences courantes** en un appui, du bullet (1 min) à 30 min + 20 s, ou la tienne : 1 à 180 minutes par joueur, 0 à 60 secondes ajoutées par coup. Les deux joueurs peuvent avoir des temps différents.
- **Couleurs** : le premier joueur touché a les Blancs ; on peut inverser ou tirer au sort.
- **En jeu** : les Noirs touchent leur moitié pour lancer le temps des Blancs, puis chacun touche la sienne après son coup. Sous 20 secondes, le temps passe en rouge et affiche les dixièmes.
- **Pause** par le bouton, ou d'office quand tu quittes l'écran ou l'app. Rien n'est perdu.
- **Outils** : annuler un appui fait par erreur, corriger les temps, changer la cadence, retourner l'écran, terminer.
- **Temps écoulé** : l'app s'arrête et le signale, mais c'est vous qui choisissez : défaite au temps, nulle si l'adversaire n'a plus de quoi mater, ou une minute de plus.
- **Revanche** en un appui, couleurs inversées, chacun gardant sa place.
- **Statistiques** : victoires, nulles et défaites avec les Blancs et avec les Noirs, victoires par mat, par abandon et au temps.
- **Pas prévu** : noter les coups, afficher un échiquier.

Tes scores restent sur ton téléphone : rien n'est envoyé sur internet, et il n'y a ni compte ni publicité.

## Installer l'app sur Android

1. Ouvre **https://maupfau.github.io/compteur-jeux/** dans **Chrome**.
2. Touche le menu **⋮** en haut à droite.
3. Choisis **« Installer l'application »** (ou **« Ajouter à l'écran d'accueil »**), puis confirme.
4. L'icône **Compteur** apparaît sur l'écran d'accueil. L'app s'ouvre en plein écran, sans la barre du navigateur.

Ouvre-la une première fois avec du réseau : elle se garde alors en mémoire et marche ensuite en mode avion. Quand une nouvelle version est publiée, l'app se met à jour toute seule la prochaine fois que tu l'ouvres avec du réseau.

Sur un ordinateur, Chrome et Edge proposent aussi d'installer l'app avec l'icône d'installation dans la barre d'adresse.

## Ne pas perdre ses scores

Les parties sont enregistrées dans le navigateur du téléphone. Si tu effaces les données de Chrome, désinstalles l'app ou changes de téléphone, elles disparaissent.

Pense à faire une sauvegarde de temps en temps : onglet **Sauvegarde** → **Exporter mes données**. Garde le fichier en lieu sûr (Drive, mail…). Pour le récupérer : **Sauvegarde** → **Choisir un fichier de sauvegarde**. L'import ajoute les joueurs et les parties manquants sans rien effacer.

**Chaque jeu a son propre fichier** : fais une sauvegarde dans chacun des jeux que tu utilises. Un fichier du mauvais jeu est refusé.

## Pour les développeurs

L'app est faite en HTML, CSS et JavaScript simples, sans framework, sans dépendance et sans étape de construction. Les fichiers à la racine sont servis tels quels par GitHub Pages.

```
index.html, css/, js/        l'application
js/app.js, js/routes.js      le démarrage et les adresses (#/, #/tarot/..., #/uno/...)
js/games.js                  la liste des jeux et la description d'un « type de jeu »
js/games/<jeu>/              ce qui est propre à un jeu : calcul, saisie, stats, règles
js/store.js, js/results.js   les données, l'import/export, les totaux et le classement
js/sheetstats.js             les statistiques des jeux à feuilles de score
js/views/                    les écrans communs à tous les jeux
sw.js, manifest.webmanifest  l'installation et le mode hors ligne
tests/                       les tests (lanceur intégré de Node)
scripts/                     vérifications, serveur local, génération des icônes
```

Il faut Node.js 22 ou plus.

```
npm test                     # tests du calcul, des données et des statistiques
node scripts/check.mjs       # cohérence des fichiers et de la liste du cache hors ligne
node scripts/serve.mjs 8080  # serveur local : http://localhost:8080
node scripts/make-icons.mjs  # régénère les icônes
```

Tout nouveau fichier dans `css/`, `js/` ou `icons/` doit être ajouté à la liste `ASSETS` de `sw.js`, sinon `scripts/check.mjs` échoue.

### Ajouter un jeu

1. Créer le dossier `js/games/<id>/` avec un `index.js` qui exporte le type de jeu. Sa forme est décrite en tête de `js/games.js` ; l'Uno est l'exemple le plus court, la Coinche celui d'un jeu par équipes (`sides`), 7 Wonders celui d'un jeu à réglages et à feuilles de score (`options`, `sheet`, `tieBreak`), Harmonies celui d'un jeu qui remplit et affiche ces feuilles à sa façon (`sheet.resume`, `sheet.view`), le Tarot celui d'un jeu avec un onglet de plus sur l'écran de partie (`extraTab`) et des chiffres sous la courbe (`chartExtra`), 7 Wonders Duel et Magic ceux de jeux avec leur propre écran de partie et leur propre calcul (`gameView`, `compute`), Zombicide celui d'un jeu sans points, où la partie s'appelle une campagne (`gameWord`, `homeText`) et où seule la dernière entrée se corrige (`editable`), Loup-Garou celui d'un jeu dont l'écran suit les étapes d'un journal d'actions, les Échecs celui d'un jeu en temps réel (`clock.js`).
2. L'ajouter à la liste `GAMES` de `js/games.js`.
3. Lui donner une couleur dans `css/app.css` (`[data-game='<id>']`, en clair et en sombre) et un emblème (`emblem`) : voir `docs/charte-rendu.md`.
4. Écrire sa fiche (`about`), affichée par le « i » de sa tuile. Elle est obligatoire (`tests/about.test.js`), et à relire à chaque modification majeure du jeu.
5. Ajouter ses fichiers à `ASSETS` dans `sw.js`.
6. Écrire ses tests dans `tests/<id>.test.js`.

Sa clé de stockage doit commencer par `compteur-` et ne plus jamais changer : c'est là que sont les parties. Les écrans communs ne doivent citer aucun jeu.

## Règles des jeux

Au Tarot, le calcul suit le [règlement officiel de la Fédération Française de Tarot](https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf). À l'Uno, il suit la [notice de Mattel](https://service.mattel.com/instruction_sheets/GVP48-FR.pdf). Au Skull King, il suit le [livret de Grandpa Beck's Games](https://cdn.shopify.com/s/files/1/0565/3230/4053/files/sk_rulebook_optimized.pdf) (barème classique). À la Coinche, il suit le [règlement de la Fédération Française de Belote](https://www.ffbelote.org/wp-content/uploads/2015/11/REGLES-DE-LA-BELOTE-COINCHEE.pdf). À Harmonies, le rappel du barème suit les livrets de Libellud : [jeu de base](https://cdn.svc.asmodee.net/production-libellud/uploads/2024/03/HAR_Rules_FR.pdf), [Crescendo](https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/08/HC_RULES_FR_compressed.pdf) et [Pulse](https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/07/HARMONIES_PULSE_RULES_ML.pdf). À 7 Wonders et à 7 Wonders Duel, il suit les livrets de Repos Production ([7 Wonders](https://www.rprod.com/en/games/7-wonders), [Duel](https://www.rprod.com/en/games/7-wonders-duel)). Pour Magic, l'aide-mémoire renvoie aux [règles officielles de Wizards of the Coast](https://magic.wizards.com/fr/rules). Pour Zombicide, la page Règles renvoie à la [page officielle de Fort Hendrix](https://www.zombicide.com/fort-hendrix/) ; les paliers et les compétences viennent du livret de Washington Z.C. et sont regroupés dans `js/games/zombicide/data.js`. Au Loup-Garou, l'ordre d'appel et les pouvoirs suivent le [livret du Pacte des Loups-Garous de Thiercelieux](https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2023/07/WerewolvesThePact_FR_Rules.pdf) ; les points qu'il laisse flous sont listés dans la page Règles. Aux Échecs, la page Règles renvoie aux [règles de la FIDE](https://handbook.fide.com/chapter/E012023) (en anglais). Les résumés affichés dans l'app sont écrits pour elle et ne reproduisent pas ces documents.
