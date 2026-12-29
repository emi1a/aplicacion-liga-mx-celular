import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '../server/http.ts';
import { afToDetail, afToRounds, afToStandings, type AfFixture } from '../server/providers/api-football.ts';
import { DEMO_LOOP_SECONDS, demoClock, demoEvents, DemoProvider } from '../server/providers/demo.ts';
import { FallbackProvider } from '../server/providers/fallback.ts';
import type { MatchProvider } from '../server/providers/provider.ts';

const fixture: AfFixture = {
  fixture: { id: 99, date: '2027-01-10T01:00:00+00:00', venue: { name: 'Azteca' }, status: { short: '2H', elapsed: 90, extra: 3 } },
  league: { round: 'Clausura - 1', season: 2026 },
  teams: { home: { id: 2287, name: 'Club America' }, away: { id: 2278, name: 'Guadalajara Chivas' } },
  goals: { home: 1, away: 1 },
  events: [
    { time: { elapsed: 10 }, team: { id: 2287 }, player: { name: 'A' }, assist: { name: 'B' }, type: 'Goal', detail: 'Normal Goal' },
    { time: { elapsed: 45, extra: 1 }, team: { id: 2278 }, player: { name: 'C' }, type: 'Goal', detail: 'Penalty' },
    { time: { elapsed: 60 }, team: { id: 2278 }, player: { name: 'Sale' }, assist: { name: 'Entra' }, type: 'subst', detail: 'Substitution 1' },
    { time: { elapsed: 70 }, team: { id: 2287 }, player: { name: 'D' }, type: 'Card', detail: 'Second Yellow card' },
    { time: { elapsed: 75 }, team: { id: 2287 }, type: 'Var', detail: 'Goal cancelled' },
  ],
  lineups: [
    {
      team: { id: 2278 },
      coach: { name: 'El Profe' },
      startXI: [{ player: { id: 1, name: 'Sale', number: 9, pos: 'F' } }],
      substitutes: [{ player: { id: 2, name: 'Entra', number: 19, pos: 'M' } }],
    },
  ],
};

describe('API-Football', () => {
  it('normaliza al mismo modelo que ESPN', () => {
    const { match, events, lineups } = afToDetail(fixture);
    expect(match).toMatchObject({ id: 'af-99', status: 'live', minute: '90+3', roundLabel: 'Jornada 1', home: { team: { id: 'america' } }, away: { team: { id: 'chivas' } } });
    expect(events).toMatchObject([
      { kind: 'goal', assist: 'B', score: { home: 1, away: 0 } },
      { kind: 'goal', minute: '45+1', detail: 'De penal', score: { home: 1, away: 1 } },
      { kind: 'substitution', playerIn: 'Entra', playerOut: 'Sale' },
      { kind: 'red', detail: 'Por doble amarilla' },
      { kind: 'var', detail: 'Gol anulado' },
    ]);
    expect(lineups.home).toBeNull();
    expect(lineups.away).toMatchObject({ coach: 'El Profe', starters: [{ position: 'Delantero', wentOff: true }], substitutes: [{ cameOn: true }] });
  });

  it('agrupa jornadas y elige la tabla del torneo en curso', () => {
    expect(afToRounds([fixture])[0]).toMatchObject({ label: 'Jornada 1', tournament: 'Clausura 2027' });
    const table = afToStandings([[{ group: 'Apertura', points: 1 }], [{ group: 'Clausura', points: 2 }]], 'Clausura 2027');
    expect(table.rows[0]?.points).toBe(2);
  });
});

describe('FallbackProvider', () => {
  const provider = (name: string, fail = false) => {
    const call = vi.fn(async () => {
      if (fail) throw new Error('caída');
      return { data: name };
    });
    return { getToday: call, getRounds: call, getRound: call, getMatch: call, getStandings: call } as unknown as MatchProvider;
  };

  it('usa el respaldo si la principal falla y respeta el origen de cada id', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const both = new FallbackProvider(provider('espn', true), provider('af'), false);
    expect((await both.getToday()).data).toBe('af');
    expect((await both.getMatch('af-1')).data).toBe('af');
    await expect(both.getMatch('401')).rejects.toThrow('caída');
  });
});

describe('Modo Demo', () => {
  it('avanza por todas las etapas del partido y vuelve a empezar', () => {
    const steps = Array.from({ length: DEMO_LOOP_SECONDS }, (_, second) => demoClock(second));
    expect([...new Set(steps.map((step) => `${step.status}-${step.half}`))]).toEqual(['live-1', 'halftime-1', 'live-2', 'finished-2']);
    expect(demoClock(DEMO_LOOP_SECONDS)).toEqual(demoClock(0));
  });

  it('los eventos solo se van sumando', () => {
    let previous = 0;
    for (let second = 0; second < DEMO_LOOP_SECONDS; second++) {
      const events = demoEvents(demoClock(second));
      expect(events.length).toBeGreaterThanOrEqual(previous);
      previous = events.length;
    }
    const kinds = new Set(demoEvents(demoClock(DEMO_LOOP_SECONDS - 1)).map((event) => event.kind));
    expect([...kinds].sort()).toEqual(['goal', 'penalty-missed', 'period', 'red', 'substitution', 'var', 'yellow']);
  });

  it('ofrece partido en vivo, alineación previa y alineación sin publicar', async () => {
    const demo = new DemoProvider(0);
    const live = (await demo.getMatch('demo-vivo')).data;
    expect(live.match).toMatchObject({ status: 'live', minute: '12', home: { score: 1 }, away: { score: 0 } });
    const upcoming = (await demo.getMatch('demo-previo')).data;
    expect(upcoming.match.status).toBe('scheduled');
    expect(upcoming.lineups.home?.starters).toHaveLength(11);
    expect((await demo.getMatch('demo-futuro')).data.lineups).toEqual({ home: null, away: null });
    await expect(demo.getMatch('demo-nada')).rejects.toBeInstanceOf(NotFoundError);
  });
});
