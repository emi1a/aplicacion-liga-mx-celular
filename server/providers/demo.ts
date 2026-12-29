import { FORMATIONS } from '../../shared/formations.ts';
import type {
  Lineup,
  Match,
  MatchDetail,
  MatchEvent,
  MatchStatus,
  Player,
  Round,
  Side,
  StandingRow,
  Team,
  TeamStatRow,
} from '../../shared/types.ts';
import { NotFoundError } from '../http.ts';
import { toRoundList, toToday } from '../schedule.ts';
import { toStatRows } from '../stats.ts';
import { shortName, toTeam } from '../teams.ts';
import { withRunningScore } from './espn-normalizer.ts';
import type { MatchProvider, Sourced } from './provider.ts';

/**
 * Simulación sin estado: todo se calcula a partir de los segundos que lleva
 * encendido el Modo Demo en el teléfono. Los jugadores son inventados.
 */
const SECONDS_PER_MINUTE = 4;
const START_MINUTE = 12;
const FIRST_HALF_END = 47; // 45+2
const SECOND_HALF_END = 94; // 90+4
const HALFTIME_SECONDS = 20;
const FINISHED_SECONDS = 90;

const FIRST_HALF_SECONDS = (FIRST_HALF_END - START_MINUTE) * SECONDS_PER_MINUTE;
const SECOND_HALF_START = FIRST_HALF_SECONDS + HALFTIME_SECONDS;
const MATCH_SECONDS = SECOND_HALF_START + (SECOND_HALF_END - 45) * SECONDS_PER_MINUTE;
export const DEMO_LOOP_SECONDS = MATCH_SECONDS + FINISHED_SECONDS;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

interface Clock {
  status: MatchStatus;
  half: 1 | 2;
  /** Minuto corrido dentro del tiempo: 47 en el primero es 45+2. */
  minute: number;
}

export function demoClock(elapsedSeconds: number): Clock {
  const t = Math.max(0, elapsedSeconds) % DEMO_LOOP_SECONDS;
  if (t < FIRST_HALF_SECONDS) {
    return { status: 'live', half: 1, minute: START_MINUTE + Math.floor(t / SECONDS_PER_MINUTE) };
  }
  if (t < SECOND_HALF_START) return { status: 'halftime', half: 1, minute: FIRST_HALF_END };
  if (t < MATCH_SECONDS) {
    return { status: 'live', half: 2, minute: 45 + Math.floor((t - SECOND_HALF_START) / SECONDS_PER_MINUTE) };
  }
  return { status: 'finished', half: 2, minute: SECOND_HALF_END };
}

function minuteText(half: 1 | 2, minute: number): string {
  const limit = half * 45;
  return minute > limit ? `${limit}+${minute - limit}` : String(minute);
}

const LOGO_IDS: Record<string, number> = {
  América: 227,
  Guadalajara: 219,
  'Tigres UANL': 232,
  Monterrey: 220,
  'Cruz Azul': 218,
  'Pumas UNAM': 233,
  Toluca: 223,
  Pachuca: 234,
  León: 228,
  Atlas: 216,
  Santos: 225,
  Puebla: 231,
};

const team = (name: string): Team =>
  toTeam(name, `https://a.espncdn.com/i/teamlogos/soccer/500/${LOGO_IDS[name]}.png`);

type ScriptItem = Partial<MatchEvent> & Pick<MatchEvent, 'kind'> & { half: 1 | 2; at: number };

