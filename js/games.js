// Les jeux de l'app, dans l'ordre d'affichage. Ajouter un jeu : créer js/games/<id>/index.js,
// l'ajouter ici et ajouter ses fichiers à la liste ASSETS de sw.js.
import { tarot } from './games/tarot/index.js';
import { uno } from './games/uno/index.js';
import { skullking } from './games/skullking/index.js';
import { coinche } from './games/coinche/index.js';
import { harmonies } from './games/harmonies/index.js';
import { sevenWonders } from './games/7wonders/index.js';
import { duel } from './games/7wondersduel/index.js';
import { magic } from './games/magic/index.js';
import { zombicide } from './games/zombicide/index.js';
import { loupgarou } from './games/loupgarou/index.js';
import { echecs } from './games/echecs/index.js';

/**
 * Un type de jeu décrit tout ce qui lui est propre. Les écrans et les données communs ne
 * connaissent que cette forme, jamais un jeu en particulier.
 * @typedef {object} GameType
 * @property {string} id premier morceau de l'adresse (#/tarot)
 * @property {string} name nom affiché
 * @property {string} emblem dessin du jeu : contenu d'un SVG de 24 × 24, d'une seule couleur (sa couleur est dans css/app.css, `[data-game]`)
 * @property {string} storageKey clé dans le stockage du navigateur ; sert aussi à reconnaître une sauvegarde
 * @property {{companion?: true, text: string, points: string[]}} about fiche ouverte par le « i » de la tuile : ce que fait l'app
 *   pour ce jeu (une phrase, 2 ou 3 points forts), pas ses règles ; `companion` : accompagne la partie au lieu de compter des points
 * @property {'donne'|'manche'|'feuille'} dealWord mot employé (toujours féminin)
 * @property {string} [gameWord] mot employé pour une partie, féminin et régulier (« campagne ») ; « partie » par défaut
 * @property {(game: object) => number} [countDeals] nombre de donnes annoncé avant une suppression, si toutes ne se comptent pas
 * @property {(game: object, name: (id: string) => string) => {title: string, detail: string, status: string}} [homeText]
 *   une partie dans l'accueil du jeu, à la place des joueurs, du nombre de donnes et du classement
 * @property {{min: number, max: number, error: string, hint: string}} players
 * @property {{label: string, hint: string, players: {id: string, name: string}[]}} [seats] positions qui peuvent jouer à la place de
 *   joueurs nommés : case à cocher de la nouvelle partie (`label`, `hint`). `players`, dans l'ordre du jeu, ne sont pas enregistrés
 *   parmi les joueurs, donc absents des statistiques par joueur
 * @property {number|null} targetScore score visé par défaut, ou null
 * @property {boolean} signedScores true : « +12 » ; false : « 12 »
 * @property {string} highlightHint légende de la case en couleur du tableau
 * @property {(input: object) => object} cleanDeal ne garde que les champs connus
 * @property {(deal: object, playerIds: string[], options?: object) => string[]} validateDeal problèmes, vide si tout va bien
 * @property {(deal: object, game: object) => string|null} [validateNew] problème propre à une donne ajoutée maintenant à cette partie
 * @property {(deal: object, playerIds: string[], options?: object) => {scores: Record<string, number>}} scoreDeal
 * @property {(deal: object, mapId: (id: string) => string) => object} mapDeal remplace les joueurs (import)
 * @property {(deal: object, result: object|null, name: (id: string) => string) => {title: string, detail: string, highlight: string|null, note?: string|null}} describeDeal
 *   `note` : petite ligne de plus sous le détail
 * @property {(deal: object) => boolean} [isPending] la manche attend-elle ses résultats ?
 * @property {(game: object, totals: Record<string, number>, name: (id: string) => string) => null | {message: string, canAdd: boolean}} [ending]
 *   fin atteinte : texte à annoncer, et peut-on encore ajouter une manche ? (par défaut : le score visé)
 * @property {'last'} [removable] 'last' : seule la dernière manche peut être supprimée
 * @property {'last'} [editable] 'last' : seule la dernière donne peut être corrigée ; elle repasse alors par `validateNew`, comme toutes les donnes à l'import
 * @property {(deal: object, playerId: string) => string|null} [cellNote] petit texte sous le score
 * @property {(playerIds: string[]) => {id: string, playerIds: string[]}[]} [sides]
 *   équipes, dans l'ordre du tableau ; `scoreDeal` rend alors un score par équipe (par défaut : un camp par joueur)
 * @property {{defaults: object, validate: (options: object, playerIds?: string[]) => string|null, describe: (options: object, game: object) => string|null,
 *   view: (options: object, onChange: (options: object, how?: {redraw?: boolean}) => void, players: {id: string, name: string}[], game?: object) => Node,
 *   validateChange?: (next: object, game: object) => string|null,
 *   clean?: (options: object, playerIds: string[], mapId?: (id: string) => string) => object,
 *   adapt?: (deal: object, previous: object) => object, changeHint?: string}} [options]
 *   réglages choisis à la création, modifiables pendant la partie. `validate` : `playerIds` n'est donné qu'à la création et à un
 *   changement, jamais à la lecture des données enregistrées. `view` reçoit les joueurs choisis, et la partie si elle existe déjà ;
 *   `validateChange` : raison de refuser un changement dans cette partie ; `redraw: false` pendant une saisie de texte,
 *   sinon le clavier perd le curseur. `clean` : pour des réglages par joueur, ne garde que ceux de la partie
 *   (`playerIds`), après avoir remplacé leur identifiant par `mapId` (import) ; sert aussi à convertir un texte tapé.
 *   `adapt` : donne déjà notée, à convertir avant un changement de réglages (`previous` : ceux d'avant) ; `changeHint` : effet
 *   d'un changement sur ce qui est déjà noté
 * @property {{key: string, label: string, view: (data: {game: object, ids: string[], deals: object[], name: (id: string) => string,
 *   rowAttrs: (deal: object, i: number) => object}) => Node}} [extraTab]
 *   onglet de plus sur l'écran de partie, entre Scores et Courbe. `deals` : les donnes calculées ; `rowAttrs` : attributs
 *   d'une ligne de tableau qui ouvre la donne
 * @property {(data: {game: object, name: (id: string) => string}) => Node|null} [chartExtra] ce qui s'affiche sous la courbe de la partie
 * @property {{rows: (options: object) => {key: string, label: string}[],
 *   isComplete?: (deal: object, options: object) => boolean,
 *   progress?: (game: object) => {label: string, done: number, total: number},
 *   resume?: (game: object) => string,
 *   view?: (data: {game: object, deals: object[], name: (id: string) => string, href: ((key: string) => string)|null}) => Node}} [sheet]
 *   feuilles de score : une « donne » par joueur (champ `playerId`), et `scoreDeal` rend aussi `parts`, les points par ligne
 *   (null : pas encore compté). Facultatif, pour un jeu qui remplit toutes les feuilles ensemble, peu à peu
 *   (`store.updateSheets`) : `isComplete`, la feuille est-elle entière ; `progress`, l'avancement affiché ; `resume`, texte
 *   du bouton qui reprend la saisie, à la place d'un bouton par joueur ; `view`, l'affichage des feuilles, à la place du
 *   tableau (`href` : adresse qui ouvre la saisie d'une ligne, null si la partie est terminée)
 * @property {{label: string, question?: string, value: (deal: object) => number|null, apply?: (deal: object, n: number) => object}} [tieBreak]
 *   valeur qui départage les joueurs à égalité en tête ; la plus grande l'emporte. Elle leur est demandée (`question`, `apply`),
 *   sauf sans `apply` : elle est alors déjà sur la feuille
 * @property {(game: object) => {deals: object[], totals: Record<string, number>, cumulative: object[], ranking: object[]}} [compute]
 *   remplace le calcul commun d'une partie (js/results.js), pour un jeu qui n'additionne pas des points
 * @property {(ctx: object, gameId: string) => Node} [gameView] écran de partie propre au jeu ; avec la classe `no-nav`, sans onglets
 * @property {(game: object, name: (id: string) => string) => string} [liveText] partie en cours, sur la tuile du jeu
 * @property {(ctx: object, gameId: string, dealId?: string) => Node} dealView saisie d'une donne
 * @property {(ctx: object) => Node} statsView
 * @property {(ctx: object) => Node} rulesView
 */

/** @type {GameType[]} */
export const GAMES = [tarot, uno, skullking, coinche, harmonies, sevenWonders, duel, magic, zombicide, loupgarou, echecs];
