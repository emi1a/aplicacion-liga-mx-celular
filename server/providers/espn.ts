import type { Match, Round } from '../../shared/types.ts';
import type { Cached, TtlCache } from '../cache.ts';
import { fetchJson, NotFoundError } from '../http.ts';
import { inferRounds } from '../rounds.ts';
import { sortRounds, toRoundList, toToday } from '../schedule.ts';
import { CALENDAR_TTL, detailTtl, SCOREBOARD_TTL, STANDINGS_TTL } from '../ttl.ts';
import { toMatch, toMatchDetail, toStandings } from './espn-normalizer.ts';
import type { EspnScoreboard, EspnStandings, EspnSummary } from './espn-types.ts';
import type { MatchProvider, Sourced } from './provider.ts';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1';
/** La ruta /apis/site/v2/…/standings responde 404; la tabla vive en /apis/v2. */
const STANDINGS_URL = 'https://site.api.espn.com/apis/v2/sports/soccer/mex.1/standings';

interface BoardMatch {
  match: Match;
  seasonYear: number;
  phase: string;
}

const PHASES: ReadonlyArray<[RegExp, string]> = [
  [/play-?in|reclass/, 'Play-In'],
  [/quarter/, 'Cuartos de Final'],
  [/semi/, 'Semifinal'],
  [/final/, 'Final'],
];

export function groupIntoRounds(board: BoardMatch[]): Round[] {
  const phases = Map.groupBy(board, (item) => `${item.seasonYear}|${item.phase}`);
  const rounds: Round[] = [];

  for (const items of phases.values()) {
    const { phase, seasonYear } = items[0]!;
    const isClausura = phase.includes('clausura');
    const tournament = isClausura
      ? `Clausura ${seasonYear + 1}`
      : phase.includes('apertura') ? `Apertura ${seasonYear}` : `Temporada ${seasonYear}`;
    const add = (key: string, label: string, matches: Match[]) =>
      rounds.push({
        id: `${tournament}-${key}`.toLowerCase().replaceAll(' ', '-'),
        label,
        tournament,
        matches: matches.map((match) => ({ ...match, roundLabel: label })),
      });

    const knockout = PHASES.find(([pattern]) => pattern.test(phase))?.[1];
    if (knockout) {
      add(knockout, knockout, items.map((item) => item.match));
      continue;
    }

    const numbers = inferRounds(
      items.map(({ match }) => ({
        id: match.id,
        kickoff: match.kickoff,
        homeId: match.home.team.id,
        awayId: match.away.team.id,
      })),
    );
    for (const [number, list] of Map.groupBy(items, (item) => numbers.get(item.match.id) ?? 1)) {
      add(`jornada-${number}`, `Jornada ${number}`, list.map((item) => item.match));
    }
  }
  return sortRounds(rounds);
}

function parseBoard(raw: EspnScoreboard): BoardMatch[] {
  return (raw.events ?? []).map((event) => ({
    match: toMatch(event.competitions?.[0], { id: event.id, date: event.date, status: event.status }),
    seasonYear: event.season?.year ?? new Date(event.date ?? 0).getUTCFullYear(),
    phase: event.season?.slug ?? '',
  }));
}

/** ESPN agrupa los partidos por día de Norteamérica, no por UTC. */
function boardDays(now: number): string[] {
  const day = (timeZone: string) =>
    new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(now)
      .replaceAll('-', '');
  return [...new Set([day('America/Los_Angeles'), day('America/New_York')])];
}

/** La temporada de ESPN va de junio a mayo. */
function seasonMonths(startYear: number): string[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = ((5 + i) % 12) + 1;
    return `${startYear + (month < 6 ? 1 : 0)}${String(month).padStart(2, '0')}`;
  });
}

export class EspnProvider implements MatchProvider {
  readonly #cache: TtlCache;
  readonly #fetch: (url: string) => Promise<unknown>;
  readonly #now: () => number;

  constructor(cache: TtlCache, fetcher = (url: string) => fetchJson(url), now: () => number = Date.now) {
    this.#cache = cache;
    this.#fetch = fetcher;
    this.#now = now;
  }

