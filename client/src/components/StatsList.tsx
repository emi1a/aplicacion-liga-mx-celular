import { ChartColumn } from 'lucide-react';
import type { MatchDetail, Team, TeamStatRow } from '../../../shared/types.ts';
import { Crest } from './Crest.tsx';

function Value({ value, percent, leads }: { value: number; percent: boolean; leads: boolean }) {
  return (
    <td className="py-2 text-center">
      <span
        className={`inline-block min-w-14 rounded-full border-2 px-2 py-1 text-xl leading-tight font-extrabold whitespace-nowrap tabular-nums ${
          leads ? 'border-good bg-good-soft text-on-good-soft' : 'border-transparent'
        }`}
      >
        {value}{percent && '%'}
        {leads && <span className="sr-only"> (va arriba)</span>}
      </span>
    </td>
  );
}

function StatRow({ row }: { row: TeamStatRow }) {
  const { home, away, percent, moreIsBetter } = row;
  return (
    <tr className="border-t-2 border-divider">
      <Value value={home} percent={percent} leads={moreIsBetter && home > away} />
      <th scope="row" className="px-1 py-2 text-lg leading-tight font-bold">{row.label}</th>
      <Value value={away} percent={percent} leads={moreIsBetter && away > home} />
    </tr>
  );
}

function TeamHeading({ team }: { team: Team }) {
  return (
    <div className="flex w-32 max-w-1/2 flex-col items-center gap-1 text-center leading-tight font-extrabold">
      <Crest team={team} size={44} />
      {team.name}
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
      <div className="rounded-2xl border-2 border-blue-300 bg-info p-5 text-center">
        <ChartColumn aria-hidden size={40} className="mx-auto mb-2 text-accent" />
        <p className="text-lg font-bold">{text}</p>
      </div>
    );
  }

  return (
    <section>
      <div className="overflow-hidden rounded-2xl border-2 border-line bg-card">
        {/* Fuera de la tabla para que un nombre largo no quede limitado al ancho de los números. */}
        <div aria-hidden className="flex justify-between bg-soft px-1 py-3">
          <TeamHeading team={match.home.team} />
          <TeamHeading team={match.away.team} />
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
      <p className="mt-3 text-muted">En verde, quien va arriba. En faltas, posición adelantada y tarjetas no se marca a nadie.</p>
    </section>
  );
}
