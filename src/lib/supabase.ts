import { createClient } from '@supabase/supabase-js';

// server.ts puede inyectar estos valores públicos al servir la app (secretos de AI Studio);
// si no, se usan los que Vite incorporó al compilar.
const runtimeConfig = (globalThis as { __CULINA_CONFIG__?: { supabaseUrl?: string; supabaseAnonKey?: string } })
  .__CULINA_CONFIG__;
const supabaseUrl = runtimeConfig?.supabaseUrl || (import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey =
  runtimeConfig?.supabaseAnonKey || (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

/** Clave del token de sesión; se lee para poder abrir la app sin conexión. */
export const AUTH_STORAGE_KEY = 'culina_auth_v1';

/** Rechaza claves secretas: en el navegador solo puede usarse la pública. */
function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  try {
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'service_role';
  } catch {
    return false;
  }
}

if (supabaseAnonKey && isSecretKey(supabaseAnonKey)) {
  console.error('Culina: VITE_SUPABASE_ANON_KEY es una clave secreta. Las cuentas quedan desactivadas.');
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !isSecretKey(supabaseAnonKey) &&
  !supabaseUrl.includes('YOUR_PROJECT_REF') &&
  !supabaseAnonKey.includes('YOUR_SUPABASE')
);

// El cliente limpia la URL al iniciar: hay que mirar el enlace antes de crearlo.
const initialUrl = typeof window !== 'undefined' ? window.location.hash : '';
export const openedFromRecoveryLink = initialUrl.includes('type=recovery');
export const authLinkError = new URLSearchParams(initialUrl.slice(1)).get('error_description');

/**
 * The anon/publishable key is intended for browser use. Row Level Security
 * must protect every user-owned table. Never put a service_role key here.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: AUTH_STORAGE_KEY,
      },
    })
  : null;

/** Consulta la configuración pública de Auth; ante una duda deja que Supabase decida. */
export async function isGoogleEnabled(): Promise<boolean> {
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey! },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return true;
    return (await response.json())?.external?.google !== false;
  } catch {
    return true;
  }
}
