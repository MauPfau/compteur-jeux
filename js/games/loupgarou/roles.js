// Loup-Garou : les personnages, l'ordre d'appel et les camps. Des données seulement ; les effets sont dans state.js, night.js et day.js.

/** @typedef {{name: string, side: 'loups'|'village'|'ambigu'|'solitaire', max: number, short: string}} Role `max` : cartes dans la boîte */

/** @type {Record<string, Role>} */
export const ROLES = {
  loup: { name: 'Simple Loup-Garou', side: 'loups', max: 4, short: 'Chaque nuit, choisit une victime avec les autres loups.' },
  grandloup: { name: 'Grand-Méchant-Loup', side: 'loups', max: 1, short: 'Joue avec les loups, puis se réveille seul pour une seconde victime. Il perd ce pouvoir dès qu\'un loup, l\'Enfant Sauvage ou le Chien-Loup est mort.' },
  infect: { name: 'Infect Père des Loups', side: 'loups', max: 1, short: 'Une fois par partie, transforme la victime des loups en loup au lieu de la tuer. Elle garde sa carte et son pouvoir.' },
  villageois: { name: 'Simple Villageois', side: 'village', max: 9, short: 'Aucun pouvoir, sauf son vote et son flair.' },
  villageois2: { name: 'Villageois-Villageois', side: 'village', max: 1, short: 'Sa carte montre un villageois des deux côtés : tout le monde sait qu\'il est innocent.' },
  voyante: { name: 'Voyante', side: 'village', max: 1, short: 'Chaque nuit, découvre la carte d\'un joueur.' },
  cupidon: { name: 'Cupidon', side: 'village', max: 1, short: 'La première nuit, unit deux amoureux. Si l\'un meurt, l\'autre meurt de chagrin.' },
  sorciere: { name: 'Sorcière', side: 'village', max: 1, short: 'Une potion qui sauve une victime des loups et une potion qui tue. Chacune sert une fois ; les deux peuvent servir la même nuit.' },
  chasseur: { name: 'Chasseur', side: 'village', max: 1, short: 'Quand il meurt, peut éliminer aussitôt un autre joueur.' },
  petitefille: { name: 'Petite Fille', side: 'village', max: 1, short: 'Peut épier les loups pendant leur tour. S\'ils la surprennent, elle meurt à la place de la victime.' },
  salvateur: { name: 'Salvateur', side: 'village', max: 1, short: 'Chaque nuit, protège un joueur des loups, lui-même compris. Jamais le même deux nuits de suite.' },
  ancien: { name: 'Ancien', side: 'village', max: 1, short: 'Survit à la première attaque des loups. S\'il meurt par le vote, la Sorcière ou le Chasseur, les villageois perdent leurs pouvoirs.' },
  bouc: { name: 'Bouc Émissaire', side: 'village', max: 1, short: 'Meurt si le vote finit sur une égalité. Il choisit alors qui votera le lendemain.' },
  idiot: { name: 'Idiot du Village', side: 'village', max: 1, short: 'Si le vote le désigne, il est gracié mais ne vote plus.' },
  soeur: { name: 'Sœur', side: 'village', max: 2, short: 'Les Deux Sœurs se reconnaissent la première nuit et peuvent se fier l\'une à l\'autre.' },
  frere: { name: 'Frère', side: 'village', max: 3, short: 'Les Trois Frères se reconnaissent la première nuit et peuvent se fier les uns aux autres.' },
  renard: { name: 'Renard', side: 'village', max: 1, short: 'Chaque nuit, désigne un joueur : le meneur lui dit s\'il y a un loup parmi lui et ses deux voisins. S\'il n\'y en a pas, le Renard perd son pouvoir.' },
  ours: { name: 'Montreur d\'Ours', side: 'village', max: 1, short: 'Le matin, le meneur grogne si un de ses voisins vivants est un loup, ou s\'il est lui-même infecté.' },
  juge: { name: 'Juge Bègue', side: 'village', max: 1, short: 'Convient d\'un signe avec le meneur. Une fois par partie, ce signe provoque un second vote.' },
  chevalier: { name: 'Chevalier à l\'Épée Rouillée', side: 'village', max: 1, short: 'S\'il est dévoré, le premier loup à sa gauche meurt la nuit suivante.' },
  voleur: { name: 'Voleur', side: 'ambigu', max: 1, short: 'La première nuit, peut échanger sa carte contre l\'une des deux cartes du centre. Il y est obligé si ce sont deux loups.' },
  servante: { name: 'Servante Dévouée', side: 'ambigu', max: 1, short: 'Une fois, peut prendre la carte d\'un joueur éliminé par le vote avant qu\'on la révèle, et jouer ce rôle. Impossible si elle est amoureuse.' },
  comedien: { name: 'Comédien', side: 'ambigu', max: 1, short: 'Le meneur choisit trois cartes à pouvoir. Chaque nuit, il peut utiliser l\'une d\'elles, qui est ensuite retirée.' },
  enfant: { name: 'Enfant Sauvage', side: 'ambigu', max: 1, short: 'La première nuit, choisit un modèle. Si ce joueur meurt, il devient loup.' },
  chienloup: { name: 'Chien-Loup', side: 'ambigu', max: 1, short: 'La première nuit, choisit pour toute la partie d\'être villageois ou loup.' },
  loupblanc: { name: 'Loup-Garou Blanc', side: 'solitaire', max: 1, short: 'Joue avec les loups, et peut en tuer un une nuit sur deux. Il gagne s\'il est le seul survivant.' },
  ange: { name: 'Ange', side: 'solitaire', max: 1, short: 'La partie commence par un vote. Il gagne s\'il meurt à ce vote ou la première nuit ; sinon il devient Simple Villageois.' },
  flute: { name: 'Joueur de Flûte', side: 'solitaire', max: 1, short: 'Chaque nuit, charme deux joueurs. Il gagne quand tous les autres vivants sont charmés.' },
  sectaire: { name: 'Abominable Sectaire', side: 'solitaire', max: 1, short: 'Le meneur partage le village en deux groupes. Il gagne si plus personne ne vit dans l\'autre groupe.' },
};

