import { describe, expect, it } from 'vitest';
import type { Match } from '../shared/types.ts';
import { cardStatus, formatAge, formatDay, groupForToday, loser, matchStatus, sortForToday, splitTime } from '../client/src/lib/format.ts';
import { scoreChange } from '../client/src/lib/goals.ts';
import { parseRoute } from '../client/src/lib/route.ts';
import { shareText, whatsAppUrl } from '../client/src/lib/share.ts';

const now = new Date(2027, 0, 8, 12, 0).getTime();

const at = (hour: number, minute: number) => new Date(2027, 0, 8, hour, minute).toISOString();

function match(overrides: Partial<Match>, home = 'america', away = 'chivas'): Match {
  const side = (id: string) => ({ team: { id, name: id, logo: null }, score: null, penalties: null, aggregate: null });
  return {
    id: '1',
    kickoff: new Date(2027, 0, 8, 19, 0).toISOString(),
    timeConfirmed: true,
    status: 'scheduled',
    minute: null,
    stage: null,
    roundLabel: null,
    leg: null,
    venue: null,
    home: side(home),
    away: side(away),
    ...overrides,
  };
}

describe('textos de estado', () => {
  it.each([
    [match({}), 'Por iniciar • Hoy 7:00 PM'],
    [match({ kickoff: new Date(2027, 0, 9, 0, 5).toISOString() }), 'Mañana 12:05 AM'],
    [match({ timeConfirmed: false }), 'Hoy • Hora por confirmar'],
    [match({ status: 'live', minute: '64' }), "En vivo • Min 64'"],
    [match({ status: 'live', minute: '95', stage: 'Tiempo extra' }), "En vivo • Tiempo extra • Min 95'"],
    [match({ status: 'live', minute: '120', stage: 'Penales' }), 'En vivo • Penales'],
    [match({ status: 'live' }), 'En vivo'],
    [match({ status: 'halftime' }), 'En vivo • Medio Tiempo'],
    [match({ status: 'finished' }), 'Finalizado'],
    [match({ status: 'postponed' }), 'Partido aplazado'],
    [match({ kickoff: at(12, 35) }), 'En 35 min • 12:35 PM'],
    [match({ kickoff: at(13, 0) }), 'En 1 hora • 1:00 PM'],
    [match({ kickoff: at(13, 20) }), 'En 1 hora y 20 min • 1:20 PM'],
    [match({ kickoff: at(14, 0) }), 'Por iniciar • Hoy 2:00 PM'],
    [match({ kickoff: at(12, 0) }), 'Está por comenzar'],
    [match({ kickoff: at(12, 35), timeConfirmed: false }), 'Hoy • Hora por confirmar'],
  ])('%#: %s', (value, expected) => expect(matchStatus(value, now).text).toBe(expected));

  it('escribe días y antigüedad en español', () => {
    expect(formatDay(new Date(2027, 0, 15).getTime(), now)).toBe('Viernes 15 de enero');
    expect(formatAge(12_400)).toBe('hace 12 seg');
    expect(formatAge(-500)).toBe('hace 0 seg');
    expect(formatAge(180_000)).toBe('hace 3 min');
    expect(formatAge(3_700_000)).toBe('hace 1 hora');
  });
});

it('pone primero al equipo favorito y luego los partidos en vivo', () => {
  const list = [
    match({ id: 'fin', status: 'finished' }, 'a', 'b'),
    match({ id: 'vivo', status: 'live' }, 'c', 'd'),
    match({ id: 'mio' }, 'e', 'toluca'),
  ];
  expect(sortForToday(list, 'toluca').map((item) => item.id)).toEqual(['mio', 'vivo', 'fin']);
  expect(sortForToday(list, null).map((item) => item.id)).toEqual(['vivo', 'mio', 'fin']);
});

describe('grupos de hoy', () => {
  const list = [
    match({ id: 'fin', status: 'finished' }, 'a', 'b'),
    match({ id: 'aplazado', status: 'postponed' }, 'g', 'h'),
    match({ id: 'luego' }, 'e', 'toluca'),
    match({ id: 'vivo', status: 'live' }, 'c', 'd'),
  ];
  const summary = (favorite: string | null) => {
    const { featured, groups } = groupForToday(list, favorite);
    return [featured.map((item) => item.id), ...groups.map(({ title, matches }) => [title, ...matches.map((item) => item.id)])];
  };

  it('separa según el momento del partido', () => {
    expect(summary(null)).toEqual([
      [],
      ['Jugándose ahora', 'vivo'],
      ['Por iniciar hoy', 'luego'],
      ['Demorados o suspendidos', 'aplazado'],
      ['Ya terminaron', 'fin'],
    ]);
  });

  it('destaca al favorito solo si aún no termina, y omite grupos vacíos', () => {
    expect(summary('toluca')[0]).toEqual(['luego']);
    expect(summary('toluca').flat()).not.toContain('Por iniciar hoy');
    expect(summary('a')[0]).toEqual([]);
    expect(summary('a').at(-1)).toEqual(['Ya terminaron', 'fin']);
  });
});