const SCRIPT: ScriptItem[] = [
  { half: 1, at: 0, kind: 'period', detail: 'Comienza el partido' },
  { half: 1, at: 7, kind: 'goal', side: 'home', player: 'Daniel Robles', assist: 'Iván Cortés' },
  { half: 1, at: 11, kind: 'yellow', side: 'away', player: 'Marco Salgado' },
  { half: 1, at: 15, kind: 'goal', side: 'away', player: 'Raúl Benítez', detail: 'De cabeza', assist: 'Hugo Medina' },
  { half: 1, at: 21, kind: 'yellow', side: 'home', player: 'Óscar Lozano' },
  { half: 1, at: 28, kind: 'var', side: 'home', detail: 'Gol anulado' },
  { half: 1, at: 34, kind: 'substitution', side: 'away', playerIn: 'Emilio Paredes', playerOut: 'Tomás Rangel' },
  { half: 1, at: 41, kind: 'var', side: 'home', detail: 'Se marca penal' },
  { half: 1, at: 42, kind: 'goal', side: 'home', player: 'Iván Cortés', detail: 'De penal' },
  { half: 1, at: 47, kind: 'period', detail: 'Medio Tiempo' },
  { half: 2, at: 45, kind: 'period', detail: 'Comienza el segundo tiempo' },
  { half: 2, at: 53, kind: 'substitution', side: 'home', playerIn: 'Pablo Arce', playerOut: 'Óscar Lozano' },
  { half: 2, at: 58, kind: 'goal', side: 'away', player: 'Luis Montoya', detail: 'Autogol' },
  { half: 2, at: 64, kind: 'red', side: 'away', player: 'Marco Salgado', detail: 'Por doble amarilla' },
  { half: 2, at: 70, kind: 'substitution', side: 'away', playerIn: 'Joel Cárdenas', playerOut: 'Raúl Benítez' },
  { half: 2, at: 76, kind: 'penalty-missed', side: 'home', player: 'Iván Cortés' },
  { half: 2, at: 81, kind: 'substitution', side: 'home', playerIn: 'Rodrigo Tello', playerOut: 'Daniel Robles' },
  { half: 2, at: 88, kind: 'goal', side: 'home', player: 'Pablo Arce', assist: 'Rodrigo Tello' },
  { half: 2, at: 94, kind: 'period', detail: 'Final del partido' },
];

export function demoEvents(clock: Clock): MatchEvent[] {
  const happened = SCRIPT.filter((item) => {
    if (clock.status === 'finished') return true;
    if (item.half !== clock.half) return item.half < clock.half;
    // "Medio Tiempo" y "Final" solo aparecen cuando el árbitro ya pitó.
    const isWhistle = item.kind === 'period' && item.at >= FIRST_HALF_END && clock.status === 'live';
    return !isWhistle && item.at <= clock.minute;
  });
  return withRunningScore(
    happened.map(({ half, at, ...item }) => ({
      id: `demo-${half}-${at}-${item.kind}`,
      minute: at === 0 ? null : minuteText(half, at),
      side: null,
      player: null,
      playerIn: null,
      playerOut: null,
      assist: null,
      detail: null,
      score: null,
      scored: null,
      ...item,
    })),
  );
}

/** Totales al minuto 94; las tarjetas y los goles salen de los eventos para que siempre cuadren. */
const DEMO_STATS: Record<Side, Record<string, number>> = {
  home: { saved: 4, offTarget: 7, corners: 7, fouls: 9, offsides: 2, passes: 486, accuracy: 0.86 },
  away: { saved: 3, offTarget: 5, corners: 4, fouls: 14, offsides: 3, passes: 371, accuracy: 0.79 },
};

export function demoStats(clock: Clock, events: MatchEvent[]): TeamStatRow[] {
  // El segundo tiempo arranca en 45 después de un 45+2; sin el tope, las cifras bajarían.
  const played = clock.half === 1 ? Math.min(clock.minute, 45) : clock.minute;
  const progress = played / SECOND_HALF_END;
  const possession = Math.round(57 + 4 * Math.sin(played / 8));
  const teamStats = (side: Side): Record<string, number> => {
    const rival = side === 'home' ? 'away' : 'home';
    const soFar = (team: Side, key: string) => Math.floor((DEMO_STATS[team][key] ?? 0) * progress);
    const count = (kind: MatchEvent['kind']) => events.filter((event) => event.kind === kind && event.side === side).length;
    const goals = events.filter((event) => event.kind === 'goal' && event.side === side && event.detail !== 'Autogol').length;
    const shotsOnTarget = goals + soFar(side, 'saved');
    return {
      possession: side === 'home' ? possession : 100 - possession,
      shotsOnTarget,
      shots: shotsOnTarget + soFar(side, 'offTarget'),
      corners: soFar(side, 'corners'),
      saves: soFar(rival, 'saved'),
      passes: soFar(side, 'passes'),
      accuratePasses: Math.round(soFar(side, 'passes') * (DEMO_STATS[side]['accuracy'] ?? 0)),
      fouls: soFar(side, 'fouls') + count('yellow') + count('red'),
      offsides: soFar(side, 'offsides'),
      yellowCards: count('yellow'),
      redCards: count('red'),
    };
  };
  const stats = { home: teamStats('home'), away: teamStats('away') };
  return toStatRows((side, { id }) => stats[side][id] ?? null);
}

