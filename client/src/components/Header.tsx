import { Star } from 'lucide-react';

interface Props {
  hasFavorite: boolean;
  bigText: boolean;
  isDemo: boolean;
  onFavorite: () => void;
  onBigText: () => void;
  onExitDemo: () => void;
}

const BUTTON = 'flex min-h-12 items-center justify-center gap-1.5 rounded-xl border-2 px-2 font-bold whitespace-nowrap';

export function Header({ hasFavorite, bigText, isDemo, onFavorite, onBigText, onExitDemo }: Props) {
  return (
    <header className="bg-slate-900 pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-2 px-3 py-2.5">
        <a href="#/hoy" className="mr-auto flex min-h-12 items-center text-lg font-extrabold whitespace-nowrap">
          Liga MX
        </a>
        <button type="button" onClick={onFavorite} className={`${BUTTON} border-slate-500 bg-slate-800`}>
          <Star aria-hidden size={22} className="text-amber-400" fill={hasFavorite ? 'currentColor' : 'none'} />
          Mi equipo
        </button>
        <button
          type="button"
          onClick={onBigText}
          aria-pressed={bigText}
          aria-label="Letra más grande"
          className={`${BUTTON} ${bigText ? 'border-white bg-white text-slate-900' : 'border-slate-500 bg-slate-800'}`}
        >
          {bigText ? 'Aa−' : 'Aa+'}
        </button>
      </div>
      {isDemo && (
        <div className="bg-amber-300 text-slate-900">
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
