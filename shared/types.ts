/** Modelo común que comparten el servidor y la app, sin importar de qué API vengan los datos. */

export interface Team {
  /** Clave estable e independiente del proveedor, p. ej. "america". */
  id: string;
  name: string;
  logo: string | null;
}

export type MatchStatus =
  | 'scheduled'
  | 'live'
  | 'halftime'
  | 'finished'
  | 'delayed'
  | 'postponed'
  | 'suspended'
  | 'cancelled';

export interface MatchSide {
  team: Team;
  score: number | null;
  penalties: number | null;
  /** Marcador global en series de ida y vuelta. */
  aggregate: number | null;
}

export interface Match {
  id: string;
  /** Fecha ISO en UTC; el teléfono la convierte a su zona horaria. */
  kickoff: string;
  timeConfirmed: boolean;
  status: MatchStatus;
  /** "64" o "45+2"; null si no aplica. */
  minute: string | null;
  /** Texto especial del momento: "Tiempo extra", "Penales"… */
  stage: string | null;
  roundLabel: string | null;
  leg: 'Ida' | 'Vuelta' | null;
  venue: string | null;
  home: MatchSide;
  away: MatchSide;
}

export type Side = 'home' | 'away';

export type EventKind =
  | 'goal'
  | 'substitution'
  | 'yellow'
  | 'red'
  | 'var'
  | 'penalty-missed'
  | 'shootout'
  | 'period';

export interface MatchEvent {
  id: string;
  kind: EventKind;
  minute: string | null;
  side: Side | null;
  /** Quien anota, recibe la tarjeta o cobra el penal. */
  player: string | null;
  playerIn: string | null;
  playerOut: string | null;
  assist: string | null;
  /** Aclaración en español: "De penal", "Autogol", decisión del VAR… */
  detail: string | null;
  /** Marcador después del gol. */
  score: { home: number; away: number } | null;
  /** Penal de la tanda anotado o fallado. */
  scored: boolean | null;
}

export interface Player {
  id: string;
  name: string;
  /** Apellido, para donde no cabe el nombre completo. */
  shortName: string;
  number: string | null;
  position: string | null;
  /** Lugar del titular dentro de la formación (1 a 11), según `FORMATIONS`. */
  formationPlace?: number | null;
  cameOn: boolean;
  wentOff: boolean;
}

export interface Lineup {
  coach: string | null;
  formation: string | null;
  starters: Player[];
  substitutes: Player[];
}

export interface TeamStatRow {
  id: string;
  label: string;
  home: number;
  away: number;
  percent: boolean;
  /** true si conviene tener más; en faltas, fueras de lugar y tarjetas no se resalta a nadie. */
  moreIsBetter: boolean;
}

export interface MatchDetail {
  match: Match;
  /** En orden cronológico. */
  events: MatchEvent[];
  lineups: { home: Lineup | null; away: Lineup | null };
  /** Vacío si el partido no ha comenzado o la fuente no las publica. */
  stats: TeamStatRow[];
}

export interface RoundSummary {
  id: string;
  label: string;
  tournament: string;
}

export interface RoundList {
  rounds: RoundSummary[];
  currentId: string | null;
}

export interface Round extends RoundSummary {
  matches: Match[];
}

export interface TodayData {
  /** Partidos cercanos a este momento; el teléfono filtra los de su "hoy". */
  matches: Match[];
  next: Round | null;
}

export type Zone = 'liguilla' | 'play-in' | null;

export interface StandingRow {
  position: number;
  team: Team;
  played: number;
  goalDifference: number;
  points: number;
  zone: Zone;
}

export interface Standings {
  title: string;
  rows: StandingRow[];
}

export type SourceName = 'espn' | 'api-football' | 'demo';

export interface ApiResponse<T> {
  data: T;
  source: SourceName;
  /** Momento (ms) en que se obtuvo el dato de la fuente. */
  updatedAt: number;
  /** Reloj del servidor (ms), para no depender de que el teléfono esté en hora. */
  serverNow: number;
  /** true si la fuente falló y se muestra el último dato conocido. */
  stale: boolean;
}
