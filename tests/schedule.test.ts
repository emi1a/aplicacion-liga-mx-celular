import { describe, expect, it } from 'vitest';
import type { Match } from '../shared/types.ts';
import { TtlCache } from '../server/cache.ts';
import { EspnProvider, groupIntoRounds } from '../server/providers/espn.ts';
import { type Fixture, inferRounds } from '../server/rounds.ts';
import apertura from './fixtures/apertura-2026.json' with { type: 'json' };
import scoreboard from './fixtures/scoreboard.json' with { type: 'json' };
import summaryJson from './fixtures/summary-finalizado.json' with { type: 'json' };

/** En este torneo los ids de ESPN van en bloques de 9 por jornada: sirven para comprobar. */
const official = (id: string) => (Number(id) >= 401877046 ? 17 : Math.floor((401877045 - Number(id)) / 9) + 1);

describe('inferRounds', () => {
  it('acierta las 17 jornadas del Apertura 2026, con partidos reprogramados', () => {
    const rounds = inferRounds(apertura as Fixture[]);
    const wrong = apertura.filter((fixture) => rounds.get(fixture.id) !== official(fixture.id));
    expect(rounds.size).toBe(153);
    expect(wrong).toEqual([]);
  });

  it('funciona sin partidos', () => expect(inferRounds([]).size).toBe(0));
});

describe('groupIntoRounds', () => {
  const match = (id: string, kickoff: string, home: string, away: string) =>
    ({ id, kickoff, status: 'finished', home: { team: { id: home } }, away: { team: { id: away } } }) as Match;

  it('nombra torneos y fases finales en español y en orden', () => {
    const rounds = groupIntoRounds([
      { match: match('3', '2027-01-09T01:00:00Z', 'a', 'b'), seasonYear: 2026, phase: 'torneo-clausura' },
      { match: match('2', '2026-11-26T01:00:00Z', 'a', 'b'), seasonYear: 2026, phase: 'apertura---quarterfinals' },
      { match: match('1', '2026-07-17T01:00:00Z', 'a', 'b'), seasonYear: 2026, phase: 'torneo-apertura' },
    ]);
    expect(rounds.map((round) => `${round.tournament} ${round.label}`)).toEqual([
      'Apertura 2026 Jornada 1',
      'Apertura 2026 Cuartos de Final',
      'Clausura 2027 Jornada 1',
    ]);
  });
});

describe('EspnProvider', () => {
  it('conserva estadísticas y lugares en la cancha al guardar el detalle', async () => {
    const provider = new EspnProvider(new TtlCache(), async (url) => (url.includes('/summary') ? summaryJson : { events: [] }));
    const { stats, lineups } = (await provider.getMatch('401876907')).data;
    expect(stats.map((row) => row.label)).toContain('Posesión');
    expect(lineups.home?.starters.every((player) => player.formationPlace)).toBe(true);
  });

  const now = Date.parse('2027-01-09T02:00:00Z');

  it('sigue mostrando los partidos del día aunque falle el calendario', async () => {
    const provider = new EspnProvider(
      new TtlCache(),
      async (url) => {
        if (/dates=\d{8}&/.test(url)) return scoreboard;
        throw new Error('calendario caído');
      },
      () => now,
    );
    const { data } = await provider.getToday();
    expect(data.matches).toHaveLength(scoreboard.events.length);
    expect(data.next).toBeNull();
  });

  it('agrega la jornada y ofrece los próximos partidos', async () => {
    const provider = new EspnProvider(
      new TtlCache(),
      async (url) => (/dates=(20270108|202701)&/.test(url) ? scoreboard : { events: [] }),
      () => Date.parse('2027-01-05T18:00:00Z'),
    );
    const { data } = await provider.getToday();
    expect(data.matches).toEqual([]);
    expect(data.next).toMatchObject({ label: 'Jornada 1', tournament: 'Clausura 2027' });
    expect(data.next?.matches).toHaveLength(scoreboard.events.length);
  });
});
