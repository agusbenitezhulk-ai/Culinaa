
function LoadingScreen() {
  return <div className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]">Preparando tu espacio de Culina…</div>;
}

function WelcomeScreen({ onContinue }: { onContinue: () => void }) {
  return <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-5 py-10 text-[var(--culina-text-primary)]">
    <section className="w-full max-w-lg rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-8 text-center shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--culina-accent-gold)]">Academia culinaria</p>
      <h1 className="mt-3 text-5xl font-bold">Culina</h1>
      <p className="mt-4 text-base text-[var(--culina-text-secondary)]">Aprendé, practicá y convertí tu pasión por la cocina en conocimiento.</p>
      <button type="button" onClick={onContinue} className="mt-8 w-full rounded-xl bg-[var(--culina-accent-primary)] px-5 py-3 font-semibold text-white">Comenzar</button>
    </section>
  </main>;
}

function AccessScreen({ onGuest }: { onGuest: () => void }) {
  return <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-5 py-10 text-[var(--culina-text-primary)]">
    <section className="w-full max-w-md rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-6 text-center shadow-xl">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--culina-accent-gold)]">Tu espacio personal</p>
      <h2 className="mt-2 text-2xl font-bold">Bienvenido a Culina</h2>
      <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">Creá una cuenta o iniciá sesión para conservar tu progreso en la nube.</p>
      <button type="button" onClick={onGuest} className="mt-6 w-full rounded-xl border border-[var(--culina-border)] px-4 py-3 font-semibold">Continuar como invitado</button>
      <p className="mt-3 text-xs text-[var(--culina-text-muted)]">También podés crear una cuenta o iniciar sesión desde esta pantalla.</p>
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
      <button type="button" onClick={onComplete} className="mt-6 w-full rounded-xl bg-[var(--culina-accent-primary)] px-5 py-3 font-semibold text-white">Guardar perfil y entrar</button>
    </section>
  </main>;
}

import { FormEvent, useEffect, useState } from 'react';
import App from '../App';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { pushCulinaState, readCulinaLocalSnapshot, restoreAndMergeCulinaState } from '../lib/cloudSync';
import { KITCHEN_PROFILES } from '../data/kitchenCatalogData';
import { KitchenProfilePreference } from '../types/kitchen';
import { changeKitchenProfilePreference, createDefaultKitchenState, saveKitchenState } from '../utils/kitchenStorage';

type AuthMode = 'login' | 'signup' | 'reset' | 'recovery';

