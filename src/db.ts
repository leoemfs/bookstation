/** Armazenamento local em IndexedDB (chave → valor), com localStorage como reserva. Base copiada do CP Hub. */
const DB_NAME = 'bookstation';
const STORE = 'kv';
const RESERVA = 'bookstation:kv:';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB indisponível'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => (dbPromise = null));
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export async function dbGet<T>(key: string): Promise<T | undefined> {
  // a reserva só existe se a última gravação no banco falhou: quando está lá, é a mais nova
  try {
    const raw = localStorage.getItem(RESERVA + key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    /* reserva estragada: vale a do banco */
  }
  try {
    return (await run('readonly', (s) => s.get(key))) as T | undefined;
  } catch {
    return undefined;
  }
}

/* Chaves soltas (arquivos das imagens): só no banco. A reserva é pequena e fica para o texto. Aqui o erro chega a quem chamou. */
export const dbLer = <T>(key: string) => run('readonly', (s) => s.get(key)) as Promise<T | undefined>;
/** Grava tudo ou nada. */
export const dbPor = (pares: [chave: string, valor: unknown][]) => (pares.length ? run('readwrite', (s) => pares.map(([k, v]) => s.put(v, k))[pares.length - 1]) : Promise.resolve(undefined));
export const dbApagar = (chaves: string[]) => (chaves.length ? run('readwrite', (s) => chaves.map((k) => s.delete(k))[chaves.length - 1]) : Promise.resolve(undefined));
/** Chaves que começam com `prefixo`. */
export const dbChaves = async (prefixo: string) => (await run('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(prefixo, `${prefixo}\uffff`)))).map(String);

/** Grava no banco principal; se falhar, na reserva (e devolve 'reserva' para avisar). */
export async function dbSet(key: string, value: unknown): Promise<'ok' | 'reserva'> {
  try {
    await run('readwrite', (s) => s.put(value, key));
  } catch {
    localStorage.setItem(RESERVA + key, JSON.stringify(value));
    return 'reserva';
  }
  try {
    localStorage.removeItem(RESERVA + key);
  } catch {
    /* ignora */
  }
  return 'ok';
}

const EMERGENCIA = 'bookstation:emergencia';

/** Cópia gravada na hora (síncrona) quando o app vai fechar: não depende do banco terminar a tempo. */
export function gravarEmergencia(valor: unknown): void {
  try {
    localStorage.setItem(EMERGENCIA, JSON.stringify(valor));
  } catch {
    /* sem espaço: fica só o banco */
  }
}

/** Lê e apaga a cópia de emergência. */
export function lerEmergencia(): unknown {
  try {
    const raw = localStorage.getItem(EMERGENCIA);
    localStorage.removeItem(EMERGENCIA);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

/** Pede ao navegador para não apagar os dados sozinho quando faltar espaço. */
export function pedirPersistencia(): void {
  try {
    navigator.storage?.persist?.();
  } catch {
    /* ignora */
  }
}

export async function espacoUsado(): Promise<number | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage ?? null;
  } catch {
    return null;
  }
}
