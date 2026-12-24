// Place et orientation des zones, pour un téléphone posé au milieu de la table.

const seat = (col, row, turn, wide = false) => ({ col, row, turn, wide });
const LAYOUTS = {
  2: [seat(1, 1, 180, true), seat(1, 2, 0, true)],
  3: [seat(1, 1, 180), seat(2, 1, 180), seat(1, 2, 0, true)],
  4: [seat(1, 1, 180), seat(2, 1, 180), seat(2, 2, 0), seat(1, 2, 0)],
  5: [seat(1, 1, 90), seat(2, 1, 270), seat(2, 2, 270), seat(1, 3, 0, true), seat(1, 2, 90)],
  6: [seat(1, 1, 90), seat(2, 1, 270), seat(2, 2, 270), seat(2, 3, 270), seat(1, 3, 90), seat(1, 2, 90)],
};

/**
 * Zones de n joueurs, dans l'ordre du tour (sens des aiguilles d'une montre) depuis le coin en haut à gauche.
 * `turn` : rotation en degrés pour faire face au joueur ; `wide` : toute la largeur.
 * @returns {{col: 1 | 2, row: number, wide: boolean, turn: 0 | 90 | 180 | 270}[]}
 */
export const seats = (n) => LAYOUTS[n];