export function AuthGate() {
  const [session, setSession] = useState<any>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(supabase));
  const [cloudReadyUser, setCloudReadyUser] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [mode, setMode] = useState<AuthMode>('login');
  const [welcomeStarted, setWelcomeStarted] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<KitchenProfilePreference>('hogar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setCheckingSession(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery');
        setPassword('');
        setMessage('Ingresá tu nueva contraseña para recuperar el acceso.');
      }
      setError('');
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const ready = !supabase || Boolean(session?.user?.isGuest) ||
      Boolean(session?.user?.id && cloudReadyUser === session.user.id);
    if (!ready) return;
    setNeedsProfileSetup(!localStorage.getItem('culina_kitchen_3d_v1'));
    setOnboardingChecked(true);
  }, [session, cloudReadyUser]);

  async function completeProfileSetup() {
    const current = (() => {
      try {
        const raw = localStorage.getItem('culina_kitchen_3d_v1');
        return raw ? JSON.parse(raw) : createDefaultKitchenState();
      } catch {
        return createDefaultKitchenState();
      }
    })();
    const next = changeKitchenProfilePreference(current, selectedProfile);
    saveKitchenState(next);
    setNeedsProfileSetup(false);
    if (supabase && authenticatedUserId && !isGuestSession) {
      try {
        await pushCulinaState(supabase, authenticatedUserId);
      } catch (syncError) {
        console.error('[Culina onboarding sync]', syncError);
        setError('Tu perfil quedó guardado en este dispositivo. La sincronización se reintentará al próximo cambio.');
      }
    }
  }

  const authenticatedUserId = session?.user?.id as string | undefined;
  const isGuestSession = Boolean(session?.user?.isGuest);

  // Restore the account snapshot before mounting App, then keep its local-first
  // storage synchronized in the background. The community channel cache stays local.
  useEffect(() => {
    const client = supabase;
    if (!client || !authenticatedUserId || isGuestSession) return;

    let disposed = false;
    let debounceTimer: number | undefined;
    let syncing = false;
    let syncRequested = false;
    let storagePatched = false;

    const runSync = async () => {
      if (disposed) return;
      if (syncing) {
        syncRequested = true;
        return;
      }

      syncing = true;
      try {
        do {
          syncRequested = false;
          await pushCulinaState(client, authenticatedUserId);
        } while (syncRequested && !disposed);
      } catch (syncError) {
        if (!disposed) {
          setError('No se pudo sincronizar el último cambio. Tus avances locales siguen guardados y volveremos a intentar al próximo cambio.');
          console.error('[Culina cloud sync]', syncError);
        }
      } finally {
        syncing = false;
      }
    };

    const scheduleSync = () => {
      if (disposed || !storagePatched) return;
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void runSync();
      }, 1200);
    };

    const originalSetItem = Storage.prototype.setItem;
    const originalRemoveItem = Storage.prototype.removeItem;

    const installStorageSync = () => {
      if (storagePatched) return;
      storagePatched = true;

      Storage.prototype.setItem = function (key: string, value: string) {
        originalSetItem.call(this, key, value);
        if (
          this === window.localStorage &&
          key.startsWith('culina_') &&
          key !== 'culina_guest_snapshot_v1' && !key.startsWith('culina_account_backup_v1:')
        ) scheduleSync();
      };

      Storage.prototype.removeItem = function (key: string) {
        originalRemoveItem.call(this, key);
        if (
          this === window.localStorage &&
          key.startsWith('culina_') &&
          key !== 'culina_guest_snapshot_v1' && !key.startsWith('culina_account_backup_v1:')
        ) scheduleSync();
      };

    };

    const handleOnline = () => scheduleSync();

    const handleOtherTabStorage = (event: StorageEvent) => {
      if (
        event.storageArea === window.localStorage &&
        (!event.key || (event.key.startsWith('culina_') && event.key !== 'culina_guest_snapshot_v1' && !event.key.startsWith('culina_account_backup_v1:')))
      ) scheduleSync();
    };

    const initializeCloudState = async () => {
      let restoreSucceeded = false;
      try {
        await restoreAndMergeCulinaState(client, authenticatedUserId);
        if (disposed) return;
        restoreSucceeded = true;
        installStorageSync();
        window.addEventListener('storage', handleOtherTabStorage);
      } catch (syncError) {
        if (!disposed) {
          const localOwner = localStorage.getItem('culina_cloud_owner_v1');
          const hasLocalData = Object.keys(readCulinaLocalSnapshot()).length > 0;
          if (localOwner === authenticatedUserId && hasLocalData) {
            // A previously verified session may continue from its own local
            // cache while offline. Never use this fallback for another account
            // or for an unclaimed browser cache.
            restoreSucceeded = true;
            installStorageSync();
            window.addEventListener('storage', handleOtherTabStorage);
            window.addEventListener('online', handleOnline);
            setError('Sin conexión con la nube. Estás usando los datos guardados de esta cuenta en este dispositivo; se sincronizarán al recuperar internet.');
          } else {
            setError('No pudimos recuperar los datos de esta cuenta. Para proteger la privacidad, Culina no mostrará datos locales hasta completar la sincronización. Revisá la conexión y volvé a intentar.');
          }
          console.error('[Culina cloud restore]', syncError);
        }
      } finally {
        if (!disposed && restoreSucceeded) setCloudReadyUser(authenticatedUserId);
      }
    };

    void initializeCloudState();

    return () => {
      disposed = true;
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      window.removeEventListener('storage', handleOtherTabStorage);
      window.removeEventListener('online', handleOnline);
      if (storagePatched) {
        Storage.prototype.setItem = originalSetItem;
        Storage.prototype.removeItem = originalRemoveItem;
      }
    };
  }, [authenticatedUserId, isGuestSession, restoreAttempt]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() || 'Chef' } },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage('Cuenta creada. Revisá tu correo para confirmar la dirección antes de iniciar sesión.');
        } else {
          setMessage('¡Cuenta creada correctamente!');
        }
      } else if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
      } else if (mode === 'recovery') {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setPassword('');
        setMode('login');
        setMessage('Contraseña actualizada. Ya podés iniciar sesión con la nueva contraseña.');
      } else {
        const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        });
        if (authError) throw authError;
        setMessage('Si existe una cuenta con ese correo, recibirás instrucciones para restablecer la contraseña.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo completar la operación.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabase || !authenticatedUserId) return;
    setBusy(true);
    setError('');
    try {
      await pushCulinaState(supabase, authenticatedUserId);
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      const privateKeys: string[] = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith('culina_') && key !== 'culina_guest_snapshot_v1' && !key.startsWith('culina_account_backup_v1:')) privateKeys.push(key);
      }
      privateKeys.forEach((key) => localStorage.removeItem(key));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo cerrar la sesión de forma segura.');
    } finally {
      setBusy(false);
    }
  }

  async function handleExitAfterRestoreFailure() {
    if (!supabase || !authenticatedUserId) return;
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      setBusy(false);
      return;
    }

    const previousOwner = localStorage.getItem('culina_cloud_owner_v1');
    if (previousOwner && previousOwner !== authenticatedUserId) {
      // Preserve the previous account's local cache before isolating it.
      localStorage.setItem(
        `culina_account_backup_v1:${previousOwner}`,
        JSON.stringify(readCulinaLocalSnapshot())
      );
      const privateKeys: string[] = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (key?.startsWith('culina_') && key !== 'culina_guest_snapshot_v1' &&
          !key.startsWith('culina_account_backup_v1:')) privateKeys.push(key);
      }
      privateKeys.forEach((key) => localStorage.removeItem(key));
    }
    // With no previous owner, local data is unclaimed guest progress. Keep it
    // unclaimed rather than assigning it to an account whose cloud restore failed.
    setBusy(false);
  }

  if (checkingSession) {
    return <div className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]">Cargando tu cuenta de Culina…</div>;
  }

  if (!isSupabaseConfigured || !supabase) {
    if (!welcomeStarted) return <WelcomeScreen onContinue={() => setWelcomeStarted(true)} />;
    if (!session) return <AccessScreen onGuest={() => setSession({ user: { isGuest: true } })} />;
    if (!onboardingChecked) return <LoadingScreen />;
    if (needsProfileSetup) return <ProfileSetupScreen selectedProfile={selectedProfile} onSelect={setSelectedProfile} onComplete={completeProfileSetup} />;
    return <><div className="fixed z-50 bottom-3 left-3 right-3 mx-auto max-w-xl rounded-xl border border-amber-500/40 bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] shadow-lg"><strong>Modo local:</strong> tus avances se guardan en este dispositivo.</div><App /></>;
  }

  if (authenticatedUserId && !isGuestSession && cloudReadyUser !== authenticatedUserId) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-6 text-center text-[var(--culina-text-primary)]">
        <div className="w-full max-w-md">
          <p className="text-lg font-semibold">{error ? 'No pudimos recuperar tu espacio' : 'Preparando tu espacio de Culina…'}</p>
          <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">{error || 'Estamos recuperando tus avances de forma segura.'}</p>
          {error && (
            <button type="button" onClick={() => { setError(''); setRestoreAttempt((value) => value + 1); }} className="mt-5 rounded-xl bg-[var(--culina-accent-primary)] px-5 py-3 font-semibold text-white">
              Volver a intentar
            </button>
          )}
          {error && (
            <button type="button" disabled={busy} onClick={handleExitAfterRestoreFailure} className="mt-4 block w-full text-sm font-semibold text-[var(--culina-text-secondary)] disabled:opacity-60">
              Salir sin sincronizar
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!session) {
    if (!welcomeStarted) return <WelcomeScreen onContinue={() => setWelcomeStarted(true)} />;
    return (
      <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-4 py-8 text-[var(--culina-text-primary)]">
        <section className="w-full max-w-md rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-6 shadow-xl">
          <div className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--culina-accent-gold)]">Academia culinaria</p>
            <h1 className="mt-2 text-3xl font-bold">Culina</h1>
            <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">
              {mode === 'signup' ? 'Creá tu cuenta y prepará tu espacio personal.' : mode === 'reset' ? 'Recuperá el acceso a tu cuenta.' : mode === 'recovery' ? 'Elegí una contraseña nueva para tu cuenta.' : 'Ingresá para acceder a tu cuenta.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <label className="block text-sm font-medium">
                Nombre de chef
                <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="Cómo querés que te llamemos" />
              </label>
            )}
            {mode !== 'recovery' && (
              <label className="block text-sm font-medium">
                Correo electrónico
                <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="tu@correo.com" />
              </label>
            )}
            {mode !== 'reset' && (
              <label className="block text-sm font-medium">
                Contraseña
                <input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="Mínimo 6 caracteres" />
              </label>
            )}

            {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">{error}</p>}
            {message && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700">{message}</p>}

            <button disabled={busy} className="w-full rounded-xl bg-[var(--culina-accent-primary)] px-4 py-3 font-semibold text-white disabled:opacity-60">
              {busy ? 'Un momento…' : mode === 'signup' ? 'Crear cuenta' : mode === 'reset' ? 'Enviar instrucciones' : mode === 'recovery' ? 'Guardar nueva contraseña' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="mt-5 flex flex-col gap-3 text-center text-sm">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => { setMode('signup'); setError(''); setMessage(''); }} className="font-semibold text-[var(--culina-accent-primary)]">Crear una cuenta</button>
                <button type="button" onClick={() => { setMode('reset'); setError(''); setMessage(''); }} className="text-[var(--culina-text-secondary)]">Olvidé mi contraseña</button>
              </>
            )}
            {mode !== 'login' && <button type="button" onClick={() => { setMode('login'); setError(''); setMessage(''); }} className="font-semibold text-[var(--culina-accent-primary)]">Volver a iniciar sesión</button>}
            <button type="button" disabled={busy} onClick={() => {
              const owner = localStorage.getItem('culina_cloud_owner_v1');
              if (owner) {
                const snapshot = readCulinaLocalSnapshot();
                localStorage.setItem(`culina_account_backup_v1:${owner}`, JSON.stringify(snapshot));
                const privateKeys: string[] = [];
                for (let index = 0; index < localStorage.length; index += 1) {
                  const key = localStorage.key(index);
                  if (key?.startsWith('culina_') && key !== 'culina_cloud_owner_v1' &&
                    key !== 'culina_guest_snapshot_v1' && !key.startsWith('culina_account_backup_v1:')) privateKeys.push(key);
                }
                privateKeys.forEach((key) => localStorage.removeItem(key));
                localStorage.removeItem('culina_cloud_owner_v1');
                try {
                  const guestSnapshot = JSON.parse(localStorage.getItem('culina_guest_snapshot_v1') || '{}') as Record<string, string>;
                  for (const [key, value] of Object.entries(guestSnapshot)) {
                    if (key.startsWith('culina_') && typeof value === 'string') localStorage.setItem(key, value);
                  }
                } catch {
                  localStorage.removeItem('culina_guest_snapshot_v1');
                }
              }
              setSession({ user: { isGuest: true } });
            }} className="rounded-xl border border-[var(--culina-border)] px-4 py-3 text-[var(--culina-text-secondary)] disabled:opacity-60">Continuar sin cuenta por ahora</button>
          </div>
          <p className="mt-5 text-center text-xs text-[var(--culina-text-muted)]">Podés continuar como invitado. Tus datos locales no se borran.</p>
        </section>
      </main>
    );
  }

  if (!onboardingChecked) return <LoadingScreen />;
  if (needsProfileSetup) return <ProfileSetupScreen selectedProfile={selectedProfile} onSelect={setSelectedProfile} onComplete={completeProfileSetup} />;

  const isGuest = Boolean(session.user?.isGuest);
  return (
    <>
      {error && (
        <div role="status" className="fixed bottom-3 left-3 right-3 z-[60] mx-auto max-w-xl rounded-xl border border-amber-500/40 bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] shadow-lg">
          {error}
        </div>
      )}
      {!isGuest && (
        <div className="fixed right-3 top-3 z-50 flex items-center gap-2 rounded-full border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] px-3 py-2 text-xs shadow-md">
          <span className="max-w-[45vw] truncate text-[var(--culina-text-secondary)]">{session.user?.email}</span>
          <button type="button" disabled={busy} onClick={handleSignOut} className="font-semibold text-[var(--culina-accent-primary)]">Salir</button>
        </div>
      )}
      <App />
    </>
  );
}
