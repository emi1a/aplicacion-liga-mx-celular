import type { Match } from '../shared/types.ts';

const SECOND = 1_000;
const MINUTE = 60 * SECOND;

export const SCOREBOARD_TTL = 20 * SECOND;
export const STANDINGS_TTL = 10 * MINUTE;
/** Calendario completo: solo sirve para numerar jornadas, cambia muy poco. */
export const CALENDAR_TTL = 60 * MINUTE;

export function detailTtl(match: Match, now: number): number {
  switch (match.status) {
    case 'live':
    case 'halftime':
    case 'delayed':
    case 'suspended':
      return 20 * SECOND;
    case 'finished':
    case 'cancelled':
      return 60 * MINUTE;
    case 'postponed':
      return 5 * MINUTE;
    case 'scheduled':
      return Date.parse(match.kickoff) - now < 90 * MINUTE ? 20 * SECOND : 5 * MINUTE;
  }
}
