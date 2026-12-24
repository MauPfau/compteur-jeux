// Résumé des règles, écrit pour l'app (la notice officielle de Mattel est liée, pas recopiée).
import { h, header } from '../../ui.js';

export const UNO_RULES_URL = 'https://service.mattel.com/instruction_sheets/GVP48-FR.pdf';

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles de l\'Uno'),
    h('p', {}, 'Résumé pour s\'y retrouver autour de la table. En cas de doute, la notice officielle fait foi.'),
    h('a', { class: 'btn primary block', href: UNO_RULES_URL, target: '_blank', rel: 'noopener' },
      'Lire la notice officielle (PDF, Mattel)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Le but'),
    h('p', {}, 'Se débarrasser de toutes ses cartes avant les autres. On joue de 2 à 10, avec 7 cartes chacun au départ.'),
    h('p', {}, 'Il ne te reste qu\'une carte ? Dis « Uno » à voix haute avant que quelqu\'un ne le remarque, sinon tu pioches 2 cartes.'),

    h('h2', {}, 'Le calcul d\'une manche'),
    h('p', {}, 'Le premier qui n\'a plus de cartes marque la valeur de toutes les cartes restées dans les mains des autres. Les autres ne marquent rien.'),
    h('table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Carte'), h('th', { scope: 'col' }, 'Points'))),
      h('tbody', {}, [
        ['Cartes chiffrées (0 à 9)', 'leur chiffre'],
        ['+2, Inversion, Passe', '20'],
        ['Joker, Joker +4', '50'],
      ].map((r) => h('tr', {}, r.map((c) => h('td', {}, c)))))),
    h('p', {}, 'Si la dernière carte posée est un +2 ou un +4, le joueur suivant pioche d\'abord : ces cartes comptent aussi.'),

    h('h2', {}, 'La fin de la partie'),
    h('p', {}, 'Le premier à 500 points gagne. Tu peux choisir un autre score en créant la partie.'),
    h('p', {}, 'Exemple : Alice finit, Bob a encore 27 points en main et Chloé 50. Alice marque 77 points, Bob et Chloé 0.'),
  );
}
