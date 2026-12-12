/**
 * Único punto de acceso a los datos personales guardados en el dispositivo.
 *
 * - Invitado: usa las claves originales (`culina_*`), así el progreso que ya
 *   existía en el dispositivo se conserva sin conversiones.
 * - Cuenta: usa `u:<id>:culina_*`, así ninguna cuenta ve datos de otra.
 *
 * Sin imports a propósito: lo usan todos los módulos de almacenamiento.
 */

let owner: string | null = null;
let listener: ((key: string) => void) | null = null;

export function scopedKey(ownerId: string | null, key: string): string {
  return ownerId ? `u:${ownerId}:${key}` : key;
}

/** Solo debe llamarse con la app desmontada (ver AuthGate). */
export function setStorageOwner(ownerId: string | null): void {
  owner = ownerId;
}

export function onPersonalWrite(fn: ((key: string) => void) | null): void {
  listener = fn;
}

export const personalStorage = {
  getItem(key: string): string | null {
    return localStorage.getItem(scopedKey(owner, key));
  },
  setItem(key: string, value: string): void {
    const fullKey = scopedKey(owner, key);
    const previous = localStorage.getItem(fullKey);
    localStorage.setItem(fullKey, value);
    if (previous !== value) listener?.(key);
  },
};
