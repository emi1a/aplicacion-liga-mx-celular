import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import type { Match, MatchDetail, MatchSide } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { EventList } from '../components/EventList.tsx';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { Lineups } from '../components/Lineups.tsx';
import { StatusPill } from '../components/StatusPill.tsx';
import { useLiveData, useNow } from '../lib/api.ts';
import { hasScore } from '../lib/format.ts';

function ScoreTeam({ side }: { side: MatchSide }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
      <Crest team={side.team} size={48} />
      <span className="w-full text-lg leading-tight font-bold">{side.team.name}</span>
    </div>
  );
}

function Scoreboard({ match, now }: { match: Match; now: number }) {
  const { home, away } = match;
  return (
    <div className="sticky top-0 z-10 -mx-4 border-b-2 border-slate-300 bg-white px-4 py-3 text-center shadow-sm">
      <StatusPill match={match} now={now} />
      <div className="mt-2 flex items-center gap-2">
        <ScoreTeam side={home} />
        <p className="shrink-0 text-score font-extrabold whitespace-nowrap tabular-nums">
          {hasScore(match) ? `${home.score} – ${away.score}` : <span className="text-xl">contra</span>}
        </p>
        <ScoreTeam side={away} />
      </div>
      {home.penalties !== null && away.penalties !== null && (
        <p className="mt-1 font-bold">Penales: {home.penalties} – {away.penalties}</p>
      )}
    </div>
  );
}

function MatchFacts({ match }: { match: Match }) {
  const { home, away } = match;
  const facts = [
    [match.roundLabel, match.leg].filter(Boolean).join(' • '),
    match.venue && `Estadio: ${match.venue.replace(/^Estadio /, '')}`,
    home.aggregate !== null && away.aggregate !== null &&
      `Marcador global: ${home.team.name} ${home.aggregate} – ${away.aggregate} ${away.team.name}`,
  ].filter(Boolean);
  if (facts.length === 0) return null;
  return <div className="text-slate-700">{facts.map((fact) => <p key={String(fact)}>{fact}</p>)}</div>;
}

type View = 'eventos' | 'alineaciones';

export function MatchScreen({ id, backTo }: { id: string; backTo: string }) {
  const live = useLiveData<MatchDetail>(`/api/matches/${encodeURIComponent(id)}`);
  const now = useNow(15_000);
  const [chosen, setChosen] = useState<View | null>(null);

  const detail = live.data;
  // Antes del partido lo interesante es la alineación.
  const view = chosen ?? (detail?.match.status === 'scheduled' ? 'alineaciones' : 'eventos');

  const tab = (value: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => setChosen(value)}
      className={`min-h-14 flex-auto rounded-xl border-2 border-blue-700 px-2 font-bold whitespace-nowrap ${
        view === value ? 'bg-blue-700 text-white' : 'bg-white text-blue-900'
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <a href={backTo} className="-mt-1 mb-2 inline-flex min-h-13 items-center gap-2 pr-4 text-lg font-bold text-blue-800">
        <ArrowLeft aria-hidden size={28} /> Regresar
      </a>
      {!detail && <LoadState live={live} />}
      {detail && (
        <>
          <h1 className="sr-only">{detail.match.home.team.name} contra {detail.match.away.team.name}</h1>
          <Scoreboard match={detail.match} now={now} />
          <div className="mt-4 space-y-4">
            <Freshness live={live} />
            <MatchFacts match={detail.match} />
            <div className="flex gap-3">
              {tab('eventos', 'Qué pasó')}
              {tab('alineaciones', 'Alineaciones')}
            </div>
            {view === 'eventos' ? <EventList detail={detail} /> : <Lineups detail={detail} />}
          </div>
        </>
      )}
    </>
  );
}
