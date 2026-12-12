import { useAccount } from './AccountContext';

const STATUS_TEXT = {
  synced: 'Todo guardado en tu cuenta.',
  pending: 'Hay cambios esperando para subir.',
  syncing: 'Guardando en tu cuenta…',
  offline: 'Sin conexión. Tus avances quedan en este dispositivo y se subirán después.',
  error: 'No se pudo sincronizar. Se volverá a intentar automáticamente.',
} as const;

export function AccountCard() {
  const account = useAccount();
  const button =
    'min-h-[44px] shrink-0 rounded-xl border border-[var(--culina-border)] px-4 py-2 text-sm font-semibold text-[var(--culina-accent-primary)]';

  return (
    <section
      aria-label="Cuenta"
      className="flex flex-col gap-3 rounded-2xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[var(--culina-text-primary)]">
          {account.mode === 'user' ? account.email : account.mode === 'guest' ? 'Estás usando Culina como invitado' : 'Modo local'}
        </p>
        <p role="status" className="text-xs text-[var(--culina-text-secondary)]">
          {account.mode === 'user'
            ? STATUS_TEXT[account.syncStatus]
            : account.mode === 'guest'
              ? 'Tu progreso está guardado en este dispositivo. Vinculá un correo para conservarlo y usarlo en otros dispositivos.'
              : 'Las cuentas todavía no están configuradas. Tu progreso se guarda en este dispositivo.'}
        </p>
      </div>
      {account.mode === 'user' && (
        <button type="button" onClick={account.signOut} className={button}>
          Cerrar sesión
        </button>
      )}
      {account.mode === 'guest' && (
        <button type="button" onClick={account.openAccess} className={button}>
          Guardar mi progreso en una cuenta
        </button>
      )}
    </section>
  );
}
