import type { Match, Side } from '../../../shared/types.ts';
import { isLive } from './format.ts';

export type ScoreChange = { kind: 'goal'; sides: Side[] } | { kind: 'annulled' } | null;

/** Compara lo que estaba en pantalla con lo que acaba de llegar. */
export function scoreChange(before: Match, after: Match): ScoreChange {
  if (!isLive(before)) return null;
  const difference = (side: Side) => {
    const [old, current] = [before[side].score, after[side].score];
    return old === null || current === null ? 0 : current - old;
  };
  const sides = (['home', 'away'] as const).filter((side) => difference(side) > 0);
  if (sides.length > 0) return { kind: 'goal', sides };
  return difference('home') < 0 || difference('away') < 0 ? { kind: 'annulled' } : null;
}

export const canVibrate = () => 'vibrate' in navigator;

export function vibrate(): void {
  // Sin un toque previo en la página el navegador la bloquea y deja un error en la consola.
  if (canVibrate() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate([200, 100, 200]);
}
