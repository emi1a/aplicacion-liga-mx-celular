import { NotFoundError } from '../http.ts';
import { ID_PREFIX } from './api-football.ts';
import type { MatchProvider } from './provider.ts';

/** Usa la fuente principal y, si falla, la de respaldo. */
export class FallbackProvider implements MatchProvider {
  readonly #espn: MatchProvider;
  readonly #apiFootball: MatchProvider;
  readonly #order: MatchProvider[];

  constructor(espn: MatchProvider, apiFootball: MatchProvider, preferApiFootball: boolean) {
    this.#espn = espn;
    this.#apiFootball = apiFootball;
    this.#order = preferApiFootball ? [apiFootball, espn] : [espn, apiFootball];
  }

  async #first<T>(call: (provider: MatchProvider) => Promise<T>): Promise<T> {
    let lastError: unknown;
    for (const provider of this.#order) {
      try {
        return await call(provider);
      } catch (error) {
        // Que falte un elemento no es una caída, salvo que lo conozca la otra fuente.
        if (!(error instanceof NotFoundError)) console.warn('[fuente de datos]', String(error));
        lastError = error;
      }
    }
    throw lastError;
  }

  getToday() {
    return this.#first((provider) => provider.getToday());
  }
  getRounds() {
    return this.#first((provider) => provider.getRounds());
  }
  getRound(id: string) {
    return this.#first((provider) => provider.getRound(id));
  }
  getStandings() {
    return this.#first((provider) => provider.getStandings());
  }
  /** Cada fuente tiene sus propios ids de partido. */
  getMatch(id: string) {
    return (id.startsWith(ID_PREFIX) ? this.#apiFootball : this.#espn).getMatch(id);
  }
}
