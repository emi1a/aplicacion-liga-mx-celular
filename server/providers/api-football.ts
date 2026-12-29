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
  Standings,
  Zone,
} from '../../shared/types.ts';
import type { Cached, TtlCache } from '../cache.ts';
import { fetchJson, NotFoundError } from '../http.ts';
import { sortRounds, toRoundList, toToday } from '../schedule.ts';
import { toStatRows } from '../stats.ts';
import { shortName, toTeam } from '../teams.ts';
import { detailTtl, SCOREBOARD_TTL, STANDINGS_TTL } from '../ttl.ts';
import type { MatchProvider, Sourced } from './provider.ts';

const API = 'https://v3.football.api-sports.io';
const LEAGUE = 262;
/** Distingue estos ids de los de ESPN al pedir el detalle. */
export const ID_PREFIX = 'af-';

interface AfTeam {
  id?: number;
  name?: string;
  logo?: string;
}

interface AfPerson {
  id?: number | null;
  name?: string | null;
}

interface AfLineupPlayer {
  player?: AfPerson & { number?: number | null; pos?: string | null; grid?: string | null };
}

export interface AfFixture {
  fixture?: {
    id?: number;
    date?: string;
    venue?: { name?: string | null };
    status?: { short?: string; elapsed?: number | null; extra?: number | null };
  };
  league?: { round?: string; season?: number };
  teams?: { home?: AfTeam; away?: AfTeam };
  goals?: { home?: number | null; away?: number | null };
  score?: { penalty?: { home?: number | null; away?: number | null } };
  events?: {
    time?: { elapsed?: number | null; extra?: number | null };
    team?: AfTeam;
    player?: AfPerson;
    assist?: AfPerson;
    type?: string;
    detail?: string;
    comments?: string | null;
  }[];
  lineups?: {
    team?: AfTeam;
    coach?: AfPerson;
    formation?: string | null;
    startXI?: AfLineupPlayer[];
    substitutes?: AfLineupPlayer[];
  }[];
  statistics?: { team?: AfTeam; statistics?: { type?: string; value?: number | string | null }[] }[];
}

interface AfStanding {
  rank?: number;
  team?: AfTeam;
  points?: number;
  goalsDiff?: number;
  group?: string;
  description?: string | null;
  all?: { played?: number };
}

const STATUS: Record<string, MatchStatus> = {
  HT: 'halftime',
  FT: 'finished',
  AET: 'finished',
  PEN: 'finished',
  PST: 'postponed',
  SUSP: 'suspended',
  ABD: 'suspended',
  INT: 'delayed',
  CANC: 'cancelled',
  AWD: 'finished',
  WO: 'finished',
  '1H': 'live',
  '2H': 'live',
  ET: 'live',
  BT: 'live',
  P: 'live',
  LIVE: 'live',
};

const STAGE: Record<string, string> = {
  AET: 'En tiempo extra',
  PEN: 'En penales',
  ET: 'Tiempo extra',
  BT: 'Tiempo extra',
  P: 'Penales',
};

function minuteOf(elapsed?: number | null, extra?: number | null): string | null {
  if (!elapsed) return null;
  return extra ? `${elapsed}+${extra}` : String(elapsed);
}

export function roundLabel(round: string | undefined): string {
  const text = round ?? '';
  const number = text.match(/-\s*(\d+)\s*$/)?.[1];
  if (/quarter/i.test(text)) return 'Cuartos de Final';
  if (/semi/i.test(text)) return 'Semifinal';
  if (/play-?in|reclas/i.test(text)) return 'Play-In';
  if (number) return `Jornada ${number}`;
  return /final/i.test(text) ? 'Final' : 'Otros partidos';
}

export function afToMatch(raw: AfFixture): Match {
  const code = raw.fixture?.status?.short ?? '';
  const status = STATUS[code] ?? 'scheduled';
  const side = (key: Side) => ({
    team: toTeam(raw.teams?.[key]?.name, raw.teams?.[key]?.logo),
    score: raw.goals?.[key] ?? null,
    penalties: raw.score?.penalty?.[key] ?? null,
    aggregate: null,
  });
  return {
    id: `${ID_PREFIX}${raw.fixture?.id ?? ''}`,
    kickoff: new Date(raw.fixture?.date ?? 0).toISOString(),
    timeConfirmed: code !== 'TBD',
    status,
    minute: status === 'live' ? minuteOf(raw.fixture?.status?.elapsed, raw.fixture?.status?.extra) : null,
    stage: STAGE[code] ?? null,
    roundLabel: roundLabel(raw.league?.round),
    leg: null,
    venue: raw.fixture?.venue?.name ?? null,
    home: side('home'),
    away: side('away'),
  };
}

