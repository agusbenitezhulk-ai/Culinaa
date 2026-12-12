import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DocSpec,
  hasMeaningfulData,
  KVStore,
  mergeGuestData,
  moveGuestData,
  recoverGuestMerge,
  RemoteDoc,
  RemoteStore,
  SyncEngine,
} from '../src/lib/sync/engine';
import { threeWayMerge } from '../src/lib/sync/merge';

const progress: DocSpec = {
  name: 'progress',
  storageKey: 'progress',
  createDefault: () => ({ xp: 0, done: [] }),
  validate: (d) => typeof (d as { xp?: unknown })?.xp === 'number',
  guardEmpty: true,
  meaningful: true,
};

function device(): KVStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function cloud() {
  const rows = new Map<string, RemoteDoc>();
  const state = { online: true, loseResponse: false };
  const store: RemoteStore = {
    async fetchAll(userId) {
      if (!state.online) throw new Error('offline');
      return [...rows].filter(([k]) => k.startsWith(`${userId}/`)).map(([, v]) => structuredClone(v));
    },
    async write(userId, key, data, expected) {
      if (!state.online) throw new Error('offline');
      const id = `${userId}/${key}`;
      if ((rows.get(id)?.revision ?? 0) !== expected) return false;
      rows.set(id, { key, data: structuredClone(data), schema_version: 1, revision: expected + 1 });
      if (state.loseResponse) throw new Error('timeout');
      return true;
    },
  };
  return { rows, state, store };
}

const set = (s: KVStore, user: string, value: unknown) =>
  s.setItem(`u:${user}:progress`, JSON.stringify(value));
const get = (s: KVStore, user: string) => JSON.parse(s.getItem(`u:${user}:progress`) ?? 'null');

async function open(c: ReturnType<typeof cloud>, store = device(), user = 'a') {
  const engine = new SyncEngine(user, c.store, [progress], store);
  await engine.hydrate();
  return { engine, store };
}

