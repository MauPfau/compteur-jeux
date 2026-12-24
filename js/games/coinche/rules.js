// Résumé des règles, écrit pour l'app (le règlement officiel de la FFB est lié, pas recopié).
import { h, header } from '../../ui.js';

export const COINCHE_RULES_URL = 'https://www.ffbelote.org/wp-content/uploads/2015/11/REGLES-DE-LA-BELOTE-COINCHEE.pdf';

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));
const list = (...items) => h('ul', {}, items.map((x) => h('li', {}, x)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles de la Coinche'),
    h('p', {}, 'Résumé pour s\'y retrouver autour de la table. En cas de doute, le règlement de la Fédération Française de Belote fait foi.'),
    h('a', { class: 'btn primary block', href: COINCHE_RULES_URL, target: '_blank', rel: 'noopener' },
      'Lire le règlement officiel (PDF, FFB)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Le but'),
    h('p', {}, 'Deux équipes de deux, partenaires face à face, 32 cartes, 8 chacun. La première équipe qui atteint le score visé gagne (1 000 points au départ, modifiable en créant la partie).'),

    h('h2', {}, 'Les enchères'),
    list(
      'Chacun son tour, on passe ou on annonce un contrat et une couleur d\'atout. Le contrat commence à 80 et monte de 10 en 10.',
      'Capot : s\'engager à faire les 8 plis. Rien ne passe au-dessus.',
      'Coincher : douter du contrat adverse. La donne compte double et les enchères s\'arrêtent.',
      'Surcoincher : répondre à une coinche. La donne compte quadruple.',
      'Si tout le monde passe, on redistribue : il n\'y a rien à saisir dans l\'app.',
    ),

    h('h2', {}, 'La valeur des cartes'),
    table(['Carte', 'Atout', 'Autre couleur'], [
      ['Valet', '20', '2'], ['9', '14', '0'], ['As', '11', '11'], ['10', '10', '10'],
      ['Roi', '4', '4'], ['Dame', '3', '3'], ['8 et 7', '0', '0'],
    ]),
    h('p', {}, 'À l\'atout, l\'ordre est Valet, 9, As, 10, Roi, Dame, 8, 7. Dans les autres couleurs : As, 10, Roi, Dame, Valet, 9, 8, 7.'),
    h('p', {}, 'Le dernier pli rapporte 10 points de plus (dix de der). Une donne vaut donc 162 points, ou 252 si une équipe fait tous les plis.'),

    h('h2', {}, 'La belote'),
    h('p', {}, 'Le Roi et la Dame d\'atout dans la même main : 20 points, si le joueur dit « belote » puis « rebelote » en les jouant. Ces 20 points restent toujours à l\'équipe qui les a.'),

    h('h2', {}, 'Les annonces'),
    table(['Annonce', 'Points'], [
      ['Tierce (3 cartes qui se suivent)', '20'],
      ['Cinquante (4 cartes qui se suivent)', '50'],
      ['Cent (5 cartes qui se suivent)', '100'],
      ['Carré d\'As, de 10, de Rois ou de Dames', '100'],
      ['Carré de 9', '150'],
      ['Carré de Valets', '200'],
    ]),
    h('p', {}, 'On les déclare au premier pli. Seule l\'équipe qui a la plus forte annonce compte les siennes, et elle les compte toutes.'),
    list(
      'Un carré bat un cent, qui bat un cinquante, qui bat une tierce.',
      'À annonces pareilles, la plus haute carte l\'emporte, puis l\'atout.',
      'Si rien ne les départage, aucune annonce ne compte.',
      'Une carte ne sert qu\'à une seule annonce. Les carrés de 7 et de 8 ne valent rien.',
    ),

    h('h2', {}, 'Le calcul'),
    h('p', {}, 'Le contrat est réussi si les preneurs atteignent le nombre demandé et ont plus de points que la défense, belote et annonces comprises.'),
    table(['Donne', 'Preneurs', 'Défense'], [
      ['Réussie', 'leurs points + le contrat', 'ses points'],
      ['Chutée', 'rien', '160 + le contrat + toutes les annonces'],
      ['Coinchée', 'l\'équipe qui gagne la donne marque (160 + le contrat + sa belote + toutes les annonces) × 2', 'l\'autre : rien, sauf sa belote'],
    ]),
    list(
      'La belote compte 20 points pour son équipe, même si elle perd la donne. Seule l\'équipe qui gagne une donne coinchée voit la sienne multipliée.',
      'Surcoinchée : × 4 au lieu de × 2.',
      'Coinchée avec un capot réalisé : 250 remplace 160 dans le calcul.',
      'Le capot demandé vaut 250. Un capot réalisé donne aussi les annonces de la défense aux preneurs.',
      'Les scores sont arrondis à la dizaine la plus proche : 84 donne 80, 85 donne 90.',
    ),
    h('p', {}, 'Exemple : contrat de 100, 110 points faits. Les preneurs marquent 210, la défense 50. Coinché : 520 pour les preneurs, rien pour la défense.'),

    h('h2', {}, 'La fin de la partie'),
    h('p', {}, 'Si les deux équipes dépassent le score visé à la même donne, la plus haute gagne. À égalité, on joue une donne de plus.'),
    h('p', {}, 'Une équipe qui chute, ou qui ne fait aucun pli, ne peut pas gagner la partie grâce aux seuls 20 points de sa belote : il faut alors continuer. L\'app ne le vérifie pas, à vous de rejouer une donne.'),

    h('h2', {}, 'Ce que l\'app ne compte pas'),
    h('p', {}, 'Le sans atout, le tout atout, la générale et les fautes de jeu.'),
  );
}
