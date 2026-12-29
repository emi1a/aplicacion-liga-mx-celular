import { Play, Smartphone } from 'lucide-react';
import type { TodayData } from '../../../shared/types.ts';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { MatchCard } from '../components/MatchCard.tsx';
import { useLiveData, useNow } from '../lib/api.ts';
import { daysFromToday, groupForToday, isLive, sortForToday } from '../lib/format.ts';

interface Props {
  favorite: string | null;
  isDemo: boolean;
  onToggleDemo: () => void;
  onInstall: () => void;
}

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches;

export function TodayScreen({ favorite, isDemo, onToggleDemo, onInstall }: Props) {
  const live = useLiveData<TodayData>('/api/today');
  const now = useNow(15_000);

  const today = live.data?.matches.filter(
    (match) => isLive(match) || daysFromToday(Date.parse(match.kickoff), now) === 0,
  );
  const { featured, groups } = groupForToday(today ?? [], favorite);
  const next = live.data?.next;
  const liveCount = today?.filter(isLive).length ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{liveCount > 0 ? 'En vivo y hoy' : 'Partidos de hoy'}</h1>
      <Freshness live={live} />
      {!today && <LoadState live={live} />}

      {today?.length === 0 && (
        <div className="rounded-2xl border-2 border-line bg-card p-4">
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
        <section key={title} className="space-y-4">
          <h2 className="pt-2 text-xl font-extrabold">{title}</h2>
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} favorite={favorite} now={now} />
          ))}
        </section>
      ))}

      {today?.length === 0 && next && (
        <section className="space-y-4">
          <h2 className="pt-2 text-xl font-extrabold">
            Próximos: {next.label}
            <span className="block text-base font-normal text-muted">{next.tournament}</span>
          </h2>
          {sortForToday(next.matches, favorite).map((match) => (
            <MatchCard key={match.id} match={match} favorite={favorite} now={now} />
          ))}
        </section>
      )}

      <section aria-label="Más opciones" className="space-y-3 border-t-2 border-line pt-5">
        {!isInstalled() && (
          <button
            type="button"
            onClick={onInstall}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-line-strong bg-card px-4 text-left font-bold"
          >
            <Smartphone aria-hidden size={26} className="shrink-0" /> Poner en mi pantalla de inicio
          </button>
        )}
        <button
          type="button"
          onClick={onToggleDemo}
          className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-line-strong bg-card px-4 text-left font-bold"
        >
          <Play aria-hidden size={26} className="shrink-0" />
          {isDemo ? 'Salir del Modo Demo' : 'Modo Demo: ver un partido de ejemplo'}
        </button>
      </section>
    </div>
  );
}
