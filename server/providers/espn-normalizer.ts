import type {
  Lineup,
  Match,
  MatchDetail,
  MatchEvent,
  MatchSide,
  MatchStatus,
  Side,
  Standings,
  TeamStatRow,
  Zone,
} from '../../shared/types.ts';
import { toStatRows } from '../stats.ts';
import { shortName, toTeam } from '../teams.ts';
import type {
  EspnCompetition,
  EspnCompetitor,
  EspnDetail,
  EspnPlay,
  EspnRoster,
  EspnRosterEntry,
  EspnStandings,
  EspnStatus,
  EspnSummary,
} from './espn-types.ts';

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** "45'+2'" → "45+2" */
export function cleanMinute(clock: string | undefined): string | null {
  const minute = clock?.replaceAll("'", '').trim();
  return minute && /^\d+(\+\d+)?$/.test(minute) && minute !== '0' ? minute : null;
}

export function toStatus(status: EspnStatus | undefined): MatchStatus {
  const name = status?.type?.name ?? '';
  if (name.includes('POSTPONED')) return 'postponed';
  if (/CANCELL?ED|FORFEIT/.test(name)) return 'cancelled';
  if (/SUSPENDED|ABANDONED/.test(name)) return 'suspended';
  if (name.includes('DELAY')) return 'delayed';
  if (name === 'STATUS_HALFTIME') return 'halftime';
  if (status?.type?.state === 'in') return 'live';
  if (status?.type?.state === 'post' || status?.type?.completed) return 'finished';
  return 'scheduled';
}

function toStage(status: EspnStatus | undefined): string | null {
  const name = status?.type?.name ?? '';
  if (name === 'STATUS_FINAL_PEN') return 'En penales';
  if (name === 'STATUS_FINAL_AET') return 'En tiempo extra';
  if (status?.type?.state !== 'in') return null;
  if (name.includes('SHOOTOUT') || status.period === 5) return 'Penales';
  if (/OVERTIME|EXTRA|_ET$/.test(name) || status.period === 3 || status.period === 4) return 'Tiempo extra';
  return null;
}

function toSide(competitor: EspnCompetitor | undefined, showScore: boolean): MatchSide {
  const team = competitor?.team;
  const score = competitor?.score;
  return {
    team: toTeam(team?.displayName, team?.logo ?? team?.logos?.[0]?.href),
    score: showScore ? toNumber(typeof score === 'object' ? score?.displayValue : score) : null,
    penalties: toNumber(competitor?.shootoutScore),
    aggregate: toNumber(competitor?.aggregateScore),
  };
}

export function toMatch(
  competition: EspnCompetition | undefined,
  extra: { id?: string; date?: string; status?: EspnStatus; roundLabel?: string | null; venue?: string } = {},
): Match {
  const status = competition?.status ?? extra.status;
  const matchStatus = toStatus(status);
  const started = !['scheduled', 'postponed', 'cancelled'].includes(matchStatus);
  const competitors = competition?.competitors ?? [];
  const leg = competition?.leg?.value;
  return {
    id: competition?.id ?? extra.id ?? '',
    kickoff: new Date(competition?.date ?? extra.date ?? 0).toISOString(),
    timeConfirmed: competition?.timeValid ?? true,
    status: matchStatus,
    minute: matchStatus === 'live' ? cleanMinute(status?.displayClock) : null,
    stage: toStage(status),
    roundLabel: extra.roundLabel ?? null,
    leg: leg === 1 ? 'Ida' : leg === 2 ? 'Vuelta' : null,
    venue: competition?.venue?.fullName ?? extra.venue ?? null,
    home: toSide(competitors.find((c) => c.homeAway === 'home') ?? competitors[0], started),
    away: toSide(competitors.find((c) => c.homeAway === 'away') ?? competitors[1], started),
  };
}

export function toPosition(name: string | undefined): string | null {
  if (!name) return null;
  if (/goal/i.test(name)) return 'Portero';
  if (/midfield/i.test(name)) return 'Mediocampista';
  if (/defender|back|sweeper/i.test(name)) return 'Defensa';
  if (/forward|striker|wing/i.test(name)) return 'Delantero';
  return null;
}

