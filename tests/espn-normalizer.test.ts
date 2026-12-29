import { describe, expect, it } from 'vitest';
import {
  cleanMinute,
  toMatch,
  toMatchDetail,
  toPosition,
  toStandings,
  toStatus,
  toZone,
  translateVar,
} from '../server/providers/espn-normalizer.ts';
import { FORMATIONS } from '../shared/formations.ts';
import type { Lineup } from '../shared/types.ts';
import { pitchRows } from '../client/src/lib/lineup.ts';
import type { EspnScoreboard, EspnStandings, EspnSummary } from '../server/providers/espn-types.ts';
import finishedJson from './fixtures/summary-finalizado.json' with { type: 'json' };
import penaltiesJson from './fixtures/summary-penales.json' with { type: 'json' };
import previewJson from './fixtures/summary-previo.json' with { type: 'json' };
import scoreboardJson from './fixtures/scoreboard.json' with { type: 'json' };
import standingsJson from './fixtures/standings.json' with { type: 'json' };

const finished = finishedJson as EspnSummary;
const penalties = penaltiesJson as EspnSummary;
const preview = previewJson as EspnSummary;

/** Respuesta real recortada al minuto 64, como se vería con el partido en curso. */
function liveSummary(): EspnSummary {
  const summary = structuredClone(finished);
  const competition = summary.header!.competitions![0]!;
  competition.status = {
    displayClock: "64'",
    period: 2,
    type: { name: 'STATUS_SECOND_HALF', state: 'in', completed: false },
  };
  const limit = 64 * 60;
  summary.keyEvents = summary.keyEvents!.filter((play) => (play.clock?.value ?? 0) <= limit);
  summary.commentary = [];
  return summary;
}

describe('partido previo', () => {
  it('no inventa marcador ni alineación', () => {
    const detail = toMatchDetail(preview);
    expect(detail.match).toMatchObject({ status: 'scheduled', minute: null, home: { score: null }, away: { score: null } });
    expect(detail.match.home.team.name).toBe('Atlante');
    expect(detail.events).toEqual([]);
    expect(detail.lineups).toEqual({ home: null, away: null });
  });

  it('muestra la alineación publicada antes de comenzar', () => {
    const summary = structuredClone(preview);
    summary.rosters = structuredClone(finished.rosters);
    const { match, lineups } = toMatchDetail(summary);
    expect(match.status).toBe('scheduled');
    expect(lineups.home?.starters).toHaveLength(11);
    expect(lineups.home?.starters[0]).toMatchObject({ number: '12', position: 'Portero' });
    expect(lineups.home?.starters.every((player) => player.position)).toBe(true);
    expect(lineups.away?.substitutes.length).toBeGreaterThan(0);
    expect(lineups.home?.coach).toBeNull();
  });

  it('marca cero aunque ESPN mande "0" en el calendario solo cuando ya empezó', () => {
    const event = (scoreboardJson as EspnScoreboard).events![0]!;
    expect(toMatch(event.competitions![0]).home.score).toBeNull();
  });
});

