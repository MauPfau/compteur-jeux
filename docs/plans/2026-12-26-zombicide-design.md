# Zombicide, app companion : document de conception

Date : 2026-12-26. Statut : **validée par le propriétaire le 2026-12-26**. (owner) = demandé ou choisi par le propriétaire ; (Claude) = proposition, à corriger si besoin.

## 1. But

(owner) Ajouter une section Zombicide 2e édition, non pour compter des points, mais pour sauvegarder la progression des personnages d'une session à l'autre : surtout leur niveau, et leur matériel quand il peut être gardé.

**Objectifs**

- (owner) Campagne Fort Hendrix, avec les personnages de The Boys « The Seven » jouables aussi.
- (owner) Possibilité de n'utiliser que le jeu de base, avec la même progression qu'à Fort Hendrix (règle maison : le jeu de base ne garde rien d'une mission à l'autre).
- (owner) Un bilan à la fin de chaque mission, où l'on valide ce qui est conservé.

**Hors périmètre** : suivi en direct (blessures, adrénaline, zombies), reprise d'une mission interrompue, lancer des dés à la place des joueurs, cartes de compétences de chaque personnage, autres extensions.

**Ce qui serait un échec** : perdre une campagne ou un bilan commencé ; un bilan plus long à remplir que la feuille papier ; modifier les huit jeux existants.

## 2. Contraintes

- HTML, CSS et JavaScript simples, sans dépendance, hors ligne. Publication seulement avec l'accord du propriétaire.
- Les écrans communs ne citent aucun jeu : ce qui est propre à Zombicide passe par des ajouts facultatifs au type de jeu.
- `docs/charte-rendu.md` : une couleur et un emblème à lui, dessiné pour l'app, sans logo d'éditeur.
- Règles résumées avec nos mots, jamais recopiées.

## 3. Approches étudiées

| Approche | Pour | Contre |
|---|---|---|
| **1. Un bilan par mission, d'où l'app recalcule les fiches** (retenue par le propriétaire) | Historique, annulation, sauvegarde et import existants réutilisés | Une erreur ancienne se rattrape par une correction, pas en modifiant la vieille mission |
| 2. Une fiche libre par personnage, comme sur papier | Le plus simple, très souple | Ni historique ni annulation ; tout est à reporter soi-même |
| 3. Un suivi en direct pendant la mission | Bilan rempli tout seul | Double emploi avec le plateau de chaque survivant |

## 4. Règles de progression

Source : résumé en ligne du livret (voir Sources), pas le livret lui-même.

- **Niveau de danger** (bleu, jaune, orange, rouge) : repart de zéro à chaque mission. Il n'est pas gardé.
- **Expérience de campagne** : +1 en atteignant Orange, +1 en atteignant Rouge, donc 2 au plus par mission, sauf mission qui en donne plus. Elle est gardée jusqu'à la mort.
- **Palier** : donne au choix une compétence de campagne ou une action bonus (utilisable une fois par mission).
- **Matériel** : chaque carte qui a une valeur « Keep » se joue aux dés en fin de mission. Au moins un « Break » : elle est perdue. Les autres cartes sont défaussées.
- **K.-O.** : tout le matériel est perdu. Secouru à temps, le survivant revient à la mission suivante ; sinon il est mort pour toute la campagne.
- **Remplaçant** : repart sans expérience, compétence, action bonus ni matériel, mais reprend les hauts faits du mort.
- **Penny** (Fort Hendrix) : sa mort fait perdre la campagne. Toute l'équipe hors d'état de jouer aussi.

**Feuille de campagne** : celle de Fort Hendrix n'a pas été trouvée en ligne. L'app part de celle de Washington Z.C., extension qui a le même système, lue dans une version de travail de son livret (page 12) :

- 20 cases d'expérience ; paliers à **2, 5, 8, 11, 14, 17 et 20** ; 7 actions bonus au plus.
- 14 compétences : Combat reflexes, Destiny, Hold your nose, Home defender, Lifesaver, Low profile, Night fighter, Satchel, Sidestep, Starts with 2 AP, Starts with a Repair Kit, Starts with an Ammo card, Steady hand, Webbing.
- Chaque compétence ne se prend qu'une fois par survivant et s'ajoute à celles du niveau Bleu.

(Claude) Ces valeurs sont **provisoires pour Fort Hendrix**. Les 20 cases correspondent bien à 10 missions à 2 points, mais la liste des compétences peut différer. Elles vont dans un seul fichier de données, l'écran propose aussi « Autre compétence » en texte libre, et la page Règles invite à comparer avec sa feuille. À vérifier par le propriétaire sur la sienne, quand il l'aura sous la main ; ce n'est pas bloquant.