  #sourced<T>(data: T, parts: Cached<unknown>[]): Sourced<T> {
    return {
      data,
      source: 'espn',
      updatedAt: Math.min(...parts.map((part) => part.fetchedAt)),
      stale: parts.some((part) => part.stale),
    };
  }

  /**
   * `dates` acepta un día (AAAAMMDD) o un mes (AAAAMM). Los rangos
   * AAAAMMDD-AAAAMMDD hoy responden 400, por eso el calendario se pide por mes.
   */
  #board(dates: string, ttl: number): Promise<Cached<BoardMatch[]>> {
    return this.#cache.get(`espn:board:${dates}`, ttl, async () =>
      parseBoard((await this.#fetch(`${SITE}/scoreboard?dates=${dates}&limit=300`)) as EspnScoreboard),
    );
  }

  async #season(): Promise<Round[]> {
    const now = new Date(this.#now());
    const startYear = now.getUTCFullYear() - (now.getUTCMonth() < 5 ? 1 : 0);
    for (const year of [startYear, startYear - 1]) {
      const months = await Promise.all(seasonMonths(year).map((month) => this.#board(month, CALENDAR_TTL)));
      const unique = new Map(months.flatMap((month) => month.value).map((item) => [item.match.id, item]));
      // En junio la temporada nueva puede no tener partidos todavía.
      if (unique.size > 0) return groupIntoRounds([...unique.values()]);
    }
    return [];
  }

  async getToday() {
    const [days, rounds] = await Promise.all([
      Promise.all(boardDays(this.#now()).map((day) => this.#board(day, SCOREBOARD_TTL))),
      // Sin calendario todavía se pueden mostrar los partidos en vivo.
      this.#season().catch((): Round[] => []),
    ]);
    const live = days.flatMap((day) => day.value.map((item) => item.match));
    return this.#sourced(toToday(live, rounds, this.#now()), days);
  }

  async getRounds() {
    return {
      data: toRoundList(await this.#season(), this.#now()),
      source: 'espn' as const,
      updatedAt: this.#now(),
      stale: false,
    };
  }

  async getRound(id: string) {
    const round = (await this.#season()).find((item) => item.id === id);
    if (!round) throw new NotFoundError(`Jornada desconocida: ${id}`);

    // Se vuelven a pedir los meses de la jornada para tener marcadores al día.
    const months = new Set(
      round.matches.flatMap(({ kickoff }) => {
        // Un partido nocturno del último día del mes cae en el mes siguiente en UTC.
        const local = new Date(Date.parse(kickoff) - 7 * 3_600_000).toISOString();
        return [local.slice(0, 7).replace('-', '')];
      }),
    );
    const boards = await Promise.all([...months].map((month) => this.#board(month, SCOREBOARD_TTL)));
    const fresh = new Map(boards.flatMap((board) => board.value).map(({ match }) => [match.id, match]));
    const matches = round.matches.map((match) => ({
      ...(fresh.get(match.id) ?? match),
      roundLabel: match.roundLabel,
    }));
    return this.#sourced({ ...round, matches }, boards);
  }

  async getMatch(id: string) {
    const summary = await this.#cache.get(
      `espn:match:${id}`,
      ({ detail }) => detailTtl(detail.match, this.#now()),
      async () => {
        const raw = (await this.#fetch(`${SITE}/summary?event=${id}`)) as EspnSummary;
        return { raw: slim(raw), detail: toMatchDetail(raw) };
      },
    );

    const [days, rounds] = await Promise.all([
      summary.value.detail.match.status === 'live'
        ? Promise.all(boardDays(this.#now()).map((day) => this.#board(day, SCOREBOARD_TTL))).catch(() => [])
        : [],
      this.#season().catch((): Round[] => []),
    ]);
    const planned = rounds.flatMap((round) => round.matches).find((match) => match.id === id);
    const live = days.flatMap((day) => day.value).find((item) => item.match.id === id)?.match;
    const base = live ? { ...live, roundLabel: planned?.roundLabel ?? null } : (planned ?? null);
    return this.#sourced(toMatchDetail(summary.value.raw, base), [summary]);
  }

  async getStandings() {
    const table = await this.#cache.get('espn:standings', STANDINGS_TTL, async () =>
      toStandings((await this.#fetch(STANDINGS_URL)) as EspnStandings),
    );
    return this.#sourced(table.value, [table]);
  }
}

/** El detalle completo pesa cientos de KB; se guarda solo lo que se usa. */
function slim({ header, gameInfo, rosters, boxscore, keyEvents, commentary, shootout }: EspnSummary): EspnSummary {
  return { header, gameInfo, rosters, boxscore, keyEvents, commentary, shootout };
}
