import { ArrowDown } from 'lucide-react';
import { useState } from 'react';
import type { Lineup, MatchDetail, Player, Side } from '../../../shared/types.ts';
import { longestWordWidth, pitchRows, type PlayerFacts, playerFacts } from '../lib/lineup.ts';
import { Crest } from './Crest.tsx';
import { Dialog } from './Dialog.tsx';

/** Ancho de cada lugar según cuántos comparten la fila (el índice es la cantidad). */
const SLOT_WIDTH = ['', '40%', '34%', '32%', '25%'];

/** Cinco en línea se acomodan en zigzag (tres y dos) para que quepan con letra grande. */
const zigzag = (row: Player[]): Player[][] =>
  row.length === 5 ? [row.filter((_, index) => index % 2 === 0), row.filter((_, index) => index % 2 === 1)] : [row];

function shirtColor(player: Player, side: Side): string {
  if (player.position === 'Portero') return 'border-white bg-slate-950 text-white';
  return side === 'home' ? 'border-white bg-shirt-home text-white' : 'border-white bg-shirt-away text-white';
}

const Card = ({ color }: { color: string }) => (
  <span className={`h-5 w-3.5 rounded-[3px] border border-slate-950 ${color}`} />
);

/** Decorativas: lo mismo va en texto dentro de la etiqueta accesible del botón. */
function Badges({ player, facts }: { player: Player; facts: PlayerFacts }) {
  return (
    <>
      <span className="absolute -top-1.5 right-[calc(100%-11px)] flex -space-x-2">
        {facts.yellow && <Card color="bg-yellow-300" />}
        {facts.red && <Card color="bg-red-600" />}
      </span>
      {facts.goals > 0 && (
        <span className="absolute -top-2 left-[calc(100%-13px)] flex h-6 min-w-6 items-center justify-center rounded-full border border-slate-950 bg-white px-0.5 text-[15px] whitespace-nowrap leading-none font-extrabold text-slate-950">
          ⚽{facts.goals > 1 && facts.goals}
        </span>
      )}
      {player.wentOff && (
        <span className="absolute -bottom-0.5 left-[calc(100%-11px)] flex size-5.5 items-center justify-center rounded-full border border-white bg-red-700 text-white">
          <ArrowDown size={16} strokeWidth={4} />
        </span>
      )}
    </>
  );
}

function Token({ player, side, facts, onSelect }: {
  player: Player;
  side: Side;
  facts: PlayerFacts;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={[`${player.number ?? 'Sin número'}, ${player.name}`, player.position, ...facts.summary].filter(Boolean).join('. ')}
      onClick={onSelect}
      className="flex w-full flex-col items-center"
    >
      <span
        className={`relative flex size-11.5 items-center justify-center rounded-full border-2 font-display text-[1.45rem] leading-none font-bold tabular-nums ${shirtColor(player, side)}`}
      >
        {player.number ?? '–'}
        <Badges player={player} facts={facts} />
      </span>
      <span className="@container mt-0.5 flex w-full justify-center">
        <span
          style={{ fontSize: `min(1rem, calc((100cqi - 8px) / ${longestWordWidth(player.shortName).toFixed(2)}))` }}
          className="rounded-md bg-pitch-label px-1 py-0.5 text-center leading-[1.1] font-semibold text-white"
        >
          {player.shortName}
        </span>
      </span>
    </button>
  );
}

function TeamStrip({ detail, side }: { detail: MatchDetail; side: Side }) {
  const { team } = detail.match[side];
  const formation = detail.lineups[side]?.formation;
  return (
    <div className="flex items-center gap-2.5 bg-pitch-edge px-3.5 py-2.5 text-white">
      <Crest team={team} size={34} />
      <h3 className="mr-auto min-w-0 text-lg leading-tight font-bold">
        {team.name} <span className="text-base font-normal whitespace-nowrap">({side === 'home' ? 'Local' : 'Visitante'})</span>
      </h3>
      <span aria-hidden className={`size-5 shrink-0 rounded-full border-2 border-white ${side === 'home' ? 'bg-shirt-home' : 'bg-shirt-away'}`} />
      {formation && (
        <span aria-label={`Formación ${formation}`} className="shrink-0 font-display text-2xl font-bold whitespace-nowrap">
          {formation}
        </span>
      )}
    </div>
  );
}