(Claude) Aucune règle trouvée pour : The Seven en campagne (même fiche que les autres), une mission ratée (l'expérience compte et la mission reste à refaire).

## 5. Ce que voit l'utilisateur

### Nouvelle campagne

- 1 à 6 joueurs, avec l'écran commun.
- **Campagne** : Fort Hendrix ou Jeu de base.
- **Personnages proposés** : Jeu de base, Fort Hendrix, The Seven, à cocher. (Claude) Au départ : Fort Hendrix et The Seven pour la première campagne, Jeu de base seul pour la seconde.
- **Équipe** : 1 à 6 survivants, chacun une seule fois, avec le joueur qui le tient (facultatif). « Autre » permet de taper un nom.
- **Garder le matériel** : case cochée pour Fort Hendrix, décochée pour le jeu de base, modifiable ensuite.

### Écran de campagne

```
Fort Hendrix                    3 missions sur 10
Prochaine : M4 Secret Lab       Penny en vie
┌──────────────────────────────────────────┐
│ Michelle · Léa              Expérience 5 │
│ 1 compétence · 1 action bonus            │
│ Tronçonneuse                             │
├──────────────────────────────────────────┤
│ Homelander · Tom            Expérience 3 │
└──────────────────────────────────────────┘
Morts : Karl (M3)
[ Terminer une mission ]
Missions   M3 réussie · M2 réussie · M1 ratée
```

- Toucher un survivant ouvre sa **fiche** : expérience, compétences, actions bonus, matériel, hauts faits (texte libre), missions jouées. « Corriger » change n'importe quelle valeur ; la correction apparaît dans l'historique.
- Toucher une mission en montre le résumé. La dernière entrée peut être annulée, et corrigée si c'est une mission ; pas les précédentes.
- « Ajouter un survivant » tant que l'équipe compte moins de 6 vivants.
- « Terminer la campagne » : gagnée ou perdue. L'app le propose après M10, si Penny meurt ou si toute l'équipe est morte, mais ne termine jamais seule.

### Bilan de mission

1. **Mission** : la prochaine est proposée, une autre peut être choisie. Réussie ou ratée. Fort Hendrix : Penny en vie ou morte.
2. **Un écran par survivant vivant** :
   - État : Debout, K.-O. mais secouru, Mort, ou N'a pas joué.
   - Orange atteint, Rouge atteint (cocher Rouge coche Orange), et « Expérience en plus » pour les missions qui en donnent.
   - Récompense, si un palier est atteint : compétence (liste, ou « Autre compétence ») ou action bonus.
   - **Matériel**, si l'option est active et que le survivant est debout : les cartes gardées la fois précédente sont déjà listées, on ajoute les nouvelles. Chaque carte est à valider : **Gardée** ou **Perdue**. Une carte déjà listée n'a pas de réponse au départ, et l'app refuse de continuer sans ; une carte ajoutée est « Gardée ». La règle des dés est rappelée en une ligne.
   - Hauts faits gagnés (facultatif).
   - Mort : choisir un remplaçant, maintenant ou plus tard.
3. **Résumé** : ce qui change pour chacun, avant de valider.

(Claude) Le bilan est enregistré à chaque étape. Si l'app est fermée, l'écran de campagne propose « Reprendre le bilan » ; rien n'est ajouté aux fiches avant la validation.

### Ailleurs

- **Accueil de l'app** : la tuile montre la campagne et la prochaine mission.
- **Accueil du jeu** : « campagne » au lieu de « partie », gagnée ou perdue au lieu du premier au classement.
- **Stats** : par joueur, campagnes, missions jouées et réussies, survivants perdus ; par personnage, missions jouées, Rouge atteint, morts.
- **Règles** : résumé de la progression, liste des missions, rappel des effets de « Contaminated » dans M9 et M10, et ce qui est une règle maison.
- **Sauvegarde** : l'écran commun, sans changement.

## 6. Données

Clé `compteur-zombicide`, même forme que les autres jeux. Une campagne est une « partie » ; `dealWord` : « mission ».

Réglages : `campaign` (`hendrix` ou `base`), `boxes`, `keepGear`, `team` (`[{id, survivor, playerId | null}]`, équipe de départ).

| Entrée | Champs |
|---|---|
| `mission` | `mission`, `won`, `penny`, `done` (false : bilan en cours), `reports` : par survivant `memberId`, `state`, `orange`, `red`, `extra`, `rewards`, `gear` (`[{name, kept}]`), `feats`, `replacement` |
| `fix` | `memberId` et les seules valeurs corrigées |
| `join` | `member` (nouveau survivant ou remplaçant choisi plus tard), `replaces` facultatif |
| `end` | `won` ; ne compte que si la campagne est terminée |

- Les fiches ne sont jamais stockées : elles sont recalculées depuis les entrées.
- Un survivant est repéré par un identifiant de membre, pas par son nom.
- Import : `playerId` est remplacé dans l'équipe, les remplaçants et les nouveaux venus.
- `validateDeal` ne reçoit pas la partie : l'existence d'un membre et le fait qu'il soit en vie se vérifient dans `validateNew`, et le calcul ignore un membre inconnu au lieu d'échouer.
- Changer de campagne ou retirer un survivant est refusé dès qu'un bilan est enregistré.

## 7. Ajouts facultatifs au type de jeu

- `gameWord` : « campagne » (par défaut « partie »), pour l'accueil du jeu et la création.
- `homeText` : résumé et état d'une partie dans l'accueil du jeu, à la place du nombre de donnes et du classement.
- `editable: 'last'` : seule la dernière entrée peut être corrigée, contrôlé dans `js/store.js`, comme `removable`.

Le reste existe déjà : `gameView`, `compute`, `isPending`, `removable`, `liveText`, `options.clean`. Le bouton commun « Commencer à 1 joueurs » passe au singulier.

## 8. Terminé quand

- Les tests et `scripts/check.mjs` passent, sans changer les résultats attendus des autres jeux.
- Une campagne Fort Hendrix à 6 survivants, dont un de The Seven, va de la création à M10, avec un K.-O., une mort, un remplaçant, du matériel gardé et perdu, puis une annulation.
- Une campagne « Jeu de base » se crée sans voir aucun contenu des extensions.
- Fermer l'app au milieu d'un bilan ne perd rien.
- Un export s'importe à l'identique, même si un joueur de même nom existe déjà.
- Tout tient à 360 px de large sans texte coupé, en clair et en sombre.
- README, CLAUDE.md et mémoire à jour.

## 9. Laissé au développement

Disposition fine, textes, dessin de l'emblème, teinte exacte (contraste contrôlé par les tests), suggestions de noms déjà tapés pour le matériel et les compétences.

## Contenu connu

- **Fort Hendrix, survivants** : Javier, Michelle, Karl, Marian, Wayne, Riley. Compagnon : Penny.
- **Fort Hendrix, missions** : M1 Gathering the Braves, M2 Digital Clues, M3 Send My Love to Linda, M4 Secret Lab, M5 Pathogen Eden, M6 Area Romero, M7 The Headquarters, M8 In the Army Now, M9 Pandora's Box, M10 Purple Haze. Elles se suivent dans l'ordre.
- **Jeu de base, survivants** : Amy, Bunny G, Doug, Elle, Josh, Lili, Lou, Ned, Odin, Ostara, Tiger Sam, Wanda.
- **Jeu de base, missions** (ordre libre) : M0 Zombicide Life, M1 City Blocks, M2 Y-Zone, M3 The 24hrs Race of Zombicity, M4 Drive-By Shooting, M5 Big W, M6 The Escape, M7 Grindhouse, M8 Zombie Police, M9 Might Makes Right, M10 Small Town, M11 The Ditch, M12 Car Crash, M13 Burning Streets, M14 Breakfast at Jesse's, M15 United We Stand, M16 Pale Shelter, M17 The Blight, M18 The End of the Road, M19 Best Friends Forever, M20 The Zombiefest, M21 Heavy-Duty, M22 Crank It Up to 11, M23 Mercy Street, M24 Ram Speed, M25 Ned's Moloturbo.
- **The Seven** : Homelander, Queen Maeve, A-Train, Black Noir, The Deep, Starlight, Soldier Boy.

(Claude) Noms de missions en anglais, tant que ceux de l'édition du propriétaire ne sont pas connus.

## Sources

- [Fort Hendrix, résumé du livret (RulesPal)](https://rulespal.com/zombicide-2nd-edition-fort-hendrix/rulebook) : campagne, matériel, K.-O., missions.
- [Zombicide 2e édition, copie du livret (RulesPal)](https://rulespal.com/zombicide-2nd-edition/rulebook), lue en partie : aucune progression entre missions trouvée, survivants, missions.
- [Washington Z.C., livret en version de travail (PDF)](https://cdn.1j1ju.com/medias/79/42/4e-zombicide-2nd-edition-washington-z-c-rulebook.pdf) : feuille de campagne, paliers, compétences.
- [The Boys Pack 1 : The Seven (Miniature Market)](https://www.miniaturemarket.com/zombicide-2e-the-boys-pack-1-the-seven-cmnzcd-pr10.html) : liste des personnages.
