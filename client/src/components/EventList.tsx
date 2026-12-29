import { ArrowDown, ArrowUp, CircleX, Clock, Goal, MonitorPlay } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MatchDetail, MatchEvent } from '../../../shared/types.ts';
import { Crest } from './Crest.tsx';

const Booking = ({ color }: { color: string }) => (
  <span aria-hidden className={`h-7 w-5 rounded-sm border border-slate-900/40 ${color}`} />
);

function describe(event: MatchEvent): { title: string; border: string; icon: ReactNode } {
  switch (event.kind) {
    case 'goal':
      return { title: '¡Gol!', border: 'border-green-600', icon: <Goal aria-hidden size={28} className="text-green-700" /> };
    case 'substitution':
      return { title: 'Cambio', border: 'border-blue-500', icon: null };
    case 'yellow':
      return { title: 'Tarjeta Amarilla', border: 'border-yellow-400', icon: <Booking color="bg-yellow-400" /> };
    case 'red':
      return { title: 'Tarjeta Roja', border: 'border-red-600', icon: <Booking color="bg-red-600" /> };
    case 'var':
      return { title: 'Revisión del VAR', border: 'border-violet-500', icon: <MonitorPlay aria-hidden size={28} className="text-violet-700" /> };
    case 'penalty-missed':
      return { title: 'Penal fallado', border: 'border-slate-500', icon: <CircleX aria-hidden size={28} className="text-slate-700" /> };
    case 'shootout':
      return event.scored
        ? { title: 'Penal anotado', border: 'border-green-600', icon: <Goal aria-hidden size={28} className="text-green-700" /> }
        : { title: 'Penal fallado', border: 'border-red-600', icon: <CircleX aria-hidden size={28} className="text-red-700" /> };
    case 'period':
      return { title: event.detail ?? '', border: '', icon: null };
  }
}

function EventCard({ event, detail }: { event: MatchEvent; detail: MatchDetail }) {
  const { title, border, icon } = describe(event);
  if (event.kind === 'period') {
    return (
      <li className="flex items-center justify-center gap-2 rounded-xl bg-slate-200 px-3 py-3 text-center font-bold">
        <Clock aria-hidden size={22} className="shrink-0" /> {title}
      </li>
    );
  }

  const team = event.side && detail.match[event.side].team;
  return (
    <li className={`rounded-2xl border-2 border-l-8 bg-white p-4 ${border}`}>
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="mr-auto text-lg leading-tight font-extrabold">{title}</h3>
        {event.minute && (
          <span className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 font-bold text-white">Min {event.minute}'</span>
        )}
      </div>

      {event.kind === 'substitution' ? (
        <div className="mt-3 space-y-2">
          <p className="flex items-center gap-2 rounded-xl bg-green-100 px-3 py-2 text-green-950">
            <ArrowUp aria-hidden size={26} strokeWidth={3} className="shrink-0 text-green-700" />
            <span><strong>ENTRA:</strong> {event.playerIn ?? 'Por confirmar'}</span>
          </p>
          <p className="flex items-center gap-2 rounded-xl bg-red-100 px-3 py-2 text-red-950">
            <ArrowDown aria-hidden size={26} strokeWidth={3} className="shrink-0 text-red-700" />
            <span><strong>SALE:</strong> {event.playerOut ?? 'Por confirmar'}</span>
          </p>
        </div>
      ) : (
        <>
          {event.player && <p className="mt-2 text-xl leading-tight font-bold">{event.player}</p>}
          {event.detail && <p className={event.kind === 'var' ? 'mt-2 text-lg font-bold' : 'mt-1'}>{event.detail}</p>}
          {event.assist && <p className="mt-1">Pase de {event.assist}</p>}
        </>
      )}

      {team && (
        <p className="mt-3 flex items-center gap-2 text-slate-700">
          <Crest team={team} size={26} />
          {event.detail === 'Autogol' ? `Gol a favor de ${team.name}` : team.name}
        </p>
      )}
      {event.score && (
        <p className="mt-2 font-bold">
          {detail.match.home.team.name} {event.score.home} – {event.score.away} {detail.match.away.team.name}
        </p>
      )}
    </li>
  );
}

export function EventList({ detail }: { detail: MatchDetail }) {
  if (detail.events.length === 0) {
    const waiting = detail.match.status === 'scheduled';
    return (
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 text-center">
        <p className="text-lg font-bold">{waiting ? 'El partido todavía no empieza' : 'Aún no hay jugadas para mostrar'}</p>
        <p className="mt-1">Aquí verás los goles, cambios y tarjetas.</p>
      </div>
    );
  }
  return (
    <section>
      <h2 className="mb-3 text-slate-700">Lo más reciente aparece primero.</h2>
      <ol className="space-y-3">
        {detail.events.toReversed().map((event) => (
          <EventCard key={event.id} event={event} detail={detail} />
        ))}
      </ol>
    </section>
  );
}
