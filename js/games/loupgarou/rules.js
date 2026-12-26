// Aide-mémoire du Loup-Garou pour le meneur, écrit pour l'app (le livret officiel est lié, pas recopié).
import { h, header } from '../../ui.js';
import { picto } from './pictos.js';
import { ROLES, STEPS } from './roles.js';

export const WEREWOLF_RULES_URL = 'https://cdn.svc.asmodee.net/production-asmodeeca/uploads/2023/07/WerewolvesThePact_FR_Rules.pdf';

const SECTIONS = [['loups', 'Les loups'], ['village', 'Le village'], ['ambigu', 'Les ambigus'], ['solitaire', 'Les solitaires']];
const FIRST_ONLY = ['voleur', 'cupidon', 'amoureux', 'juge', 'enfant', 'chienloup'];
const NOTES = { soeurs: 'une nuit sur deux', freres: 'une nuit sur deux', loupblanc: 'une nuit sur deux, à partir de la deuxième', infect: 'tant que son pouvoir n\'a pas servi', grandloup: 'tant qu\'aucun loup n\'est mort' };

const list = (items) => h('ul', {}, items.map((item) => h('li', {}, item)));

export function rulesView() {
  return h('section', { class: 'page prose' },
    header('Aide-mémoire du meneur'),
    h('p', {}, 'Le jeu de base et l\'extension Personnages. L\'app propose, le meneur décide : un choix grisé se prend quand même avec un appui long.'),
    h('a', { class: 'btn primary block', href: WEREWOLF_RULES_URL, target: '_blank', rel: 'noopener' }, 'Lire le livret officiel (PDF)'),
    h('p', { class: 'hint' }, 'Le lien demande une connexion internet ; cet aide-mémoire, lui, marche hors ligne.'),

    h('h2', {}, 'Déroulement'),
    h('ol', {},
      h('li', {}, 'Distribue les cartes, puis fais le tour de la table pour noter celle de chacun.'),
      h('li', {}, h('strong', {}, 'La nuit'), ' : tout le monde ferme les yeux, et tu appelles les personnages un par un.'),
      h('li', {}, h('strong', {}, 'Le matin'), ' : tu annonces les morts, qui montrent leur carte.'),
      h('li', {}, h('strong', {}, 'Le jour'), ' : le village débat, puis vote pour éliminer un joueur.')),

    h('h2', {}, 'Ordre d\'appel'),
    h('ol', {}, STEPS.map(({ id, label }) => h('li', {}, label,
      FIRST_ONLY.includes(id) && ' (première nuit)', NOTES[id] && ` (${NOTES[id]})`))),

    h('h2', {}, 'Capitaine'),
    h('p', {}, 'Élu par le village, quand tu veux. Sa voix compte double et il tranche les égalités. En mourant, il désigne son successeur.'),

    h('h2', {}, 'Qui gagne ?'),
    list([
      'Le village, quand il n\'y a plus de loup.',
      'Les loups, quand ils sont les seuls survivants.',
      'Deux amoureux de camps opposés, quand il ne reste qu\'eux.',
      'Un solitaire, quand son but est atteint.',
      'Personne, s\'il n\'y a aucun survivant.',
      'Un joueur mort gagne avec son camp.',
    ]),

    SECTIONS.map(([side, title]) => [
      h('h2', {}, title),
      h('ul', {}, Object.entries(ROLES).filter(([, r]) => r.side === side).map(([role, r]) => h('li', {}, picto(role), h('strong', {}, r.name), ` : ${r.short}`))),
    ]),

    h('h2', {}, 'Points que le livret laisse flous'),
    h('p', {}, 'Voici ce que l\'app propose. Tu peux toujours faire autrement.'),
    list([
      'Ange : il gagne s\'il meurt au premier vote ou la première nuit.',
      'Égalité : le Capitaine tranche ; sans Capitaine, le Bouc Émissaire meurt.',
      'Ancien visé par l\'Infect Père des Loups à la première attaque : pas d\'infection, mais sa première vie est perdue.',
      'Deux victimes la même nuit : la Sorcière n\'en sauve qu\'une, le Salvateur protège des deux attaques.',
      'Loup-Garou Blanc : ni le Salvateur ni la Sorcière n\'empêchent son meurtre.',
      'Infection : la protection du Salvateur ne l\'arrête pas.',
      'Pouvoirs perdus après la mort de l\'Ancien : seulement ceux du village, pas ceux des loups ni des solitaires.',
    ]));
}
