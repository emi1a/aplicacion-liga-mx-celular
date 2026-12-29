import type { MatchDetail, Round, RoundList, SourceName, Standings, TodayData } from '../../shared/types.ts';

export interface Sourced<T> {
  data: T;
  source: SourceName;
  updatedAt: number;
  stale: boolean;
}

export interface MatchProvider {
  getToday(): Promise<Sourced<TodayData>>;
  getRounds(): Promise<Sourced<RoundList>>;
  getRound(id: string): Promise<Sourced<Round>>;
  getMatch(id: string): Promise<Sourced<MatchDetail>>;
  getStandings(): Promise<Sourced<Standings>>;
}
