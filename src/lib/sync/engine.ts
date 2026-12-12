import { canonical, threeWayMerge } from './merge';
import { scopedKey } from './personalStorage';

/** Versión de la estructura de los documentos guardados en la nube. */
export const SCHEMA_VERSION = 1;

export interface DocSpec {
  /** Nombre del documento en la nube. */
  name: string;
  /** Clave de almacenamiento local original. */
  storageKey: string;
  createDefault: () => unknown;
  validate: (data: unknown) => boolean;
  /** Impide que un estado vacío reemplace datos existentes en la nube. */
  guardEmpty: boolean;
  /** Cuenta como "progreso de invitado" al ofrecer la migración. */
  meaningful: boolean;
}

export interface RemoteDoc {
  key: string;
  data: unknown;
  schema_version: number;
  revision: number;
}

export interface RemoteStore {
  fetchAll(userId: string): Promise<RemoteDoc[]>;
  /** `expectedRevision` 0 = todavía no existe. Devuelve false si hay conflicto. */
  write(userId: string, key: string, data: unknown, expectedRevision: number): Promise<boolean>;
}

export interface KVStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'offline' | 'error';

interface DocMeta {
  rev: number;
  base?: string;
  /** Último envío sin respuesta confirmada. */
  inflight?: string;
}

interface SyncMeta {
  hydrated: boolean;
  docs: Record<string, DocMeta>;
  allowEmpty: string[];
}

const VOLATILE = new Set([
  'updatedAt',
  'lastUpdatedAt',
  'lastLocalChangeAt',
  'cloudSyncMeta',
  'cloudSyncRevision',
  'dateKey',
  'dailyActivity',
]);

function stripVolatile(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !VOLATILE.has(k))
        .map(([k, v]) => [k, stripVolatile(v)])
    );
  }
  return value;
}

export function isPristine(spec: DocSpec, data: unknown): boolean {
  return canonical(stripVolatile(data)) === canonical(stripVolatile(spec.createDefault()));
}

