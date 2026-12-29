import type { Standings, Zone } from '../../../shared/types.ts';
import { Crest } from '../components/Crest.tsx';
import { Freshness, LoadState } from '../components/Freshness.tsx';
import { useLiveData } from '../lib/api.ts';

const ZONES: Record<NonNullable<Zone>, { label: string; row: string; mark: string }> = {
  liguilla: { label: 'Pasa directo a la Liguilla', row: 'bg-green-50', mark: 'shadow-[inset_8px_0_0_#16a34a]' },
  'play-in': { label: 'Va al Play-In (repechaje)', row: 'bg-amber-50', mark: 'shadow-[inset_8px_0_0_#f59e0b]' },
};

const NUMBER = 'px-1 py-2 text-center tabular-nums';

export function TableScreen({ favorite }: { favorite: string | null }) {
  const live = useLiveData<Standings>('/api/standings');
  const rows = live.data?.rows ?? [];
  const zones = (['liguilla', 'play-in'] as const).filter((zone) => rows.some((row) => row.zone === zone));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl leading-tight font-extrabold">
        Tabla General
        {live.data && <span className="block text-lg font-bold text-slate-700">{live.data.title}</span>}
      </h1>
      <Freshness live={live} />
      {!live.data && <LoadState live={live} />}
      {live.data && rows.length === 0 && <p className="text-lg font-bold">La tabla todavía no está disponible.</p>}

      {rows.length > 0 && (
        <>
          <div className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white">
            <table className="w-full border-collapse">
              <thead className="bg-slate-900 text-white">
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
                  const mine = row.team.id === favorite;
                  return (
                    <tr
                      key={row.team.id}
                      className={`h-14 border-t-2 border-slate-200 ${zone ? zone.row : ''} ${
                        mine ? 'outline-4 -outline-offset-4 outline-amber-500' : ''
                      }`}
                    >
                      <td className={`pr-1 pl-3 text-center font-bold ${zone ? zone.mark : ''}`}>
                        {row.position}
                      </td>
                      <th scope="row" className="py-2 pl-1 text-left font-bold">
                        <span className="flex items-center gap-2 leading-tight">
                          <Crest team={row.team} size={30} />
                          {row.team.name}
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

          <div className="space-y-2 rounded-2xl border-2 border-slate-300 bg-white p-4">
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