describe('estado en la tarjeta', () => {
  it.each([
    ['la hora va aparte, solo queda el día', match({}), false, 'Hoy'],
    ['el título ya dice el día', match({}), true, null],
    ['falta poco', match({ kickoff: at(12, 35) }), true, 'En 35 min'],
    ['ya es hora', match({ kickoff: at(12, 0) }), true, 'Está por comenzar'],
    ['sin hora confirmada', match({ timeConfirmed: false }), true, 'Hora por confirmar'],
    ['en vivo', match({ status: 'live', minute: '64' }), true, "En vivo • Min 64'"],
  ])('%s', (_, value, dayShown, expected) => expect(cardStatus(value, now, dayShown)?.text ?? null).toBe(expected));

  it('separa la hora de AM o PM', () => {
    expect(splitTime(Date.parse(at(16, 5)))).toEqual({ time: '4:05', period: 'PM' });
  });
});

/** Partido con marcador. */
function scored(home: number | null, away: number | null, overrides: Partial<Match> = {}): Match {
  const base = match({ status: 'live', minute: '74', ...overrides }, 'América', 'Chivas');
  return { ...base, home: { ...base.home, score: home }, away: { ...base.away, score: away } };
}

it('sabe quién perdió, también por penales', () => {
  const tied = scored(1, 1, { status: 'finished' });
  expect(loser(scored(2, 1, { status: 'finished' }))).toBe('away');
  expect(loser(tied)).toBeNull();
  expect(loser({ ...tied, home: { ...tied.home, penalties: 3 }, away: { ...tied.away, penalties: 4 } })).toBe('home');
  expect(loser(scored(2, 1))).toBeNull();
});

describe('aviso de gol', () => {
  it.each([
    ['gol local', scored(1, 1), scored(2, 1), { kind: 'goal', sides: ['home'] }],
    ['gol visitante', scored(1, 1), scored(1, 2), { kind: 'goal', sides: ['away'] }],
    ['uno de cada quien', scored(0, 0), scored(1, 1), { kind: 'goal', sides: ['home', 'away'] }],
    ['gol en la última jugada', scored(1, 1), scored(2, 1, { status: 'finished' }), { kind: 'goal', sides: ['home'] }],
    ['gol anulado', scored(2, 1), scored(1, 1), { kind: 'annulled' }],
    ['sin cambio', scored(2, 1), scored(2, 1), null],
    ['marcador que antes no se conocía', scored(null, null), scored(2, 1), null],
    ['corrección con el partido terminado', scored(1, 1, { status: 'finished' }), scored(2, 1, { status: 'finished' }), null],
  ])('%s', (_, before, after, expected) => expect(scoreChange(before, after)).toEqual(expected));
});

describe('texto para compartir', () => {
  it('incluye marcador y minuto', () => {
    expect(shareText(scored(2, 1), now, false)).toBe("América 2 – 1 Chivas (En vivo • Min 74') • Liga MX");
  });

  it('usa la fecha completa si no ha empezado', () => {
    const next = scored(null, null, { status: 'scheduled', kickoff: at(12, 35) });
    expect(shareText(next, now, false)).toBe('América contra Chivas (Viernes 8 de enero, 12:35 PM) • Liga MX');
  });

  it('agrega los penales', () => {
    const base = scored(1, 1, { status: 'finished' });
    const final = { ...base, home: { ...base.home, penalties: 4 }, away: { ...base.away, penalties: 3 } };
    expect(shareText(final, now, false)).toBe('América 1 – 1 Chivas (Finalizado • Penales 4 – 3) • Liga MX');
    expect(shareText({ ...final, stage: 'Penales' }, now, false)).toBe('América 1 – 1 Chivas (Finalizado • Penales 4 – 3) • Liga MX');
  });

  it('avisa que el Modo Demo no es un resultado real', () => {
    expect(shareText(scored(2, 1), now, true)).toContain('partido de ejemplo');
  });

  it('arma el enlace de WhatsApp', () => {
    expect(whatsAppUrl("1 – 0 (Min 7') & más")).toBe("https://wa.me/?text=1%20%E2%80%93%200%20(Min%207')%20%26%20m%C3%A1s");
  });
});

it('interpreta las rutas', () => {
  expect(parseRoute('')).toEqual({ tab: 'hoy' });
  expect(parseRoute('#/tabla')).toEqual({ tab: 'tabla' });
  expect(parseRoute('#/partido/401944096')).toEqual({ matchId: '401944096' });
});
