import type { ReactNode } from 'react';

/** Bloque gris que "respira" en el lugar de lo que está por llegar. El tamaño va en `className`. */
export function Skeleton({ className = '', round = false }: { className?: string; round?: boolean }) {
  const shape = round ? 'rounded-full' : 'rounded-lg';
  return <span aria-hidden className={`block max-w-full shrink-0 animate-breathe bg-skeleton ${shape} ${className}`} />;
}

/** Envuelve los esqueletos de una zona y avisa a los lectores de pantalla qué se está cargando. */
export function Loading({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" className={`animate-loading ${className}`}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

function TeamLine({ width }: { width: string }) {
  return (
    <div className="flex min-h-12 items-center gap-3">
      <Skeleton round className="size-10" />
      <Skeleton className={`h-5 ${width}`} />
      <Skeleton className="ml-auto h-8 w-7" />
    </div>
  );
}

export function MatchCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Loading label="Cargando partidos…" className="space-y-3">
      {times(count).map((index) => (
        <div key={index} className="card p-4 pb-0">
          <Skeleton className="h-8 w-32" />
          <div className="mt-2">
            <TeamLine width="w-28" />
            <TeamLine width="w-36" />
          </div>
          <div className="mt-2 flex min-h-12 items-center justify-between border-t border-line">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

/** Renglones con escudo y nombre: sirve para la tabla y para la lista de equipos. */
export function RowsSkeleton({ label, count, numbers = 0 }: { label: string; count: number; numbers?: number }) {
  return (
    <Loading label={label} className="card overflow-hidden">
      {times(count).map((index) => (
        <div key={index} className="flex h-14 items-center gap-3 border-t border-line px-4 first-of-type:border-t-0">
          <Skeleton round className="size-8" />
          <Skeleton className={`mr-auto h-5 ${index % 3 === 1 ? 'w-32' : 'w-24'}`} />
          {times(numbers).map((number) => <Skeleton key={number} className="h-5 w-6" />)}
        </div>
      ))}
    </Loading>
  );
}

export function MatchSkeleton() {
  return (
    <Loading label="Cargando el partido…" className="space-y-4">
      <div className="card p-4">
        <Skeleton className="mx-auto h-8 w-44" />
        <div className="mt-3 flex items-center justify-between gap-3">
          {times(2).map((index) => (
            <div key={index} className={`flex flex-1 flex-col items-center gap-2 ${index === 1 ? 'order-3' : ''}`}>
              <Skeleton round className="size-11" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
          <Skeleton className="order-2 h-9 w-20" />
        </div>
      </div>
      <Skeleton className="h-15 w-full" />
      {times(3).map((index) => (
        <div key={index} className="card space-y-3 p-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-5 w-56" />
        </div>
      ))}
    </Loading>
  );
}
