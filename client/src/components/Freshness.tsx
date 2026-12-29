import { RefreshCw, WifiOff } from 'lucide-react';
import { type LiveData, useNow } from '../lib/api.ts';
import { formatAge } from '../lib/format.ts';

/** "Actualizado hace X seg" y el botón para refrescar a mano. */
export function Freshness({ live }: { live: LiveData<unknown> }) {
  const now = useNow(1_000);
  const trouble = live.failed || live.stale;
  return (
    <div>
      <div className="flex items-center gap-3">
        <p className="mr-auto leading-tight text-slate-700">
          {live.updatedAt === null ? 'Cargando…' : `Actualizado ${formatAge(now - live.updatedAt)}`}
        </p>
        <button
          type="button"
          onClick={live.refresh}
          disabled={live.loading}
          className="flex min-h-13 shrink-0 items-center gap-2 rounded-xl bg-blue-700 px-4 font-bold text-white active:bg-blue-900"
        >
          <RefreshCw aria-hidden size={22} className={live.loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>
      {trouble && live.data !== null && (
        <p role="status" className="mt-3 rounded-xl border-2 border-amber-500 bg-amber-50 p-3 font-bold">
          No pudimos actualizar. Estos son los últimos datos que tenemos.
        </p>
      )}
    </div>
  );
}

/** Lo que se ve cuando todavía no hay nada que mostrar: cargando o sin conexión. */
export function LoadState({ live }: { live: LiveData<unknown> }) {
  if (!live.failed) {
    return (
      <p role="status" className="flex items-center justify-center gap-3 py-12 text-lg font-bold text-slate-700">
        <RefreshCw aria-hidden size={26} className="animate-spin" /> Cargando…
      </p>
    );
  }
  return (
    <div role="alert" className="rounded-2xl border-2 border-slate-300 bg-white p-5 text-center">
      <WifiOff aria-hidden size={40} className="mx-auto mb-2 text-slate-600" />
      <p className="text-lg font-bold">No pudimos traer la información</p>
      <p className="mt-1">Revisa tu conexión a internet e inténtalo otra vez.</p>
      <button
        type="button"
        onClick={live.refresh}
        disabled={live.loading}
        className="mt-4 min-h-14 w-full rounded-xl bg-blue-700 text-lg font-bold text-white"
      >
        {live.loading ? 'Cargando…' : 'Intentar de nuevo'}
      </button>
    </div>
  );
}
