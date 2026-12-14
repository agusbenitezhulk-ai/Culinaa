import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import App from '../App';
import { KITCHEN_PROFILES } from '../data/kitchenCatalogData';
import {
  AUTH_STORAGE_KEY,
  authLinkError,
  isGoogleEnabled,
  isSupabaseConfigured,
  openedFromRecoveryLink,
  supabase,
} from '../lib/supabase';
import { hasMeaningfulData, mergeGuestData, moveGuestData, recoverGuestMerge, SyncEngine, SyncStatus } from '../lib/sync/engine';
import { onPersonalWrite, personalStorage, scopedKey, setStorageOwner } from '../lib/sync/personalStorage';
import { LOCAL_ONLY_KEYS, SYNC_SPECS } from '../lib/sync/registry';
import { createScheduler } from '../lib/sync/scheduler';
import { createSupabaseRemote } from '../lib/sync/supabaseRemote';
import { KitchenProfilePreference } from '../types/kitchen';
import { changeKitchenProfilePreference, loadKitchenState, saveKitchenState } from '../utils/kitchenStorage';
import { createDefaultProgress, loadProgress, saveProgress } from '../utils/storage';
import { applyThemeToDocument, loadThemePreferences } from '../utils/themeStorage';
import { AccountContext, AccountInfo } from './account/AccountContext';

type AuthMode = 'login' | 'signup' | 'reset';

interface AuthUser {
  id: string;
  email: string | null;
  displayName: string | null;
}

type View =
  | { phase: 'loading' }
  | { phase: 'access' }
  | { phase: 'error'; message: string }
  | { phase: 'migrate' }
  | { phase: 'app'; userId: string | null };

const GUEST_KEY = 'culina_auth_mode_v1';
const WELCOME_KEY = 'culina_welcome_seen_v1';
const KITCHEN_KEY = 'culina_kitchen_3d_v1';
const LEGACY_OWNER_KEY = 'culina_cloud_owner_v1';
const DATA_KEYS = [...SYNC_SPECS.map((s) => s.storageKey), ...LOCAL_ONLY_KEYS];
const migrationDeclinedKey = (userId: string) => `culina_migration_declined_v1:${userId}`;

// Una versión previa guardaba los datos de la cuenta en las claves de invitado.
const legacyOwner = localStorage.getItem(LEGACY_OWNER_KEY);
if (legacyOwner) {
  moveGuestData(DATA_KEYS, localStorage, legacyOwner);
  localStorage.removeItem(LEGACY_OWNER_KEY);
}

function toAuthUser(user: any): AuthUser {
  return {
    id: user.id,
    email: user.email ?? null,
    // Google no envía display_name: usa full_name o name.
    displayName:
      (user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name)?.slice(0, 28) ?? null,
  };
}

/** Sesión guardada en el dispositivo: permite entrar sin conexión. */
function storedUser(): AuthUser | null {
  try {
    const session = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || 'null');
    return session?.user?.id ? toAuthUser(session.user) : null;
  } catch {
    return null;
  }
}

/** Evita que una red lenta deje la app esperando para siempre. */
function withTimeout<T>(promise: Promise<T>, ms = 10_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Tiempo de espera agotado')), ms);
    promise.then(resolve, reject).finally(() => window.clearTimeout(timer));
  });
}

const nextTick = () => new Promise((resolve) => window.setTimeout(resolve, 0));

function createEngine(userId: string): SyncEngine {
  const remote = createSupabaseRemote(supabase!);
  return new SyncEngine(
    userId,
    {
      fetchAll: (id) =>
        navigator.onLine ? withTimeout(remote.fetchAll(id)) : Promise.reject(new Error('Sin conexión')),
      write: (...args) => withTimeout(remote.write(...args)),
    },
    SYNC_SPECS,
    localStorage
  );
}

