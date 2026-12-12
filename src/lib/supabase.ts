import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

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
