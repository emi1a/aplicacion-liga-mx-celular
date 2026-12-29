import { useEffect, useRef, useState } from 'react';
import type { Match, Side } from '../../../shared/types.ts';
import { scoreChange, vibrate } from '../lib/goals.ts';
import { ScoreTiles } from './ScoreTiles.tsx';

const VISIBLE_MS = 12_000;

/** Aviso grande y temporal cuando el marcador sube mientras se ve el partido. */
export function GoalAlert({ match, vibrates }: { match: Match; vibrates: boolean }) {
  const previous = useRef(match);
  // Un objeto nuevo por gol, para que un segundo gol vuelva a contar el tiempo desde cero.
  const [goal, setGoal] = useState<{ sides: Side[] } | null>(null);

  useEffect(() => {
    const change = scoreChange(previous.current, match);
    previous.current = match;
    if (change?.kind === 'annulled') setGoal(null);
    if (change?.kind !== 'goal') return;
    setGoal({ sides: change.sides });
    if (vibrates) vibrate();
  }, [match, vibrates]);

  useEffect(() => {
    if (!goal) return;
    const timer = setTimeout(() => setGoal(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [goal]);

  const { home, away } = match;
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-30">
      {goal && (
        <div className="animate-goal rounded-b-2xl bg-live pt-[env(safe-area-inset-top)] text-on-live shadow-lg [--color-focus:var(--color-on-live)]">
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-4">
            <div className="mr-auto min-w-0">
              <p className="font-display text-3xl leading-none font-bold text-balance">
                ¡GOL de {goal.sides.map((side) => match[side].team.name).join(' y ')}!
              </p>
              {home.score !== null && away.score !== null && (
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 leading-tight font-bold">
                  {home.team.name}{' '}
                  <ScoreTiles home={home.score} away={away.score} className="text-3xl text-white [--color-tile:#052e16]" />{' '}
                  {away.team.name}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setGoal(null)}
              className="min-h-14 shrink-0 rounded-xl border border-on-live px-3 font-bold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
