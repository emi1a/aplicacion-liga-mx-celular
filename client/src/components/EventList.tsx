import { ArrowDown, ArrowUp, CircleX, Goal, MonitorPlay } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MatchDetail, MatchEvent } from '../../../shared/types.ts';
import { Crest } from './Crest.tsx';
import { ScoreTiles } from './ScoreTiles.tsx';

const Booking = ({ color }: { color: string }) => (
  <span aria-hidden className={`h-7 w-5 shrink-0 rounded-sm border border-black/30 ${color}`} />
);

function describe(event: MatchEvent): { title: string; icon: ReactNode } {
  switch (event.kind) {
    case 'goal':
      return { title: '¡GOOOOL!', icon: null };
    case 'substitution':
      return { title: 'Cambio', icon: null };
    case 'yellow':
      return { title: 'Tarjeta Amarilla', icon: <Booking color="bg-yellow-400" /> };
    case 'red':
      return { title: 'Tarjeta Roja', icon: <Booking color="bg-red-600" /> };
    case 'var':
      return { title: 'Revisión del VAR', icon: <MonitorPlay aria-hidden size={26} className="shrink-0 text-review" /> };
    case 'penalty-missed':
      return { title: 'Penal fallado', icon: <CircleX aria-hidden size={26} className="shrink-0 text-bad" /> };
    case 'shootout':
      return event.scored
        ? { title: 'Penal anotado', icon: <Goal aria-hidden size={26} className="shrink-0 text-good" /> }
        : { title: 'Penal fallado', icon: <CircleX aria-hidden size={26} className="shrink-0 text-bad" /> };
    case 'period':
      return { title: event.detail ?? '', icon: null };
  }
}

/** Columna de los minutos: se recorre de un vistazo sin leer cada jugada. */
function Minute({ minute }: { minute: string | null }) {
  return (
    <span className="font-display text-2xl leading-none font-bold tabular-nums">
      {minute && (
        <>
          <span className="sr-only">Minuto </span>
          {minute}
          <span aria-hidden>'</span>
        </>
      )}
    </span>
  );
}

const ROW = 'grid grid-cols-[3.4rem_minmax(0,1fr)] px-4 py-3.5';

function GoalRow({ event, detail }: { event: MatchEvent; detail: MatchDetail }) {
  const { home, away } = detail.match;
  const team = event.side && detail.match[event.side].team;
  return (
    <li className={`shell ${ROW}`}>
      <span className="pt-1"><Minute minute={event.minute} /></span>
      <div>
        <h3 className="font-display text-3xl leading-none font-bold">¡GOOOOL!</h3>
        {event.player && <p className="mt-2 text-xl leading-tight font-bold">{event.player}</p>}
        {event.detail && <p>{event.detail}</p>}
        {event.assist && <p>Pase de {event.assist}</p>}
        {team && event.detail === 'Autogol' && <p>Gol a favor de {team.name}</p>}
      </div>
      {event.score && (
        <p className="col-span-2 mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-center text-[min(1.112rem,5vw)] leading-tight">
          <span className={event.side === 'home' ? 'font-bold' : ''}>{home.team.name}</span>{' '}
          <ScoreTiles home={event.score.home} away={event.score.away} className="text-4xl" />{' '}
          <span className={event.side === 'away' ? 'font-bold' : ''}>{away.team.name}</span>
        </p>
      )}
    </li>
  );
}

function EventRow({ event, detail }: { event: MatchEvent; detail: MatchDetail }) {
  const { title, icon } = describe(event);
  if (event.kind === 'goal') return <GoalRow event={event} detail={detail} />;
  if (event.kind === 'period') {
    return <li className="border-t border-line bg-soft px-4 py-2.5 text-center font-bold first:border-t-0">{title}</li>;
  }

  const team = event.side && detail.match[event.side].team;
  return (
    <li className={`${ROW} border-t border-line first:border-t-0`}>
      <span className="pt-0.5"><Minute minute={event.minute} /></span>
      <div>
        <h3 className="flex items-center gap-2 text-lg leading-tight font-bold">
          {icon}
          {title}
        </h3>
        {event.kind === 'substitution' ? (
          <div className="mt-2 space-y-1.5">
            <p className="flex items-center gap-2 rounded-lg bg-good-soft px-2.5 py-1.5 text-on-good-soft">
              <ArrowUp aria-hidden size={24} strokeWidth={3} className="shrink-0 text-good" />
              <span className="leading-tight"><strong>ENTRA:</strong> {event.playerIn ?? 'Por confirmar'}</span>
            </p>
            <p className="flex items-center gap-2 rounded-lg bg-bad-soft px-2.5 py-1.5 text-on-bad-soft">
              <ArrowDown aria-hidden size={24} strokeWidth={3} className="shrink-0 text-bad" />
              <span className="leading-tight"><strong>SALE:</strong> {event.playerOut ?? 'Por confirmar'}</span>
            </p>
          </div>
        ) : (
          <>
            {event.player && <p className="mt-1 text-lg leading-tight">{event.player}</p>}
            {event.detail && <p className={event.kind === 'var' ? 'mt-1 text-lg leading-tight' : 'text-muted'}>{event.detail}</p>}
          </>
        )}
        {team && (
          <p className="mt-2 flex items-center gap-2 leading-tight text-muted">
            <Crest team={team} size={24} />
            {team.name}
          </p>
        )}
      </div>
    </li>
  );
}

export function EventList({ detail }: { detail: MatchDetail }) {
  if (detail.events.length === 0) {
    const waiting = detail.match.status === 'scheduled';
    return (
      <div className="card p-5 text-center">
        <p className="text-lg font-bold">{waiting ? 'El partido todavía no empieza' : 'Aún no hay jugadas para mostrar'}</p>
        <p className="mt-1">Aquí verás los goles, cambios y tarjetas.</p>
      </div>
    );
  }
  return (
    <section>
      <p className="mb-2 text-muted">Lo más reciente aparece primero.</p>
      <ol className="card overflow-hidden">
        {detail.events.toReversed().map((event) => (
          <EventRow key={event.id} event={event} detail={detail} />
        ))}
      </ol>
    </section>
  );
}
