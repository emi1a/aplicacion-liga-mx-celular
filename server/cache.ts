export interface Cached<T> {
  value: T;
  fetchedAt: number;
  /** true cuando la recarga falló y se devuelve el último valor conocido. */
  stale: boolean;
}

interface Entry {
  value: unknown;
  fetchedAt: number;
  retryAt: number;
}

/** El TTL se evalúa al leer, así puede depender del valor (en vivo, futuro, finalizado…). */
export type Ttl<T> = number | ((value: T) => number);

const RETRY_AFTER_ERROR_MS = 5_000;

export class TtlCache {
  readonly #entries = new Map<string, Entry>();
  readonly #inFlight = new Map<string, Promise<unknown>>();
  readonly #maxEntries: number;
  readonly #now: () => number;

  constructor(options: { maxEntries?: number; now?: () => number } = {}) {
    this.#maxEntries = options.maxEntries ?? 300;
    this.#now = options.now ?? Date.now;
  }

  async get<T>(key: string, ttl: Ttl<T>, load: () => Promise<T>): Promise<Cached<T>> {
    const entry = this.#entries.get(key);
    if (entry) {
      const value = entry.value as T;
      const maxAge = typeof ttl === 'function' ? ttl(value) : ttl;
      if (this.#now() - entry.fetchedAt < maxAge) {
        return { value, fetchedAt: entry.fetchedAt, stale: false };
      }
      if (this.#now() < entry.retryAt) return { value, fetchedAt: entry.fetchedAt, stale: true };
    }

    try {
      const value = await this.#loadOnce(key, load);
      const fresh = this.#entries.get(key);
      return { value, fetchedAt: fresh?.fetchedAt ?? this.#now(), stale: false };
    } catch (error) {
      if (!entry) throw error;
      entry.retryAt = this.#now() + RETRY_AFTER_ERROR_MS;
      return { value: entry.value as T, fetchedAt: entry.fetchedAt, stale: true };
    }
  }

  /** Varias peticiones simultáneas comparten una sola llamada a la API externa. */
  #loadOnce<T>(key: string, load: () => Promise<T>): Promise<T> {
    const pending = this.#inFlight.get(key);
    if (pending) return pending as Promise<T>;

    const promise = load()
      .then((value) => {
        this.#store(key, value);
        return value;
      })
      .finally(() => this.#inFlight.delete(key));
    this.#inFlight.set(key, promise);
    return promise;
  }

  #store(key: string, value: unknown): void {
    this.#entries.delete(key);
    this.#entries.set(key, { value, fetchedAt: this.#now(), retryAt: 0 });
    if (this.#entries.size > this.#maxEntries) {
      const oldest = this.#entries.keys().next().value;
      if (oldest !== undefined) this.#entries.delete(oldest);
    }
  }
}
