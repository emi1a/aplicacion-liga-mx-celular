import { RefreshCw, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { type LiveData, useNow } from '../lib/api.ts';
import { formatAge } from '../lib/format.ts';

/** "Actualizado hace X seg" */
export function UpdatedAgo({ live }: { live: LiveData<unknown> }) {
  const now = useNow(1_000);
  return (
    <p className="leading-tight text-balance text-muted">
      {live.updatedAt === null ? 'Cargando…' : `Actualizado ${formatAge(now - live.updatedAt)}`}
    </p>
  );
}

/** Avisa que lo que se ve no es lo más reciente. */
export function StaleNotice({ live }: { live: LiveData<unknown> }) {
  if (live.data === null || !(live.failed || live.stale)) return null;
  return (
    <p role="status" className="rounded-xl bg-caution p-3 leading-snug font-bold text-on-caution">
      No pudimos actualizar. Estos son los últimos datos que tenemos.
    </p>
  );
}

/** La antigüedad del dato y el botón para refrescar a mano. */
export function Freshness({ live }: { live: LiveData<unknown> }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <UpdatedAgo live={live} />
        <button type="button" onClick={live.refresh} className="btn shrink-0 px-4 text-accent">
          <RefreshCw aria-hidden size={22} className={live.loading ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>
      <StaleNotice live={live} />
    </div>
  );
}

/** Lo que se ve cuando todavía no hay datos: el esqueleto de la pantalla o el aviso de sin conexión. */
export function LoadState({ live, skeleton }: { live: LiveData<unknown>; skeleton: ReactNode }) {
  if (!live.failed) return skeleton;
  return (
    <div role="alert" className="card p-5 text-center">
      <WifiOff aria-hidden size={40} className="mx-auto mb-2 text-muted" />
      <p className="text-lg font-bold">No pudimos traer la información</p>
      <p className="mt-1">Revisa tu conexión a internet e inténtalo otra vez.</p>
      <button
        type="button"
        onClick={live.refresh}
        disabled={live.loading}
        className="mt-4 min-h-14 w-full rounded-xl bg-action text-lg font-bold text-on-action active:bg-action-active"
      >
        {live.loading ? 'Cargando…' : 'Intentar de nuevo'}
      </button>
    </div>
  );
}
