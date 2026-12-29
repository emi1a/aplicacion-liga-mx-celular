import { Star } from 'lucide-react';
import type { StandingRow, Standings, Zone } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { RowsSkeleton } from '../components/Skeleton.tsx';
import { useLiveData } from '../lib/api.ts';

const ZONES: Record<NonNullable<Zone>, { label: string; short: string; mark: string }> = {
  liguilla: { label: 'Pasa directo a la Liguilla', short: 'Liguilla directa', mark: 'bg-zone-liguilla text-white' },
  'play-in': { label: 'Va al Play-In (repechaje)', short: 'Play-In', mark: 'bg-zone-play-in text-white' },
};

/** Número de lugar; el color de la placa dice a qué zona pertenece. */
const PLACE = 'inline-flex h-9 min-w-9 items-center justify-center rounded-md font-display text-2xl leading-none font-bold tabular-nums';

const NUMBER = 'px-1 py-2 text-center tabular-nums';

/** Lo que más se busca en la tabla, sin tener que buscarlo: cómo va mi equipo. */
function FavoriteSummary({ row, hasZones }: { row: StandingRow; hasZones: boolean }) {
  const zone = row.zone ? ZONES[row.zone].short : hasZones && 'Fuera de la Liguilla por ahora';
  return (
    <section aria-label="Resumen de tu equipo" className="card border-3 border-gold p-4">
      <p className="flex items-center gap-1.5 font-bold text-star">
        <Star aria-hidden size={20} fill="currentColor" className="text-gold" /> Tu equipo
      </p>
      <div className="mt-2 flex items-center gap-4">
        <Crest team={row.team} size={56} />
        <div className="leading-tight">
          <p className="text-lg font-bold">{row.team.name}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 font-display text-3xl font-bold">
            <span className="whitespace-nowrap">{row.position}° lugar</span>{' '}
            <span className="whitespace-nowrap">{row.points} puntos</span>
          </p>
          {zone && <p className="mt-1">{zone}</p>}
        </div>
      </div>
    </section>
  );
}

export function TableScreen({ favorite }: { favorite: string | null }) {
  const live = useLiveData<Standings>('/api/standings');
  const rows = live.data?.rows ?? [];
  const zones = (['liguilla', 'play-in'] as const).filter((zone) => rows.some((row) => row.zone === zone));

  const mine = rows.find((row) => row.team.id === favorite);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">
        Tabla General
        {live.data && <span className="block font-sans text-base font-normal text-muted">{live.data.title}</span>}
      </h1>
      <Freshness live={live} />
      {!live.data && <LoadState live={live} skeleton={<RowsSkeleton label="Cargando la tabla…" count={10} numbers={3} />} />}
      {live.data && rows.length === 0 && <p className="text-lg font-bold">La tabla todavía no está disponible.</p>}

      {rows.length > 0 && (
        <>
          {mine && <FavoriteSummary row={mine} hasZones={zones.length > 0} />}
          <div className="card overflow-hidden">
            <table className="w-full border-collapse">
              <thead className="bg-soft">
                <tr>
                  <th scope="col" className="py-3 pl-1">
                    <span className="sr-only">Posición</span>
                  </th>
                  <th scope="col" className="py-3 pl-1 text-left">Equipo</th>
                  <th scope="col" className="px-1"><abbr title="Partidos jugados" className="no-underline">JJ</abbr></th>
                  <th scope="col" className="px-1"><abbr title="Diferencia de goles" className="no-underline">Dif</abbr></th>
                  <th scope="col" className="pr-2 pl-1"><abbr title="Puntos" className="no-underline">Pts</abbr></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const zone = row.zone && ZONES[row.zone];
                  return (
                    <tr
                      key={row.team.id}
                      className={`h-14 border-t border-line ${row === mine ? 'bg-warn outline-3 -outline-offset-3 outline-gold' : ''}`}
                    >
                      <td className="pr-1 pl-2 text-center">
                        <span className={`${PLACE} ${zone ? zone.mark : ''}`}>{row.position}</span>
                      </td>
                      <th scope="row" className="py-2 pl-1 text-left font-bold">
                        <span className="flex items-center gap-2 leading-tight">
                          <Crest team={row.team} size={30} />
                          {row.team.name}
                          {row === mine && <span className="sr-only">(tu equipo)</span>}
                        </span>
                      </th>
                      <td className={NUMBER}>{row.played}</td>
                      <td className={NUMBER}>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                      <td className="py-2 pr-2 pl-1 text-center font-display text-2xl font-bold tabular-nums">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 px-1">
            {zones.map((zone) => (
              <p key={zone} className="flex items-center gap-3">
                <span aria-hidden className={`size-7 shrink-0 rounded-md ${ZONES[zone].mark}`} />
                {ZONES[zone].label}
              </p>
            ))}
            <p><strong>JJ:</strong> partidos jugados</p>
            <p><strong>Dif:</strong> diferencia de goles</p>
            <p><strong>Pts:</strong> puntos</p>
          </div>
        </>
      )}
    </div>
  );
}
