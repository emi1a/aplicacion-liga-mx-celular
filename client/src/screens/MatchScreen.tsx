import { ArrowLeft, RefreshCw, Share2 } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import type { Match, MatchDetail, MatchSide } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { EventList } from '../components/EventList.tsx';
import { LoadState, StaleNotice, UpdatedAgo } from '../components/Freshness.tsx';
import { GoalAlert } from '../components/GoalAlert.tsx';
import { Lineups } from '../components/Lineups.tsx';
import { ScoreTiles } from '../components/ScoreTiles.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { MatchSkeleton } from '../components/Skeleton.tsx';
import { StatsList } from '../components/StatsList.tsx';
import { StatusPill } from '../components/StatusPill.tsx';
import { DemoContext, useLiveData, useNow } from '../lib/api.ts';
import { matchStatus, venueName } from '../lib/format.ts';
import { share, shareText } from '../lib/share.ts';

function ScoreTeam({ side }: { side: MatchSide }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
      <Crest team={side.team} size={40} />
      <span className="w-full text-[min(1.112rem,5vw)] leading-tight font-bold">{side.team.name}</span>
    </div>
  );
}

function Scoreboard({ match, now }: { match: Match; now: number }) {
  const { home, away } = match;
  const extra = [
    home.penalties !== null && away.penalties !== null && `Penales: ${home.penalties} – ${away.penalties}`,
    home.aggregate !== null && away.aggregate !== null && `Marcador global: ${home.aggregate} – ${away.aggregate}`,
  ].filter(Boolean);
  return (
    <div className="shell sticky top-0 z-10 -mx-4 px-4 pt-2 pb-3 text-center shadow-md">
      <StatusPill {...matchStatus(match, now)} />
      <div className="mt-1.5 flex items-center gap-2">
        <ScoreTeam side={home} />
        {home.score !== null && away.score !== null ? (
          <p><ScoreTiles home={home.score} away={away.score} className="text-[min(3.2rem,15vw)]" /></p>
        ) : (
          <p className="text-muted">contra</p>
        )}
        <ScoreTeam side={away} />
      </div>
      {extra.length > 0 && <p className="mt-1 leading-tight font-bold">{extra.join(' • ')}</p>}
    </div>
  );
}

type View = 'eventos' | 'alineaciones' | 'estadisticas';

const VIEWS: ReadonlyArray<{ value: View; label: string }> = [
  { value: 'eventos', label: 'Qué pasó' },
  { value: 'alineaciones', label: 'Alineaciones' },
  { value: 'estadisticas', label: 'Estadísticas' },
];

export function MatchScreen({ id, backTo, vibrates }: { id: string; backTo: string; vibrates: boolean }) {
  const live = useLiveData<MatchDetail>(`/api/matches/${encodeURIComponent(id)}`);
  const now = useNow(15_000);
  const isDemo = useContext(DemoContext) !== null;
  const [chosen, setChosen] = useState<View | null>(null);

  const detail = live.data;
  const match = detail?.match;
  // Antes del partido lo interesante es la alineación.
  const view = chosen ?? (match?.status === 'scheduled' ? 'alineaciones' : 'eventos');
  const facts = match ? [match.roundLabel, match.leg, match.venue && `Estadio: ${venueName(match.venue)}`].filter(Boolean) : [];
  const title = match ? `${match.home.team.name} contra ${match.away.team.name}` : 'Partido';
  useEffect(() => {
    document.title = `${title} | Liga MX`;
  }, [title]);

  return (
    <>
      <div className="shell -mx-4 -mt-4 flex items-center gap-2 px-2 pt-2 pb-1 text-[min(1rem,5vw)]">
        <a href={backTo} className="mr-auto flex min-h-13 items-center gap-1.5 rounded-xl px-2 font-bold active:bg-soft">
          <ArrowLeft aria-hidden size={26} className="shrink-0" /> Regresar
        </a>
        <button type="button" aria-label="Actualizar" title="Actualizar" onClick={live.refresh} className="btn w-13 shrink-0">
          <RefreshCw aria-hidden size={24} className={live.loading ? 'animate-spin' : ''} />
        </button>
        {match && (
          <button
            type="button"
            aria-label={match.home.score !== null ? 'Compartir marcador' : 'Compartir partido'}
            onClick={() => void share(shareText(match, Date.now(), isDemo))}
            className="btn shrink-0 gap-1.5 px-3"
          >
            <Share2 aria-hidden size={22} className="shrink-0" /> Compartir
          </button>
        )}
      </div>

      {(!detail || !match) ? (
        <div className="pt-4"><LoadState live={live} skeleton={<MatchSkeleton />} /></div>
      ) : (
        <>
          <h1 className="sr-only">{title}</h1>
          <GoalAlert match={match} vibrates={vibrates} />
          <Scoreboard match={match} now={now} />
          <div className="mt-3 space-y-3">
            <div className="leading-snug text-muted">
              {facts.length > 0 && (
                <p className="flex flex-wrap gap-x-4">{facts.map((fact) => <span key={String(fact)}>{fact}</span>)}</p>
              )}
              <UpdatedAgo live={live} />
            </div>
            <StaleNotice live={live} />
            <Segmented label="Información del partido" value={view} options={VIEWS} onChange={setChosen} />
            <div key={view} className="animate-panel">
              {view === 'eventos' && <EventList detail={detail} />}
              {view === 'alineaciones' && <Lineups detail={detail} />}
              {view === 'estadisticas' && <StatsList detail={detail} />}
            </div>
          </div>
        </>
      )}
    </>
  );
}
