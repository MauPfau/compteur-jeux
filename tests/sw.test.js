import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/** Exécute sw.js avec un faux navigateur et renvoie de quoi déclencher ses événements. */
function loadWorker(cacheNames = []) {
  const handlers = {};
  const added = [];
  const deleted = [];
  class Request {
    constructor(url, init = {}) { this.url = url; this.cache = init.cache ?? 'default'; }
  }
  vm.runInNewContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), {
    Request, URL, setTimeout, Promise,
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } },
    caches: {
      open: async () => ({ addAll: async (list) => { added.push(...list); } }),
      keys: async () => cacheNames,
      delete: async (name) => { deleted.push(name); },
    },
  });
  const fire = async (type) => {
    let done;
    handlers[type]({ waitUntil: (p) => { done = p; } });
    await done;
  };
  return { fire, added, deleted };
}

test('installation : chaque fichier vient du réseau, pas du cache HTTP du navigateur', async () => {
  const { fire, added } = loadWorker();
  await fire('install');
  assert.ok(added.length > 20);
  for (const item of added) assert.equal(item.cache, 'reload', String(item.url ?? item));
});

test('activation : seuls les anciens caches de cette app sont supprimés', async () => {
  const { fire, deleted } = loadWorker(['compteur-tarot-v1', 'compteur-v3', 'compteur-v4', 'compteur-v5', 'compteur-v6', 'compteur-v7', 'compteur-v8', 'compteur-v9', 'compteur-v10', 'compteur-v11', 'compteur-v12', 'compteur-v13', 'compteur-v14', 'compteur-v15', 'compteur-v16', 'compteur-v17', 'compteur-v18', 'compteur-v19', 'compteur-v20', 'compteur-v21', 'compteur-v22', 'compteur-v23', 'compteur-v24', 'compteur-v25', 'compteur-v26', 'compteur-v27', 'compteur-v28', 'compteur-v29', 'autre-site-v1']);
  await fire('activate');
  assert.deepEqual(deleted, ['compteur-tarot-v1', 'compteur-v3', 'compteur-v4', 'compteur-v5', 'compteur-v6', 'compteur-v7', 'compteur-v8', 'compteur-v9', 'compteur-v10', 'compteur-v11', 'compteur-v12', 'compteur-v13', 'compteur-v14', 'compteur-v15', 'compteur-v16', 'compteur-v17', 'compteur-v18', 'compteur-v19', 'compteur-v20', 'compteur-v21', 'compteur-v22', 'compteur-v23', 'compteur-v24', 'compteur-v25', 'compteur-v26', 'compteur-v27', 'compteur-v28']);
});
