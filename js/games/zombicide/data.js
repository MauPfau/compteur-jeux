// Zombicide : ce qui vient des livrets (survivants, missions, paliers, compétences).
// Le seul fichier à corriger si la feuille de campagne du propriétaire dit autre chose.

export const CAMPAIGNS = { hendrix: 'Fort Hendrix', base: 'Jeu de base' };
export const BOXES = { base: 'Jeu de base', hendrix: 'Fort Hendrix', seven: 'The Seven' };

/** Survivants proposés, par boîte. */
export const SURVIVORS = {
  base: ['Amy', 'Bunny G', 'Doug', 'Elle', 'Josh', 'Lili', 'Lou', 'Ned', 'Odin', 'Ostara', 'Tiger Sam', 'Wanda'],
  hendrix: ['Javier', 'Michelle', 'Karl', 'Marian', 'Wayne', 'Riley'],
  seven: ['Homelander', 'Queen Maeve', 'A-Train', 'Black Noir', 'The Deep', 'Starlight', 'Soldier Boy'],
};

const numbered = (prefix, first, names) => names.map((name, i) => ({ id: `${prefix}${first + i}`, code: `M${first + i}`, name }));

/** Missions de chaque campagne, dans l'ordre. Leur `id` est enregistré dans les bilans : ne jamais le changer. */
export const MISSIONS = {
  hendrix: numbered('h', 1, [
    'Gathering the Braves', 'Digital Clues', 'Send My Love to Linda', 'Secret Lab', 'Pathogen Eden',
    'Area Romero', 'The Headquarters', 'In the Army Now', 'Pandora\'s Box', 'Purple Haze',
  ]),
  base: numbered('b', 0, [
    'Zombicide Life', 'City Blocks', 'Y-Zone', 'The 24hrs Race of Zombicity', 'Drive-By Shooting', 'Big W', 'The Escape',
    'Grindhouse', 'Zombie Police', 'Might Makes Right', 'Small Town', 'The Ditch', 'Car Crash', 'Burning Streets',
    'Breakfast at Jesse\'s', 'United We Stand', 'Pale Shelter', 'The Blight', 'The End of the Road', 'Best Friends Forever',
    'The Zombiefest', 'Heavy-Duty', 'Crank It Up to 11', 'Mercy Street', 'Ram Speed', 'Ned\'s Moloturbo',
  ]),
};

// À VÉRIFIER sur la feuille de campagne de Fort Hendrix : ces valeurs viennent de celle de
// Washington Z.C. (même système de campagne, version de travail du livret, page 12).
/** Expérience de campagne qui donne une récompense. La dernière valeur est aussi la dernière case de la feuille. */
export const MILESTONES = [2, 5, 8, 11, 14, 17, 20];
export const SKILLS = [
  'Combat reflexes', 'Destiny', 'Hold your nose', 'Home defender', 'Lifesaver', 'Low profile', 'Night fighter', 'Satchel',
  'Sidestep', 'Starts with 2 AP', 'Starts with a Repair Kit', 'Starts with an Ammo card', 'Steady hand', 'Webbing',
];
