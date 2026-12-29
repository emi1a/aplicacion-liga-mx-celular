import { ArrowLeft, Share2 } from 'lucide-react';
import { useContext, useState } from 'react';
import type { Match, MatchDetail, MatchSide } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { EventList } from '../components/EventList.tsx';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { GoalAlert } from '../components/GoalAlert.tsx';
import { Lineups } from '../components/Lineups.tsx';
import { StatsList } from '../components/StatsList.tsx';
import { StatusPill } from '../components/StatusPill.tsx';
import { DemoContext, useLiveData, useNow } from '../lib/api.ts';
import { hasScore } from '../lib/format.ts';
import { canVibrate, vibrate } from '../lib/goals.ts';
import { KEYS, useStored } from '../lib/settings.ts';
import { share, shareText } from '../lib/share.ts';

function ScoreTeam({ side }: { side: MatchSide }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
      <Crest team={side.team} size={48} />
      <span className="w-full text-[min(1.112rem,5.4vw)] leading-tight font-bold">{side.team.name}</span>
    </div>
  );
}

function Scoreboard({ match, now }: { match: Match; now: number }) {
  const { home, away } = match;
  return (
    <div className="sticky top-0 z-10 -mx-4 border-b-2 border-line bg-card px-4 py-3 text-center shadow-sm">
      <StatusPill match={match} now={now} />
      <div className="mt-2 flex items-center gap-2">
        <ScoreTeam side={home} />
        <p className="shrink-0 text-score font-extrabold whitespace-nowrap tabular-nums">
          {hasScore(match) ? `${home.score} – ${away.score}` : <span className="text-base">contra</span>}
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
  return <div className="text-muted">{facts.map((fact) => <p key={String(fact)}>{fact}</p>)}</div>;
}

function VibrationSwitch({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => {
        onChange(!enabled);
        if (!enabled) vibrate();
      }}
      className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-line-strong bg-card px-4 py-2 text-left font-bold"
    >
      <span className="mr-auto">Vibrar cuando caiga un gol</span>
      <span
        aria-hidden
        className={`shrink-0 rounded-lg border-2 px-3 py-1 ${
          enabled ? 'border-live bg-live text-on-live' : 'border-line-strong bg-soft'
        }`}
      >
        {enabled ? 'Sí' : 'No'}
      </span>
    </button>
  );
}

type View = 'eventos' | 'alineaciones' | 'estadisticas';

export function MatchScreen({ id, backTo }: { id: string; backTo: string }) {
  const live = useLiveData<MatchDetail>(`/api/matches/${encodeURIComponent(id)}`);
  const now = useNow(15_000);
  const isDemo = useContext(DemoContext) !== null;
  const [vibration, setVibration] = useStored(KEYS.vibrate);
  const vibrates = vibration !== '0';
  const [chosen, setChosen] = useState<View | null>(null);

  const detail = live.data;
  // Antes del partido lo interesante es la alineación.
  const view = chosen ?? (detail?.match.status === 'scheduled' ? 'alineaciones' : 'eventos');

  const tab = (value: View, label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => setChosen(value)}
      className={`min-h-14 flex-auto rounded-xl border-2 border-action px-1 text-[min(1rem,4.5vw)] font-bold whitespace-nowrap ${
        view === value ? 'bg-action text-on-action' : 'bg-card text-accent'
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <a href={backTo} className="-mt-1 mb-2 inline-flex min-h-13 items-center gap-2 pr-4 text-lg font-bold text-accent">
        <ArrowLeft aria-hidden size={28} /> Regresar
      </a>
      {!detail && <LoadState live={live} />}
      {detail && (
        <>
          <h1 className="sr-only">{detail.match.home.team.name} contra {detail.match.away.team.name}</h1>
          <GoalAlert match={detail.match} vibrates={vibrates} />
          <Scoreboard match={detail.match} now={now} />
          <div className="mt-4 space-y-4">
            <Freshness live={live} />
            <MatchFacts match={detail.match} />
            <div className="flex gap-1.5">
              {tab('eventos', 'Qué pasó')}
              {tab('alineaciones', 'Alineaciones')}
              {tab('estadisticas', 'Estadísticas')}
            </div>
            {view === 'eventos' && <EventList detail={detail} />}
            {view === 'alineaciones' && <Lineups detail={detail} />}
            {view === 'estadisticas' && <StatsList detail={detail} />}
            {canVibrate() && detail.match.status !== 'finished' && (
              <VibrationSwitch enabled={vibrates} onChange={(enabled) => setVibration(enabled ? null : '0')} />
            )}
            <button
              type="button"
              onClick={() => void share(shareText(detail.match, Date.now(), isDemo))}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-action bg-info px-4 py-2 text-lg leading-tight font-bold text-accent active:bg-info-active"
            >
              <Share2 aria-hidden size={26} className="shrink-0" />
              {hasScore(detail.match) ? 'Compartir marcador' : 'Compartir partido'}
            </button>
          </div>
        </>
      )}
    </>
  );
}
