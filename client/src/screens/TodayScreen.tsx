import type { TodayData } from '../../../shared/types.ts';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { MatchCard } from '../components/MatchCard.tsx';
import { MatchCardsSkeleton } from '../components/Skeleton.tsx';
import { type LiveData, useNow } from '../lib/api.ts';
import { daysFromToday, groupForToday, isLive, sortForToday } from '../lib/format.ts';

export function TodayScreen({ live, favorite }: { live: LiveData<TodayData>; favorite: string | null }) {
  const now = useNow(15_000);

  const today = live.data?.matches.filter(
    (match) => isLive(match) || daysFromToday(Date.parse(match.kickoff), now) === 0,
  );
  const { featured, groups } = groupForToday(today ?? [], favorite);
  const next = live.data?.next;
  const liveCount = today?.filter(isLive).length ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">{liveCount > 0 ? 'En vivo y hoy' : 'Partidos de hoy'}</h1>
      <Freshness live={live} />
      {!today && <LoadState live={live} skeleton={<MatchCardsSkeleton />} />}

      {today?.length === 0 && (
        <div className="card p-4">
          <p className="text-lg font-bold">Hoy no hay partidos.</p>
          <p className="mt-1">
            {next ? 'Aquí abajo están los próximos.' : 'Todavía no se publican los próximos partidos.'}
          </p>
        </div>
      )}
      {featured.map((match) => (
        <MatchCard key={match.id} match={match} favorite={favorite} now={now} />
      ))}
      {groups.map(({ title, matches }) => (
        <section key={title} className="space-y-3">
          <h2 className="pt-2 text-2xl font-bold">{title}</h2>
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} favorite={favorite} now={now} dayShown />
          ))}
        </section>
      ))}

      {today?.length === 0 && next && (
        <section className="space-y-3">
          <h2 className="pt-2 text-2xl font-bold">
            Próximos: {next.label}
            <span className="block font-sans text-base font-normal text-muted">{next.tournament}</span>
          </h2>
          {sortForToday(next.matches, favorite).map((match) => (
            <MatchCard key={match.id} match={match} favorite={favorite} now={now} />
          ))}
        </section>
      )}
    </div>
  );
}
