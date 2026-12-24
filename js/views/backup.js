// Sauvegarde : exporter toutes les données du jeu ouvert dans un fichier, et les réimporter (fusion, rien n'est effacé).
import { h, header, toast, fill } from '../ui.js';

export function backupFileName(date = new Date(), storageKey = 'compteur-tarot') {
  const p = (n) => String(n).padStart(2, '0');
  return `${storageKey}-sauvegarde-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

export function backupView({ type, store }) {
  const root = h('section', { class: 'page' });
  const result = h('div', { 'aria-live': 'polite' });

  function exportFile() {
    const blob = new Blob([store.exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: backupFileName(new Date(), type.storageKey) });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast('Fichier de sauvegarde créé (dossier Téléchargements).');
  }

  async function importFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const r = store.importData(text);
      fill(result, h('div', { class: 'card' },
        h('p', { class: 'item-title' }, 'Import terminé.'),
        h('ul', {},
          h('li', {}, `${r.playersAdded} joueur${r.playersAdded > 1 ? 's' : ''} ajouté${r.playersAdded > 1 ? 's' : ''}`),
          h('li', {}, `${r.gamesAdded} partie${r.gamesAdded > 1 ? 's' : ''} ajoutée${r.gamesAdded > 1 ? 's' : ''}`),
          r.gamesSkipped > 0 && h('li', {}, `${r.gamesSkipped} partie${r.gamesSkipped > 1 ? 's' : ''} déjà présente${r.gamesSkipped > 1 ? 's' : ''}, gardée${r.gamesSkipped > 1 ? 's' : ''} telle${r.gamesSkipped > 1 ? 's' : ''} quelle${r.gamesSkipped > 1 ? 's' : ''}`))));
      draw();
    } catch (err) {
      fill(result, h('div', { class: 'card' }, h('p', { class: 'neg' }, err.message), h('p', { class: 'hint' }, 'Rien n\'a été modifié.')));
    }
  }

  function draw() {
    const nPlayers = store.players().length;
    const nGames = store.games().length;
    fill(root,
      header('Sauvegarde'),
      h('p', {}, `Sur ce téléphone : ${nPlayers} joueur${nPlayers > 1 ? 's' : ''}, ${nGames} partie${nGames > 1 ? 's' : ''}.`),
      h('p', { class: 'hint' }, 'Les scores sont gardés uniquement dans ce navigateur. Effacer les données de Chrome ou changer de téléphone les fait disparaître : exporte un fichier de temps en temps et garde-le en lieu sûr (Drive, mail…).'),
      h('p', { class: 'hint' }, `Chaque jeu a sa propre sauvegarde : celle-ci ne contient que le jeu ${type.name}.`),

      h('h2', {}, 'Exporter'),
      h('button', { class: 'btn primary block big', type: 'button', onclick: exportFile }, 'Exporter mes données'),

      h('h2', {}, 'Importer'),
      h('p', { class: 'hint' }, 'Ajoute les joueurs et les parties d\'un fichier de sauvegarde. Rien n\'est effacé : les parties déjà présentes restent telles quelles, les joueurs de même nom sont regroupés.'),
      h('input', { id: 'import-file', class: 'sr-only file-input', type: 'file', accept: '.json,application/json', onchange: importFile }),
      h('label', { class: 'btn block big', for: 'import-file' }, 'Choisir un fichier de sauvegarde'),
      result,
    );
  }

  draw();
  return root;
}
