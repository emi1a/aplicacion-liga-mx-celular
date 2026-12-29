import { ArrowRight, Star } from 'lucide-react';
import type { Match, MatchSide } from '../../../shared/types.ts';
import { isFavorite } from '../lib/format.ts';
import { matchHref } from '../lib/route.ts';
import { Crest } from './Crest.tsx';
import { StatusPill } from './StatusPill.tsx';

function TeamRow({ side }: { side: MatchSide }) {
  return (
    <div className="flex min-h-13 items-center gap-3">
      <Crest team={side.team} size={44} />
      <span className="mr-auto text-lg leading-tight font-bold">{side.team.name}</span>
      {side.score !== null && (
        <span className="text-score font-extrabold tabular-nums">
          {side.score}
          {side.penalties !== null && <span className="ml-1 text-lg">({side.penalties})</span>}
        </span>
      )}
    </div>
  );
}

export function MatchCard({ match, favorite, now }: { match: Match; favorite: string | null; now: number }) {
  const highlighted = isFavorite(match, favorite);
  const context = [match.leg, match.venue].filter(Boolean).join(' • ');
  return (
    <article
      className={`rounded-2xl bg-white p-4 ${
        highlighted ? 'border-4 border-amber-500' : 'border-2 border-slate-300'
      }`}
    >
      {highlighted && (
        <p className="mb-2 flex items-center gap-1.5 font-extrabold text-amber-800">
          <Star aria-hidden size={20} fill="currentColor" /> Tu equipo
        </p>
      )}
      <StatusPill match={match} now={now} />
      <div className="mt-2">
        <TeamRow side={match.home} />
        <TeamRow side={match.away} />
      </div>
      {match.home.penalties !== null && <p className="text-slate-700">Entre paréntesis, los penales.</p>}
      {context && <p className="mt-1 text-slate-700">{context}</p>}
      <a
        href={matchHref(match.id)}
        aria-label={`Ver detalles, cambios y alineación de ${match.home.team.name} contra ${match.away.team.name}`}
        className="mt-3 flex min-h-14 items-center justify-between gap-2 rounded-xl border-2 border-blue-700 bg-blue-50 px-4 py-2 leading-tight font-bold text-blue-900 active:bg-blue-200"
      >
        Ver detalles, cambios y alineación
        <ArrowRight aria-hidden size={26} className="shrink-0" />
      </a>
    </article>
  );
}
