import type { SupabaseClient } from '@supabase/supabase-js';
import { RemoteDoc, RemoteStore, SCHEMA_VERSION } from './engine';

export function createSupabaseRemote(client: SupabaseClient): RemoteStore {
  return {
    async fetchAll(userId) {
      const { data, error } = await client
        .from('user_data')
        .select('key, data, schema_version, revision')
        .eq('user_id', userId);
      if (error) throw error;
      return (data ?? []) as RemoteDoc[];
    },

    async write(userId, key, data, expectedRevision) {
      const row = { data, schema_version: SCHEMA_VERSION, revision: expectedRevision + 1 };
      if (expectedRevision === 0) {
        const { error } = await client.from('user_data').insert({ user_id: userId, key, ...row });
        if (error?.code === '23505') return false;
        if (error) throw error;
      } else {
        const { data: updated, error } = await client
          .from('user_data')
          .update(row)
          .eq('user_id', userId)
          .eq('key', key)
          .eq('revision', expectedRevision)
          .select('key');
        if (error) throw error;
        if (!updated?.length) return false;
      }
      // userName pertenece al progreso del chef, no a la identidad de la cuenta.
      // El nombre del perfil se establece al crear la cuenta y no debe cambiar
      // al importar progreso de invitado ni al sincronizar otro dispositivo.
      return true;
    },
  };
}