function toLineup(roster: EspnRoster | undefined): Lineup | null {
  const entries = roster?.roster ?? [];
  if (!entries.some((entry) => entry.starter)) return null;
  const toPlace = (value: unknown) => {
    const place = toNumber(value);
    return place !== null && place >= 1 && place <= 11 ? place : null;
  };
  const nameOf = (entry: EspnRosterEntry) => entry.athlete?.displayName ?? 'Jugador por confirmar';
  const players = entries.map((entry, index) => ({
    starter: entry.starter ?? false,
    player: {
      id: entry.athlete?.id ?? `${roster?.homeAway}-${index}`,
      name: nameOf(entry),
      shortName: entry.athlete?.lastName ?? shortName(nameOf(entry)),
      number: entry.jersey ?? null,
      position: toPosition(entry.position?.name),
      formationPlace: toPlace(entry.formationPlace),
      cameOn: entry.subbedIn === true,
      wentOff: entry.subbedOut === true,
    },
  }));
  const coach = Array.isArray(roster?.coach) ? roster.coach[0] : roster?.coach;
  return {
    coach: coach?.displayName ?? null,
    formation: roster?.formation ?? null,
    starters: players.filter((p) => p.starter).map((p) => p.player),
    substitutes: players.filter((p) => !p.starter).map((p) => p.player),
  };
}

const PERIOD_TEXT: Record<string, string> = {
  kickoff: 'Comienza el partido',
  halftime: 'Medio Tiempo',
  'start-2nd-half': 'Comienza el segundo tiempo',
  'end-regular-time': 'Termina el segundo tiempo',
  'start-extra-time': 'Comienza el tiempo extra',
  'halftime-extra-time': 'Descanso del tiempo extra',
  'start-2nd-half-extra-time': 'Segundo tiempo extra',
  'end-extra-time': 'Termina el tiempo extra',
  'start-shootout': 'Comienza la tanda de penales',
  'end-match': 'Final del partido',
};