const POSITIONS: Record<string, string> = { G: 'Portero', D: 'Defensa', M: 'Mediocampista', F: 'Delantero' };

/** "2:4" es fila 2, cuarto de izquierda a derecha; se pasa a la numeración de ESPN. */
function gridToPlace(formation: string | null | undefined, grid: string | null | undefined): number | null {
  const [row = 0, column = 0] = (grid ?? '').split(':').map(Number);
  return FORMATIONS[formation ?? '']?.[row - 1]?.[column - 1] ?? null;
}

const VAR_TEXT: ReadonlyArray<[RegExp, string]> = [
  [/goal (cancelled|disallowed)/i, 'Gol anulado'],
  [/goal confirmed/i, 'Gol válido'],
  [/penalty cancelled/i, 'No hay penal'],
  [/penalty/i, 'Se marca penal'],
  [/card/i, 'Se corrige la tarjeta'],
];

export function afToDetail(raw: AfFixture): MatchDetail {
  const match = afToMatch(raw);
  const score = { home: 0, away: 0 };

  const events = (raw.events ?? []).flatMap((item, index): MatchEvent[] => {
    const side = item.team?.id === raw.teams?.home?.id ? 'home' : 'away';
    const detail = item.detail ?? '';
    const base: Omit<MatchEvent, 'kind'> = {
      id: `${match.id}-${index}`,
      minute: minuteOf(item.time?.elapsed, item.time?.extra),
      side,
      player: item.player?.name ?? null,
      playerIn: null,
      playerOut: null,
      assist: null,
      detail: null,
      score: null,
      scored: null,
    };
    const type = item.type?.toLowerCase();

    if (type === 'goal') {
      const missed = /missed/i.test(detail);
      if (/shootout/i.test(item.comments ?? '')) return [{ ...base, kind: 'shootout', scored: !missed }];
      if (missed) return [{ ...base, kind: 'penalty-missed' }];
      const own = /own/i.test(detail);
      score[side] += 1;
      return [{
        ...base,
        kind: 'goal',
        assist: own ? null : (item.assist?.name ?? null),
        detail: own ? 'Autogol' : /penalty/i.test(detail) ? 'De penal' : null,
        score: { ...score },
      }];
    }
    // En los cambios, API-Football pone en "player" a quien sale y en "assist" a quien entra.
    if (type === 'subst') {
      return [{ ...base, kind: 'substitution', player: null, playerIn: item.assist?.name ?? null, playerOut: item.player?.name ?? null }];
    }
    if (type === 'card') {
      if (/yellow/i.test(detail) && !/second/i.test(detail)) return [{ ...base, kind: 'yellow' }];
      return [{ ...base, kind: 'red', detail: /second/i.test(detail) ? 'Por doble amarilla' : null }];
    }
    if (type === 'var') {
      return [{ ...base, kind: 'var', detail: VAR_TEXT.find(([p]) => p.test(detail))?.[1] ?? 'Jugada revisada' }];
    }
    return [];
  });

  const cameOn = new Set(events.map((event) => event.playerIn).filter(Boolean));
  const wentOff = new Set(events.map((event) => event.playerOut).filter(Boolean));
  const lineup = (key: Side): Lineup | null => {
    const found = raw.lineups?.find((item) => item.team?.id === raw.teams?.[key]?.id);
    if (!found?.startXI?.length) return null;
    const toPlayer = ({ player }: AfLineupPlayer, index: number): Player => ({
      id: String(player?.id ?? `${key}-${index}`),
      name: player?.name ?? 'Jugador por confirmar',
      shortName: shortName(player?.name ?? 'Jugador por confirmar'),
      number: player?.number == null ? null : String(player.number),
      position: POSITIONS[player?.pos ?? ''] ?? null,
      formationPlace: gridToPlace(found.formation, player?.grid),
      cameOn: cameOn.has(player?.name ?? ''),
      wentOff: wentOff.has(player?.name ?? ''),
    });
    return {
      coach: found.coach?.name ?? null,
      formation: found.formation ?? null,
      starters: found.startXI.map(toPlayer),
      substitutes: (found.substitutes ?? []).map(toPlayer),
    };
  };
  const stats = match.status === 'scheduled' ? [] : toStatRows((side, { apiFootball }) => {
    const team = raw.statistics?.find((item) => item.team?.id === raw.teams?.[side]?.id);
    const found = team?.statistics?.find((item) => item.type === apiFootball);
    // Un dato presente sin valor significa cero: así llegan las tarjetas que nadie ha visto.
    return found ? Number.parseFloat(String(found.value ?? 0)) : null;
  });
  return { match, events, lineups: { home: lineup('home'), away: lineup('away') }, stats };
}