/** Área grande, área chica y media luna del círculo central de una mitad. */
function Markings({ side }: { side: Side }) {
  const goal = side === 'home' ? 'top-0 border-t-0' : 'bottom-0 border-b-0';
  const middle = side === 'home' ? 'bottom-0 translate-y-1/2' : 'top-0 -translate-y-1/2';
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <span className={`absolute left-1/2 h-24 w-3/5 -translate-x-1/2 border-2 border-pitch-line ${goal}`} />
      <span className={`absolute left-1/2 h-9 w-3/10 -translate-x-1/2 border-2 border-pitch-line ${goal}`} />
      <span className={`absolute left-1/2 size-28 -translate-x-1/2 rounded-full border-2 border-pitch-line ${middle}`} />
    </div>
  );
}

function Half({ detail, side, lineup, onSelect }: {
  detail: MatchDetail;
  side: Side;
  lineup: Lineup | null;
  onSelect: (player: Player) => void;
}) {
  // El local ataca hacia abajo: su izquierda queda a la derecha de quien mira. El visitante, al revés.
  const rows = lineup ? pitchRows(lineup) : [];
  const shown = side === 'home' ? rows.map((row) => row.toReversed()) : rows.toReversed();

  return (
    <div className={`relative flex flex-col justify-around gap-3 py-3 ${side === 'home' ? 'border-b' : 'border-t'} border-pitch-line`}>
      <Markings side={side} />
      {!lineup && (
        <p className="relative mx-4 rounded-xl bg-pitch-label p-4 text-center text-lg font-bold text-white">
          La alineación de {detail.match[side].team.name} todavía no se publica.
        </p>
      )}
      {shown.flatMap(zigzag).map((row, index) => (
        <ul key={index} className="relative flex justify-evenly">
          {row.map((player) => (
            <li key={player.id} style={{ width: SLOT_WIDTH[row.length] }} className="px-0.5">
              <Token
                player={player}
                side={side}
                facts={playerFacts(player, side, detail.events)}
                onSelect={() => onSelect(player)}
              />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function PlayerDialog({ player, side, detail, onClose }: { player: Player; side: Side; detail: MatchDetail; onClose: () => void }) {
  const { summary } = playerFacts(player, side, detail.events);
  const { team } = detail.match[side];
  const quiet = detail.match.status === 'scheduled' ? 'Es titular en este partido' : 'Titular, sin goles ni tarjetas';
  return (
    <Dialog title={player.name} onClose={onClose}>
      <div className="flex items-center gap-4">
        <span className={`flex size-18 shrink-0 items-center justify-center rounded-full border-3 font-display text-4xl font-bold tabular-nums ${shirtColor(player, side)}`}>
          {player.number ?? '–'}
        </span>
        <div className="min-w-0 text-lg leading-snug">
          <p className="font-bold">{player.number ? `Número ${player.number}` : 'Sin número'}</p>
          {player.position && <p>{player.position}</p>}
          <p className="mt-1 flex items-center gap-2 text-muted"><Crest team={team} size={26} /> {team.name}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-1 rounded-xl bg-soft p-4 text-lg leading-tight font-bold">
        {(summary.length > 0 ? summary : [quiet]).map((line) => <li key={String(line)}>{line}</li>)}
      </ul>
    </Dialog>
  );
}

export function PitchLineup({ detail }: { detail: MatchDetail }) {
  const [selected, setSelected] = useState<{ side: Side; id: string } | null>(null);
  const { home, away } = detail.lineups;
  // Se busca en cada actualización para que el recuadro abierto también se ponga al día.
  const player = selected && detail.lineups[selected.side]?.starters.find((item) => item.id === selected.id);

  return (
    <section aria-label="Titulares en la cancha">
      <p className="mb-2 text-muted">Toca a un jugador para ver su partido.</p>
      <div className="-mx-3 overflow-hidden rounded-xl sm:mx-0">
        <TeamStrip detail={detail} side="home" />
        <div className="bg-pitch bg-[repeating-linear-gradient(to_bottom,transparent_0_10%,var(--color-pitch-stripe)_10%_20%)] p-1.5">
          <div className="grid grid-rows-[1fr_1fr] border-2 border-pitch-line">
            <Half detail={detail} side="home" lineup={home} onSelect={({ id }) => setSelected({ side: 'home', id })} />
            <Half detail={detail} side="away" lineup={away} onSelect={({ id }) => setSelected({ side: 'away', id })} />
          </div>
        </div>
        <TeamStrip detail={detail} side="away" />
      </div>
      {selected && player && (
        <PlayerDialog player={player} side={selected.side} detail={detail} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