function parse(raw: string | null | undefined): unknown {
  if (raw === null || raw === undefined) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function hasMeaningfulData(
  specs: DocSpec[],
  store: KVStore,
  ownerId: string | null
): boolean {
  return specs.some((spec) => {
    if (!spec.meaningful) return false;
    const data = parse(store.getItem(scopedKey(ownerId, spec.storageKey)));
    return data !== undefined && spec.validate(data) && !isPristine(spec, data);
  });
}

/**
 * Traslada el progreso del invitado a la cuenta. Se copia y verifica todo
 * antes de borrar el original.
 */
export function moveGuestData(storageKeys: string[], store: KVStore, userId: string): void {
  const moved: string[] = [];
  for (const key of storageKeys) {
    const value = store.getItem(key);
    if (value === null) continue;
    store.setItem(scopedKey(userId, key), value);
    if (store.getItem(scopedKey(userId, key)) !== value) {
      throw new Error('No se pudo copiar el progreso de invitado.');
    }
    moved.push(key);
  }
  moved.forEach((key) => store.removeItem(key));
}


/**
 * Combina el progreso invitado con el estado ya descargado de una cuenta.
 * Primero calcula y valida todas las copias; después escribe y verifica todas;
 * recién entonces elimina las claves originales del invitado.
 */
const GUEST_MERGE_JOURNAL = 'culina_guest_merge_journal_v1';

interface GuestMergeWrite {
  source: string;
  target: string;
  value: string;
}

interface GuestMergeJournal {
  version: 1;
  userId: string;
  writes: GuestMergeWrite[];
}

/**
 * Reanuda una migración interrumpida. El diario contiene los valores finales
 * exactos, por lo que repetir una escritura nunca vuelve a sumar recompensas.
 * Debe ejecutarse antes de hidratar la cuenta o decidir si hay datos invitados.
 */
export function recoverGuestMerge(store: KVStore, userId: string): boolean {
  const journalKey = `${GUEST_MERGE_JOURNAL}:${userId}`;
  const raw = store.getItem(journalKey);
  if (raw === null) return false;

  const journal = parse(raw) as GuestMergeJournal | undefined;
  if (
    !journal ||
    journal.version !== 1 ||
    journal.userId !== userId ||
    !Array.isArray(journal.writes) ||
    !journal.writes.every(
      (write) =>
        write &&
        typeof write.source === 'string' &&
        typeof write.target === 'string' &&
        typeof write.value === 'string' &&
        write.target === scopedKey(userId, write.source)
    )
  ) {
    throw new Error('El registro de recuperación de la migración no es válido. Se conservaron los datos.');
  }

  // Repetir estas escrituras es seguro: se reutiliza el resultado ya calculado.
  for (const write of journal.writes) {
    store.setItem(write.target, write.value);
    if (store.getItem(write.target) !== write.value) {
      throw new Error('No se pudo recuperar la copia combinada. Se conservaron los datos originales.');
    }
  }
  for (const write of journal.writes) store.removeItem(write.source);
  store.removeItem(journalKey);
  return true;
}

/**
 * Combina el progreso invitado con el estado ya descargado de una cuenta.
 * Primero guarda un diario recuperable; luego copia y verifica todo; al final
 * elimina las claves invitadas y borra el diario.
 */
export function mergeGuestData(
  specs: DocSpec[],
  localOnlyKeys: string[],
  store: KVStore,
  userId: string
): void {
  // Si una ejecución anterior quedó interrumpida, terminarla antes de empezar otra.
  recoverGuestMerge(store, userId);

  const writes: GuestMergeWrite[] = [];

  for (const spec of specs) {
    const guestRaw = store.getItem(spec.storageKey);
    if (guestRaw === null) continue;
    const guest = parse(guestRaw);
    if (guest === undefined || !spec.validate(guest)) {
      throw new Error(`El progreso invitado "${spec.name}" no es válido; no se modificó.`);
    }

    const target = scopedKey(userId, spec.storageKey);
    const accountRaw = store.getItem(target);
    const account = accountRaw === null ? spec.createDefault() : parse(accountRaw);
    if (account === undefined || !spec.validate(account)) {
      throw new Error(`El progreso de la cuenta "${spec.name}" no es válido; no se modificó.`);
    }

    const merged = threeWayMerge(spec.createDefault(), guest, account);
    if (!spec.validate(merged)) {
      throw new Error(`No se pudo combinar "${spec.name}" de forma segura.`);
    }
    writes.push({ source: spec.storageKey, target, value: JSON.stringify(merged) });
  }

  // Los datos locales no sincronizados no tienen una regla de combinación conocida.
  for (const key of localOnlyKeys) {
    const guestRaw = store.getItem(key);
    if (guestRaw === null) continue;
    const target = scopedKey(userId, key);
    const accountRaw = store.getItem(target);
    if (accountRaw !== null && accountRaw !== guestRaw) {
      throw new Error(`Hay datos locales en conflicto en "${key}". No se borró ninguna copia.`);
    }
    writes.push({ source: key, target, value: guestRaw });
  }

  if (writes.length === 0) return;

  const journalKey = `${GUEST_MERGE_JOURNAL}:${userId}`;
  const journal: GuestMergeJournal = { version: 1, userId, writes };
  // localStorage guarda cada valor de forma atómica: si esto falla, no se tocó
  // ninguna copia; si funciona, cualquier cierre posterior puede recuperarse.
  store.setItem(journalKey, JSON.stringify(journal));
  if (store.getItem(journalKey) !== JSON.stringify(journal)) {
    throw new Error('No se pudo preparar la migración. El progreso original sigue intacto.');
  }

  recoverGuestMerge(store, userId);
}

export class SyncEngine {
  /** Documentos que no se tocan: versión más nueva o datos remotos inválidos. */
  private blocked = new Set<string>();
  private conflicted = new Set<string>();

  constructor(
    readonly userId: string,
    private remote: RemoteStore,
    private specs: DocSpec[],
    private store: KVStore
  ) {}

  private readMeta(): SyncMeta {
    const meta = parse(this.store.getItem(scopedKey(this.userId, '__sync'))) as SyncMeta | undefined;
    return meta && meta.docs
      ? { ...meta, allowEmpty: meta.allowEmpty || [] }
      : { hydrated: false, docs: {}, allowEmpty: [] };
  }

  private writeMeta(meta: SyncMeta): void {
    this.store.setItem(scopedKey(this.userId, '__sync'), JSON.stringify(meta));
  }

  private setDoc(name: string, doc: DocMeta): void {
    const meta = this.readMeta();
    meta.docs[name] = doc;
    meta.allowEmpty = meta.allowEmpty.filter((n) => n !== name);
    this.writeMeta(meta);
  }

  private read(spec: DocSpec): unknown {
    return parse(this.store.getItem(scopedKey(this.userId, spec.storageKey)));
  }

  private write(spec: DocSpec, data: unknown): void {
    this.store.setItem(scopedKey(this.userId, spec.storageKey), JSON.stringify(data));
  }

  /** true si la cuenta ya se descargó alguna vez en este dispositivo. */
  isHydrated(): boolean {
    return this.readMeta().hydrated;
  }

  hasRemoteConflicts(): boolean {
    return this.conflicted.size > 0;
  }

  /**
   * Descarga la cuenta y la combina con la copia local. Solo debe llamarse con
   * la app desmontada: modifica el almacenamiento que la app tiene en memoria.
   */
  async hydrate(): Promise<{ remoteEmpty: boolean }> {
    const rows = await this.remote.fetchAll(this.userId);
    this.blocked.clear();
    this.conflicted.clear();

    for (const row of rows) {
      const spec = this.specs.find((s) => s.name === row.key);
      if (!spec) continue;
      if (row.schema_version > SCHEMA_VERSION || !spec.validate(row.data)) {
        this.blocked.add(spec.name);
        continue;
      }
      const known = this.readMeta().docs[spec.name];
      const local = this.read(spec);
      const remoteText = canonical(row.data);
      let next: unknown = row.data;

      if (local !== undefined && spec.validate(local)) {
        const localText = canonical(local);
        const base = known?.base ?? known?.inflight;
        if (known?.inflight === remoteText) next = local;
        else if (base === undefined) {
          next = isPristine(spec, local)
            ? row.data
            : threeWayMerge(spec.createDefault(), local, row.data);
        } else if (localText !== base) {
          const wouldErase =
            spec.guardEmpty && isPristine(spec, local) && !isPristine(spec, parse(base));
          if (!wouldErase) next = threeWayMerge(parse(base), local, row.data);
        }
      }
      this.write(spec, next);
      this.setDoc(spec.name, { rev: row.revision, base: remoteText });
    }

    const meta = this.readMeta();
    meta.hydrated = true;
    this.writeMeta(meta);
    return { remoteEmpty: rows.length === 0 };
  }

  /** Documentos con cambios locales que corresponde subir. */
  dirtyDocs(): DocSpec[] {
    const meta = this.readMeta();
    return this.specs.filter((spec) => {
      if (this.blocked.has(spec.name)) return false;
      const local = this.read(spec);
      if (local === undefined || !spec.validate(local)) return false;
      const known = meta.docs[spec.name];
      if (!known?.base) return !isPristine(spec, local);
      if (canonical(local) === known.base) return false;
      if (
        spec.guardEmpty &&
        !meta.allowEmpty.includes(spec.name) &&
        isPristine(spec, local) &&
        !isPristine(spec, parse(known.base))
      ) {
        return false;
      }
      return true;
    });
  }

  /** El usuario pidió reiniciar sus datos: ahí sí se puede subir un estado vacío. */
  allowEmptyOnce(): void {
    const meta = this.readMeta();
    meta.allowEmpty = this.specs.map((s) => s.name);
    this.writeMeta(meta);
  }

  /** Sube los cambios pendientes. Lanza error si falla la red o el servidor. */
  async push(): Promise<void> {
    // Sin una descarga previa no se puede saber qué hay en la nube.
    if (!this.isHydrated()) return;
    for (const spec of this.dirtyDocs()) {
      if (this.conflicted.has(spec.name)) continue;
      const data = this.read(spec);
      const sent = canonical(data);
      const known = this.readMeta().docs[spec.name] ?? { rev: 0 };
      this.setDocKeepingFlags(spec.name, { ...known, inflight: sent });

      if (await this.remote.write(this.userId, spec.name, data, known.rev)) {
        this.setDoc(spec.name, { rev: known.rev + 1, base: sent });
        continue;
      }

      const row = (await this.remote.fetchAll(this.userId)).find((r) => r.key === spec.name);
      const remoteText = row ? canonical(row.data) : undefined;
      if (row && (remoteText === sent || remoteText === known.inflight)) {
        // Era un envío nuestro cuya respuesta se perdió.
        this.setDocKeepingFlags(spec.name, { rev: row.revision, base: remoteText });
      } else {
        this.setDocKeepingFlags(spec.name, known);
        this.conflicted.add(spec.name);
      }
    }
  }

  private setDocKeepingFlags(name: string, doc: DocMeta): void {
    const meta = this.readMeta();
    meta.docs[name] = doc;
    this.writeMeta(meta);
  }

  /** true si otro dispositivo guardó una versión más nueva. */
  async checkRemote(): Promise<boolean> {
    const rows = await this.remote.fetchAll(this.userId);
    const meta = this.readMeta();
    return rows.some(
      (row) =>
        this.specs.some((s) => s.name === row.key) &&
        !this.blocked.has(row.key) &&
        row.revision > (meta.docs[row.key]?.rev ?? 0)
    );
  }

  /** Borra la copia local de la cuenta. Solo si no queda nada por subir. */
  purgeIfClean(): boolean {
    if (!this.isHydrated() || this.dirtyDocs().length > 0 || this.blocked.size > 0) return false;
    for (const spec of this.specs) {
      this.store.removeItem(scopedKey(this.userId, spec.storageKey));
    }
    this.store.removeItem(scopedKey(this.userId, '__sync'));
    return true;
  }
}