export function afToRounds(fixtures: AfFixture[]): Round[] {
  const groups = Map.groupBy(fixtures, (item) => {
    const season = item.league?.season ?? 0;
    const tournament = /clausura/i.test(item.league?.round ?? '') ? `Clausura ${season + 1}` : `Apertura ${season}`;
    return `${tournament}|${roundLabel(item.league?.round)}`;
  });
  return sortRounds(
    [...groups].map(([key, items]) => {
      const [tournament = '', label = ''] = key.split('|');
      return {
        id: key.toLowerCase().replace(/[ |]/g, '-'),
        label,
        tournament,
        matches: items.map(afToMatch),
      };
    }),
  );
}

function afZone(description: string | null | undefined): Zone {
  if (!description) return null;
  if (/play-?\s?in|reclas/i.test(description)) return 'play-in';
  return /quarter|final|play-?offs?|promotion/i.test(description) ? 'liguilla' : null;
}

export function afToStandings(groups: AfStanding[][], tournament: string): Standings {
  const wanted = tournament.split(' ')[0] ?? '';
  const table = groups.find((rows) => rows[0]?.group?.includes(wanted)) ?? groups[0] ?? [];
  return {
    title: tournament || 'Tabla General',
    rows: table.map((row, index) => ({
      position: row.rank ?? index + 1,
      team: toTeam(row.team?.name, row.team?.logo),
      played: row.all?.played ?? 0,
      goalDifference: row.goalsDiff ?? 0,
      points: row.points ?? 0,
      zone: afZone(row.description),
    })),
  };
}

export class ApiFootballProvider implements MatchProvider {
  readonly #cache: TtlCache;
  readonly #key: string;

  constructor(cache: TtlCache, key: string) {
    this.#cache = cache;
    this.#key = key;
  }

  async #request<T>(path: string): Promise<T[]> {
    const body = (await fetchJson(`${API}${path}`, { 'x-apisports-key': this.#key })) as {
      response?: T[];
      errors?: unknown;
    };
    // Los errores de cuota o de clave llegan con HTTP 200.
    if (body.errors && Object.keys(body.errors).length > 0) {
      throw new Error(`API-Football: ${JSON.stringify(body.errors)}`);
    }
    return body.response ?? [];
  }

  #seasonYear(): number {
    const now = new Date();
    return now.getUTCFullYear() - (now.getUTCMonth() < 5 ? 1 : 0);
  }

  #season(): Promise<Cached<Round[]>> {
    const year = this.#seasonYear();
    return this.#cache.get(`af:season:${year}`, SCOREBOARD_TTL, async () =>
      afToRounds(await this.#request<AfFixture>(`/fixtures?league=${LEAGUE}&season=${year}`)),
    );
  }

  #sourced<T>(data: T, part: Cached<unknown>): Sourced<T> {
    return { data, source: 'api-football', updatedAt: part.fetchedAt, stale: part.stale };
  }

  async getToday() {
    const season = await this.#season();
    return this.#sourced(toToday([], season.value, Date.now()), season);
  }

  async getRounds() {
    const season = await this.#season();
    return this.#sourced(toRoundList(season.value, Date.now()), season);
  }

  async getRound(id: string) {
    const season = await this.#season();
    const round = season.value.find((item) => item.id === id);
    if (!round) throw new NotFoundError(`Jornada desconocida: ${id}`);
    return this.#sourced(round, season);
  }

  async getMatch(id: string) {
    const detail = await this.#cache.get(
      `af:match:${id}`,
      (value: MatchDetail) => detailTtl(value.match, Date.now()),
      async () => {
        const [raw] = await this.#request<AfFixture>(`/fixtures?id=${id.slice(ID_PREFIX.length)}`);
        if (!raw) throw new NotFoundError(`Partido desconocido: ${id}`);
        return afToDetail(raw);
      },
    );
    return this.#sourced(detail.value, detail);
  }

  async getStandings() {
    const month = new Date().getUTCMonth();
    const year = this.#seasonYear();
    const tournament = month >= 5 ? `Apertura ${year}` : `Clausura ${year + 1}`;
    const table = await this.#cache.get('af:standings', STANDINGS_TTL, async () => {
      const [item] = await this.#request<{ league?: { standings?: AfStanding[][] } }>(
        `/standings?league=${LEAGUE}&season=${year}`,
      );
      return afToStandings(item?.league?.standings ?? [], tournament);
    });
    return this.#sourced(table.value, table);
  }
}
