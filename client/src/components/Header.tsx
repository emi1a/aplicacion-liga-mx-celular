import { Moon, Star, Sun } from 'lucide-react';

interface Props {
  hasFavorite: boolean;
  bigText: boolean;
  dark: boolean;
  isDemo: boolean;
  onFavorite: () => void;
  onBigText: () => void;
  onDark: () => void;
  onExitDemo: () => void;
}

const BUTTON = 'flex min-h-12 items-center justify-center gap-1.5 rounded-xl border-2 px-2 font-bold';

export function Header(props: Props) {
  const { hasFavorite, bigText, dark, isDemo, onFavorite, onBigText, onDark, onExitDemo } = props;
  const themeLabel = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  return (
    <header className="border-b-2 border-header-line bg-header [--color-focus:#93c5fd] pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex max-w-2xl items-center gap-1.5 px-2 py-2.5 min-[380px]:gap-2 min-[380px]:px-3">
        <a href="#/hoy" className="mr-auto flex min-h-12 items-center text-lg leading-tight font-extrabold">
          Liga MX
        </a>
        {/* Si no cabe todo en un renglón, este botón es el primero en partir su texto en dos. */}
        <button
          type="button"
          onClick={onFavorite}
          className={`${BUTTON} shrink-[999] border-slate-500 bg-slate-800 leading-tight`}
        >
          <Star aria-hidden size={22} className="shrink-0 text-amber-400" fill={hasFavorite ? 'currentColor' : 'none'} />
          Mi equipo
        </button>
        <button
          type="button"
          onClick={onBigText}
          aria-pressed={bigText}
          aria-label="Letra más grande"
          className={`${BUTTON} shrink-0 ${bigText ? 'border-white bg-white text-slate-900' : 'border-slate-500 bg-slate-800'}`}
        >
          {bigText ? 'Aa−' : 'Aa+'}
        </button>
        <button
          type="button"
          onClick={onDark}
          aria-label={themeLabel}
          title={themeLabel}
          className={`${BUTTON} min-w-12 shrink-0 border-slate-500 bg-slate-800`}
        >
          {dark ? (
            <Sun aria-hidden size={26} className="text-amber-300" fill="currentColor" />
          ) : (
            <Moon aria-hidden size={26} className="text-amber-300" fill="currentColor" />
          )}
        </button>
      </div>
      {isDemo && (
        <div className="bg-amber-300 text-slate-900 [--color-focus:#1d4ed8]">
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2">
            <p className="mr-auto leading-tight font-bold">Modo Demo: partidos simulados</p>
            <button
              type="button"
              onClick={onExitDemo}
              className="min-h-12 shrink-0 rounded-xl border-2 border-slate-900 bg-white px-4 font-bold"
            >
              Salir
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