describe('partido en vivo', () => {
  const detail = toMatchDetail(liveSummary());

  it('da el minuto y el estado', () => {
    expect(detail.match).toMatchObject({ status: 'live', minute: '64', stage: null });
  });

  it('distingue quién entra y quién sale', () => {
    expect(detail.events.find((event) => event.kind === 'substitution' && event.minute === '61')).toMatchObject({
      side: 'away',
      playerIn: 'Kenedy',
      playerOut: 'Alan Bautista',
    });
  });

  it('da el autogol al equipo beneficiado y lleva el marcador', () => {
    const goals = detail.events.filter((event) => event.kind === 'goal');
    expect(goals[0]).toMatchObject({ minute: '5', side: 'away', player: 'Manuel Capasso', detail: 'Autogol', assist: null, score: { home: 0, away: 1 } });
    expect(goals.at(-1)?.score).toEqual({ home: 1, away: 2 });
  });

  it('incluye tarjetas con su equipo', () => {
    expect(detail.events.find((event) => event.kind === 'yellow')).toMatchObject({ minute: '7', side: 'away', player: 'Alan Bautista' });
  });

  it('toma el minuto del marcador general si el detalle no lo trae', () => {
    const summary = liveSummary();
    const status = summary.header!.competitions![0]!.status!;
    const base = toMatchDetail(summary).match;
    delete status.displayClock;
    expect(toMatchDetail(summary).match.minute).toBeNull();
    expect(toMatchDetail(summary, { ...base, roundLabel: 'Jornada 17' }).match).toMatchObject({ minute: '64', roundLabel: 'Jornada 17' });
  });

  it('usa los goles y tarjetas del encabezado si no hay narración', () => {
    const summary = liveSummary();
    delete summary.keyEvents;
    summary.header!.competitions![0]!.details = [
      { clock: { displayValue: "80'" }, team: { id: '216' }, scoringPlay: true, penaltyKick: true, athletesInvolved: [{ displayName: 'Uno' }] },
      { clock: { displayValue: "82'" }, team: { id: '234' }, redCard: true, athletesInvolved: [{ displayName: 'Dos' }] },
    ];
    expect(toMatchDetail(summary).events).toMatchObject([
      { kind: 'goal', side: 'home', player: 'Uno', detail: 'De penal', score: { home: 1, away: 0 } },
      { kind: 'red', side: 'away', player: 'Dos' },
    ]);
  });
});

describe('partido finalizado', () => {
  const detail = toMatchDetail(finished);

  it('coincide con el marcador oficial', () => {
    expect(detail.match).toMatchObject({ status: 'finished', minute: null, home: { score: 1 }, away: { score: 4 } });
    expect(detail.events.filter((event) => event.kind === 'goal').at(-1)?.score).toEqual({ home: 1, away: 4 });
  });

  it('incluye penal, roja, VAR y silbatazo final', () => {
    expect(detail.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'goal', minute: '75', detail: 'De penal' }),
        expect.objectContaining({ kind: 'red', minute: '83', player: 'Adonis Frias' }),
        expect.objectContaining({ kind: 'var', minute: '82', detail: 'Cambia a tarjeta roja para Adonis Frías' }),
      ]),
    );
    expect(detail.events.at(-1)?.detail).toBe('Final del partido');
  });

  it('marca en la alineación a quienes entraron y salieron', () => {
    const players = [...detail.lineups.away!.starters, ...detail.lineups.away!.substitutes];
    expect(players.find((player) => player.name === 'Kenedy')?.cameOn).toBe(true);
    expect(players.find((player) => player.name === 'Alan Bautista')?.wentOff).toBe(true);
  });

  it('entiende tiempo extra, penales y marcador global', () => {
    const { match, events } = toMatchDetail(penalties);
    expect(match).toMatchObject({
      status: 'finished',
      stage: 'En penales',
      leg: 'Vuelta',
      home: { score: 2, penalties: 4, aggregate: 3 },
      away: { score: 1, penalties: 5, aggregate: 3 },
    });
    const shots = events.filter((event) => event.kind === 'shootout');
    expect(shots.filter((shot) => shot.side === 'home' && shot.scored)).toHaveLength(4);
    expect(shots.filter((shot) => shot.side === 'away' && shot.scored)).toHaveLength(5);
    // Los penales de la tanda no cuentan como goles.
    expect(events.filter((event) => event.kind === 'goal').at(-1)?.score).toEqual({ home: 2, away: 1 });
    expect(events.map((event) => event.detail)).toContain('Termina el segundo tiempo');
  });
});

