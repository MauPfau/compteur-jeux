// Résumé des règles, écrit pour l'app (le livret officiel est lié, pas recopié).
import { h, header } from '../../ui.js';

export const SKULLKING_RULES_URL = 'https://cdn.shopify.com/s/files/1/0565/3230/4053/files/sk_rulebook_optimized.pdf';

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));
const list = (...items) => h('ul', {}, items.map((x) => h('li', {}, x)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles du Skull King'),
    h('p', {}, 'Résumé pour s\'y retrouver autour de la table. En cas de doute, le livret officiel fait foi.'),
    h('a', { class: 'btn primary block', href: SKULLKING_RULES_URL, target: '_blank', rel: 'noopener' },
      'Lire le livret officiel (PDF, en anglais)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Le but'),
    h('p', {}, 'Annoncer exactement le nombre de plis que l\'on va faire. La partie dure 10 manches : 1 carte chacun à la première, 2 à la deuxième, et ainsi de suite jusqu\'à 10. Le plus haut total gagne.'),

    h('h2', {}, 'Une manche'),
    list(
      'Chacun regarde ses cartes, puis tout le monde annonce son pari en même temps.',
      'On suit la couleur demandée si on peut. Une carte spéciale peut toujours être jouée.',
      'Le gagnant du pli entame le suivant.',
    ),

    h('h2', {}, 'La force des cartes'),
    list(
      'Skull King : bat tout, sauf les Sirènes.',
      'Pirates : battent les Sirènes et toutes les cartes chiffrées.',
      'Sirènes : battent les cartes chiffrées et le Skull King.',
      'Cartes noires (drapeau pirate) : l\'atout, elles battent les trois autres couleurs.',
      'Jaune, violet, vert : la plus haute carte de la couleur demandée.',
      'Fuite : ne gagne pas le pli. Si tout le monde fuit, la première carte jouée gagne.',
      'Tigresse : Pirate ou Fuite, au choix de celui qui la joue.',
    ),
    h('p', {}, 'Si un Pirate, une Sirène et le Skull King sont dans le même pli, la Sirène gagne.'),

    h('h2', {}, 'Les points'),
    table(['Pari', 'Points'], [
      ['1 ou plus, réussi', '+20 par pli'],
      ['1 ou plus, raté', '−10 par pli d\'écart'],
      ['0, réussi', '+10 par carte distribuée'],
      ['0, raté', '−10 par carte distribuée'],
    ]),
    h('p', {}, 'Exemples : 3 pariés et 3 faits, +60. 2 pariés et 4 faits, −20. Pari 0 à la manche 7, +70 ou −70.'),

    h('h2', {}, 'Les bonus'),
    h('p', {}, 'Ils comptent seulement si le pari est réussi.'),
    table(['Dans tes plis', 'Points'], [
      ['14 jaune, violet ou vert', '+10 chacun'],
      ['14 noir', '+20'],
      ['Sirène prise par un Pirate', '+20 chacune'],
      ['Pirate pris par le Skull King', '+30 chacun'],
      ['Skull King pris par une Sirène', '+40'],
    ]),

    h('h2', {}, 'Les cartes avancées'),
    list(
      'Butin : se joue comme une Fuite et allie celui qui la joue au gagnant du pli. Si les deux réussissent leur pari, +20 chacun.',
      'Kraken : le pli est détruit, personne ne le gagne.',
      'Baleine blanche : les cartes spéciales et les couleurs ne comptent plus, le plus haut chiffre gagne.',
    ),
    h('p', {}, 'Gagner un pli avec un Pirate donne aussi son pouvoir :'),
    list(
      'Rascal : miser 0, 10 ou 20 points sur son pari, gagnés s\'il est réussi, perdus sinon.',
      'Harry : changer son pari de 1, en plus ou en moins (« Corriger les paris » dans l\'app).',
      'Rosie : choisir qui entame le pli suivant.',
      'Bendt : piocher 2 cartes, puis en défausser 2.',
      'Juanita : regarder les cartes non distribuées.',
    ),

    h('h2', {}, 'À 2 et à 8 joueurs'),
    h('p', {}, 'À 2, un troisième jeu est distribué au fantôme Barbe Grise, qui joue toujours en deuxième et peut gagner des plis. Les cartes Butin ne servent pas.'),
    h('p', {}, 'À 8, le paquet ne suffit pas pour plus de 8 cartes chacun : les manches 9 et 10 se jouent à 8 cartes.'),

    h('h2', {}, 'En cas d\'égalité'),
    h('p', {}, 'Si deux joueurs sont premiers ex æquo après la manche 10, l\'app propose une manche de plus pour les départager.'),
  );
}
