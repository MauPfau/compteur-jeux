// Résumé des règles, écrit pour l'app (les livrets de Libellud sont liés, pas recopiés).
import { h, header } from '../../ui.js';

const BOOKLETS = [
  ['Jeu de base', 'https://cdn.svc.asmodee.net/production-libellud/uploads/2024/03/HAR_Rules_FR.pdf'],
  ['Crescendo', 'https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/08/HC_RULES_FR_compressed.pdf'],
  ['Pulse', 'https://cdn.svc.asmodee.net/production-libelludv2/uploads/2026/07/HARMONIES_PULSE_RULES_ML.pdf'],
];

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));
const list = (...items) => h('ul', {}, items.map((x) => h('li', {}, x)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles d\'Harmonies'),
    h('p', {}, 'Résumé pour jouer et surtout pour compter. En cas de doute, les livrets font foi.'),
    h('div', { class: 'sheet-links' }, BOOKLETS.map(([label, href]) => h('a', { class: 'btn', href, target: '_blank', rel: 'noopener' }, `Livret : ${label}`))),
    h('p', { class: 'hint' }, 'Les liens demandent une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'À son tour'),
    list(
      'Obligatoire : prendre les 3 jetons d\'un emplacement du plateau central et les poser chez soi.',
      'Au choix, une fois : prendre une carte Animal et ses cubes. Pas plus de 4 cartes en cours.',
      'Au choix, autant qu\'on veut : poser un cube Animal quand le motif de sa carte est réalisé. Il reste posé même si le motif disparaît ensuite.',
    ),

    h('h2', {}, 'Les empilements permis'),
    list(
      'Arbre : un jeton vert, sur 0, 1 ou 2 jetons marron.',
      'Montagne : 1, 2 ou 3 jetons gris.',
      'Bâtiment : un jeton rouge sur un jeton marron, gris ou rouge.',
      'Eau (bleu) et champs (jaune) : un seul jeton par case.',
      'On ne pose jamais de jeton sur un cube, ni sous un jeton déjà en place.',
    ),

    h('h2', {}, 'La fin de la partie'),
    h('p', {}, 'Quand le sac est vide au moment de compléter le plateau central, ou quand il reste 2 cases libres ou moins chez un joueur à la fin de son tour. On termine le tour de table, puis on compte.'),

    h('h2', {}, 'Le comptage'),
    table(['Élément', 'Points'], [
      ['Arbre de taille 1, 2, 3', '1, 3, 7'],
      ['Montagne de taille 1, 2, 3, si elle en touche une autre', '1, 3, 7'],
      ['Champ d\'au moins 2 jetons jaunes reliés', '5'],
      ['Bâtiment entouré d\'au moins 3 couleurs', '5'],
      ['Face A : la plus longue rivière, de 1 à 6 jetons', '0, 2, 5, 8, 11, 15, puis 4 par jeton'],
      ['Face B : chaque île', '5'],
      ['Carte Animal, même incomplète', 'le plus grand nombre découvert'],
    ]),
    list(
      'Pour les couleurs autour d\'un bâtiment, seul le jeton du dessus de chaque case compte.',
      'La rivière se mesure d\'un bout à l\'autre par le plus court chemin. Une seule compte.',
      'Une île est un groupe de cases que l\'eau sépare du reste. Il y en a toujours au moins une.',
      'Les cubes quittent une carte Animal en commençant par le bas : elle vaut le nombre le plus haut qui n\'a plus de cube. Une carte 4, 9, 16 terminée vaut 16 ; s\'il lui reste un cube, 9.',
      'Une carte Animal sans aucun cube posé vaut 0. Il n\'y a jamais de pénalité.',
    ),
    h('p', {}, 'Le plus grand total gagne. À égalité, c\'est celui qui a posé le plus de cubes Animal ; s\'il y a encore égalité, la victoire est partagée.'),

    h('h2', {}, 'Les Esprits de la nature'),
    h('p', {}, 'Chacun choisit une carte Esprit sur deux. Si son cube est posé, elle rapporte les points qu\'elle décrit, en plus du reste. Sinon, 0. Calcule ses points sur la table et note le résultat dans l\'app.'),

    h('h2', {}, 'L\'extension Pulse'),
    h('p', {}, 'Dix cartes Animal de plus, et les motifs peuvent aussi être retournés comme dans un miroir. Le comptage ne change pas.'),

    h('h2', {}, 'L\'extension Crescendo'),
    list(
      'Face C : comme la face A, mais un bâtiment rapporte 8 points et il lui faut au moins 4 couleurs autour.',
      'Face D : comme la face A, mais certaines cases sont arides. Une case aride devient ordinaire si elle touche de l\'eau. Les arbres valent 2, 4 et 9 sur une case ordinaire, 0 sur une case aride. Un champ d\'au moins 2 jetons vaut 6, si l\'un d\'eux est sur une case ordinaire.',
      'Sanctuaires : une fois par tour, on peut prendre une tuile. Elle compte dans la limite de 4 cartes et permet un empilement normalement interdit. Chaque sanctuaire complété rapporte 3 points par case voisine dont le jeton du dessus est de l\'une de ses 2 couleurs. Il ne fait partie ni d\'une rivière, ni d\'une montagne, ni d\'un champ, mais son jeton du dessus compte pour les bâtiments voisins.',
      'Murmures : un cube seul sur sa case rapporte 2 points, un cube qui la partage avec un cube Animal ou Esprit en rapporte 5.',
    ),

    h('h2', {}, 'Ce que l\'app ne compte pas'),
    h('p', {}, 'Le mode solo et ses soleils.'),
  );
}
