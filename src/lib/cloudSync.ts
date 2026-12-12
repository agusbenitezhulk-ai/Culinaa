import type { SupabaseClient } from '@supabase/supabase-js';

const APP_KEY_PREFIX = 'culina_';
const COMMUNITY_KEY = 'culina_community_channels_v1';
const LOCAL_OWNER_KEY = 'culina_cloud_owner_v1';

export type CulinaLocalSnapshot = Record<string, string>;

function isSyncableKey(key: string): boolean {
  return key.startsWith(APP_KEY_PREFIX) && key !== COMMUNITY_KEY && key !== LOCAL_OWNER_KEY;
}

export function readCulinaLocalSnapshot(): CulinaLocalSnapshot {
  const snapshot: CulinaLocalSnapshot = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key || !isSyncableKey(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) snapshot[key] = value;
  }
  return snapshot;
}

function clearPreviousAccountData(): void {
  const keysToRemove: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && isSyncableKey(key)) keysToRemove.push(key);
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

function getDisplayName(snapshot: CulinaLocalSnapshot): string | null {
  const rawProgress = snapshot.culina_user_progress_v1;
  if (!rawProgress) return null;
  try {
    const progress = JSON.parse(rawProgress) as { userName?: unknown };
    return typeof progress.userName === 'string' && progress.userName.trim()
      ? progress.userName.trim().slice(0, 28)
      : null;
  } catch {
    return null;
  }
}

async function syncProfile(
  client: SupabaseClient,
  userId: string,
  snapshot: CulinaLocalSnapshot
): Promise<void> {
  const displayName = getDisplayName(snapshot);
  if (!displayName) return;

  const { error } = await client.from('profiles').upsert({
    id: userId,
    display_name: displayName,
  });
  if (error) throw error;
}

/**
 * First account login migrates this device's local progress. When another
 * account was previously used on this device, its private app data is cleared
 * before restoring the new account. Community content remains local and is
 * intentionally not part of personal account backup in this release.
 */
export async function restoreAndMergeCulinaState(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const previousOwner = localStorage.getItem(LOCAL_OWNER_KEY);
  const switchingAccounts = Boolean(previousOwner && previousOwner !== userId);
  const localSnapshot = switchingAccounts ? {} : readCulinaLocalSnapshot();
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

  // Do not erase the previous account's local cache until the cloud read has
  // succeeded. A temporary network failure must never destroy local progress.
  if (switchingAccounts) clearPreviousAccountData();

  const finalState: CulinaLocalSnapshot = cloudState
    ? { ...localSnapshot, ...cloudState }
    : localSnapshot;

  for (const [key, value] of Object.entries(finalState)) {
    if (isSyncableKey(key) && typeof value === 'string') {
      localStorage.setItem(key, value);
    }
  }

  if (!cloudState || JSON.stringify(finalState) !== JSON.stringify(cloudState)) {
    const { error: saveError } = await client.from('user_app_state').upsert({
      user_id: userId,
      state: finalState,
    });
    if (saveError) throw saveError;
  }

  await syncProfile(client, userId, finalState);
  localStorage.setItem(LOCAL_OWNER_KEY, userId);
}

export async function pushCulinaState(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const snapshot = readCulinaLocalSnapshot();
  const { error } = await client.from('user_app_state').upsert({
    user_id: userId,
    state: snapshot,
  });
  if (error) throw error;

  await syncProfile(client, userId, snapshot);
}
