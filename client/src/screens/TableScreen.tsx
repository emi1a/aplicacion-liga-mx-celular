import { Star } from 'lucide-react';
import type { StandingRow, Standings, Zone } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { useLiveData } from '../lib/api.ts';

const ZONES: Record<NonNullable<Zone>, { label: string; short: string; row: string; mark: string }> = {
  liguilla: { label: 'Pasa directo a la Liguilla', short: 'Liguilla directa', row: 'bg-zone-liguilla', mark: 'shadow-[inset_8px_0_0_#16a34a]' },
  'play-in': { label: 'Va al Play-In (repechaje)', short: 'Play-In', row: 'bg-zone-play-in', mark: 'shadow-[inset_8px_0_0_#f59e0b]' },
};

const NUMBER = 'px-1 py-2 text-center tabular-nums';

/** Lo que más se busca en la tabla, sin tener que buscarlo: cómo va mi equipo. */
function FavoriteSummary({ row, hasZones }: { row: StandingRow; hasZones: boolean }) {
  const zone = row.zone ? ZONES[row.zone].short : hasZones && 'Fuera de la Liguilla por ahora';
  return (
    <section aria-label="Resumen de tu equipo" className="rounded-2xl border-4 border-amber-500 bg-card p-4">
      <p className="flex items-center gap-1.5 font-extrabold text-star">
        <Star aria-hidden size={20} fill="currentColor" /> Tu equipo
      </p>
      <div className="mt-2 flex items-center gap-4">
        <Crest team={row.team} size={56} />
        <div className="leading-tight">
          <p className="text-lg font-bold">{row.team.name}</p>
          <p className="text-2xl leading-tight font-extrabold">
            {row.position}° lugar • {row.points} pts
          </p>
          {zone && <p className="text-lg font-bold">{zone}</p>}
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
      <h1 className="text-2xl leading-tight font-extrabold">
        Tabla General
        {live.data && <span className="block text-lg font-bold text-muted">{live.data.title}</span>}
      </h1>
      <Freshness live={live} />
      {!live.data && <LoadState live={live} />}
      {live.data && rows.length === 0 && <p className="text-lg font-bold">La tabla todavía no está disponible.</p>}

      {rows.length > 0 && (
        <>
          {mine && <FavoriteSummary row={mine} hasZones={zones.length > 0} />}
          <div className="overflow-hidden rounded-2xl border-2 border-line bg-card">
            <table className="w-full border-collapse">
              <thead className="bg-badge text-white">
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
                      className={`h-14 border-t-2 border-divider ${zone ? zone.row : ''} ${
                        row === mine ? 'outline-4 -outline-offset-4 outline-amber-500' : ''
                      }`}
                    >
                      <td className={`pr-1 pl-3 text-center font-bold ${zone ? zone.mark : ''}`}>
                        {row.position}
                      </td>
                      <th scope="row" className="py-2 pl-1 text-left font-bold">
                        <span className="flex items-center gap-2 leading-tight">
                          <Crest team={row.team} size={30} />
                          {row.team.name}
                          {row === mine && (
                            <Star role="img" aria-label="Tu equipo" size={20} fill="currentColor" className="shrink-0 text-star" />
                          )}
                        </span>
                      </th>
                      <td className={NUMBER}>{row.played}</td>
                      <td className={NUMBER}>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                      <td className="py-2 pr-2 pl-1 text-center text-lg font-extrabold tabular-nums">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 rounded-2xl border-2 border-line bg-card p-4">
            {zones.map((zone) => (
              <p key={zone} className="flex items-center gap-3">
                <span aria-hidden className={`h-8 w-8 shrink-0 rounded ${ZONES[zone].mark} ${ZONES[zone].row}`} />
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
