// Résumé des règles, écrit pour l'app (le règlement officiel de la FFT est lié, pas recopié).
import { h, header } from '../../ui.js';

export const FFT_RULES_URL = 'https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf';

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles du Tarot'),
    h('p', {}, 'Résumé des règles de la Fédération Française de Tarot, pour s\'y retrouver autour de la table. En cas de doute, le règlement officiel fait foi.'),
    h('a', { class: 'btn primary block', href: FFT_RULES_URL, target: '_blank', rel: 'noopener' },
      'Lire le règlement officiel (PDF, FFT)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Le jeu'),
    h('p', {}, '78 cartes : 4 couleurs de 14 cartes, 21 atouts et l\'Excuse. Les trois bouts sont le 1 d\'atout (le Petit), le 21 et l\'Excuse.'),
    h('p', {}, 'On joue à 3, 4 ou 5. Toutes les cartes sont distribuées, sauf quelques-unes qui forment le chien : 6 cartes à 3 ou 4 joueurs, 3 cartes à 5 joueurs.'),
    h('p', {}, 'Après les enchères, le preneur joue contre les autres (la défense). À 5 joueurs, il appelle un Roi : celui qui l\'a devient son partenaire secret. Si le Roi appelé est dans son propre jeu ou au chien, il joue seul contre 4.'),

    h('h2', {}, 'Les contrats'),
    table(['Contrat', 'Chien', 'Coefficient'], [
      ['Prise (ou Petite)', 'Le preneur le prend et écarte', '×1'],
      ['Garde', 'Le preneur le prend et écarte', '×2'],
      ['Garde sans', 'Compté pour le preneur, sans le voir', '×4'],
      ['Garde contre', 'Compté pour la défense', '×6'],
    ]),

    h('h2', {}, 'Combien de points faut-il ?'),
    h('p', {}, 'Le preneur doit faire un minimum de points qui dépend du nombre de bouts dans ses plis :'),
    table(['Bouts', 'Points à faire'], [['0', '56'], ['1', '51'], ['2', '41'], ['3', '36']]),
    h('p', {}, 'Valeur des cartes : bout, Roi 4,5 ; Dame 3,5 ; Cavalier 2,5 ; Valet 1,5 ; autre carte 0,5. Total : 91 points.'),
    h('p', {}, 'Le demi-point éventuel va au camp gagnant : 40,5 points pour 41 demandés, c\'est chuté de 1 ; 41,5 pour 41, c\'est gagné de 1. Faire exactement le minimum suffit.'),

    h('h2', {}, 'Le calcul d\'une donne'),
    h('p', {}, h('strong', {}, '(25 + écart) × coefficient'), ', puis on ajoute les primes. L\'écart est la différence entre les points faits et les points demandés.'),
    h('ul', {},
      h('li', {}, h('strong', {}, 'Petit au bout'), ' : 10 × coefficient pour le camp qui a mené le Petit au dernier pli, que le contrat soit gagné ou non.'),
      h('li', {}, h('strong', {}, 'Poignée'), ' (atouts montrés) : simple 20, double 30, triple 40, sans coefficient. Toujours gagnée par le camp qui remporte la donne, quel que soit celui qui l\'a montrée.'),
      h('li', {}, h('strong', {}, 'Chelem'), ' (tous les plis) : annoncé et réussi +400, réussi sans annonce +200, annoncé et raté −200. Si la défense fait tous les plis, elle reçoit 200. En cas de chelem, le Petit est au bout s\'il est joué à l\'avant-dernier pli.'),
    ),
    table(['Joueurs', 'Simple', 'Double', 'Triple'], [
      ['3', '13 atouts', '15 atouts', '18 atouts'],
      ['4', '10 atouts', '13 atouts', '15 atouts'],
      ['5', '8 atouts', '10 atouts', '13 atouts'],
    ]),

    h('h2', {}, 'Qui marque quoi'),
    h('p', {}, 'Chaque défenseur gagne ou perd la valeur de la donne. Le preneur marque l\'inverse, multiplié pour que la somme fasse toujours zéro :'),
    h('ul', {},
      h('li', {}, 'à 3 joueurs : le preneur marque 2 fois ;'),
      h('li', {}, 'à 4 joueurs : le preneur marque 3 fois ;'),
      h('li', {}, 'à 5 joueurs : le preneur marque 2 fois et son partenaire 1 fois ; s\'il joue seul, il marque 4 fois.'),
    ),
    h('p', {}, 'Exemple à 4 : Garde gagnée de 11 avec une poignée simple. (25 + 11) × 2 + 20 = 92. Chaque défenseur perd 92, le preneur gagne 276.'),
  );
}