describe('lugares en la cancha', () => {
  const { lineups } = toMatchDetail(finished);
  const names = (lineup: Lineup) => pitchRows(lineup).map((row) => row.map((player) => player.shortName));

  it('extrae el lugar de cada titular y deja sin lugar a los suplentes', () => {
    const { starters, substitutes } = lineups.away!;
    expect(starters.map((player) => player.formationPlace).sort((a, b) => a! - b!)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(starters.find((player) => player.name === 'Sergio Barreto')).toMatchObject({ formationPlace: 6, shortName: 'Barreto' });
    expect(substitutes.every((player) => player.formationPlace === null)).toBe(true);
    expect(substitutes.find((player) => player.name === 'Ian Josué Zavala Osorio')?.shortName).toBe('Zavala Osorio');
  });

  it('acomoda las filas de izquierda a derecha según la formación', () => {
    // 4-2-3-1
    expect(names(lineups.away!)).toEqual([
      ['Moreno'],
      ['Venegas', 'Barreto', 'Bauermann', 'Berlanga'],
      ['Bautista', 'Rivera'],
      ['Idrissi', 'Pizarro', 'Vallejo'],
      ['Rondón'],
    ]);
    // 3-4-2-1
    expect(names(lineups.home!)).toEqual([
      ['Vargas'],
      ['Purata', 'Capasso', 'Frias'],
      ['Valenzuela', 'Rocha', 'Montiel', 'Hernandez'],
      ['Esteves', 'Zenón'],
      ['Monzón'],
    ]);
  });

  it.each([
    ['sin formación', (lineup: Lineup) => { lineup.formation = null; }],
    ['con una formación desconocida', (lineup: Lineup) => { lineup.formation = '2-3-5'; }],
    ['sin el lugar de un jugador', (lineup: Lineup) => { lineup.starters[4]!.formationPlace = null; }],
    ['con un lugar repetido', (lineup: Lineup) => { lineup.starters[4]!.formationPlace = 9; }],
  ])('agrupa por posición %s', (_, change) => {
    const lineup = structuredClone(lineups.away!);
    change(lineup);
    const rows = pitchRows(lineup);
    expect(rows.map((row) => new Set(row.map((player) => player.position)).size)).toEqual(rows.map(() => 1));
    expect(rows.map((row) => row[0]!.position)).toEqual(['Portero', 'Defensa', 'Mediocampista', 'Delantero']);
    expect(rows.flat()).toHaveLength(11);
  });

  it('nunca pone más de cinco en una fila ni pierde jugadores sin posición', () => {
    const lineup = structuredClone(lineups.away!);
    lineup.formation = null;
    lineup.starters.forEach((player, index) => { player.position = index === 0 ? 'Portero' : null; });
    expect(pitchRows(lineup).map((row) => row.length)).toEqual([1, 5, 5]);
  });

  it('cada formación conocida usa los lugares del 1 al 11 una sola vez', () => {
    for (const [formation, rows] of Object.entries(FORMATIONS)) {
      expect(rows.flat().toSorted((a, b) => a - b), formation).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      expect(rows.slice(1).map((row) => row.length).join('-')).toBe(formation);
    }
  });
});

describe('estadísticas', () => {
  it('traduce el boxscore y calcula la precisión de pases', () => {
    const rows = toMatchDetail(finished).stats.map(({ label, home, away, percent }) => [label, home, away, percent]);
    expect(rows).toEqual([
      ['Posesión', 66, 34, true],
      ['Remates', 11, 15, false],
      ['Remates al arco', 6, 8, false],
      ['Tiros de esquina', 7, 5, false],
      ['Atajadas', 5, 5, false],
      ['Pases', 455, 236, false],
      ['Precisión de pases', 84, 73, true],
      ['Faltas', 12, 15, false],
      ['Posición adelantada', 3, 0, false],
      ['Tarjetas amarillas', 3, 1, false],
      ['Tarjetas rojas', 1, 0, false],
    ]);
  });

  it('no resalta a nadie en faltas, posición adelantada ni tarjetas', () => {
    const neutral = toMatchDetail(finished).stats.filter((row) => !row.moreIsBetter).map((row) => row.id);
    expect(neutral).toEqual(['fouls', 'offsides', 'yellowCards', 'redCards']);
  });

  it('antes de comenzar no muestra nada, aunque ESPN mande números', () => {
    expect(toMatchDetail(preview).stats).toEqual([]);
    expect(toMatchDetail({ ...preview, boxscore: finished.boxscore! }).stats).toEqual([]);
  });

  it('omite las que falten en un equipo', () => {
    const summary = structuredClone(finished);
    summary.boxscore!.teams![1]!.statistics = [{ name: 'totalShots', displayValue: '15' }, { name: 'accuratePasses', displayValue: '172' }];
    expect(toMatchDetail(summary).stats.map((row) => row.label)).toEqual(['Remates']);
  });
});

describe('datos incompletos', () => {
  it('soporta respuestas casi vacías', () => {
    const { match, events, lineups, stats } = toMatchDetail({ header: { id: '1', competitions: [{ status: { type: { state: 'in' } } }] } });
    expect(match).toMatchObject({ id: '1', status: 'live', minute: null, home: { team: { name: 'Por definir' } } });
    expect(events).toEqual([]);
    expect(lineups).toEqual({ home: null, away: null });
    expect(stats).toEqual([]);
    expect(toStandings({}).rows).toEqual([]);
  });

  it('no acepta un detalle sin partido', () => {
    expect(() => toMatchDetail({})).toThrow();
  });
});

describe('traducciones', () => {
  it.each([
    ['STATUS_HALFTIME', 'in', 'halftime'],
    ['STATUS_FIRST_HALF', 'in', 'live'],
    ['STATUS_POSTPONED', 'post', 'postponed'],
    ['STATUS_CANCELED', 'post', 'cancelled'],
    ['STATUS_ABANDONED', 'post', 'suspended'],
    ['STATUS_FINAL_AET', 'post', 'finished'],
  ])('estado %s', (name, state, expected) => expect(toStatus({ type: { name, state } })).toBe(expected));

  it.each([
    ['Goalkeeper', 'Portero'],
    ['Center Left Defender', 'Defensa'],
    ['Right Back', 'Defensa'],
    ['Defensive Midfielder', 'Mediocampista'],
    ['Rear Center Forward', 'Delantero'],
    ['Substitute', null],
  ])('posición %s', (name, expected) => expect(toPosition(name)).toBe(expected));

  it.each([["45'+2'", '45+2'], ["64'", '64'], ["0'", null], ['', null], ['FT', null]])(
    'minuto %s', (clock, expected) => expect(cleanMinute(clock)).toBe(expected),
  );

  it.each([
    ['VAR Decision: No Penalty Querétaro.', 'No hay penal'],
    ['VAR Decision: Penalty Toluca.', 'Se marca penal'],
    ['VAR Decision: No Goal Pachuca 0-1 Guadalajara.', 'Gol anulado'],
    ['VAR Decision: No Red Card César Huerta (Pumas UNAM).', 'No hay tarjeta roja para César Huerta'],
    ['VAR Decision: something new', 'Jugada revisada'],
  ])('%s', (text, expected) => expect(translateVar(text)).toBe(expected));
});

describe('tabla general', () => {
  it('ordena, traduce el torneo y marca la Liguilla', () => {
    const { title, rows } = toStandings(standingsJson as EspnStandings);
    expect(title).toBe('Apertura 2026');
    expect(rows).toHaveLength(18);
    expect(rows[0]).toMatchObject({ position: 1, team: { id: 'chivas', name: 'Chivas' }, played: 17, goalDifference: 12, points: 33 });
    expect(rows.filter((row) => row.zone === 'liguilla')).toHaveLength(8);
  });

  it('reconoce el Play-In cuando el torneo lo tiene', () => {
    expect(toZone('Qualifies for Play-In')).toBe('play-in');
    expect(toZone('Qualifies for playoffs')).toBe('liguilla');
    expect(toZone(undefined)).toBeNull();
  });
});