function authErrorText(caught: unknown): string {
  const text = caught instanceof Error ? caught.message : '';
  if (/invalid login credentials/i.test(text)) return 'El correo o la contraseña no son correctos.';
  if (/email not confirmed/i.test(text)) return 'Todavía no confirmaste tu correo. Revisá tu bandeja de entrada.';
  if (/already registered/i.test(text)) return 'Ya existe una cuenta con ese correo.';
  if (/fetch|network/i.test(text)) return 'No hay conexión con el servidor. Probá de nuevo más tarde.';
  return text || 'No se pudo completar la operación.';
}

function LoadingScreen() {
  return <div className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]">Preparando tu espacio de Culina…</div>;
}

function WelcomeScreen({ onContinue }: { onContinue: () => void }) {
  return <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-5 py-10 text-[var(--culina-text-primary)]">
    <section className="w-full max-w-lg rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-8 text-center shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--culina-accent-gold)]">Academia culinaria</p>
      <h1 className="mt-3 text-5xl font-bold">Culina</h1>
      <p className="mt-4 text-base text-[var(--culina-text-secondary)]">Aprendé, practicá y convertí tu pasión por la cocina en conocimiento.</p>
      <button type="button" onClick={onContinue} className="mt-8 w-full rounded-xl bg-[var(--culina-accent-primary)] px-5 py-3 font-semibold text-[var(--culina-accent-on-primary)]">Comenzar</button>
    </section>
  </main>;
}

function AccessScreen({ onGuest }: { onGuest: () => void }) {
  return <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-5 py-10 text-[var(--culina-text-primary)]">
    <section className="w-full max-w-md rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-6 text-center shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--culina-accent-gold)]">Tu espacio personal</p>
      <h2 className="mt-2 text-2xl font-bold">Bienvenido a Culina</h2>
      <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">Las cuentas todavía no están configuradas en esta publicación. Podés usar Culina como invitado.</p>
      <button type="button" onClick={onGuest} className="mt-6 w-full rounded-xl border border-[var(--culina-border)] px-4 py-3 font-semibold">Continuar como invitado</button>
      <p className="mt-3 text-xs text-[var(--culina-text-muted)]">Tu progreso se guarda en este dispositivo.</p>
    </section>
  </main>;
}

function ProfileSetupScreen({ selectedProfile, onSelect, onComplete }: {
  selectedProfile: KitchenProfilePreference;
  onSelect: (profile: KitchenProfilePreference) => void;
  onComplete: () => void;
}) {
  return <main className="min-h-screen bg-[var(--culina-bg-canvas)] px-4 py-8 text-[var(--culina-text-primary)]">
    <section className="mx-auto w-full max-w-2xl rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-5 shadow-xl sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--culina-accent-gold)]">Personalización inicial</p>
      <h2 className="mt-2 text-2xl font-bold">¿Cómo vivís la cocina?</h2>
      <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">Elegí el perfil que mejor te representa. Solo adapta las sugerencias y el estilo inicial; no limita recetas, libros, juegos ni exámenes.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {KITCHEN_PROFILES.map((profile) => <button key={profile.id} type="button" onClick={() => onSelect(profile.id)} aria-pressed={selectedProfile === profile.id} className={`rounded-2xl border p-4 text-left transition ${selectedProfile === profile.id ? 'border-[var(--culina-accent-gold)] bg-[var(--culina-accent-gold)]/10 ring-2 ring-[var(--culina-accent-gold)]/30' : 'border-[var(--culina-border)]'}`}>
          <span className="block font-semibold">{profile.label}</span>
          <span className="mt-1 block text-sm text-[var(--culina-text-secondary)]">{profile.description}</span>
        </button>)}
      </div>
      <button type="button" onClick={onComplete} className="mt-6 w-full rounded-xl bg-[var(--culina-accent-primary)] px-5 py-3 font-semibold text-[var(--culina-accent-on-primary)]">Guardar perfil y entrar</button>
    </section>
  </main>;
}