/** Los primeros once nombres son titulares, de portería a ataque y de izquierda a derecha; el resto, suplentes. */
const SQUADS: Record<string, { coach: string; formation: string; players: string[] }> = {
  'demo-vivo-home': {
    coach: 'Ernesto Villalba',
    formation: '4-3-3',
    players: ['Gael Navarro', 'Luis Montoya', 'Andrés Quiroz', 'Felipe Duarte', 'Sergio Olvera', 'Óscar Lozano', 'Iván Cortés', 'Mateo Rosales', 'Daniel Robles', 'Bruno Cervantes', 'Adrián Solís', 'Jorge Peralta', 'Pablo Arce', 'Rodrigo Tello', 'Nicolás Ávila', 'César Mora'],
  },
  'demo-vivo-away': {
    coach: 'Gustavo Barrera',
    formation: '4-4-2',
    players: ['Leonardo Fuentes', 'Marco Salgado', 'Héctor Zamora', 'Alan Bustos', 'Diego Lara', 'Hugo Medina', 'Tomás Rangel', 'Santiago Vera', 'Kevin Osorio', 'Raúl Benítez', 'Martín Aguayo', 'Rubén Castaño', 'Emilio Paredes', 'Joel Cárdenas', 'Víctor Luna', 'Ángel Espino'],
  },
  'demo-previo-home': {
    coach: 'Ricardo Montes',
    formation: '4-2-3-1',
    players: ['Fabián Ortega', 'Julio Valdés', 'Samuel Ibarra', 'Cristian Rueda', 'Omar Delgado', 'Ismael Carrillo', 'Esteban Nava', 'Lucas Ferrer', 'Mauricio Pineda', 'Axel Guerrero', 'Tadeo Rincón', 'Noé Salcedo', 'Gerardo Lima', 'Abel Contreras', 'Saúl Treviño'],
  },
  'demo-previo-away': {
    coach: 'Armando Saldívar',
    formation: '3-5-2',
    players: ['Joaquín Prado', 'Ramiro Cano', 'Elías Becerra', 'Franco Miranda', 'Alexis Roldán', 'Benjamín Soto', 'Uriel Campos', 'Jonás Escobar', 'Darío Llamas', 'Simón Arriaga', 'Matías Godoy', 'Alberto Puga', 'Rogelio Mena', 'Edgar Villa', 'Ciro Beltrán'],
  },
};

function lineup(matchId: string, side: Side, events: MatchEvent[]): Lineup | null {
  const squad = SQUADS[`${matchId}-${side}`];
  if (!squad) return null;
  const rows = FORMATIONS[squad.formation] ?? [];
  const places = rows.flat();
  const positionOf = (place: number | undefined): string | null => {
    const row = rows.findIndex((line) => place !== undefined && line.includes(place));
    if (row === -1) return null;
    if (row === 0) return 'Portero';
    return row === 1 ? 'Defensa' : row === rows.length - 1 ? 'Delantero' : 'Mediocampista';
  };
  const came = new Set(events.map((event) => event.playerIn));
  const left = new Set(events.map((event) => event.playerOut));
  const players = squad.players.map((name, index): Player => ({
    id: `${matchId}-${side}-${index}`,
    name,
    shortName: shortName(name),
    number: String(index < 11 ? index + 1 : index + 2),
    position: positionOf(places[index]),
    formationPlace: places[index] ?? null,
    cameOn: came.has(name),
    wentOff: left.has(name),
  }));
  return { coach: squad.coach, formation: squad.formation, starters: players.slice(0, 11), substitutes: players.slice(11) };
}

function buildMatch(
  id: string,
  home: string,
  away: string,
  kickoff: number,
  round: string,
  venue: string,
  result: Partial<Pick<Match, 'status' | 'minute'>> & { score?: [number, number] } = {},
): Match {
  const { score, status = 'scheduled', minute = null } = result;
  const side = (name: string, goals: number | undefined) => ({
    team: team(name),
    score: goals ?? null,
    penalties: null,
    aggregate: null,
  });
  return {
    id,
    kickoff: new Date(kickoff).toISOString(),
    timeConfirmed: true,
    status,
    minute,
    stage: null,
    roundLabel: round,
    leg: null,
    venue,
    home: side(home, score?.[0]),
    away: side(away, score?.[1]),
  };
}

const DEMO_TABLE: ReadonlyArray<[string, number, number]> = [
  ['América', 12, 22],
  ['Toluca', 10, 20],
  ['Cruz Azul', 8, 19],
  ['Tigres UANL', 6, 18],
  ['Guadalajara', 4, 16],
  ['Monterrey', 3, 15],
  ['Pachuca', 1, 14],
  ['León', 0, 12],
  ['Pumas UNAM', -2, 11],
  ['Atlas', -9, 8],
  ['Santos', -15, 6],
  ['Puebla', -18, 4],
];

