import type { SupabaseClient } from '@supabase/supabase-js';

const APP_KEY_PREFIX = 'culina_';
// Community books/channels are deliberately excluded from this release.
const EXCLUDED_KEYS = new Set(['culina_community_channels_v1']);

export type CulinaLocalSnapshot = Record<string, string>;

export function readCulinaLocalSnapshot(): CulinaLocalSnapshot {
  const snapshot: CulinaLocalSnapshot = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key || !key.startsWith(APP_KEY_PREFIX) || EXCLUDED_KEYS.has(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) snapshot[key] = value;
  }
  return snapshot;
}

/**
 * First login uploads local progress. Returning users restore the cloud copy,
 * while preserving local-only keys introduced by a newer app version.
 * Cloud values win for keys already present remotely to avoid empty defaults
 * on a second device overwriting an established account.
 */
export async function restoreAndMergeCulinaState(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const localSnapshot = readCulinaLocalSnapshot();
  const { data, error } = await client
    .from('user_app_state')
    .select('state')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  const cloudState =
    data?.state && typeof data.state === 'object' && !Array.isArray(data.state)
      ? (data.state as CulinaLocalSnapshot)
      : null;

  if (!cloudState) {
    const { error: insertError } = await client.from('user_app_state').upsert({
      user_id: userId,
      state: localSnapshot,
    });
    if (insertError) throw insertError;
    return;
  }

  const merged: CulinaLocalSnapshot = { ...localSnapshot, ...cloudState };
  for (const [key, value] of Object.entries(merged)) {
    if (
      key.startsWith(APP_KEY_PREFIX) &&
      !EXCLUDED_KEYS.has(key) &&
      typeof value === 'string'
    ) {
      localStorage.setItem(key, value);
    }
  }

  if (JSON.stringify(merged) !== JSON.stringify(cloudState)) {
    const { error: mergeError } = await client.from('user_app_state').upsert({
      user_id: userId,
      state: merged,
    });
    if (mergeError) throw mergeError;
  }
}

export async function pushCulinaState(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await client.from('user_app_state').upsert({
    user_id: userId,
    state: readCulinaLocalSnapshot(),
  });
  if (error) throw error;
}
