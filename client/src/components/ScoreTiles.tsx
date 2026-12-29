import { useRef } from 'react';

/** Un número del tablero. Solo se mueve cuando cambia mientras se está viendo, no al abrir la pantalla. */
function Tile({ value }: { value: number }) {
  const first = useRef(value);
  return (
    <span className="flex min-w-[1.15em] justify-center overflow-hidden rounded-lg bg-tile px-[0.2em] py-[0.08em]">
      <span key={value} className={value === first.current ? '' : 'animate-score'}>{value}</span>
    </span>
  );
}

/** Marcador como en el tablero del estadio. El tamaño lo da la letra de quien lo usa. */
export function ScoreTiles({ home, away, className = '' }: { home: number; away: number; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 font-display leading-none font-bold tabular-nums ${className}`}>
      <Tile value={home} />
      <span className="sr-only"> – </span>
      <Tile value={away} />
    </span>
  );
}
