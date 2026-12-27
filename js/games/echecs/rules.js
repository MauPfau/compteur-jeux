// Aide-mémoire des échecs, écrit pour l'app (les règles officielles sont liées, pas recopiées).
import { h, header } from '../../ui.js';

export const FIDE_RULES_URL = 'https://rcc.fide.com/fide-laws-of-chess_fulltexthtml/';

const list = (...items) => h('ul', {}, items.map((text) => h('li', {}, text)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Aide-mémoire des échecs'),
    h('p', {}, 'Les points sur lesquels on hésite le plus souvent autour de l\'échiquier.'),
    h('a', { class: 'btn primary block', href: FIDE_RULES_URL, target: '_blank', rel: 'noopener' }, 'Lire les règles officielles (FIDE, en anglais)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; cet aide-mémoire, lui, marche hors ligne.'),

    h('h2', {}, 'Avec la pendule'),
    list(
      'Les Noirs touchent leur moitié : le temps des Blancs part.',
      'Joue ton coup, puis touche ta moitié avec la même main. Ton temps s\'arrête, celui de l\'adversaire part.',
      'Avec une cadence comme « 3 min + 2 s », tu reçois 2 secondes après chacun de tes coups.',
      'Temps écoulé : tu perds, sauf si aucune suite de coups permise ne peut plus te mettre mat. La partie est alors nulle.',
      'L\'app ne voit pas l\'échiquier : elle signale le temps écoulé, et c\'est vous qui choisissez le résultat.'),

    h('h2', {}, 'Le roque'),
    h('p', {}, 'Le roi avance de deux cases vers une tour, et la tour passe de l\'autre côté du roi. Il faut que :'),
    list(
      'ni le roi ni cette tour n\'aient encore bougé ;',
      'toutes les cases entre eux soient vides ;',
      'le roi ne soit pas en échec, ne traverse pas une case attaquée et n\'y arrive pas.'),

    h('h2', {}, 'La prise en passant'),
    h('p', {}, 'Un pion adverse avance de deux cases et s\'arrête juste à côté du tien ? Tu peux le prendre comme s\'il n\'avait avancé que d\'une case, mais seulement au coup suivant.'),

    h('h2', {}, 'La promotion'),
    h('p', {}, 'Un pion qui atteint la dernière rangée devient aussitôt une dame, une tour, un fou ou un cavalier, au choix, même si tu as encore ta dame.'),

    h('h2', {}, 'La partie est nulle…'),
    list(
      'en cas de pat : le joueur au trait n\'est pas en échec, mais n\'a aucun coup permis ;',
      'quand aucun des deux ne peut plus mater, par exemple roi contre roi, ou roi et cavalier contre roi ;',
      'si les deux joueurs sont d\'accord ;',
      'si un joueur le demande quand la même position se présente pour la troisième fois ;',
      'si un joueur le demande après 50 coups de chaque côté sans prise ni coup de pion.'),

    h('h2', {}, 'Pièce touchée, pièce jouée'),
    h('p', {}, 'Une pièce touchée exprès doit être jouée, ou prise si elle est à l\'adversaire, quand un coup permis existe. Pour la recentrer sans la jouer, préviens d\'abord : « j\'adoube ».'),
  );
}
