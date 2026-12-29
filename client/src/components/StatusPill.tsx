import type { Match } from '../../../shared/types.ts';
import { matchStatus, type StatusTone } from '../lib/format.ts';

const TONES: Record<StatusTone, string> = {
  live: 'bg-live text-on-live',
  finished: 'bg-slate-600 text-white',
  upcoming: 'bg-upcoming text-on-upcoming',
  warning: 'bg-amber-200 text-amber-950',
};

export function StatusPill({ match, now }: { match: Match; now: number }) {
  const { text, tone } = matchStatus(match, now);
  return (
    <span className={`inline-flex items-center gap-2 rounded-2xl px-3 py-1 leading-tight font-bold ${TONES[tone]}`}>
      {tone === 'live' && <span aria-hidden className="size-3 shrink-0 animate-live rounded-full bg-on-live" />}
      {text}
    </span>
  );
}