/** Traduce la decisión del VAR; ESPN solo la da como frase en inglés. */
export function translateVar(text: string): string {
  const person = text.match(/(?:card change|upgraded|red card|yellow card)\s+(.+?)\s*\(/i)?.[1];
  const about = person ? ` a ${person}` : '';
  if (/overturned|no goal/i.test(text)) return 'Gol anulado';
  if (/no penalty|penalty cancelled/i.test(text)) return 'No hay penal';
  if (/penalty/i.test(text)) return 'Se marca penal';
  if (/no red card/i.test(text)) return `No hay tarjeta roja${person ? ` para ${person}` : ''}`;
  if (/no card change/i.test(text)) return `Se mantiene la tarjeta${about}`;
  if (/upgraded/i.test(text)) return `Cambia a tarjeta roja${person ? ` para ${person}` : ''}`;
  if (/card changed/i.test(text)) return 'Se corrige la tarjeta';
  if (/goal/i.test(text)) return 'Gol válido';
  return 'Jugada revisada';
}

const blankEvent = {
  minute: null,
  side: null,
  player: null,
  playerIn: null,
  playerOut: null,
  assist: null,
  detail: null,
  score: null,
  scored: null,
} satisfies Omit<MatchEvent, 'id' | 'kind'>;

function goalDetail(type: string, text: string): string | null {
  if (type.includes('own-goal')) return 'Autogol';
  if (type.includes('penalty')) return 'De penal';
  if (type.includes('header')) return 'De cabeza';
  if (type.includes('free-kick')) return 'De tiro libre';
  if (type.includes('volley')) return 'De volea';
  return /converts the penalty/i.test(text) ? 'De penal' : null;
}

function playToEvent(play: EspnPlay, index: number, side: Side | null): MatchEvent | null {
  const type = play.type?.type ?? '';
  const [first, second] = (play.participants ?? []).map((p) => p.athlete?.displayName ?? null);
  const base: Omit<MatchEvent, 'kind'> = {
    ...blankEvent,
    id: play.id ?? `${type}-${index}`,
    minute: cleanMinute(play.clock?.displayValue),
    side,
  };

  if (PERIOD_TEXT[type]) return { ...base, kind: 'period', side: null, detail: PERIOD_TEXT[type] };
  if (type === 'substitution') {
    return { ...base, kind: 'substitution', playerIn: first ?? null, playerOut: second ?? null };
  }
  if (/penalty---(saved|missed)/.test(type)) return { ...base, kind: 'penalty-missed', player: first ?? null };
  if (type.startsWith('var-') || type === 'deleted-after-review') {
    return { ...base, kind: 'var', detail: type === 'deleted-after-review' ? 'Gol anulado' : translateVar(play.text ?? '') };
  }
  if (type.startsWith('goal') || type === 'own-goal' || type === 'penalty---scored') {
    const detail = goalDetail(type, play.text ?? '');
    // En un autogol el segundo participante no es una asistencia.
    return { ...base, kind: 'goal', player: first ?? null, assist: detail === 'Autogol' ? null : (second ?? null), detail };
  }
  if (type.includes('red')) {
    return { ...base, kind: 'red', player: first ?? null, detail: /second yellow/i.test(play.text ?? '') ? 'Por doble amarilla' : null };
  }
  if (type.includes('yellow')) return { ...base, kind: 'yellow', player: first ?? null };
  return null;
}

/** Respaldo: los goles y tarjetas del encabezado cuando aún no hay narración. */
function detailToEvent(detail: EspnDetail, index: number, side: Side | null): MatchEvent | null {
  const kind = detail.scoringPlay ? 'goal' : detail.redCard ? 'red' : detail.yellowCard ? 'yellow' : null;
  if (!kind || detail.shootout) return null;
  return {
    ...blankEvent,
    id: `detalle-${index}`,
    kind,
    minute: cleanMinute(detail.clock?.displayValue),
    side,
    player: detail.athletesInvolved?.[0]?.displayName ?? null,
    detail: kind !== 'goal' ? null : detail.ownGoal ? 'Autogol' : detail.penaltyKick ? 'De penal' : null,
  };
}

/** Orden dentro del partido: periodo, minuto y tiempo agregado. */
function playOrder(play: EspnPlay): number {
  const added = Number(play.clock?.displayValue?.match(/\+(\d+)/)?.[1] ?? 0);
  return (play.period?.number ?? 0) * 1e7 + (play.clock?.value ?? 0) * 100 + added;
}

export function withRunningScore(events: MatchEvent[]): MatchEvent[] {
  const score = { home: 0, away: 0 };
  return events.map((event) => {
    if (event.kind !== 'goal' || !event.side) return event;
    score[event.side] += 1;
    return { ...event, score: { ...score } };
  });
}

function toEvents(summary: EspnSummary, competition: EspnCompetition | undefined, finished: boolean): MatchEvent[] {
  const teams = new Map<string, Side>();
  for (const { homeAway, team } of competition?.competitors ?? []) {
    if (homeAway !== 'home' && homeAway !== 'away') continue;
    if (team?.id) teams.set(team.id, homeAway);
    if (team?.displayName) teams.set(team.displayName, homeAway);
  }
  const sideOf = (team: EspnPlay['team']) => teams.get(team?.id ?? '') ?? teams.get(team?.displayName ?? '') ?? null;

  const plays = (summary.keyEvents ?? []).filter((play) => !play.shootout);
  if (plays.length === 0) {
    return withRunningScore(
      (competition?.details ?? []).flatMap((detail, i) => detailToEvent(detail, i, sideOf(detail.team)) ?? []),
    );
  }

  // El VAR solo aparece en la narración, no en los eventos principales.
  const known = new Set(plays.map((play) => play.id));
  const reviews = (summary.commentary ?? []).flatMap(({ play }) => {
    const type = play?.type?.type ?? '';
    return play && !known.has(play.id) && (type.startsWith('var-') || type === 'deleted-after-review') ? [play] : [];
  });

  const hasExtraTime = plays.some((play) => (play.period?.number ?? 0) > 2);
  const hasEndMatch = plays.some((play) => play.type?.type === 'end-match');
  const ordered = [...plays, ...reviews].sort((a, b) => playOrder(a) - playOrder(b));

  const events: MatchEvent[] = [];
  ordered.forEach((play, index) => {
    const event = playToEvent(play, index, sideOf(play.team));
    if (!event) return;
    if (play.type?.type === 'end-regular-time' && finished && !hasExtraTime && !hasEndMatch) {
      event.detail = 'Final del partido';
    }
    // ESPN suele narrar dos veces la misma decisión (gol anulado + "No Goal").
    const repeated = event.kind === 'var' && events.some(
      (other) => other.kind === 'var' && other.minute === event.minute && other.detail === event.detail,
    );
    if (!repeated) events.push(event);
  });

  const shots = (summary.shootout ?? [])
    .flatMap(({ id, shots: list }) => (list ?? []).map((shot) => ({ ...shot, side: teams.get(id ?? '') ?? null })))
    .sort((a, b) => (toNumber(a.id) ?? 0) - (toNumber(b.id) ?? 0) || (a.shotNumber ?? 0) - (b.shotNumber ?? 0))
    .map((shot, index): MatchEvent => ({
      ...blankEvent,
      id: `penal-${shot.id ?? index}`,
      kind: 'shootout',
      side: shot.side,
      player: shot.player ?? null,
      scored: shot.didScore ?? null,
    }));
  if (shots.length > 0) {
    const end = events.findIndex((event) => event.detail === PERIOD_TEXT['end-match']);
    events.splice(end === -1 ? events.length : end, 0, ...shots);
  }
  return withRunningScore(events);
}

function toStats(summary: EspnSummary, match: Match): TeamStatRow[] {
  // Antes de comenzar, ESPN pone ahí los números del torneo y no los del partido.
  if (match.home.score === null) return [];
  return toStatRows((side, { espn }) => {
    const team = summary.boxscore?.teams?.find((item) => item.homeAway === side);
    return toNumber(team?.statistics?.find((item) => item.name === espn)?.displayValue?.replace('%', ''));
  });
}

/**
 * @param base El mismo partido según el marcador general: completa lo que el
 * detalle no trae (jornada, estadio, minuto).
 */
export function toMatchDetail(summary: EspnSummary, base: Match | null = null): MatchDetail {
  const competition = summary.header?.competitions?.[0];
  if (!competition) throw new Error('ESPN devolvió un detalle sin partido');
  const own = toMatch(competition, { id: summary.header?.id, venue: summary.gameInfo?.venue?.fullName });
  const match: Match = {
    ...own,
    timeConfirmed: base?.timeConfirmed ?? own.timeConfirmed,
    minute: own.minute ?? (own.status === 'live' && base?.status === 'live' ? base.minute : null),
    stage: own.stage ?? (own.status === base?.status ? base.stage : null),
    roundLabel: base?.roundLabel ?? null,
    leg: own.leg ?? base?.leg ?? null,
    venue: own.venue ?? base?.venue ?? null,
  };
  const roster = (side: Side) => summary.rosters?.find((r) => r.homeAway === side);
  return {
    match,
    events: toEvents(summary, competition, match.status === 'finished'),
    lineups: { home: toLineup(roster('home')), away: toLineup(roster('away')) },
    stats: toStats(summary, match),
  };
}

export function toZone(description: string | undefined): Zone {
  if (!description) return null;
  if (/play-?\s?in|reclassif|repechaje/i.test(description)) return 'play-in';
  if (/playoff|quarter|liguilla|qualif/i.test(description)) return 'liguilla';
  return null;
}

export function toStandings(raw: EspnStandings): Standings {
  const group = raw.children?.[0];
  const rows = (group?.standings?.entries ?? []).map((entry, index) => {
    const stat = (name: string) => entry.stats?.find((s) => s.name === name)?.value;
    return {
      position: stat('rank') || index + 1,
      team: toTeam(entry.team?.displayName, entry.team?.logo ?? entry.team?.logos?.[0]?.href),
      played: stat('gamesPlayed') ?? 0,
      goalDifference: stat('pointDifferential') ?? 0,
      points: stat('points') ?? 0,
      zone: toZone(entry.note?.description),
    };
  });
  // "2026 Torneo Apertura" → "Apertura 2026"
  const name = group?.name?.match(/(\d{4}).*?(Apertura|Clausura)/i);
  return {
    title: name ? `${name[2]} ${name[1]}` : 'Tabla General',
    rows: rows.sort((a, b) => a.position - b.position),
  };
}
