/**
 * Fusión a tres bandas (base = última versión sincronizada). Si solo un lado
 * cambió un dato se respeta ese cambio, incluidas las eliminaciones.
 */

type Json = unknown;
type Obj = Record<string, Json>;

const isObj = (v: Json): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** JSON con claves ordenadas: Postgres `jsonb` no conserva el orden. */
export function canonical(value: Json): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v ?? null)).join(',')}]`;
  if (isObj(value)) {
    return `{${Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const same = (a: Json, b: Json) =>
  a === undefined || b === undefined ? a === b : canonical(a) === canonical(b);

function identity(item: Json): string {
  if (isObj(item)) {
    for (const field of ['id', 'instanceId', 'dateKey']) {
      if (typeof item[field] === 'string') return `${field}:${item[field] as string}`;
    }
  }
  return canonical(item);
}

function mergeArrays(base: Json[], local: Json[], remote: Json[]): Json[] {
  const b = new Map(base.map((i) => [identity(i), i]));
  const l = new Map(local.map((i) => [identity(i), i]));
  const r = new Map(remote.map((i) => [identity(i), i]));
  // Primero el orden local; luego lo que solo existe en remoto.
  const ids = [...new Set([...l.keys(), ...r.keys()])];
  const result: Json[] = [];
  for (const id of ids) {
    const merged = threeWayMerge(b.get(id), l.get(id), r.get(id));
    if (merged !== undefined) result.push(merged);
  }
  return result;
}

export function threeWayMerge(base: Json, local: Json, remote: Json, field = ''): Json {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote;
  if (same(remote, base)) return local;
  if (local === undefined) return remote;
  if (remote === undefined) return local;

  if (Array.isArray(local) && Array.isArray(remote)) {
    return mergeArrays(Array.isArray(base) ? base : [], local, remote);
  }
  if (isObj(local) && isObj(remote)) {
    // Contadores diarios: nunca mezclar los de dos días distintos.
    if (
      typeof local.dateKey === 'string' &&
      typeof remote.dateKey === 'string' &&
      local.dateKey !== remote.dateKey
    ) {
      return local.dateKey > remote.dateKey ? local : remote;
    }
    const b = isObj(base) ? base : {};
    const result: Obj = {};
    for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const merged = threeWayMerge(b[key], local[key], remote[key], key);
      if (merged !== undefined) result[key] = merged;
    }
    return result;
  }
  if (typeof local === 'number' && typeof remote === 'number') {
    // El saldo se gasta y se gana: se suman los cambios de ambos lados.
    if (field === 'culicoins' && typeof base === 'number') {
      return Math.max(0, local + remote - base);
    }
    return Math.max(local, remote);
  }
  return local; // cambio local pendiente
}