export class DemoProvider implements MatchProvider {
  readonly #now: number;
  readonly #clock: Clock;
  readonly #events: MatchEvent[];
  readonly #rounds: Round[];

  constructor(elapsedSeconds: number, now = Date.now()) {
    this.#now = now;
    this.#clock = demoClock(elapsedSeconds);
    this.#events = demoEvents(this.#clock);
    const { status, half, minute } = this.#clock;
    const goals = this.#events.filter((event) => event.kind === 'goal');
    const score = goals.at(-1)?.score ?? { home: 0, away: 0 };

    // Horas "redondas" y estables: cambian solo cada cuarto de hora.
    const quarter = 15 * MINUTE;
    const base = Math.ceil(now / quarter) * quarter;
    const realMinute = half === 1 ? minute : minute + 15;
    const round = (number: number, matches: Match[]): Round => ({
      id: `demo-jornada-${number}`,
      label: `Jornada ${number}`,
      tournament: 'Torneo de demostración',
      matches,
    });
    this.#rounds = [
      round(9, [
        buildMatch('demo-j9-1', 'León', 'América', base - 7 * DAY, 'Jornada 9', 'Estadio León', { status: 'finished', score: [0, 2] }),
        buildMatch('demo-j9-2', 'Atlas', 'Toluca', base - 6 * DAY, 'Jornada 9', 'Estadio Jalisco', { status: 'finished', score: [1, 1] }),
      ]),
      round(10, [
        buildMatch('demo-final', 'Cruz Azul', 'Pumas UNAM', base - 3 * 60 * MINUTE, 'Jornada 10', 'Ciudad de México', { status: 'finished', score: [2, 1] }),
        buildMatch('demo-vivo', 'América', 'Guadalajara', now - realMinute * MINUTE, 'Jornada 10', 'Estadio Banorte', {
          status,
          minute: status === 'live' ? minuteText(half, minute) : null,
          score: [score.home, score.away],
        }),
        buildMatch('demo-previo', 'Tigres UANL', 'Monterrey', base + 30 * MINUTE, 'Jornada 10', 'Estadio Universitario'),
        buildMatch('demo-futuro', 'Toluca', 'Pachuca', base + DAY, 'Jornada 10', 'Estadio Nemesio Diez'),
      ]),
      round(11, [
        buildMatch('demo-j11-1', 'Monterrey', 'Cruz Azul', base + 7 * DAY, 'Jornada 11', 'Estadio BBVA'),
        buildMatch('demo-j11-2', 'Guadalajara', 'Tigres UANL', base + 8 * DAY, 'Jornada 11', 'Estadio Akron'),
      ]),
    ];
  }

  #sourced<T>(data: T): Promise<Sourced<T>> {
    return Promise.resolve({ data, source: 'demo', updatedAt: this.#now, stale: false });
  }

  getToday() {
    return this.#sourced(toToday([], this.#rounds, this.#now));
  }

  getRounds() {
    return this.#sourced(toRoundList(this.#rounds, this.#now));
  }

  async getRound(id: string) {
    const round = this.#rounds.find((item) => item.id === id);
    if (!round) throw new NotFoundError(`Jornada desconocida: ${id}`);
    return this.#sourced(round);
  }

  async getMatch(id: string) {
    const match = this.#rounds.flatMap((round) => round.matches).find((item) => item.id === id);
    if (!match) throw new NotFoundError(`Partido desconocido: ${id}`);
    const events = id === 'demo-vivo' ? this.#events : [];
    const detail: MatchDetail = {
      match,
      events,
      lineups: { home: lineup(id, 'home', events), away: lineup(id, 'away', events) },
      stats: id === 'demo-vivo' ? demoStats(this.#clock, events) : [],
    };
    return this.#sourced(detail);
  }

  getStandings() {
    const rows = DEMO_TABLE.map(([name, goalDifference, points], index): StandingRow => ({
      position: index + 1,
      team: team(name),
      played: 9,
      goalDifference,
      points,
      // Formato con Play-In, para poder ver las dos zonas marcadas.
      zone: index < 6 ? 'liguilla' : index < 10 ? 'play-in' : null,
    }));
    return this.#sourced({ title: 'Tabla de demostración', rows });
  }
}