export function AuthGate() {
  const [authUser, setAuthUser] = useState<AuthUser | null | undefined>(
    supabase ? undefined : null
  );
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_KEY) === 'guest');
  const [welcomeSeen, setWelcomeSeen] = useState(() => localStorage.getItem(WELCOME_KEY) === '1');
  const [recovering, setRecovering] = useState(openedFromRecoveryLink);
  const [view, setView] = useState<View>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [generation, setGeneration] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');
  const [remoteChanges, setRemoteChanges] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<KitchenProfilePreference>('hogar');
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(authLinkError ?? '');

  const engineRef = useRef<SyncEngine | null>(null);
  const schedulerRef = useRef<ReturnType<typeof createScheduler> | null>(null);
  const remoteEmptyRef = useRef(false);

  const userId = authUser?.id;

  // Al volver atrás desde Google el navegador puede restaurar la página con el botón bloqueado.
  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (session) {
        const next = toAuthUser(session.user);
        setAuthUser((prev) => (prev?.id === next.id ? prev : next));
      } else if (event === 'SIGNED_OUT') {
        setAuthUser(null);
      } else if (event === 'INITIAL_SESSION') {
        // Sin red no se puede renovar el token, pero la sesión sigue guardada.
        setAuthUser(storedUser());
      }
    });
    if (!navigator.onLine && storedUser()) setAuthUser(storedUser());
    return () => listener.subscription.unsubscribe();
  }, []);

  const stopSync = useCallback(() => {
    onPersonalWrite(null);
    schedulerRef.current?.stop();
    schedulerRef.current = null;
  }, []);

  /** Monta la app para la cuenta ya descargada y arranca la sincronización. */
  const openAccount = useCallback((user: AuthUser, engine: SyncEngine) => {
    setStorageOwner(user.id);
    const isNew = remoteEmptyRef.current;
    if (isNew && user.displayName) {
      const progress = personalStorage.getItem('culina_user_progress_v1') ? loadProgress() : createDefaultProgress();
      if (progress.userName === createDefaultProgress().userName) {
        saveProgress({ ...progress, userName: user.displayName });
      }
    }
    applyThemeToDocument(loadThemePreferences());
    const scheduler = createScheduler(engine, (status, changes) => {
      setSyncStatus(status);
      setRemoteChanges(changes);
    });
    schedulerRef.current = scheduler;
    onPersonalWrite(() => scheduler.changed());
    setNeedsProfileSetup(isNew && !personalStorage.getItem(KITCHEN_KEY));
    setGeneration((value) => value + 1);
    setView({ phase: 'app', userId: user.id });
    void scheduler.flush();
  }, []);

  // Único lugar que cambia de dueño del almacenamiento, siempre con la app desmontada.
  useEffect(() => {
    if (authUser === undefined) return;
    let cancelled = false;
    stopSync();
    setView({ phase: 'loading' });
    setRemoteChanges(false);

    void (async () => {
      await nextTick();
      if (cancelled) return;

      if (authUser && !recovering) {
        // Completa cualquier migración interrumpida antes de descargar la nube
        // o comprobar si todavía quedan datos invitados para ofrecer combinar.
        try {
          recoverGuestMerge(localStorage, authUser.id);
        } catch (caught) {
          console.warn('Culina: no se pudo recuperar la migración de invitado', caught);
          if (!cancelled) {
            setView({
              phase: 'error',
              message: 'Hay una migración de progreso pendiente que no pudo completarse. Tus copias se conservaron; liberá espacio o revisá el almacenamiento y volvé a intentar.',
            });
          }
          return;
        }

        const engine = createEngine(authUser.id);
        engineRef.current = engine;
        remoteEmptyRef.current = false;
        try {
          remoteEmptyRef.current = (await engine.hydrate()).remoteEmpty;
        } catch (caught) {
          console.warn('Culina: no se pudo descargar la cuenta', caught);
          // Sin copia local no se muestra nada: un estado vacío no debe subirse.
          if (!engine.isHydrated()) {
            if (!cancelled) {
              setView({
                phase: 'error',
                message: 'No pudimos descargar los datos de esta cuenta. Revisá la conexión y volvé a intentar.',
              });
            }
            return;
          }
        }
        if (cancelled) return;
        if (
          !localStorage.getItem(migrationDeclinedKey(authUser.id)) &&
          hasMeaningfulData(SYNC_SPECS, localStorage, null)
        ) {
          setView({ phase: 'migrate' });
          return;
        }
        openAccount(authUser, engine);
        return;
      }

      engineRef.current = null;
      setStorageOwner(null);
      applyThemeToDocument(loadThemePreferences());
      if (!authUser && guest) {
        setNeedsProfileSetup(!personalStorage.getItem(KITCHEN_KEY));
        setGeneration((value) => value + 1);
        setView({ phase: 'app', userId: null });
      } else {
        setView({ phase: 'access' });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, authUser === undefined, guest, recovering, attempt, openAccount, stopSync]);

  useEffect(() => stopSync, [stopSync]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void schedulerRef.current?.refresh();
      else void schedulerRef.current?.flush();
    };
    const offline = () => schedulerRef.current && setSyncStatus('offline');
    window.addEventListener('online', refresh);
    window.addEventListener('offline', offline);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', offline);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  function chooseGuest() {
    localStorage.setItem(GUEST_KEY, 'guest');
    setError('');
    setGuest(true);
  }

  function openAccess() {
    localStorage.removeItem(GUEST_KEY);
    setGuest(false);
  }

  function resolveMigration(accept: boolean) {
    const engine = engineRef.current;
    if (!authUser || !engine) return;
    try {
      if (accept) mergeGuestData(SYNC_SPECS, LOCAL_ONLY_KEYS, localStorage, authUser.id);
      else localStorage.setItem(migrationDeclinedKey(authUser.id), '1');
    } catch {
      setView({
        phase: 'error',
        message: 'No se pudo combinar todo el progreso. No se borró la copia de invitado; revisá el espacio disponible o los datos en conflicto e intentá de nuevo.',
      });
      return;
    }
    openAccount(authUser, engine);
  }

  /** Trae los cambios de otro dispositivo. Desmonta la app para no pisarlos. */
  async function applyRemoteChanges() {
    const engine = engineRef.current;
    if (!authUser || !engine) return;
    stopSync();
    setView({ phase: 'loading' });
    await nextTick();
    try {
      await engine.hydrate();
    } catch (caught) {
      console.warn('Culina: no se pudieron traer los cambios', caught);
    }
    remoteEmptyRef.current = false;
    setRemoteChanges(false);
    openAccount(authUser, engine);
  }

  async function signOut() {
    if (!supabase) return;
    const engine = engineRef.current;
    const scheduler = schedulerRef.current;
    onPersonalWrite(null);
    setView({ phase: 'loading' });
    await nextTick();
    try {
      if (scheduler) await withTimeout(scheduler.flush(), 8000);
    } catch {
      // Lo pendiente queda guardado en el espacio privado de la cuenta.
    }
    stopSync();
    engine?.purgeIfClean();
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(GUEST_KEY);
    setStorageOwner(null);
    setPassword('');
    setMode('login');
    setMessage('');
    setError('');
    setGuest(false);
    setRecovering(false);
    setAuthUser(null);
    setAttempt((value) => value + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    setMessage('');
    const redirectTo = `${window.location.origin}/`;
    try {
      if (recovering) {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setPassword('');
        setRecovering(false);
      } else if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() || 'Chef' }, emailRedirectTo: redirectTo },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage('Cuenta creada. Revisá tu correo para confirmar la dirección antes de iniciar sesión.');
        }
      } else if (mode === 'login') {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        // No dependemos únicamente del evento asíncrono onAuthStateChange:
        // aplicamos la sesión devuelta por Supabase inmediatamente.
        if (data.session?.user) setAuthUser(toAuthUser(data.session.user));
        setPassword('');
      } else {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (authError) throw authError;
        setMessage('Si existe una cuenta con ese correo, recibirás instrucciones para restablecer la contraseña.');
      }
    } catch (caught) {
      setError(authErrorText(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!supabase || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      // Si el proveedor está apagado, Supabase muestra una página de error cruda: se avisa antes.
      if (!(await isGoogleEnabled())) {
        throw new Error('El ingreso con Google todavía no está activado. Usá tu correo o entrá como invitado.');
      }
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (authError) throw authError;
    } catch (caught) {
      setError(authErrorText(caught));
      setBusy(false);
    }
  }

  function completeProfileSetup() {
    saveKitchenState(changeKitchenProfilePreference(loadKitchenState(), selectedProfile));
    setNeedsProfileSetup(false);
  }

  const card = 'w-full max-w-md rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-6 shadow-xl';
  const screen = 'min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-4 py-8 text-[var(--culina-text-primary)]';
  const primary = 'w-full rounded-xl bg-[var(--culina-accent-primary)] px-4 py-3 font-semibold text-[var(--culina-accent-on-primary)] disabled:opacity-60';
  const secondary = 'w-full rounded-xl border border-[var(--culina-border)] px-4 py-3 text-[var(--culina-text-secondary)]';
  const field = 'mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]';

  if (view.phase === 'loading') return <LoadingScreen />;

  if (view.phase === 'error') {
    return (
      <main className={screen}>
        <section className={`${card} space-y-4 text-center`}>
          <p role="alert">{view.message}</p>
          <button type="button" className={primary} onClick={() => setAttempt((value) => value + 1)}>Volver a intentar</button>
          <button type="button" className={secondary} onClick={signOut}>Cerrar sesión</button>
        </section>
      </main>
    );
  }

  if (view.phase === 'migrate') {
    return (
      <main className={screen}>
        <section className={`${card} space-y-4 text-center`}>
          <h1 className="text-2xl font-bold">¿Combinar tu progreso de invitado?</h1>
          <p className="text-sm text-[var(--culina-text-secondary)]">
            Encontramos avances de invitado y datos en {authUser?.email}. Vamos a combinar ambos sin reemplazar el progreso de tu cuenta.
          </p>
          <button type="button" className={primary} onClick={() => resolveMigration(true)}>Sí, combinar ambos progresos</button>
          <button type="button" className={secondary} onClick={() => resolveMigration(false)}>Ahora no</button>
        </section>
      </main>
    );
  }

  if (!welcomeSeen && !recovering && !authUser && !guest) {
    return (
      <WelcomeScreen
        onContinue={() => {
          localStorage.setItem(WELCOME_KEY, '1');
          setWelcomeSeen(true);
        }}
      />
    );
  }

  if (view.phase === 'access') {
    if (!isSupabaseConfigured) return <AccessScreen onGuest={chooseGuest} />;
    const newPassword = recovering && Boolean(authUser);
    return (
      <main className={screen}>
        <section className={`${card} relative overflow-hidden`}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--culina-accent-primary)] via-[var(--culina-accent-gold)] to-[var(--culina-accent-primary)]" />
          <div className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--culina-accent-gold)]">Academia culinaria</p>
            <div className="mx-auto mt-3 grid h-14 w-14 place-items-center rounded-2xl border border-[var(--culina-accent-gold)]/40 bg-[var(--culina-accent-gold)]/10 text-2xl font-bold text-[var(--culina-accent-gold)]">C</div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">Culina</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--culina-text-secondary)]">
              {newPassword ? 'Elegí tu nueva contraseña.' : mode === 'signup' ? 'Creá tu cuenta y empezá tu camino en la cocina.' : mode === 'reset' ? 'Recuperá el acceso a tu cuenta.' : 'Tu próxima etapa como cocinero empieza acá.'}
            </p>
          </div>

          {!newPassword && mode !== 'reset' && (
            <>
              <button type="button" onClick={handleGoogleSignIn} disabled={busy} className="flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-4 py-3 font-semibold text-[var(--culina-text-primary)] transition hover:border-[var(--culina-accent-gold)] hover:bg-[var(--culina-bg-canvas)] disabled:cursor-not-allowed disabled:opacity-60">
                <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.98 46.98 31.84 46.98 24.55Z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                </svg>
                {busy ? 'Conectando…' : 'Continuar con Google'}
              </button>
              <div className="my-5 flex items-center gap-3 text-xs text-[var(--culina-text-muted)]">
                <span className="h-px flex-1 bg-[var(--culina-border)]" />
                <span>o con tu correo</span>
                <span className="h-px flex-1 bg-[var(--culina-border)]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!newPassword && mode === 'signup' && (
              <label className="block text-sm font-medium">
                Nombre de chef
                <input value={displayName} maxLength={28} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" className={field} placeholder="Cómo querés que te llamemos" />
              </label>
            )}
            {!newPassword && (
              <label className="block text-sm font-medium">
                Correo electrónico
                <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className={field} placeholder="tu@correo.com" />
              </label>
            )}
            {(newPassword || mode !== 'reset') && (
              <label className="block text-sm font-medium">
                {newPassword ? 'Nueva contraseña' : 'Contraseña'}
                <input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={newPassword || mode === 'signup' ? 'new-password' : 'current-password'} className={field} placeholder="Mínimo 6 caracteres" />
              </label>
            )}

            {error && <p role="alert" className="rounded-xl bg-[var(--culina-bg-danger-soft)] p-3 text-sm text-[var(--culina-accent-danger-text)]">{error}</p>}
            {message && <p role="status" className="rounded-xl bg-[var(--culina-bg-accent-soft)] p-3 text-sm text-[var(--culina-text-primary)]">{message}</p>}

            <button disabled={busy} className={primary}>
              {busy ? 'Un momento…' : newPassword ? 'Guardar contraseña' : mode === 'signup' ? 'Crear cuenta' : mode === 'reset' ? 'Enviar instrucciones' : 'Iniciar sesión'}
            </button>
          </form>

          {!newPassword && (
            <div className="mt-5 flex flex-col gap-3 text-center text-sm">
              {mode === 'login' && (
                <>
                  <button type="button" onClick={() => { setMode('signup'); setError(''); setMessage(''); }} className="font-semibold text-[var(--culina-accent-primary)]">Crear una cuenta</button>
                  <button type="button" onClick={() => { setMode('reset'); setError(''); setMessage(''); }} className="text-[var(--culina-text-secondary)]">Olvidé mi contraseña</button>
                </>
              )}
              {mode !== 'login' && <button type="button" onClick={() => { setMode('login'); setError(''); setMessage(''); }} className="font-semibold text-[var(--culina-accent-primary)]">Volver a iniciar sesión</button>}
              <button type="button" disabled={busy} onClick={chooseGuest} className={secondary}>Continuar como invitado</button>
              <p className="text-xs leading-relaxed text-[var(--culina-text-muted)]">Podés empezar sin registrarte. Si después creás una cuenta, te ofreceremos conservar tu progreso.</p>
            </div>
          )}
        </section>
      </main>
    );
  }

  if (needsProfileSetup) {
    return <ProfileSetupScreen selectedProfile={selectedProfile} onSelect={setSelectedProfile} onComplete={completeProfileSetup} />;
  }

  const account: AccountInfo = {
    mode: view.userId ? 'user' : isSupabaseConfigured ? 'guest' : 'local',
    email: authUser?.email ?? null,
    syncStatus,
    signOut,
    openAccess,
    allowEmptyOnce: () => view.userId && engineRef.current?.allowEmptyOnce(),
  };

  return (
    <AccountContext.Provider value={account}>
      <App key={`${view.userId ?? scopedKey(null, 'guest')}:${generation}`} />
      {remoteChanges && (
        <div role="status" className="fixed bottom-24 left-3 right-3 z-[60] mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-[var(--culina-border-gold)] bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] shadow-lg">
          <span>Hay cambios de esta cuenta hechos en otro dispositivo.</span>
          <button type="button" onClick={applyRemoteChanges} className="shrink-0 font-semibold text-[var(--culina-accent-primary)]">Actualizar</button>
        </div>
      )}
    </AccountContext.Provider>
  );
}
