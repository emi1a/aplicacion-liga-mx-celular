import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useContext, useState } from 'react';
import type { Round, RoundList } from '../../../shared/types.ts';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { MatchCard } from '../components/MatchCard.tsx';
import { DemoContext, useLiveData, useNow } from '../lib/api.ts';
import { formatDay, sortForToday } from '../lib/format.ts';

const STEP =
  'flex min-h-14 items-center justify-center gap-1 rounded-xl bg-blue-700 px-3 text-lg font-bold text-white disabled:bg-slate-200 disabled:text-slate-600';

// Al volver del detalle de un partido se conserva la jornada que se estaba viendo.
let remembered: { demo: boolean; id: string } | null = null;

export function RoundsScreen({ favorite }: { favorite: string | null }) {
  const demo = useContext(DemoContext) !== null;
  const list = useLiveData<RoundList>('/api/rounds');
  const [chosen, setChosen] = useState(remembered?.demo === demo ? remembered.id : null);

  const rounds = list.data?.rounds ?? [];
  const wanted = rounds.findIndex((round) => round.id === chosen);
  const index = wanted >= 0 ? wanted : rounds.findIndex((round) => round.id === list.data?.currentId);
  const selected = rounds[index];
  const live = useLiveData<Round>(selected ? `/api/rounds/${encodeURIComponent(selected.id)}` : null);
  const now = useNow(15_000);

  const go = (id: string | undefined) => {
    if (!id) return;
    remembered = { demo, id };
    setChosen(id);
  };

  if (!list.data) return <LoadState live={list} />;
  if (!selected) return <p className="py-8 text-center text-lg font-bold">Todavía no se publican las jornadas.</p>;

  const days = Map.groupBy(live.data?.matches ?? [], (match) => new Date(match.kickoff).toDateString());
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4">
        <div aria-live="polite" className="mb-3 text-center">
          <h1 className="text-2xl leading-tight font-extrabold">{selected.label}</h1>
          <p className="text-slate-700">{selected.tournament}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={STEP} disabled={index === 0} onClick={() => go(rounds[index - 1]?.id)}>
            <ChevronLeft aria-hidden size={26} className="-ml-2 shrink-0" /> Anterior
          </button>
          <button
            type="button"
            className={STEP}
            disabled={index === rounds.length - 1}
            onClick={() => go(rounds[index + 1]?.id)}
          >
            Siguiente <ChevronRight aria-hidden size={26} className="-mr-2 shrink-0" />
          </button>
        </div>
        {list.data.currentId && selected.id !== list.data.currentId && (
          <button
            type="button"
            onClick={() => go(list.data?.currentId ?? undefined)}
            className="mt-3 min-h-13 w-full rounded-xl border-2 border-blue-700 font-bold text-blue-900"
          >
            Ir a la jornada actual
          </button>
        )}
      </div>

      <Freshness live={live} />
      {!live.data && <LoadState live={live} />}
      {[...days].map(([day, matches]) => (
        <section key={day} className="space-y-4">
          <h2 className="pt-2 text-xl font-extrabold">{formatDay(Date.parse(matches[0]!.kickoff), now)}</h2>
          {sortForToday(matches, favorite).map((match) => (
            <MatchCard key={match.id} match={match} favorite={favorite} now={now} />
          ))}
        </section>
      ))}
    </div>
  );
}
