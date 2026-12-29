import type { StatusTone } from '../lib/format.ts';

const TONES: Record<StatusTone, string> = {
  live: 'bg-live text-on-live',
  finished: 'bg-soft text-ink',
  upcoming: 'bg-upcoming text-on-upcoming',
  warning: 'bg-caution text-on-caution',
};

export function StatusPill({ text, tone }: { text: string; tone: StatusTone }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 leading-tight text-balance font-bold ${TONES[tone]}`}>
      {tone === 'live' && <span aria-hidden className="size-2.5 shrink-0 animate-live rounded-full bg-on-live" />}
      {/* La hora nunca se separa de su AM o PM. */}
      {text.replace(/ (?=[AP]M$)/, '\u00a0')}
    </span>
  );
}
