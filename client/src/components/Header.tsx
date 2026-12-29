import { Settings, Star } from 'lucide-react';
import { shortTeamName } from '../lib/teams.ts';

/** Ícono arriba y texto abajo, como en la barra inferior: así caben el nombre del equipo y "Opciones" en 360 px. */
const BUTTON = 'btn min-h-14 flex-col gap-0.5 px-2 leading-none min-[420px]:flex-row min-[420px]:gap-2 min-[420px]:px-3.5';

interface Props {
  favorite: string | null;
  hasLive: boolean;
  onFavorite: () => void;
  onOptions: () => void;
}

export function Header({ favorite, hasLive, onFavorite, onOptions }: Props) {
  const team = favorite && shortTeamName(favorite);
  return (
    <header className="shell">
      {/* Con letra grande el tope de 5vw evita que los tres se encimen en un teléfono angosto. */}
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 py-2 text-[min(1rem,5vw)]">
        <a href="#/hoy" className="mr-auto flex min-h-14 items-center gap-2 font-display text-[1.8em] leading-none font-bold whitespace-nowrap">
          Liga MX
          {hasLive && (
            <span className="size-2.5 shrink-0 animate-live rounded-full bg-live">
              <span className="sr-only">Hay partidos en vivo</span>
            </span>
          )}
        </a>
        <button type="button" onClick={onFavorite} aria-label={team ? `Mi equipo: ${team}` : undefined} className={`${BUTTON} min-w-22`}>
          <Star
            aria-hidden
            size={22}
            className={`shrink-0 ${favorite ? 'text-gold' : ''}`}
            fill={favorite ? 'currentColor' : 'none'}
          />
          {team ?? 'Mi equipo'}
        </button>
        <button type="button" aria-haspopup="dialog" onClick={onOptions} className={BUTTON}>
          <Settings aria-hidden size={22} className="shrink-0" />
          Opciones
        </button>
      </div>
    </header>
  );
}
