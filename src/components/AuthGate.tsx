import { FormEvent, useEffect, useState } from 'react';
import App from '../App';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'reset';

export function AuthGate() {
  const [session, setSession] = useState<any>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(supabase));
  const [mode, setMode] = useState<AuthMode>('login');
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

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setError('');
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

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
      } else {
        const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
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
    if (!supabase) return;
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    setBusy(false);
  }

  if (checkingSession) {
    return <div className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] text-[var(--culina-text-primary)]">Cargando tu cuenta de Culina…</div>;
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <>
        <div className="fixed z-50 bottom-3 left-3 right-3 mx-auto max-w-xl rounded-xl border border-amber-500/40 bg-[var(--culina-bg-surface)] p-3 text-sm text-[var(--culina-text-primary)] shadow-lg">
          <strong>Modo local:</strong> las cuentas todavía no están configuradas. Podés seguir usando Culina; tus avances continúan guardándose en este dispositivo.
        </div>
        <App />
      </>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen grid place-items-center bg-[var(--culina-bg-canvas)] px-4 py-8 text-[var(--culina-text-primary)]">
        <section className="w-full max-w-md rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-surface)] p-6 shadow-xl">
          <div className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--culina-accent-gold)]">Academia culinaria</p>
            <h1 className="mt-2 text-3xl font-bold">Culina</h1>
            <p className="mt-2 text-sm text-[var(--culina-text-secondary)]">
              {mode === 'signup' ? 'Creá tu cuenta y prepará tu espacio personal.' : mode === 'reset' ? 'Recuperá el acceso a tu cuenta.' : 'Ingresá para acceder a tu cuenta.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <label className="block text-sm font-medium">
                Nombre de chef
                <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="Cómo querés que te llamemos" />
              </label>
            )}
            <label className="block text-sm font-medium">
              Correo electrónico
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="tu@correo.com" />
            </label>
            {mode !== 'reset' && (
              <label className="block text-sm font-medium">
                Contraseña
                <input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="mt-1 w-full rounded-xl border border-[var(--culina-border)] bg-[var(--culina-bg-canvas)] px-3 py-3 outline-none focus:ring-2 focus:ring-[var(--culina-accent-primary)]" placeholder="Mínimo 6 caracteres" />
              </label>
            )}

            {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">{error}</p>}
            {message && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700">{message}</p>}

            <button disabled={busy} className="w-full rounded-xl bg-[var(--culina-accent-primary)] px-4 py-3 font-semibold text-white disabled:opacity-60">
              {busy ? 'Un momento…' : mode === 'signup' ? 'Crear cuenta' : mode === 'reset' ? 'Enviar instrucciones' : 'Iniciar sesión'}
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
            <button type="button" onClick={() => { setSession({ user: { isGuest: true } }); }} className="rounded-xl border border-[var(--culina-border)] px-4 py-3 text-[var(--culina-text-secondary)]">Continuar sin cuenta por ahora</button>
          </div>
          <p className="mt-5 text-center text-xs text-[var(--culina-text-muted)]">Podés continuar como invitado. Tus datos locales no se borran.</p>
        </section>
      </main>
    );
  }

  const isGuest = Boolean(session.user?.isGuest);
  return (
    <>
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
