/** Solo los campos que usamos; todos opcionales porque ESPN los omite según el estado del partido. */

export interface EspnTeam {
  id?: string;
  displayName?: string;
  logo?: string;
  logos?: { href?: string }[];
}

export interface EspnCompetitor {
  homeAway?: string;
  score?: string | number | { displayValue?: string };
  shootoutScore?: number | string;
  aggregateScore?: number | string;
  team?: EspnTeam;
}

export interface EspnStatus {
  displayClock?: string;
  period?: number;
  type?: { name?: string; state?: string; completed?: boolean };
}

export interface EspnAthlete {
  id?: string;
  displayName?: string;
  lastName?: string;
}

export interface EspnDetail {
  type?: { text?: string };
  clock?: { displayValue?: string };
  team?: { id?: string };
  scoringPlay?: boolean;
  redCard?: boolean;
  yellowCard?: boolean;
  penaltyKick?: boolean;
  ownGoal?: boolean;
  shootout?: boolean;
  athletesInvolved?: EspnAthlete[];
}

export interface EspnCompetition {
  id?: string;
  date?: string;
  timeValid?: boolean;
  status?: EspnStatus;
  venue?: { fullName?: string };
  leg?: { value?: number };
  series?: unknown;
  competitors?: EspnCompetitor[];
  details?: EspnDetail[];
}

export interface EspnEvent {
  id?: string;
  date?: string;
  season?: { year?: number; slug?: string };
  status?: EspnStatus;
  competitions?: EspnCompetition[];
}

export interface EspnScoreboard {
  events?: EspnEvent[];
}

export interface EspnPlay {
  id?: string;
  type?: { type?: string; text?: string };
  text?: string;
  period?: { number?: number };
  clock?: { value?: number; displayValue?: string };
  team?: { id?: string; displayName?: string };
  participants?: { athlete?: EspnAthlete }[];
  shootout?: boolean;
}

export interface EspnRosterEntry {
  starter?: boolean;
  jersey?: string;
  athlete?: EspnAthlete;
  position?: { name?: string; abbreviation?: string };
  subbedIn?: boolean;
  subbedOut?: boolean;
  /** Del 1 al 11 en los titulares y 0 en los suplentes; llega como texto. */
  formationPlace?: string | number;
}

export interface EspnRoster {
  homeAway?: string;
  formation?: string;
  roster?: EspnRosterEntry[];
  coach?: EspnAthlete | EspnAthlete[];
}

export interface EspnBoxscoreTeam {
  homeAway?: string;
  statistics?: { name?: string; displayValue?: string }[];
}

export interface EspnSummary {
  header?: { id?: string; competitions?: EspnCompetition[] };
  gameInfo?: { venue?: { fullName?: string } };
  rosters?: EspnRoster[];
  boxscore?: { teams?: EspnBoxscoreTeam[] };
  keyEvents?: EspnPlay[];
  commentary?: { play?: EspnPlay }[];
  shootout?: { id?: string; shots?: { id?: string; player?: string; shotNumber?: number; didScore?: boolean }[] }[];
}

export interface EspnStandings {
  children?: {
    name?: string;
    standings?: {
      entries?: {
        team?: EspnTeam;
        note?: { description?: string };
        stats?: { name?: string; value?: number }[];
      }[];
    };
  }[];
}