/** Cartes toujours du côté des loups. */
export const WOLF_CARDS = ['loup', 'grandloup', 'infect', 'loupblanc'];

export const TEAMS = {
  village: 'Le village', loups: 'Les loups', amoureux: 'Les amoureux', flute: 'Le Joueur de Flûte', blanc: 'Le Loup-Garou Blanc',
  ange: 'L\'Ange', sectaire: 'L\'Abominable Sectaire', personne: 'Personne',
};

/**
 * Étapes de la nuit, dans l'ordre d'appel, valable pour toutes les nuits.
 * `role` : le pouvoir qu'il faut avoir (null : voir `callees`) ; `max` : joueurs à toucher ; `label` : nom court, pour le journal.
 */
export const STEPS = [
  { id: 'voleur', role: 'voleur', label: 'Voleur', title: 'Le Voleur se réveille', ask: 'Montre-lui les deux cartes du centre. Veut-il en prendre une ?', max: 0 },
  { id: 'comedien', role: 'comedien', label: 'Comédien', title: 'Le Comédien se réveille', ask: 'Quel pouvoir utilise-t-il cette nuit ?', max: 0 },
  { id: 'cupidon', role: 'cupidon', label: 'Cupidon', title: 'Cupidon se réveille', ask: 'Quels sont les deux amoureux ?', max: 2 },
  { id: 'amoureux', role: null, label: 'Amoureux', title: 'Les amoureux se réveillent', ask: 'Touche-les à l\'épaule : ils se reconnaissent.', max: 0 },
  { id: 'voyante', role: 'voyante', label: 'Voyante', title: 'La Voyante se réveille', ask: 'De qui veut-elle voir la carte ?', max: 1 },
  { id: 'renard', role: 'renard', label: 'Renard', title: 'Le Renard se réveille', ask: 'Qui flaire-t-il, avec ses deux voisins ?', max: 1 },
  { id: 'juge', role: 'juge', label: 'Juge Bègue', title: 'Le Juge Bègue se réveille', ask: 'Quel signe fera-t-il pour demander un second vote ?', max: 0 },
  { id: 'soeurs', role: 'soeur', label: 'Deux Sœurs', title: 'Les Deux Sœurs se réveillent', ask: 'Elles se reconnaissent, ou se concertent en silence.', max: 0 },
  { id: 'freres', role: 'frere', label: 'Trois Frères', title: 'Les Trois Frères se réveillent', ask: 'Ils se reconnaissent, ou se concertent en silence.', max: 0 },
  { id: 'enfant', role: 'enfant', label: 'Enfant Sauvage', title: 'L\'Enfant Sauvage se réveille', ask: 'Quel joueur prend-il pour modèle ?', max: 1 },
  { id: 'chienloup', role: 'chienloup', label: 'Chien-Loup', title: 'Le Chien-Loup se réveille', ask: 'Quel camp choisit-il ?', max: 0 },
  { id: 'salvateur', role: 'salvateur', label: 'Salvateur', title: 'Le Salvateur se réveille', ask: 'Qui protège-t-il cette nuit ?', max: 1 },
  { id: 'loups', role: null, label: 'Loups', title: 'Les loups se réveillent', ask: 'Qui est leur victime ?', max: 1 },
  { id: 'loupblanc', role: 'loupblanc', label: 'Loup-Garou Blanc', title: 'Le Loup-Garou Blanc se réveille', ask: 'Quel loup veut-il tuer ?', max: 1 },
  { id: 'infect', role: 'infect', label: 'Infect Père des Loups', title: 'L\'Infect Père des Loups se réveille', ask: 'Veut-il infecter la victime au lieu de la tuer ?', max: 0 },
  { id: 'grandloup', role: 'grandloup', label: 'Grand-Méchant-Loup', title: 'Le Grand-Méchant-Loup se réveille', ask: 'Qui est sa victime ?', max: 1 },
  { id: 'sorciere', role: 'sorciere', label: 'Sorcière', title: 'La Sorcière se réveille', ask: 'Utilise-t-elle une potion ?', max: 0 },
  { id: 'flute', role: 'flute', label: 'Joueur de Flûte', title: 'Le Joueur de Flûte se réveille', ask: 'Qui charme-t-il cette nuit ?', max: 2 },
  { id: 'charmes', role: null, label: 'Charmés', title: 'Les charmés se réveillent', ask: 'Touche les nouveaux charmés à l\'épaule : tous se reconnaissent.', max: 0 },
];
export const STEP = Object.fromEntries(STEPS.map((step) => [step.id, step]));
