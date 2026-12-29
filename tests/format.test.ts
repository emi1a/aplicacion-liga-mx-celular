import { describe, expect, it } from 'vitest';
import type { Match } from '../shared/types.ts';
import { formatAge, formatDay, matchStatus, sortForToday } from '../client/src/lib/format.ts';
import { parseRoute } from '../client/src/lib/route.ts';

const now = new Date(2027, 0, 8, 12, 0).getTime();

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

it('interpreta las rutas', () => {
  expect(parseRoute('')).toEqual({ tab: 'hoy' });
  expect(parseRoute('#/tabla')).toEqual({ tab: 'tabla' });
  expect(parseRoute('#/partido/401944096')).toEqual({ matchId: '401944096' });
});
