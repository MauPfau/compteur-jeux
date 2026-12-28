# Decisions

One entry per decision, newest first: `YYYY-MM-DD: decision. Why.` Update or delete entries that stop being true.

2026-12-28: (propriétaire) Harmonies : chaque face du plateau est affichée avec un nom, car la lettre seule ne suffit pas à s'en souvenir. (Claude) A « La rivière » et B « Les îles » viennent du livret ; celui de Crescendo ne nomme pas C et D, désignées par « Centre vide » et « Cases arides ».
2026-12-28: (propriétaire) Tarot : une case « Jouer par positions, sans noms » remplace le placement de chaque joueur (2026-12-25). À 4 joueurs, Nord, Ouest, Sud et Est jouent à la place de joueurs nommés ; ces parties restent hors des statistiques par joueur. (Claude) Ce sont quatre joueurs intégrés (`type.seats`, identifiants `position-N`… à ne jamais changer), absents de la liste des joueurs. La case ne se change pas en cours de partie. Les parties d'avant gardent leurs noms et leurs positions (`options.positions`), qu'on ne peut plus modifier.
2026-12-28: (propriétaire) Harmonies : la face du plateau (A, B, C, D ou non notée) revient dans les réglages, seulement pour garder l'information : aucun effet sur les points. Remplace en partie le choix du 2026-12-26 de la retirer. (Claude) Le champ `side` des anciennes parties ressert : leurs feuilles sont converties en points avec l'ancienne face avant tout changement (`adapt`).
2026-12-27: (propriétaire) Tarot : donneur facultatif pour chaque donne, avec le joueur suivant proposé si la donne précédente en a un. Remplace le choix du 2026-12-19 de ne pas en avoir. Sans effet sur les points, la Feuille FFT, la courbe et les statistiques. (Claude) Une donne sans donneur n'a pas de champ `dealerId` : les anciennes donnes gardent leur forme.
2026-12-27: (propriétaire) Tarot : quatre chiffres et un tableau par joueur sous la courbe d'une partie, liés à la courbe, sans répéter l'onglet Stats. (Claude) Une remontée part d'un total juste après une perte, jamais du départ à 0.
2026-12-27: (propriétaire) Tout nouveau jeu a sa fiche « i », et chaque modification majeure d'un jeu oblige à vérifier si sa fiche doit changer. Règle dans CLAUDE.md.
2026-12-27: (propriétaire) Page de choix : un bouton « i » sur chaque tuile ouvre une fiche qui dit ce que fait l'app. Préféré au tooltip (pas de survol au doigt) et à l'appui long (caché, et déjà pris par le menu du navigateur sur un lien). Conception : docs/plans/2026-12-27-fiche-jeu-design.md.
2026-12-27: (propriétaire) Échecs : cadences bullet proposées aussi (1 min, 1 min + 1 s, 2 min + 1 s ; valeurs choisies par Claude). Remplace le choix de la conception de les laisser de côté.
2026-12-27: (propriétaire) Tarot : statistiques générales, tous joueurs confondus, en plus de celles par joueur ; vert ou rouge pendant la saisie selon que le contrat est rempli ou chuté.
2026-12-27: (Claude) Tarot : la couleur apparaît dès que les bouts et les points sont connus, sans attendre le preneur ni le contrat (`contractOutcome`). Les donnes des parties en cours comptent dans les statistiques générales ; le record de score de partie ne porte que sur les parties terminées.
2026-12-27: (Claude) Échecs : à zéro, les choix de la fenêtre « Temps écoulé » ne répondent qu'après une seconde et un appui à côté ne la ferme pas, pour qu'un appui destiné à la pendule ne décide rien.
2026-12-27: Échecs, app companion (demande du propriétaire) : une pendule, sans noter les coups ; cadences standards ajustables. Conception : docs/plans/2026-12-27-echecs-design.md.
2026-12-27: (Claude) Échecs : chaque appui, pause, correction et résultat est une action rangée comme une donne ; les temps sont recalculés. Rien n'est écrit pendant que le temps descend. Annuler un appui le transforme en réflexion : le joueur garde le temps qu'il avait déjà utilisé, l'adversaire retrouve le sien.
2026-12-27: (Claude) Échecs : l'écran quitté ou caché met la pendule en pause. À la revanche, les couleurs s'inversent et l'écran se retourne, pour que chacun garde sa place.
2026-12-27: (Claude) Échecs : couleur gris violacé presque noir, pour que le rouge reste réservé au temps bas (moins de 20 secondes).
2026-12-26: (propriétaire) Un bouton clair pour revenir à la page de tous les jeux. (Claude) Bouton « Jeux » en haut de chaque onglet, à la place de la flèche « ‹ » ; pendant une partie, la flèche ramène d'abord à l'accueil du jeu.
2026-12-26: (propriétaire) Loup-Garou, choix des cartes : le pouvoir d'un personnage s'affiche en touchant son nom, sans note permanente.
2026-12-26: (propriétaire) Loup-Garou : les amoureux se réveillent juste après Cupidon, et non après la Voyante et le Renard comme dans le livret du Pacte. Plus naturel, et c'est l'habitude à la table.
2026-12-26: (propriétaire) Loup-Garou : des pictos pour les personnages, et la liste des joueurs avec leur rôle affichée le jour.
2026-12-26: (Claude) Loup-Garou : pictos = emojis du téléphone (rien à télécharger, pas d'illustration de l'éditeur) ; une étape terminée de la nuit ne garde que son picto, pour tenir sur un petit écran. La liste du jour se replie, et « Masquer » la cache.
2026-12-26: (propriétaire) Loup-Garou : la nuit montre le chemin de toutes ses étapes, pour voir où on en est.
2026-12-26: (propriétaire) Loup-Garou : app companion du meneur, version « assistant » (l'app connaît les pouvoirs et propose, le meneur décide), en trois étapes : base et Personnages, puis Nouvelle Lune, puis Le Village. Choix du propriétaire, qui veut toutes les extensions officielles.
2026-12-26: (propriétaire) Loup-Garou : les rôles se notent en faisant le tour de la table après la distribution des cartes. Habitude du propriétaire comme meneur.
2026-12-26: (Claude) Loup-Garou : l'état d'une partie n'est jamais enregistré, il est recalculé depuis le journal des actions ; annuler = retirer la dernière action. Même principe que les scores des autres jeux.
2026-12-26: (Claude) Loup-Garou : un choix contraire aux règles est grisé, pas interdit (appui court : la raison ; appui long : on le prend). Le meneur garde la main.
2026-12-26: (Claude) Loup-Garou : points flous du livret tranchés dans la conception, § 6, et listés dans la page Règles. Entre autres : le Loup-Garou Blanc n'est arrêté ni par le Salvateur ni par la Sorcière ; un couple de deux camps opposés gagne seul.
2026-12-26: (Claude) Loup-Garou : cartes en jeu verrouillées dès que le tour de table commence ; ensuite on corrige le rôle d'un joueur dans Outils > Joueurs. Changer le paquet rendrait les rôles déjà notés incohérents.
2026-12-26: (Claude) Loup-Garou : « Suivant » ignore les appuis pendant 0,4 s après un changement d'étape. Un double appui la nuit sautait une étape.
2026-12-26: (Claude) Loup-Garou : « Masquer » couvre l'écran jusqu'à un appui maintenu, et l'accueil comme l'historique ne montrent jamais un rôle ni un nom de mort avant la fin. Des joueurs peuvent voir le téléphone.
2026-12-26: (Claude) Loup-Garou : variantes du livret non gérées. Certaines se jouent sans rien changer à l'app, les autres changent trop de règles (conception, § 6).
2026-12-26: (Claude) import d'un jeu dont seule la dernière donne se corrige (`editable: 'last'`, Zombicide) : les donnes sont rejouées une à une par `validateNew`, et une suite incohérente est refusée. Toute nouvelle règle de `validateNew` s'applique donc aussi aux anciennes sauvegardes.
2026-12-26: (propriétaire) Zombicide : app companion qui garde la progression des survivants, pas un compteur de points. Campagne Fort Hendrix avec The Seven jouables, ou jeu de base seul avec la même progression (règle maison).
2026-12-26: (propriétaire) Zombicide : un bilan à chaque fin de mission, où l'on valide ce qui est conservé, carte par carte.
2026-12-26: (Claude, approuvé avec la conception) Zombicide : une campagne est une « partie » et chaque bilan, correction ou arrivée une « donne » ; les fiches sont recalculées, jamais stockées. Seule la dernière entrée se corrige ou se retire, car les suivantes en dépendent.
2026-12-26: (Claude) Zombicide : paliers et compétences pris dans Washington Z.C. (même système), faute de feuille de campagne Fort Hendrix en ligne. Tout est dans js/games/zombicide/data.js. Les `id` des missions sont dans les sauvegardes : ne jamais les changer.
2026-12-26: (Claude) Zombicide : mission ratée = l'expérience compte, la mission reste à refaire. L'app signale une fin de campagne probable mais ne termine jamais seule.
2026-12-26: (propriétaire) Harmonies : garder les symboles dessinés pour l'app, après comparaison avec ceux de Game-icons.net (CC BY 3.0, auteurs à citer dans l'app et le README si on en prend un jour).
2026-12-26: (propriétaire) les réglages d'une partie en cours se modifient (extension oubliée). Appliqué à tous les jeux qui en ont, positions et nombre de donnes du Tarot compris : ils ne sont plus fixés à la création.
2026-12-26: (Claude) `store.updateOptions` n'enregistre que les réglages changés, garde les points d'une extension retirée et refuse un changement qui contredit une donne notée. À Harmonies, une extension ajoutée est « à compter » (null) ; à 7 Wonders et Duel, dont les feuilles n'ont pas de case vide, elle vaut 0 sur une feuille déjà remplie, et l'écran le dit.
2026-12-26: (propriétaire) Harmonies : décompte une catégorie à la fois pour toute la table, avec des points déjà additionnés (sauf animaux, carte par carte), et résultat présenté comme la feuille du jeu. L'ancienne saisie, une feuille par joueur avec le détail des jetons, demandait trop de détails.
2026-12-26: (Claude, approuvé avec la conception) Harmonies : case vide = pas encore compté, jamais zéro ; le choix de la face du plateau disparaît, car l'app ne calcule plus les points d'un paysage ; « Effacer cette feuille » aussi.
2026-12-26: (Claude) Harmonies : les anciennes feuilles (éléments comptés, face) restent telles quelles dans le stockage et sont converties en points à la lecture par js/games/harmonies/legacy.js. Ne pas supprimer ce fichier.
2026-12-26: (Claude) deux pages ouvertes ne s'effacent pas l'une l'autre : `store.updateSheets` relit les données avant de changer une seule catégorie, et `mergeCategory` n'enregistre que les joueurs modifiés sur l'écran.
2026-12-25: (propriétaire) Tarot : positions Nord, Sud, Est, Ouest facultatives, à 4 joueurs. Elles sont proposées dans le sens du jeu (Nord, Ouest, Sud, Est) et modifiables par échange ; seule la Feuille FFT change (ligne Position, colonnes dans l'ordre Nord, Sud, Est, Ouest).
2026-12-25: (propriétaire) Tarot : nombre de donnes facultatif ; l'app annonce la fin sans bloquer l'ajout d'une donne. Demandes venues de joueurs.
2026-12-25: (propriétaire) Feuille de marque FFT dans un onglet à part : le tableau actuel garde la case du preneur et « gagnée de 11 ». Sans n° de table ni n° de position, qui servent en tournoi.
2026-12-25: (Claude) `extraTab` du type de jeu ajoute un onglet à l'écran de partie commun, qui ne cite toujours aucun jeu.
2026-12-24: (propriétaire) 7 Wonders Duel : une seule feuille par partie, qui la termine ; les suprématies comptent dans les victoires mais pas dans les moyennes ; une victoire partagée compte pour les deux.
2026-12-24: (Claude) 7 Wonders Duel a son propre écran (`gameView`) et son propre calcul (`compute`), comme Magic : la feuille commune par joueur ne convient ni au militaire (un seul joueur) ni aux suprématies.
2026-12-24: (propriétaire) 7 Wonders puis 7 Wonders Duel, en deux livraisons. On saisit des points par couleur, pas les cartes ; l'app calcule trésor et science.
2026-12-24: (Claude) 7 Wonders : égalité départagée par les pièces déjà sur la feuille. `tieBreak` sans `apply` = rien à demander.
2026-12-24: (Claude) 7 Wonders : Aristote est une case de la science, car il peut changer le meilleur choix des symboles ; Midas et Alexandre vont sur la ligne Leaders.
2026-12-24: (Claude) Les statistiques des jeux à feuilles sont communes (js/sheetstats.js, js/views/sheetstats.js).
2026-12-24: (propriétaire) Adresse de l'app : maupfau.github.io/compteur-jeux/, car l'app ne sert plus seulement au Tarot. Même domaine, donc mêmes données (localStorage) ; la clé `compteur-tarot` ne change pas.
2026-12-24: (Claude) L'ancienne adresse redirige, avec un service worker qui remplace celui des apps installées (GitHub Pages ne redirige pas un dépôt renommé). `id` du manifeste = `/compteur-jeux/` : `./` désignait la racine du domaine.
2026-12-24: (propriétaire) Magic est une app companion (vie en direct, téléphone au milieu de la table), pas un compteur de manches. Proposition validée, puis réalisation directe demandée.
2026-12-24: (Claude) Magic : chaque changement est une « action » rangée comme une donne ; l'état est recalculé, annuler = retirer la dernière. Les appuis rapprochés (2 s) complètent la même action, enregistrée dès le premier appui.
2026-12-24: (Claude) Magic : l'app signale une élimination mais ne l'applique jamais seule, car certaines cartes changent les règles. « Hors jeu » plutôt qu'« éliminé », pour ne pas accorder.
2026-12-24: (Claude) Magic : à 5 et 6 joueurs les zones sont tournées vers les côtés et n'affichent pas le deck (pas la place à 360 px).
2026-12-24: (propriétaire) Design : direction « Soirée jeux » (une couleur et un emblème par jeu, meneur en grand), choisie sur maquette contre « Carnet de score ». Le tableau des donnes est gardé.
2026-12-24: (Claude) Accueil : le jeu de la partie en cours la plus récente passe en premier et en large ; les autres gardent leur ordre.
2026-12-24: (Claude) Harmonies : une feuille est une « donne » avec `playerId`, au plus une par joueur (contrôlé dans js/store.js). Une partie ne se termine que si toutes les feuilles sont remplies.
2026-12-24: (Claude) Départage d'Harmonies : les cubes sont rangés dans la feuille, ne comptent qu'entre premiers à égalité, et seulement quand ceux de tous les ex æquo sont connus.
2026-12-24: (Claude) Une partie terminée ne change plus (ajout, correction, suppression d'une donne) sans être rouverte : contrôlé dans js/store.js pour tous les jeux.
2026-12-24: (Claude) Jeux par équipe : `sides` du type de jeu donne les camps ; totaux, tableau, courbe et classement portent sur les camps, les stats restent par joueur. Belote et annonces sont rangées par équipe, donc corriger le preneur ne les déplace pas.
2026-12-24: (Claude) Coinche : contrats jusqu'à 240 (les annonces permettent de dépasser 180), capot 250. Le cas « belote seule » de fin de partie est rappelé dans les règles, pas vérifié par l'app.
2026-12-24: Coinche : annonces comptées (confirmé par le propriétaire), barème du PDF de la FFB. L'app garde le total de l'équipe gagnante des annonces, pas leur détail.
2026-12-24: Skull King : cartes Butin et mise Rascal comprises (confirmé par le propriétaire : ils jouent avec).
2026-12-24: (Claude) Skull King : une alliance de Butin est enregistrée comme une paire de joueurs. Le livret ne donne les 20 points que si les deux alliés tiennent leur pari ; l'app le vérifie seule, même après une correction.
2026-12-24: (Claude) Une manche peut attendre ses résultats (`isPending` du type de jeu) : elle ne compte pas dans les totaux et bloque nouvelle manche et fin de partie. Une seule à la fois, toujours la dernière.
2026-12-24: (Claude) Skull King : compteurs vides au départ (un oubli n'est pas pris pour un 0) ; après la manche 10 sans égalité, plus de nouvelle manche.
2026-12-24: App multi-jeux (demande du propriétaire) : page d'accueil de choix, un jeu = un développement, jeux totalement indépendants. Approche choisie par le propriétaire : écrans communs, données séparées. Spécification : docs/plans/2026-12-24-multi-jeux-design.md.
2026-12-24: (Claude) Un jeu est un objet « type de jeu » (forme en tête de js/games.js). Les écrans communs ne testent jamais l'identifiant d'un jeu.
2026-12-24: (Claude) La clé `compteur-tarot` et son format ne changent pas : aucune conversion, donc aucun risque pour les parties existantes. tests/fixtures/tarot-v1.json, produit par l'ancien code, le vérifie : ne jamais le régénérer.
2026-12-24: (Claude) L'app s'appelle « Compteur de points » ; icône inchangée (adresse et `id` changés depuis, voir compteur-jeux). Les anciennes adresses (#/stats…) mènent au Tarot.
2026-12-24: (Claude) Quand le score visé est atteint, l'app l'annonce et propose de terminer, sans jamais terminer seule.
2026-12-24: (Claude) Import : un fichier sans champ `app` est du Tarot (tout premiers fichiers) ; un fichier d'un autre jeu est refusé avec son nom.
2026-12-19: Toute partie peut être supprimée, avec ses donnes (demande du propriétaire) : bouton « Trier » dans l'historique (cases à cocher, « Supprimer (n) ») et bouton « Supprimer cette partie » sur l'écran de chaque partie, toujours avec confirmation. Pas d'autre tri ni filtre pour l'instant.
2026-12-19: (Claude) Afficher une page n'écrit jamais dans le stockage : une partie devient « en cours » par une action (création, reprise depuis l'historique, saisie d'une donne, réouverture). Évite une boucle de mises à jour entre deux pages ouvertes.
2026-12-19: (Claude) Petit au bout incohérent avec les bouts = saisie refusée ; chelem peu vraisemblable = simple avertissement (en Garde contre, le chien compte pour la défense).
2026-12-19: (Claude) Avant chaque modification, l'app relit le stockage (et se met à jour quand une autre page l'a changé) : deux pages ouvertes (app installée + onglet Chrome) ne s'écrasent plus.
2026-12-19: (Claude) Icône : carte blanche avec l'étoile de l'Excuse sur fond vert tapis, générée par scripts/make-icons.mjs (sans dépendance).
2026-12-19: (Claude) Service worker « réseau d'abord » (délai 3 s, puis cache) : en ligne on a toujours la dernière version publiée, sans numéro de version à changer à la main ; hors ligne tout vient du cache.
2026-12-19: (Claude) Export = téléchargement d'un fichier « compteur-tarot-sauvegarde-AAAA-MM-JJ.json » ; un import raté ne modifie rien.
2026-12-19: (Claude) Page Règles : résumé écrit pour l'app (pas de copie du règlement FFT, protégé) + lien vers le PDF officiel, qui demande du réseau.
2026-12-19: (Claude) Stats : « Parties gagnées » affiché « gagnées / terminées » ; les primes comptent les petits au bout menés et poignées montrées par le joueur, et les chelems réussis dans le camp de l'attaque.
2026-12-19: (Claude) Saisie des points : champ numérique (virgule acceptée pour les demi-points) + boutons −/+ par pas de 1.
2026-12-19: (Claude) Une partie terminée est en lecture seule : il faut la rouvrir pour corriger une donne.
2026-12-19: (Claude) Ouvrir une partie non terminée depuis l'historique en fait la partie en cours.
2026-12-19: (Claude) Navigation par une barre en bas (Parties, Joueurs, Stats, Règles, Sauvegarde) ; une page Joueurs permet d'ajouter, renommer et supprimer les joueurs.
2026-12-19: (Claude) Un joueur ne peut être supprimé que s'il n'a joué aucune partie ; noms uniques, 30 caractères au plus.
2026-12-19: (Claude) Données illisibles au démarrage : mises de côté sous une autre clé du navigateur, jamais écrasées.
2026-12-19: (Claude) Import : un joueur de même nom (sans tenir compte des majuscules) est fusionné avec le joueur local ; une partie déjà présente est gardée telle quelle (jamais remplacée).
2026-12-19: (Claude) Les scores ne sont pas stockés : ils sont recalculés depuis la saisie de chaque donne, donc modifier une donne met tout à jour.
2026-12-19: (Claude) Petit au bout et poignées se saisissent par joueur (qui l'a mené / qui l'a montrée), pas par camp : le camp se déduit, et les stats « primes » peuvent être comptées par joueur.
2026-12-19: (Claude) Lien du règlement officiel : https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf (vérifié le 2026-12-19).
2026-12-19: (Claude) Chelem annoncé par l'attaque mais réalisé par la défense : −200 (annonce ratée) et −200 (chelem de la défense) se cumulent. Cas extrême, non tranché par le règlement.
2026-12-19: (Claude) À 5 joueurs, preneur seul (partenaire « seul » ou lui-même) = ×4 ; avec partenaire : preneur ×2, partenaire ×1 (règlement FFT : 2/3 – 1/3).
2026-12-19: (Claude) Demi-points : le demi-point va au camp gagnant (règlement FFT) ; 40,5 pour 41 = chute de 1, 41,5 pour 41 = gagné de 1.
2026-12-19: (Claude) Le contrat ×1 s'affiche « Prise » (nom du règlement FFT, qui dit « prise ou petite »). Le plan disait « Petite ».
2026-12-19: Publication sur GitHub Pages (dépôt MauPfau/compteur-tarot rendu public), avec accord du propriétaire au moment de publier.
2026-12-19: Barème FFT complet à 3, 4 et 5 joueurs (appel au Roi), saisie par points + bouts, historique, stats, courbe, page de règles (résumé + lien), sauvegarde par fichier, thème clair/sombre auto. Voir le plan docs/plans/2026-12-19-compteur-tarot.md.
