import type { SyncEngine, SyncStatus } from './engine';

const DEBOUNCE_MS = 1500;
const MAX_RETRY_MS = 60_000;

/** Agrupa cambios (debounce), evita envíos en paralelo y reintenta con espera. */
export function createScheduler(
  engine: SyncEngine,
  onChange: (status: SyncStatus, remoteChanges: boolean) => void
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let retryMs = 2000;
  let remoteChanges = false;
  let stopped = false;

  const report = (status: SyncStatus) => {
    if (!stopped) onChange(status, remoteChanges || engine.hasRemoteConflicts());
  };

  const schedule = (delay = DEBOUNCE_MS) => {
    if (stopped) return;
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), delay);
  };

  async function run(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      report('offline');
      return;
    }
    report('syncing');
    try {
      if (!engine.isHydrated()) throw new Error('Falta la descarga inicial');
      await engine.push();
      retryMs = 2000;
      report(engine.dirtyDocs().length ? 'pending' : 'synced');
    } catch (error) {
      console.warn('Culina: no se pudo sincronizar', error);
      report(navigator.onLine === false ? 'offline' : 'error');
      schedule(retryMs);
      retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
    }
  }

  function flush(): Promise<void> {
    clearTimeout(timer);
    if (running) return running.then(() => (stopped ? undefined : flush()));
    if (stopped) return Promise.resolve();
    running = run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    changed() {
      report('pending');
      schedule();
    },
    flush,
    async refresh() {
      try {
        remoteChanges = await engine.checkRemote();
      } catch {
        // Sin conexión: se intenta de nuevo más tarde.
      }
      await flush();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
