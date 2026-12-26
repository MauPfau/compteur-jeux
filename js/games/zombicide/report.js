// Logique du bilan de fin de mission, sans affichage : brouillon, survivant suivant, résumé.
// Partout ici, `game` est la campagne sans le bilan en question.
import { plural } from '../../ui.js';
import { MISSIONS } from './data.js';
import { campaignState, nextMemberId, nextMission, rewardsDue } from './state.js';

/** Bilan neuf : un rapport vide par survivant vivant, avec son matériel actuel à valider. */
export function newDraft(game) {
  const { campaign, keepGear } = game.options;
  return {
    kind: 'mission',
    mission: nextMission(game) ?? MISSIONS[campaign][0].id,
    won: true,
    penny: campaignState(game).penny,
    done: false,
    reports: campaignState(game).members.filter((m) => m.alive).map((m) => ({
      memberId: m.id, state: null, orange: false, red: false, extra: 0, rewards: [],
      gear: keepGear ? m.gear.map((name) => ({ name, kept: null })) : null, feats: [], replacement: null,
    })),
  };
}

/**
 * Bilan enregistré, prêt à être repris ou corrigé. K.-O., mort ou absent n'enregistre aucune carte : on remet celles
 * du survivant, à valider, pour qu'un état choisi par erreur ne les efface pas. Un brouillon suit aussi le réglage
 * « Garder le matériel » s'il a changé depuis ; un bilan validé garde ses réponses.
 */
export function reopenDraft(game, deal) {
  const { keepGear } = game.options;
  const members = new Map(campaignState(game).members.map((m) => [m.id, m]));
  const reports = structuredClone(deal.reports).map((r) => {
    if (r.state === 'up' && deal.done) return r;
    const current = (members.get(r.memberId)?.gear ?? []).map((name) => ({ name, kept: null }));
    const answered = r.state === 'up' || r.state === null ? r.gear : null;
    return { ...r, gear: keepGear ? answered ?? current : null };
  });
  return { ...structuredClone(deal), reports };
}

/** Ce qui manque pour passer au survivant suivant, ou null. */
export function reportProblem({ state, gear }) {
  if (state === null) return 'Indique son état.';
  const unsure = state === 'up' && gear?.find((x) => x.kept === null);
  return unsure ? `Gardée ou perdue : ${unsure.name} ?` : null;
}

/** Indice du premier survivant pas encore rempli, ou le nombre de survivants. */
export function firstOpen({ reports }) {
  const i = reports.findIndex((r) => reportProblem(r));
  return i < 0 ? reports.length : i;
}

/** Ajoute un texte tapé, sans espaces autour ; vide : la liste ne change pas. */
export function addText(items, text, make = (x) => x) {
  const clean = (text ?? '').trim();
  return clean ? [...items, make(clean)] : items;
}

/** Récompenses que ce survivant peut choisir, avec l'expérience de ce bilan. */
export const rewardSlots = (member, r) => (r.state === 'up' || r.state === 'ko'
  ? rewardsDue({ ...member, xp: member.xp + Number(r.orange) + Number(r.red) + r.extra }) : 0);

export const OTHER_SKILL = '*';
/** Récompenses choisies dans les `slots` listes affichées : celles d'une liste masquée ne comptent pas. */
export const chosenRewards = (choices, slots) => choices.slice(0, slots).flatMap(({ choice, text }) => {
  if (choice === 'bonus') return [{ kind: 'bonus' }];
  const name = choice === OTHER_SKILL ? text.trim() : choice;
  return name ? [{ kind: 'skill', name }] : [];
});

/** Le bilan prêt à enregistrer : récompenses en trop retirées, remplaçants numérotés à la suite des survivants connus. */
export function finalDeal(game, deal) {
  const members = [...campaignState(game).members];
  const byId = new Map(members.map((m) => [m.id, m]));
  return {
    ...deal,
    reports: deal.reports.map((r) => {
      const replacement = r.state === 'dead' && r.replacement ? { ...r.replacement, id: nextMemberId(members) } : null;
      if (replacement) members.push(replacement);
      const member = byId.get(r.memberId);
      return { ...r, replacement, rewards: member ? r.rewards.slice(0, rewardSlots(member, r)) : r.rewards };
    }),
  };
}

/** Cartes que le survivant avait et dont le bilan ne parle plus : perdues, donc annoncées. */
function dropped(member, r) {
  const listed = (r.gear ?? []).map((x) => x.name);
  return (member?.gear ?? []).filter((name) => {
    const i = listed.indexOf(name);
    if (i >= 0) listed.splice(i, 1);
    return i < 0;
  });
}

/** Ce que le bilan change pour chacun. @returns {{name: string, lines: string[]}[]} */
export function recap(game, deal) {
  const { members } = campaignState({ ...game, deals: [...game.deals, { ...deal, done: true }] });
  const previous = campaignState(game).members;
  return deal.reports.map((r) => {
    const before = previous.find((m) => m.id === r.memberId);
    const after = members.find((m) => m.id === r.memberId);
    const feats = r.feats.map((text) => `Haut fait : ${text}`);
    const lines = [];
    if (r.state === 'absent') lines.push('N\'a pas joué');
    else if (r.state === 'dead') lines.push('Mort', ...feats, ...(r.replacement ? [`Remplaçant : ${r.replacement.survivor}`] : []));
    else {
      const gain = Number(r.orange) + Number(r.red) + r.extra;
      if (gain) lines.push(`+${gain} expérience (${after.xp})`);
      lines.push(...r.rewards.map((x) => (x.kind === 'bonus' ? 'Action bonus' : `Compétence : ${x.name}`)));
      if (r.state === 'ko') lines.push('K.-O. : matériel perdu');
      else {
        lines.push(...(r.gear ?? []).map((x) => `${x.kept ? 'Garde' : 'Perd'} : ${x.name}`));
        lines.push(...dropped(before, r).map((name) => `Perd : ${name}`));
      }
      lines.push(...feats);
      const due = rewardsDue(after);
      if (due) lines.push(due === 1 ? 'Récompense à choisir' : `${plural(due, 'récompense')} à choisir`);
    }
    return { name: after?.survivor ?? '?', lines: lines.length ? lines : ['Aucun changement'] };
  });
}

/** Textes déjà tapés dans la campagne, proposés à la saisie : noms des cartes et hauts faits. */
export function knownTexts(game) {
  const gear = new Set();
  const feats = new Set(game.options.campaign === 'hendrix' ? ['Contaminated'] : []);
  for (const d of game.deals) {
    for (const r of d.kind === 'mission' ? d.reports : [d]) {
      for (const x of r.gear ?? []) gear.add(x.name ?? x);
      for (const x of r.feats ?? []) feats.add(x);
    }
  }
  return { gear: [...gear], feats: [...feats] };
}

/** Résumé d'un bilan déjà validé de cette campagne, avec les fiches de ce moment-là. */
export const pastRecap = (game, deal) => recap({ ...game, deals: game.deals.slice(0, game.deals.indexOf(deal)) }, deal);
