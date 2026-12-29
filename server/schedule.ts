import type { Match, Round, RoundList, TodayData } from '../shared/types.ts';
import { median } from './rounds.ts';

const HOUR = 3_600_000;
const kickoff = (match: Match) => Date.parse(match.kickoff);
const isLive = (match: Match) => match.status === 'live' || match.status === 'halftime';

export const byKickoff = (a: Match, b: Match) => kickoff(a) - kickoff(b);

export function sortRounds(rounds: Round[]): Round[] {
  return rounds
    .map((round) => ({ ...round, matches: [...round.matches].sort(byKickoff) }))
    .sort((a, b) => median(a.matches.map(kickoff)) - median(b.matches.map(kickoff)));
}

/** La jornada en juego o, si no hay, la del siguiente partido por jugarse. */
export function currentRound(rounds: Round[], now: number): Round | null {
  const live = rounds.find((round) => round.matches.some(isLive));
  if (live) return live;
  let next: { round: Round; at: number } | null = null;
  for (const round of rounds) {
    for (const match of round.matches) {
      const at = kickoff(match);
      if (match.status === 'scheduled' && at > now - 3 * HOUR && (!next || at < next.at)) next = { round, at };
    }
  }
  return next?.round ?? rounds.at(-1) ?? null;
}

export function toRoundList(rounds: Round[], now: number): RoundList {
  return {
    rounds: rounds.map(({ id, label, tournament }) => ({ id, label, tournament })),
    currentId: currentRound(rounds, now)?.id ?? null,
  };
}

export function toToday(liveBoard: Match[], rounds: Round[], now: number): TodayData {
  const merged = new Map(rounds.flatMap((round) => round.matches).map((match) => [match.id, match]));
  for (const match of liveBoard) {
    merged.set(match.id, { ...match, roundLabel: merged.get(match.id)?.roundLabel ?? match.roundLabel });
  }
  // Un día completo hacia cada lado cubre el "hoy" de cualquier zona horaria.
  const matches = [...merged.values()]
    .filter((match) => isLive(match) || Math.abs(kickoff(match) - now) < 26 * HOUR)
    .sort(byKickoff);

  const round = currentRound(rounds, now);
  const upcoming = round?.matches
    .map((match) => merged.get(match.id) ?? match)
    .filter((match) => match.status === 'scheduled' && kickoff(match) > now);
  return { matches, next: round && upcoming?.length ? { ...round, matches: upcoming } : null };
}
