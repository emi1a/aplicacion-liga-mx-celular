import { ChevronRight, MapPin, Star } from 'lucide-react';
import type { Match, MatchSide } from '../../../shared/types.ts';
import { cardStatus, isFavorite, loser, splitTime, venueName } from '../lib/format.ts';
import { matchHref } from '../lib/route.ts';
import { Crest } from './Crest.tsx';
import { StatusPill } from './StatusPill.tsx';

function TeamRow({ side, lost }: { side: MatchSide; lost: boolean }) {
  return (
    <div className="flex min-h-12 items-center gap-3">
      <Crest team={side.team} size={40} />
      <span className={`mr-auto text-lg leading-tight ${lost ? 'text-muted' : 'font-bold'}`}>{side.team.name}</span>{' '}
      {side.score !== null && (
        <span className={`font-display text-score font-bold tabular-nums ${lost ? 'text-muted' : ''}`}>
          {side.score}
          {side.penalties !== null && <span className="ml-1 text-2xl">({side.penalties})</span>}
        </span>
      )}
    </div>
  );
}

function Kickoff({ at }: { at: string }) {
  const { time, period } = splitTime(Date.parse(at));
  return (
    <p className="shrink-0 border-l border-line pl-3 text-center font-display leading-none font-bold tabular-nums">
      <span className="block text-score">{time}</span> <span className="text-xl">{period}</span>
    </p>
  );
}

interface Props {
  match: Match;
  favorite: string | null;
  now: number;
  /** El título de la lista ya dice de qué día son los partidos. */
  dayShown?: boolean;
}

/** Toda la tarjeta es el enlace al partido: no hay que atinarle a un botón. */
export function MatchCard({ match, favorite, now, dayShown = false }: Props) {
  const highlighted = isFavorite(match, favorite);
  const status = cardStatus(match, now, dayShown);
  const lost = loser(match);
  const context = [match.leg, match.venue && venueName(match.venue)].filter(Boolean).join(' • ');
  return (
    <a
      href={matchHref(match.id)}
      className={`card block px-4 pt-3 active:border-action active:bg-info ${highlighted ? 'border-3 border-gold' : ''}`}
    >
      {(highlighted || status) && (
        <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {status && <StatusPill {...status} />}{' '}
          {highlighted && (
            <span className="flex items-center gap-1.5 leading-tight font-bold text-star">
              <Star aria-hidden size={20} fill="currentColor" className="text-gold" /> Tu equipo
            </span>
          )}
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <TeamRow side={match.home} lost={lost === 'home'} />
          <TeamRow side={match.away} lost={lost === 'away'} />
        </div>
        {match.status === 'scheduled' && match.timeConfirmed && <Kickoff at={match.kickoff} />}
      </div>
      {match.home.penalties !== null && <p className="text-muted">Entre paréntesis, los penales.</p>}
      <div className="mt-1.5 flex min-h-12 items-center gap-2 border-t border-line">
        {context && (
          <span className="flex min-w-0 items-center gap-1 text-muted">
            {match.venue && <MapPin aria-hidden size={20} className="shrink-0" />}
            <span className="truncate">{context}</span>
          </span>
        )}{' '}
        <span className="ml-auto flex shrink-0 items-center font-bold text-accent">
          Ver partido <ChevronRight aria-hidden size={24} className="-mr-1.5" />
        </span>
      </div>
    </a>
  );
}
