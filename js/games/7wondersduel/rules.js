// Résumé des règles, écrit pour l'app (la page de l'éditeur est liée, pas recopiée).
import { h, header } from '../../ui.js';

const PUBLISHER = 'https://www.rprod.com/en/games/7-wonders-duel';

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));
const list = (...items) => h('ul', {}, items.map((x) => h('li', {}, x)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles de 7 Wonders Duel'),
    h('p', {}, 'Résumé pour jouer et surtout pour compter. En cas de doute, le livret et les cartes font foi.'),
    h('div', { class: 'sheet-links' }, h('a', { class: 'btn', href: PUBLISHER, target: '_blank', rel: 'noopener' }, 'Page de l\'éditeur (en anglais)')),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Gagner tout de suite'),
    list(
      'Suprématie militaire : le pion Conflit arrive dans la capitale adverse.',
      'Suprématie scientifique : réunir 6 symboles scientifiques différents.',
      'Suprématie politique, avec Agora : contrôler les 6 chambres du Sénat.',
    ),
    h('p', {}, 'La partie s\'arrête aussitôt et on ne compte pas les points.'),

    h('h2', {}, 'Le comptage'),
    h('p', {}, 'Sans suprématie à la fin de l\'âge III, le plus grand total gagne.'),
    table(['Ligne', 'Points'], [
      ['Bleu, vert, jaune, guildes', 'ceux des cartes'],
      ['Merveilles', 'celles qui sont construites'],
      ['Progrès', 'ceux des jetons'],
      ['Pièces', '1 par lot complet de 3'],
      ['Militaire', '2, 5 ou 10 selon la place du pion, pour celui qui avance'],
    ]),
    h('p', {}, 'À égalité, c\'est celui qui a le plus de points bleus ; s\'il y a encore égalité, la victoire est partagée.'),

    h('h2', {}, 'Panthéon'),
    list(
      'Les Grands Temples remplacent les guildes : 1, 2 ou 3 temples rapportent 5, 12 ou 21 points.',
      'Les divinités qui rapportent des points ont leur propre ligne.',
    ),

    h('h2', {}, 'Agora'),
    list('Chaque chambre du Sénat contrôlée à la fin rapporte de 1 à 3 points, selon la chambre. À égalité d\'influence, personne ne la contrôle.'),
  );
}
