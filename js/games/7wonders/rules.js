// Résumé des règles, écrit pour l'app (la page de l'éditeur est liée, pas recopiée).
import { h, header } from '../../ui.js';

const PUBLISHER = 'https://www.rprod.com/en/games/7-wonders';

const table = (head, rows) => h('table', {},
  h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))));
const list = (...items) => h('ul', {}, items.map((x) => h('li', {}, x)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles de 7 Wonders'),
    h('p', {}, 'Résumé pour jouer et surtout pour compter. En cas de doute, le livret et les cartes font foi.'),
    h('div', { class: 'sheet-links' }, h('a', { class: 'btn', href: PUBLISHER, target: '_blank', rel: 'noopener' }, 'Page de l\'éditeur (en anglais)')),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Le déroulement'),
    list(
      'La partie dure trois âges. À chaque tour, tout le monde choisit une carte en même temps, puis passe les autres à son voisin.',
      'Une carte sert à construire le bâtiment, à construire une étape de sa merveille, ou à gagner 3 pièces en la défaussant.',
      'À la fin de chaque âge, on compare ses boucliers avec ceux de ses deux voisins.',
    ),

    h('h2', {}, 'Le comptage'),
    table(['Ligne', 'Points'], [
      ['Merveille', 'ceux des étapes construites'],
      ['Trésor', '1 par lot complet de 3 pièces'],
      ['Militaire', 'victoire : 1, 3 puis 5 selon l\'âge ; défaite : −1'],
      ['Bleu', 'ceux inscrits sur les cartes'],
      ['Jaune et violet', 'ceux que donnent les cartes en fin de partie'],
      ['Science', 'symboles identiques et séries, voir plus bas'],
    ]),
    h('p', {}, 'Le plus grand total gagne. À égalité, c\'est celui qui a le plus de pièces ; s\'il y a encore égalité, la victoire est partagée.'),

    h('h2', {}, 'La science'),
    table(['Symboles identiques', 'Points'], [['1', '1'], ['2', '4'], ['3', '9'], ['4', '16'], ['5', '25'], ['6', '36']]),
    list(
      'Chaque série de 3 symboles différents ajoute 7 points.',
      'Un symbole « au choix » se décide à la fin : l\'app essaie tout et garde le meilleur résultat.',
    ),

    h('h2', {}, 'Leaders'),
    list(
      'Avant chaque âge, on peut recruter un leader de sa main en payant son coût.',
      'Aristote : chaque série de 3 symboles différents vaut 10 points au lieu de 7. Vérifie la valeur sur ta carte, elle peut dépendre de l\'édition.',
      'Les points de tous les autres leaders, Midas et Alexandre compris, vont sur la ligne Leaders.',
    ),

    h('h2', {}, 'Cities'),
    list(
      'Des cartes noires s\'ajoutent à chaque âge. Leurs points ont leur propre ligne.',
      'Celui qui doit perdre des pièces et ne le fait pas prend des dettes : elles retirent leur valeur à la fin et ne se remboursent pas.',
    ),

    h('h2', {}, 'Armada'),
    list(
      'À la fin de chaque âge, un conflit naval oppose tous les joueurs, pas seulement les voisins.',
      'Le plus fort gagne 3, 5 puis 7 points selon l\'âge, le deuxième 1, 3 puis 5. À l\'âge III, le troisième en gagne 3. Le plus faible perd 1, 2 puis 3 points.',
      'Le plateau Chantier naval et certaines îles rapportent aussi des points.',
      'Avec Armada, chaque carte violette rapporte 10 points au plus.',
    ),

    h('h2', {}, 'Ce que l\'app ne compte pas'),
    h('p', {}, 'Les parties en équipe, et les parties à 2 ou à 8 joueurs.'),
  );
}
