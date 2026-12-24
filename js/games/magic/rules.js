// Aide-mémoire de Magic, écrit pour l'app (les règles officielles sont liées, pas recopiées).
import { h, header } from '../../ui.js';

export const MAGIC_RULES_URL = 'https://magic.wizards.com/fr/rules';

const TURN = [
  ['Début', 'Dégage tes cartes engagées, règle les effets d\'entretien, puis pioche une carte.'],
  ['Phase principale', 'Pose un terrain (un seul par tour) et lance tes sorts.'],
  ['Combat', 'Choisis tes attaquants, l\'adversaire choisit ses bloqueurs, puis les blessures sont infligées.'],
  ['Seconde phase principale', 'Tu peux encore lancer des sorts, et poser un terrain si ce n\'est pas déjà fait.'],
  ['Fin', 'Règle les effets de fin de tour et défausse-toi jusqu\'à 7 cartes. Les blessures des créatures disparaissent.'],
];

const KEYWORDS = [
  ['Célérité', 'peut attaquer et s\'engager dès son arrivée.'],
  ['Contact mortel', 'la moindre blessure qu\'elle inflige à une créature suffit à la détruire.'],
  ['Défense talismanique', 'tes adversaires ne peuvent pas la cibler.'],
  ['Double initiative', 'inflige ses blessures de combat deux fois : avec l\'initiative, puis normalement.'],
  ['Flash', 'se lance à tout moment où tu pourrais lancer un éphémère.'],
  ['Indestructible', 'ni les blessures ni les effets qui disent « détruisez » ne la détruisent.'],
  ['Initiative', 'inflige ses blessures de combat avant les créatures qui ne l\'ont pas.'],
  ['Lien de vie', 'tu gagnes autant de points de vie que les blessures qu\'elle inflige.'],
  ['Menace', 'il faut au moins deux créatures pour la bloquer.'],
  ['Piétinement', 'les blessures en trop sur les bloqueurs passent au joueur attaqué.'],
  ['Portée', 'peut bloquer les créatures avec le vol.'],
  ['Vigilance', 'attaque sans s\'engager.'],
  ['Vol', 'ne peut être bloquée que par une créature avec le vol ou la portée.'],
];

const pairs = (list) => h('ul', {}, list.map(([term, text]) => h('li', {}, h('strong', {}, term), ` : ${text}`)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Aide-mémoire de Magic'),
    h('p', {}, 'De quoi s\'y retrouver autour de la table. Le texte d\'une carte passe avant ces règles.'),
    h('a', { class: 'btn primary block', href: MAGIC_RULES_URL, target: '_blank', rel: 'noopener' },
      'Lire les règles officielles (Wizards of the Coast)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; cet aide-mémoire, lui, marche hors ligne.'),

    h('h2', {}, 'Un tour'),
    h('ol', {}, TURN.map(([term, text]) => h('li', {}, h('strong', {}, term), ` : ${text}`))),

    h('h2', {}, 'On perd la partie quand…'),
    h('ul', {},
      h('li', {}, 'on n\'a plus de points de vie ;'),
      h('li', {}, 'on a 10 marqueurs poison ;'),
      h('li', {}, 'on doit piocher dans une bibliothèque vide ;'),
      h('li', {}, 'en Commander, on a reçu 21 blessures de combat d\'un même commandant.')),
    h('p', {}, 'L\'app signale les points de vie, le poison et les blessures de commandant. Elle n\'élimine jamais personne toute seule : certaines cartes changent ces règles.'),

    h('h2', {}, 'Commander'),
    h('ul', {},
      h('li', {}, 'Un deck de 100 cartes, commandant compris, et 40 points de vie au départ.'),
      h('li', {}, 'Le commandant commence dans la zone de commandement. Chaque fois que tu l\'as déjà lancé de là, il coûte 2 manas de plus : c\'est la taxe.'),
      h('li', {}, 'Seules les blessures de combat d\'un commandant comptent pour les 21. Elles retirent aussi des points de vie : l\'app fait les deux d\'un coup.'),
      h('li', {}, 'Avec deux commandants, les blessures et la taxe se comptent séparément pour chacun.')),

    h('h2', {}, 'Mots-clés courants'),
    pairs(KEYWORDS),
  );
}
