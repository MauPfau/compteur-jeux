// Loup-Garou : un picto par personnage et par étape sans personnage. Ce sont les emojis du téléphone : rien à télécharger,
// aucune illustration de l'éditeur. À côté du nom ; seul, uniquement pour une étape terminée du chemin de la nuit.
import { h } from '../../ui.js';
import { ROLES } from './roles.js';

export const PICTOS = {
  loup: '🐺', grandloup: '👹', infect: '🦠',
  villageois: '🧑‍🌾', villageois2: '👥', voyante: '🔮', cupidon: '💘', sorciere: '🧪', chasseur: '🏹', petitefille: '👧', salvateur: '🛡️',
  ancien: '👴', bouc: '🐐', idiot: '🤪', soeur: '👭', frere: '👬', renard: '🦊', ours: '🐻', juge: '⚖️', chevalier: '🗡️',
  voleur: '🃏', servante: '🧹', comedien: '🎭', enfant: '🧒', chienloup: '🐶',
  loupblanc: '👻', ange: '😇', flute: '🎶', sectaire: '🕯️',
  // Étapes de la nuit qui n'appellent pas un personnage précis
  loups: '🐺', amoureux: '❤️', charmes: '✨', matin: '☀️',
};

export const picto = (key) => (PICTOS[key] ? h('span', { class: 'lg-picto', 'aria-hidden': 'true' }, PICTOS[key]) : null);
/** Le nom d'un personnage, précédé de son picto. */
export const roleLabel = (role) => [picto(role), ROLES[role].name];