describe('sincronización', () => {
  it('un estado vacío no se sube ni reemplaza datos de la nube', async () => {
    const c = cloud();
    const fresh = await open(c);
    set(fresh.store, 'a', { xp: 0, done: [] });
    await fresh.engine.push();
    assert.equal(c.rows.size, 0);

    set(fresh.store, 'a', { xp: 50, done: ['x'] });
    await fresh.engine.push();
    set(fresh.store, 'a', { xp: 0, done: [] });
    await fresh.engine.push();
    assert.deepEqual(c.rows.get('a/progress')?.data, { xp: 50, done: ['x'] });

    fresh.engine.allowEmptyOnce();
    await fresh.engine.push();
    assert.deepEqual(c.rows.get('a/progress')?.data, { xp: 0, done: [] });
  });

  it('no sube nada si la cuenta nunca se descargó', async () => {
    const c = cloud();
    const store = device();
    set(store, 'a', { xp: 1, done: [] });
    await new SyncEngine('a', c.store, [progress], store).push();
    assert.equal(c.rows.size, 0);
  });

  it('conserva los cambios hechos sin conexión, también al reabrir', async () => {
    const c = cloud();
    const first = await open(c);
    set(first.store, 'a', { xp: 100, done: ['a'] });
    await first.engine.push();

    c.state.online = false;
    set(first.store, 'a', { xp: 500, done: ['a', 'b'] });
    await assert.rejects(first.engine.push());

    c.state.online = true;
    const reopened = await open(c, first.store);
    assert.equal(get(reopened.store, 'a').xp, 500);
    await reopened.engine.push();
    assert.deepEqual(c.rows.get('a/progress')?.data, { xp: 500, done: ['a', 'b'] });
  });

  it('un dispositivo atrasado no pisa a otro: se combinan', async () => {
    const c = cloud();
    const phone = await open(c);
    set(phone.store, 'a', { xp: 10, done: ['base'] });
    await phone.engine.push();
    const laptop = await open(c);

    set(phone.store, 'a', { xp: 20, done: ['base', 'phone'] });
    await phone.engine.push();
    set(laptop.store, 'a', { xp: 15, done: ['base', 'laptop'] });
    await laptop.engine.push();
    assert.equal(laptop.engine.hasRemoteConflicts(), true);
    assert.equal(c.rows.get('a/progress')?.revision, 2);

    await laptop.engine.hydrate();
    await laptop.engine.push();
    const merged = c.rows.get('a/progress')?.data as { xp: number; done: string[] };
    assert.equal(merged.xp, 20);
    assert.deepEqual([...merged.done].sort(), ['base', 'laptop', 'phone']);
  });

  it('una respuesta perdida no se toma como conflicto', async () => {
    const c = cloud();
    const d = await open(c);
    set(d.store, 'a', { xp: 5, done: [] });
    c.state.loseResponse = true;
    await assert.rejects(d.engine.push());
    c.state.loseResponse = false;
    set(d.store, 'a', { xp: 9, done: [] });
    await d.engine.push();
    await d.engine.push();
    assert.equal(d.engine.hasRemoteConflicts(), false);
    assert.deepEqual(c.rows.get('a/progress')?.data, { xp: 9, done: [] });
  });

  it('cada cuenta queda aislada en el mismo dispositivo', async () => {
    const c = cloud();
    const shared = device();
    const a = await open(c, shared, 'a');
    set(shared, 'a', { xp: 7, done: [] });
    await a.engine.push();
    assert.equal(a.engine.purgeIfClean(), true);
    const b = await open(c, shared, 'b');
    assert.equal(get(shared, 'a'), null);
    assert.equal(get(shared, 'b'), null);
    await b.engine.push();
    assert.equal(c.rows.has('b/progress'), false);
  });

  it('cerrar sesión conserva lo que todavía no se subió', async () => {
    const c = cloud();
    const d = await open(c);
    set(d.store, 'a', { xp: 3, done: [] });
    assert.equal(d.engine.purgeIfClean(), false);
    assert.equal(get(d.store, 'a').xp, 3);
  });

  it('migra el progreso de invitado sin perderlo', () => {
    const store = device();
    store.setItem('progress', JSON.stringify({ xp: 30, done: [] }));
    assert.equal(hasMeaningfulData([progress], store, null), true);
    moveGuestData(['progress'], store, 'a');
    assert.equal(get(store, 'a').xp, 30);
    assert.equal(store.getItem('progress'), null);
  });


  it('combina invitado y cuenta existente sin borrar avances de ninguno', () => {
    const store = device();
    const spec: DocSpec = {
      ...progress,
      createDefault: () => ({ xp: 0, done: [], culicoins: 100 }),
      validate: (d) => {
        const value = d as { xp?: unknown; done?: unknown; culicoins?: unknown };
        return typeof value?.xp === 'number' && Array.isArray(value.done) && typeof value.culicoins === 'number';
      },
    };
    store.setItem('progress', JSON.stringify({ xp: 30, done: ['guest'], culicoins: 150 }));
    store.setItem('u:a:progress', JSON.stringify({ xp: 50, done: ['account'], culicoins: 120 }));

    mergeGuestData([spec], [], store, 'a');

    assert.deepEqual(JSON.parse(store.getItem('u:a:progress')!), {
      xp: 50,
      done: ['guest', 'account'],
      culicoins: 170,
    });
    assert.equal(store.getItem('progress'), null);
  });

  it('recupera una migración interrumpida sin duplicar Culicoins', () => {
    const base = device();
    const spec: DocSpec = {
      ...progress,
      createDefault: () => ({ xp: 0, done: [], culicoins: 100 }),
      validate: (d) => {
        const value = d as { xp?: unknown; done?: unknown; culicoins?: unknown };
        return typeof value?.xp === 'number' && Array.isArray(value.done) && typeof value.culicoins === 'number';
      },
    };
    base.setItem('progress', JSON.stringify({ xp: 30, done: ['guest'], culicoins: 150 }));
    base.setItem('u:a:progress', JSON.stringify({ xp: 50, done: ['account'], culicoins: 120 }));

    let interrupt = true;
    const flaky: KVStore = {
      getItem: (key) => base.getItem(key),
      setItem: (key, value) => {
        if (interrupt && key === 'u:a:progress') {
          interrupt = false;
          throw new Error('simulated interruption');
        }
        base.setItem(key, value);
      },
      removeItem: (key) => base.removeItem(key),
    };

    assert.throws(() => mergeGuestData([spec], [], flaky, 'a'));
    assert.notEqual(base.getItem('progress'), null);
    assert.notEqual(base.getItem('culina_guest_merge_journal_v1:a'), null);

    assert.equal(recoverGuestMerge(flaky, 'a'), true);
    assert.deepEqual(JSON.parse(base.getItem('u:a:progress')!), {
      xp: 50,
      done: ['guest', 'account'],
      culicoins: 170,
    });
    assert.equal(base.getItem('progress'), null);
    assert.equal(base.getItem('culina_guest_merge_journal_v1:a'), null);
    assert.equal(recoverGuestMerge(flaky, 'a'), false);
  });

  it('si hay datos locales no combinables, conserva ambas copias', () => {
    const store = device();
    store.setItem('progress', JSON.stringify({ xp: 30, done: [] }));
    store.setItem('u:a:local-only', 'cuenta');
    store.setItem('local-only', 'invitado');
    assert.throws(() => mergeGuestData([progress], ['local-only'], store, 'a'));
    assert.equal(store.getItem('progress') !== null, true);
    assert.equal(store.getItem('u:a:progress'), null);
    assert.equal(store.getItem('local-only'), 'invitado');
    assert.equal(store.getItem('u:a:local-only'), 'cuenta');
  });

  it('no toca datos de una versión más nueva', async () => {
    const c = cloud();
    c.rows.set('a/progress', { key: 'progress', data: { xp: 1 }, schema_version: 99, revision: 4 });
    const d = await open(c);
    set(d.store, 'a', { xp: 2, done: [] });
    await d.engine.push();
    assert.equal(c.rows.get('a/progress')?.revision, 4);
  });

  it('suma gastos y ganancias de culicoins y respeta eliminaciones', () => {
    const merged = threeWayMerge(
      { culicoins: 500, items: ['a', 'b'] },
      { culicoins: 400, items: ['a'] },
      { culicoins: 550, items: ['a', 'b', 'c'] }
    );
    assert.deepEqual(merged, { culicoins: 450, items: ['a', 'c'] });
  });
});
