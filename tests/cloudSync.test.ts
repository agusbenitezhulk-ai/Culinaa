import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearLocalAccountData, pushCulinaState, readCulinaLocalSnapshot, restoreAndMergeCulinaState } from '../src/lib/cloudSync';

class MemoryStorage {
  private values = new Map<string, string>();
  get length() { return this.values.size; }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, String(value)); }
  removeItem(key: string) { this.values.delete(key); }
  clear() { this.values.clear(); }
}

const storage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });

function mockSupabase(options: {
  cloudState?: Record<string, string> | null;
  readError?: Error | null;
  writeError?: Error | null;
} = {}) {
  const writes: Array<{ table: string; value: Record<string, unknown> }> = [];
  const reads: string[] = [];
  const client = {
    from(table: string) {
      return {
        select(_columns: string) { return this; },
        eq(_column: string, userId: string) { reads.push(userId); return this; },
        async maybeSingle() {
          if (options.readError) return { data: null, error: options.readError };
          return { data: options.cloudState ? { state: options.cloudState } : null, error: null };
        },
        async upsert(value: Record<string, unknown>) {
          writes.push({ table, value });
          return { error: options.writeError ?? null };
        },
      };
    },
  };
  return { client: client as never, writes, reads };
}

beforeEach(() => storage.clear());
afterEach(() => storage.clear());

describe('Culina cloud persistence', () => {
  it('excludes community content, owner and backup markers from the cloud snapshot', () => {
    storage.setItem('culina_progress', 'ok');
    storage.setItem('culina_community_channels_v1', 'account-community');
    storage.setItem('culina_cloud_owner_v1', 'user-a');
    storage.setItem('culina_guest_snapshot_v1', 'guest-only');
    storage.setItem('culina_account_backup_v1:user-a', 'account-backup');
    storage.setItem('unrelated_key', 'other');

    assert.deepEqual(readCulinaLocalSnapshot(), {
      culina_progress: 'ok',
    });
  });

  it('uploads local progress on the first account restore and records the owner', async () => {
    storage.setItem('culina_user_progress_v1', JSON.stringify({ userName: 'Chef Ana' }));
    storage.setItem('culina_recipe_progress_v1', 'saved');
    const mock = mockSupabase();

    await restoreAndMergeCulinaState(mock.client, 'user-a');

    assert.equal(mock.reads[0], 'user-a');
    assert.equal(mock.writes.length, 2);
    assert.equal(mock.writes[0].table, 'user_app_state');
    assert.deepEqual(mock.writes[0].value.state, {
      culina_user_progress_v1: JSON.stringify({ userName: 'Chef Ana' }),
      culina_recipe_progress_v1: 'saved',
    });
    assert.equal(mock.writes[1].table, 'profiles');
    assert.equal(storage.getItem('culina_cloud_owner_v1'), 'user-a');
  });

  it('uses cloud values when local and cloud snapshots contain the same key', async () => {
    storage.setItem('culina_progress', 'local');
    const mock = mockSupabase({ cloudState: { culina_progress: 'cloud', culina_book: 'saved' } });

    await restoreAndMergeCulinaState(mock.client, 'user-a');

    assert.equal(storage.getItem('culina_progress'), 'cloud');
    assert.equal(storage.getItem('culina_book'), 'saved');
    assert.equal(storage.getItem('culina_cloud_owner_v1'), 'user-a');
  });

  it('preserves same-account local changes made while offline over older cloud values', async () => {
    storage.setItem('culina_cloud_owner_v1', 'user-a');
    storage.setItem('culina_progress', 'edited-offline');
    const mock = mockSupabase({
      cloudState: { culina_progress: 'older-cloud', culina_book: 'cloud-only-book' },
    });

    await restoreAndMergeCulinaState(mock.client, 'user-a');

    assert.equal(storage.getItem('culina_progress'), 'edited-offline');
    assert.equal(storage.getItem('culina_book'), 'cloud-only-book');
    assert.equal(storage.getItem('culina_cloud_owner_v1'), 'user-a');
  });

  it('does not import the previous account data when switching accounts', async () => {
    storage.setItem('culina_cloud_owner_v1', 'user-a');
    storage.setItem('culina_private_progress', 'user-a-secret');
    storage.setItem('culina_community_channels_v1', 'user-a-community');
    const mock = mockSupabase({ cloudState: {
      culina_private_progress: 'user-b-data',
      culina_community_channels_v1: 'uploaded-by-an-earlier-build',
    } });

    await restoreAndMergeCulinaState(mock.client, 'user-b');

    assert.equal(storage.getItem('culina_private_progress'), 'user-b-data');
    assert.equal(storage.getItem('culina_community_channels_v1'), null);
    const saved = mock.writes.find((w) => w.table === 'user_app_state');
    assert.deepEqual(saved?.value.state, { culina_private_progress: 'user-b-data' });
    assert.equal(storage.getItem('culina_cloud_owner_v1'), 'user-b');
  });

  it('preserves the previous account cache if the new account snapshot cannot be saved', async () => {
    storage.setItem('culina_cloud_owner_v1', 'user-a');
    storage.setItem('culina_private_progress', 'user-a-secret');
    const mock = mockSupabase({ writeError: new Error('network unavailable') });

    await assert.rejects(
      restoreAndMergeCulinaState(mock.client, 'user-b'),
      /network unavailable/
    );

    assert.equal(storage.getItem('culina_private_progress'), 'user-a-secret');
    assert.equal(storage.getItem('culina_cloud_owner_v1'), 'user-a');
  });

  it('keeps each account community content on the device and brings it back', async () => {
    storage.setItem('culina_cloud_owner_v1', 'user-a');
    storage.setItem('culina_community_channels_v1', 'user-a-community');
    clearLocalAccountData('user-a');
    storage.removeItem('culina_cloud_owner_v1');
    assert.equal(storage.getItem('culina_community_channels_v1'), null);

    await restoreAndMergeCulinaState(mockSupabase().client, 'user-b');
    assert.equal(storage.getItem('culina_community_channels_v1'), null);

    await restoreAndMergeCulinaState(mockSupabase().client, 'user-a');
    assert.equal(storage.getItem('culina_community_channels_v1'), 'user-a-community');
  });

  it('pushes only the signed-in user snapshot and propagates database errors', async () => {
    storage.setItem('culina_progress', 'saved');
    storage.setItem('culina_community_channels_v1', 'local-only');
    const mock = mockSupabase({ writeError: new Error('permission denied') });

    await assert.rejects(pushCulinaState(mock.client, 'user-a'), /permission denied/);
    assert.equal(mock.writes[0].table, 'user_app_state');
    assert.deepEqual(mock.writes[0].value, {
      user_id: 'user-a',
      state: { culina_progress: 'saved' },
    });
  });
});
