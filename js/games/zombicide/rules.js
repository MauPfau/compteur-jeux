// Règles de progression de Zombicide, résumées pour l'app (les livrets sont liés, pas recopiés).
import { h, header } from '../../ui.js';
import { CAMPAIGNS, MILESTONES, MISSIONS, SKILLS } from './data.js';

export const ZOMBICIDE_URL = 'https://www.zombicide.com/fort-hendrix/';

const items = (list) => h('ul', {}, list.map((text) => h('li', {}, text)));
const missions = (campaign) => h('details', { class: 'fold card' }, h('summary', {}, `Missions : ${CAMPAIGNS[campaign]}`),
  items(MISSIONS[campaign].map((m) => `${m.code} ${m.name}`)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Règles'),
    h('p', {}, 'Ce que les survivants gardent d\'une mission à l\'autre. Les règles du jeu lui-même sont dans tes livrets, qui passent avant ce résumé.'),
    h('a', { class: 'btn primary block', href: ZOMBICIDE_URL, target: '_blank', rel: 'noopener' }, 'Page officielle de Fort Hendrix'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; ce résumé, lui, marche hors ligne.'),

    h('h2', {}, 'Règles maison et valeurs à vérifier'),
    items([
      `Les paliers (${MILESTONES.join(', ')}) et la liste des compétences viennent de Washington Z.C., une extension au même système : compare-les avec ta feuille de campagne.`,
      'The Seven n\'ont pas de règle de campagne connue : ils ont la même fiche que les autres.',
      'Le jeu de base ne garde rien d\'une mission à l\'autre : y appliquer cette progression est une règle maison.',
      'Mission ratée : l\'expérience gagnée compte, et la mission reste à refaire.',
    ]),

    h('h2', {}, 'Expérience de campagne'),
    items([
      'Le niveau de danger repart de Bleu à chaque mission : il n\'est pas gardé.',
      'Atteindre Orange pour la première fois de la mission rapporte 1 point, atteindre Rouge 1 de plus. Certaines missions en donnent davantage.',
      'À chaque palier, choisis une action bonus ou une compétence de campagne.',
      'Une action bonus est une action gratuite, une fois par mission. Elles se cumulent.',
      'Une compétence s\'ajoute à celles du niveau Bleu. Chacune ne se prend qu\'une fois.',
    ]),
    h('details', { class: 'fold card' }, h('summary', {}, 'Compétences de campagne'), items(SKILLS)),

    h('h2', {}, 'Matériel'),
    items([
      'À la fin de la mission, lance pour chaque carte autant de dés All-Out que sa valeur Keep. Un seul Break et elle est perdue.',
      'Une carte sans valeur Keep est défaussée. Le jet ne se relance pas.',
    ]),

    h('h2', {}, 'K.-O. et mort'),
    items([
      'Un survivant K.-O. perd tout son matériel. Un autre survivant a jusqu\'à la fin du tour suivant pour le récupérer.',
      'Récupéré, il rejoue dès la mission suivante. Sinon il est mort pour toute la campagne.',
      'Son remplaçant repart de zéro, mais reprend ses hauts faits.',
      'Si tout le monde est K.-O. ou mort, ou si Penny meurt, la campagne est perdue.',
    ]),

    h('h2', {}, 'Contaminated (Fort Hendrix)'),
    h('p', {}, 'Ce haut fait se cumule. Dans M9, il prive de compétences :'),
    items(['1 : pas de compétence Rouge.', '2 : ni Orange, ni Rouge.', '3 : aucune à partir de Jaune.', '4 ou plus : aucune à partir de Bleu.']),
    h('p', {}, 'À la fin de M10, un survivant qui en a au moins un meurt, quelle que soit l\'issue.'),

    h('h2', {}, 'Missions'),
    missions('hendrix'),
    missions('base'),
  );
}
