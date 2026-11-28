import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

test('activation deletes obsolete shell caches and preserves sibling caches', async () => {
  const handlers = {};
  const keys = new Set();
  const context = vm.createContext({
    self: { addEventListener: (name, fn) => { handlers[name] = fn; }, clients: { claim() {} } },
    caches: { keys: async () => [...keys], delete: async key => keys.delete(key) },
  });
  vm.runInContext(fs.readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8'), context);
  const current = vm.runInContext('CACHE_NAME', context);
  const retained = [current, 'lift-tracker-v16', 'another-app'];
  for (const key of [...retained, 'zeroscroll-shell-v1']) keys.add(key);

  let activation;
  handlers.activate({ waitUntil(promise) { activation = promise; } });
  await activation;
  assert.deepEqual([...keys], retained);
});
