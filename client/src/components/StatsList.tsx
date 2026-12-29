import { ChartColumn } from 'lucide-react';
import type { MatchDetail, Team, TeamStatRow } from '../../../shared/types.ts';
import { homeShare } from '../lib/stats.ts';
import { Crest } from './Crest.tsx';

function Value({ value, percent, leads }: { value: number; percent: boolean; leads: boolean }) {
  return (
    <td className="pt-2.5 pb-1.5 text-center">
      <span
        className={`inline-block min-w-14 rounded-md px-2.5 py-1 font-display text-2xl leading-none font-bold whitespace-nowrap tabular-nums ${
          leads ? 'bg-good-soft text-on-good-soft' : ''
        }`}
      >
        {value}{percent && '%'}
        {leads && <span className="sr-only"> (va arriba)</span>}
      </span>
    </td>
  );
}

/** Cuánto del total es de cada equipo; los números de arriba dicen lo mismo a quien no la ve. */
function ShareBar({ share }: { share: number }) {
  return (
    <tr aria-hidden>
      <td colSpan={3} className="px-4 pb-3.5">
        <span className="flex h-2.5 gap-1">
          {share > 0 && <span style={{ width: `${share}%` }} className="rounded-sm bg-home" />}
          {share < 100 && <span className="flex-1 rounded-sm bg-away" />}
        </span>
      </td>
    </tr>
  );
}

function StatRow({ row }: { row: TeamStatRow }) {
  const { home, away, percent, moreIsBetter } = row;
  const share = homeShare(row);
  return (
    <>
      <tr className="border-t border-line">
        <Value value={home} percent={percent} leads={moreIsBetter && home > away} />
        <th scope="row" className="px-1 pt-2.5 pb-1.5 text-lg leading-tight font-bold">{row.label}</th>
        <Value value={away} percent={percent} leads={moreIsBetter && away > home} />
      </tr>
      {share !== null && <ShareBar share={share} />}
    </>
  );
}

/** La rayita de color es la clave para leer las barras de abajo. */
function TeamHeading({ team, color }: { team: Team; color: string }) {
  return (
    <div className="flex w-32 max-w-1/2 flex-col items-center gap-1 text-center leading-tight font-bold">
      <Crest team={team} size={44} />
      {team.name}
      <span className={`mt-0.5 h-2.5 w-12 rounded-sm ${color}`} />
    </div>
  );
}

export function StatsList({ detail }: { detail: MatchDetail }) {
  const { match, stats } = detail;
  if (stats.length === 0) {
    const text =
      match.status === 'scheduled' ? 'Las estadísticas estarán disponibles cuando comience el partido'
      : match.status === 'finished' ? 'No tenemos las estadísticas de este partido'
      : 'Las estadísticas todavía no se publican';
    return (
      <div className="card p-5 text-center">
        <ChartColumn aria-hidden size={40} className="mx-auto mb-2 text-accent" />
        <p className="text-lg font-bold">{text}</p>
      </div>
    );
  }

  return (
    <section>
      <div className="card overflow-hidden">
        {/* Fuera de la tabla para que un nombre largo no quede limitado al ancho de los números. */}
        <div aria-hidden className="flex justify-between px-1 py-3.5">
          <TeamHeading team={match.home.team} color="bg-home" />
          <TeamHeading team={match.away.team} color="bg-away" />
        </div>
        <table className="w-full table-fixed">
          <colgroup><col /><col className="w-[42%]" /><col /></colgroup>
          <thead className="sr-only">
            <tr>
              <th scope="col">{match.home.team.name}</th>
              <th scope="col">Estadística</th>
              <th scope="col">{match.away.team.name}</th>
            </tr>
          </thead>
          <tbody>{stats.map((row) => <StatRow key={row.id} row={row} />)}</tbody>
        </table>
      </div>
      <p className="mt-3 text-muted">Cada barra muestra cuánto le toca a cada equipo. En verde, quien va arriba; en faltas, posición adelantada y tarjetas no se marca a nadie.</p>
    </section>
  );
}
