// Lecture des adresses de l'app : #/ (choix du jeu), #/<jeu>, #/<jeu>/partie/<id>…

// Adresses d'avant le multi-jeux (marque-page, page restée ouverte) : c'était du Tarot.
const LEGACY = ['nouvelle', 'joueurs', 'partie', 'stats', 'regles', 'sauvegarde'];

/**
 * @param {string} hash location.hash
 * @param {string[]} gameIds identifiants des jeux
 * @returns {{page: 'choice'} | {page: 'game', gameId: string, path: string} | {page: 'redirect', to: string} | {page: 'unknown'}}
 */
export function parseRoute(hash, gameIds) {
  const path = hash.replace(/^#?\/?/, '');
  if (!path) return { page: 'choice' };
  const [first, ...rest] = path.split('/');
  if (gameIds.includes(first)) return { page: 'game', gameId: first, path: `/${rest.join('/')}` };
  if (LEGACY.includes(first)) return { page: 'redirect', to: `#/tarot/${path}` };
  return { page: 'unknown' };
}
