import { describe, expect, it, vi } from 'vitest';
import type { Match } from '../shared/types.ts';
import { TtlCache } from '../server/cache.ts';
import { detailTtl } from '../server/ttl.ts';

function setup() {
  const clock = { now: 1_000_000 };
  return { clock, cache: new TtlCache({ now: () => clock.now, maxEntries: 2 }) };
}

describe('TtlCache', () => {
  it('reutiliza el valor hasta que vence el TTL', async () => {
    const { clock, cache } = setup();
    const load = vi.fn().mockResolvedValueOnce('uno').mockResolvedValueOnce('dos');
    expect((await cache.get('k', 20_000, load)).value).toBe('uno');
    clock.now += 19_999;
    expect(await cache.get('k', 20_000, load)).toMatchObject({ value: 'uno', fetchedAt: 1_000_000 });
    expect(load).toHaveBeenCalledTimes(1);
    clock.now += 1;
    expect(await cache.get('k', 20_000, load)).toMatchObject({ value: 'dos', fetchedAt: 1_020_000 });
  });

  it('comparte una sola carga entre peticiones simultáneas', async () => {
    const { cache } = setup();
    const load = vi.fn(async () => 'x');
    await Promise.all([cache.get('k', 1_000, load), cache.get('k', 1_000, load), cache.get('k', 1_000, load)]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('si la fuente falla devuelve el último valor y espera antes de reintentar', async () => {
    const { clock, cache } = setup();
    await cache.get('k', 1_000, async () => 'viejo');
    clock.now += 2_000;
    const failing = vi.fn().mockRejectedValue(new Error('caída'));
    expect(await cache.get('k', 1_000, failing)).toEqual({ value: 'viejo', fetchedAt: 1_000_000, stale: true });
    await cache.get('k', 1_000, failing);
    expect(failing).toHaveBeenCalledTimes(1);
    clock.now += 5_000;
    expect(await cache.get('k', 1_000, async () => 'nuevo')).toMatchObject({ value: 'nuevo', stale: false });
  });

  it('propaga el error si no hay nada guardado y no guarda la falla', async () => {
    const { cache } = setup();
    await expect(cache.get('k', 1_000, () => Promise.reject(new Error('caída')))).rejects.toThrow('caída');
    expect((await cache.get('k', 1_000, async () => 'ok')).value).toBe('ok');
  });

  it('acepta un TTL que depende del valor', async () => {
    const { clock, cache } = setup();
    const ttl = (value: string) => (value === 'final' ? 60_000 : 1_000);
    const load = vi.fn().mockResolvedValueOnce('vivo').mockResolvedValue('final');
    await cache.get('k', ttl, load);
    clock.now += 2_000;
    await cache.get('k', ttl, load);
    clock.now += 2_000;
    await cache.get('k', ttl, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('descarta lo más antiguo al llenarse', async () => {
    const { cache } = setup();
    for (const key of ['a', 'b', 'c']) await cache.get(key, 1_000, async () => key);
    const load = vi.fn(async () => 'otra vez');
    await cache.get('c', 1_000, load);
    expect(load).not.toHaveBeenCalled();
    await cache.get('a', 1_000, load);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('detailTtl', () => {
  const now = Date.parse('2027-01-09T00:00:00Z');
  const match = (status: Match['status'], minutes = 0) =>
    ({ status, kickoff: new Date(now + minutes * 60_000).toISOString() }) as Match;

  it.each([
    ['en vivo', match('live'), 20_000],
    ['medio tiempo', match('halftime'), 20_000],
    ['por iniciar en 89 min', match('scheduled', 89), 20_000],
    ['futuro', match('scheduled', 91), 300_000],
    ['retrasado sin comenzar', match('scheduled', -5), 20_000],
    ['finalizado', match('finished'), 3_600_000],
  ])('%s', (_name, value, expected) => expect(detailTtl(value, now)).toBe(expected));
});
