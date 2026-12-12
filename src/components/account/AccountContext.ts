import { createContext, useContext } from 'react';
import type { SyncStatus } from '../../lib/sync/engine';

export interface AccountInfo {
  /** `local`: Supabase no está configurado. */
  mode: 'local' | 'guest' | 'user';
  email: string | null;
  syncStatus: SyncStatus;
  signOut: () => void;
  openAccess: () => void;
  /** Avisa que el próximo estado vacío es intencional (reiniciar datos). */
  allowEmptyOnce: () => void;
}

export const AccountContext = createContext<AccountInfo>({
  mode: 'local',
  email: null,
  syncStatus: 'synced',
  signOut: () => {},
  openAccess: () => {},
  allowEmptyOnce: () => {},
});

export const useAccount = () => useContext(AccountContext);
