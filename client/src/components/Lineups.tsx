import { ArrowDown, ArrowUp, Clock } from 'lucide-react';
import { useState } from 'react';
import type { MatchDetail, Player, Side } from '../../../shared/types.ts';
import { Crest } from './Crest.tsx';

function PlayerRow({ player }: { player: Player }) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-t-2 border-slate-200 px-4 py-2">
      <span className="flex h-10 min-w-11 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-1.5 text-lg font-extrabold text-white tabular-nums">
        {player.number ?? '–'}
      </span>
      <span className="leading-tight">
        <span className="block text-lg leading-tight font-bold">{player.name}</span>
        {player.position && <span className="block text-slate-700">{player.position}</span>}
        {player.cameOn && (
          <span className="flex items-center gap-1 font-bold text-green-800">
            <ArrowUp aria-hidden size={20} strokeWidth={3} /> Entró de cambio
          </span>
        )}
        {player.wentOff && (
          <span className="flex items-center gap-1 font-bold text-red-800">
            <ArrowDown aria-hidden size={20} strokeWidth={3} /> Salió de cambio
          </span>
        )}
      </span>
    </li>
  );
}

function PlayerGroup({ title, players }: { title: string; players: Player[] }) {
  if (players.length === 0) return null;
  return (
    <section className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white">
      <h3 className="bg-slate-100 px-4 py-3 text-lg font-extrabold">{title}</h3>
      <ul>{players.map((player) => <PlayerRow key={player.id} player={player} />)}</ul>
    </section>
  );
}

export function Lineups({ detail }: { detail: MatchDetail }) {
  const [side, setSide] = useState<Side>('home');
  const { match, lineups } = detail;
  const lineup = lineups[side];

  if (!lineups.home && !lineups.away) {
    const waiting = match.status === 'scheduled';
    return (
      <div className="rounded-2xl border-2 border-blue-300 bg-blue-50 p-5 text-center">
        <Clock aria-hidden size={40} className="mx-auto mb-2 text-blue-800" />
        <p className="text-lg font-bold">
          {waiting ? 'La alineación todavía no se publica' : 'No tenemos la alineación de este partido'}
        </p>
        {waiting && <p className="mt-1">Suele salir entre 45 y 60 minutos antes del inicio. Vuelve a revisar más tarde.</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {(['home', 'away'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={side === value}
            onClick={() => setSide(value)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 leading-tight font-bold ${
              side === value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-400 bg-white'
            }`}
          >
            <Crest team={match[value].team} size={32} />
            {match[value].team.name}
            <span className="font-normal">{value === 'home' ? 'Local' : 'Visitante'}</span>
          </button>
        ))}
      </div>

      {!lineup && (
        <p className="rounded-2xl border-2 border-blue-300 bg-blue-50 p-4 font-bold">
          La alineación de {match[side].team.name} todavía no se publica.
        </p>
      )}
      {lineup && (
        <>
          <div className="rounded-2xl border-2 border-slate-300 bg-white p-4">
            <p className="text-slate-700">Director Técnico</p>
            <p className="text-lg font-bold">{lineup.coach ?? 'Sin información por ahora'}</p>
            {lineup.formation && (
              <p className="mt-2">Formación: <strong>{lineup.formation}</strong></p>
            )}
          </div>
          <PlayerGroup title="Titulares" players={lineup.starters} />
          <PlayerGroup title="Suplentes" players={lineup.substitutes} />
        </>
      )}
    </div>
  );
}
