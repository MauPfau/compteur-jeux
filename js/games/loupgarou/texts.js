// Loup-Garou : textes d'une partie. liveText et homeText s'affichent hors de la partie : jamais un rôle ni un nom avant la fin.
import { nameList } from '../../results.js';
import { ofName, plural } from '../../ui.js';
import { CAUSES } from './actions.js';
import { ROLES, STEP, TEAMS } from './roles.js';
import { foxAnswer, gameState, living, player, wolfVictim } from './state.js';

/** « Nuit 2 · 9 vivants » */
export function phaseText(state) {
  if (state.phase === 'roles' || state.phase === 'setup') return 'Tour de table';
  const when = state.phase === 'night' ? `Nuit ${state.night}` : state.night ? `Jour ${state.night}` : 'Avant la nuit 1';
  return `${when} · ${plural(living(state).length, 'vivant')}`;
}
export const liveText = (game) => phaseText(gameState(game));

export function homeText(game) {
  const title = `Partie à ${game.playerIds.length}`;
  const state = gameState(game);
  if (!game.finishedAt) return { title, detail: phaseText(state), status: 'Non terminée' };
  return { title, detail: plural(state.night, 'nuit'), status: TEAMS[state.end?.team] ?? 'Terminée' };
}

/** Morts d'une action : « Paul (victime des loups), Léa (chagrin) ». */
export const deathsText = (deaths, name) => deaths.map((d) => `${name(d.playerId)} (${d.text ?? CAUSES[d.cause]})`).join(', ');

function describeStep(deal, state, name) {
  const { label } = STEP[deal.step];
  const { targets = [], choice, heal, poison, caught, text } = deal;
  if (deal.skipped) return `${label} : étape passée`;
  const names = targets.length ? nameList(targets.map(name)) : null;
  const say = (what) => `${label} : ${what}`;
  switch (deal.step) {
    case 'voleur': return say(choice ? `prend la carte ${ROLES[choice].name}` : 'garde sa carte');
    case 'comedien': return say(choice ? `joue ${ROLES[choice].name}` : 'aucune carte');
    case 'voyante': return say(names ? `${names} (${ROLES[player(state, targets[0])?.role]?.name ?? '?'})` : 'personne');
    case 'renard': return say(names ? `${names}, ${foxAnswer(state, targets[0]) ? 'un loup est là' : 'aucun loup'}` : 'personne');
    case 'juge': return say(text ? `signe « ${text} »` : 'signe convenu');
    case 'chienloup': return say(choice === 'loups' ? 'avec les loups' : 'avec le village');
    case 'infect': {
      const victim = wolfVictim(state);
      return say(choice === 'oui' ? `infecte ${victim ? name(victim) : 'la victime'}` : 'n\'infecte pas');
    }
    case 'loups': return say(`${names ?? 'personne'}${caught ? ', la Petite Fille est surprise' : ''}`);
    case 'sorciere': return say([heal && `sauve ${name(heal)}`, poison && `empoisonne ${name(poison)}`].filter(Boolean).join(', ') || 'aucune potion');
    case 'amoureux': case 'soeurs': case 'freres': case 'charmes': return say('réveil fait');
    default: return say(names ?? 'personne');
  }
}

function describeFix(deal, name) {
  const { role, wolf, alive, charmed, voteless, lovers, heal, poison } = deal;
  const changes = [
    role && ROLES[role].name,
    wolf !== undefined && (wolf ? 'joue avec les loups' : 'ne joue pas avec les loups'),
    alive && 'de retour en jeu',
    charmed !== undefined && (charmed ? 'sous le charme' : 'plus sous le charme'),
    voteless !== undefined && (voteless ? 'ne vote plus' : 'vote à nouveau'),
    lovers && (lovers.length ? `amoureux : ${nameList(lovers.map(name))}` : 'plus d\'amoureux'),
    heal !== undefined && (heal ? 'potion de guérison rendue' : 'potion de guérison utilisée'),
    poison !== undefined && (poison ? 'potion de mort rendue' : 'potion de mort utilisée'),
  ].filter(Boolean).join(', ');
  return `Correction${deal.playerId ? ` de ${name(deal.playerId)}` : ''} : ${changes || 'rien'}`;
}

/** Une action, en une ligne. `before` : état juste avant elle. */
export function describe(deal, before, name) {
  const deaths = deal.deaths ?? [];
  switch (deal.kind) {
    case 'role': return `${name(deal.playerId)} : ${ROLES[deal.role]?.name ?? '?'}`;
    case 'setup': return [
      'Préparation', deal.actor && `Comédien : ${deal.actor.map((r) => ROLES[r].name).join(', ')}`,
      deal.group && `premier groupe : ${nameList(deal.group.map(name))}`,
    ].filter(Boolean).join(' · ');
    case 'night': return `Début de la nuit ${before.night + 1}`;
    case 'step': return describeStep(deal, before, name);
    case 'dawn': return deaths.length ? `Au matin : ${deathsText(deaths, name)}` : 'Au matin : aucun mort';
    case 'vote': {
      const label = deal.second ? 'Second vote' : 'Vote';
      const others = deaths.filter((d) => d.playerId !== deal.playerId);
      const more = others.length ? `, puis ${deathsText(others, name)}` : '';
      if (deal.result === 'none') return `${label} : personne`;
      if (deal.result === 'tie') return `${label} : égalité${deaths.length ? `, ${deathsText(deaths, name)}` : ''}`;
      const who = deal.playerId ? name(deal.playerId) : '?';
      if (deal.result === 'spared') return `${label} : ${who}, grâce accordée`;
      return `${label} : ${who}${deal.servant ? ', sa carte va à la Servante' : ''}${more}`;
    }
    case 'death':
      if (deal.by) return deaths.length ? `Tir ${ofName(name(deal.by))} : ${deathsText(deaths, name)}` : `${name(deal.by)} ne tire pas`;
      return `Mort : ${deathsText(deaths, name)}`;
    case 'captain': return deal.playerId ? `Capitaine : ${name(deal.playerId)}` : 'Plus de Capitaine';
    case 'voters': return `Votants du lendemain : ${deal.playerIds?.length ? nameList(deal.playerIds.map(name)) : 'personne'}`;
    case 'fix': return describeFix(deal, name);
    case 'note': return deal.text ? `Note sur ${name(deal.playerId)} : ${deal.text}` : `Note sur ${name(deal.playerId)} effacée`;
    default: return `Fin de partie : ${TEAMS[deal.team] ?? '?'}`;
  }
}

const stateBefore = (game, i) => gameState({ ...game, deals: game.deals.slice(0, i) });
export const describeAction = (deal, game, name) => describe(deal, stateBefore(game, game.deals.indexOf(deal)), name);

/** Récit de la partie, un bloc par nuit et par jour. */
export function journal(game, name) {
  const blocks = [];
  const open = (title) => blocks.push({ title, lines: [] });
  game.deals.forEach((deal, i) => {
    const before = stateBefore(game, i);
    if (deal.kind === 'role') {
      if (!blocks.length) open('Tour de table');
    } else if (deal.kind === 'night') {
      open(`Nuit ${before.night + 1}`);
      return;
    } else if (!blocks.length || (before.night === 0 && blocks.length === 1 && blocks[0].title === 'Tour de table' && deal.kind !== 'setup')) {
      open('Avant la nuit 1');
    }
    blocks.at(-1).lines.push(describe(deal, before, name));
    if (deal.kind === 'dawn') open(`Jour ${before.night}`);
  });
  return blocks.filter((b) => b.lines.length);
}
