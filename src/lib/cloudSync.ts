import type { SupabaseClient } from '@supabase/supabase-js';

const APP_KEY_PREFIX = 'culina_';
const LOCAL_OWNER_KEY = 'culina_cloud_owner_v1';

export type CulinaLocalSnapshot = Record<string, string>;

// Community content never goes to the cloud in this version. It stays on the
// device, parked per account so another account cannot see it.
const COMMUNITY_KEY = 'culina_community_channels_v1';
const COMMUNITY_PARKED_PREFIX = 'culina_local_community_v1:';
const GUEST = 'guest';

/** Data belonging to whoever is using the app now (cleared on account change). */
function isPrivateKey(key: string): boolean {
  return key.startsWith(APP_KEY_PREFIX) && key !== LOCAL_OWNER_KEY &&
    key !== 'culina_guest_snapshot_v1' && !key.startsWith('culina_account_backup_v1:') &&
    !key.startsWith(COMMUNITY_PARKED_PREFIX);
}

function isSyncableKey(key: string): boolean {
  return key !== COMMUNITY_KEY && isPrivateKey(key);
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

export function clearLocalAccountData(ownerId: string | null): void {
  const community = localStorage.getItem(COMMUNITY_KEY);
  if (ownerId && community !== null) {
    localStorage.setItem(COMMUNITY_PARKED_PREFIX + ownerId, community);
  }
  const keysToRemove: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && isPrivateKey(key)) keysToRemove.push(key);
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

function unparkCommunity(ownerId: string): void {
  const parked = localStorage.getItem(COMMUNITY_PARKED_PREFIX + ownerId);
  if (parked === null) return;
  localStorage.setItem(COMMUNITY_KEY, parked);
  localStorage.removeItem(COMMUNITY_PARKED_PREFIX + ownerId);
}

export function restoreGuestCommunity(): void {
  unparkCommunity(GUEST);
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

  const storedState =
    data?.state && typeof data.state === 'object' && !Array.isArray(data.state)
      ? (data.state as CulinaLocalSnapshot)
      : null;
  // Drops community content that an earlier build may have uploaded.
  const cloudState = storedState
    ? Object.fromEntries(Object.entries(storedState).filter(([key]) => isSyncableKey(key)))
    : null;

  // On a device already associated with this same account, local values
  // may contain edits made while offline. Preserve those over the last cloud
  // snapshot. On a new device (no matching owner marker), prefer cloud values
  // for conflicts so an old browser cache cannot overwrite newer account data.
  const sameAccountDevice = previousOwner === userId;
  const finalState: CulinaLocalSnapshot = cloudState
    ? sameAccountDevice
      ? { ...cloudState, ...localSnapshot }
      : { ...localSnapshot, ...cloudState }
    : localSnapshot;

  // Persist the new account's snapshot before clearing another account's
  // local cache. If the write fails, the previous account's data stays intact.
  if (!cloudState || JSON.stringify(finalState) !== JSON.stringify(storedState)) {
    const { error: saveError } = await client.from('user_app_state').upsert({
      user_id: userId,
      state: finalState,
    });
    if (saveError) throw saveError;
  }

  if (switchingAccounts) clearLocalAccountData(previousOwner);

  // Keep unclaimed guest community content aside before bringing back this
  // account's own copy.
  const guestCommunity = localStorage.getItem(COMMUNITY_KEY);
  if (!previousOwner && guestCommunity !== null &&
    localStorage.getItem(COMMUNITY_PARKED_PREFIX + userId) !== null) {
    localStorage.setItem(COMMUNITY_PARKED_PREFIX + GUEST, guestCommunity);
  }
  unparkCommunity(userId);

  for (const [key, value] of Object.entries(finalState)) {
    if (isSyncableKey(key) && typeof value === 'string') {
      localStorage.setItem(key, value);
    }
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
