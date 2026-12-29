import type { Match, Side } from '../../../shared/types.ts';

const MINUTE = 60_000;
const DAY = 86_400_000;
/** A partir de aquí se muestra cuánto falta para que empiece. */
const SOON = 120 * MINUTE;

function startOfDay(ms: number): number {
  return new Date(ms).setHours(0, 0, 0, 0);
}

/** Días de calendario entre hoy y la fecha, en la zona horaria del teléfono. */
export function daysFromToday(ms: number, now: number): number {
  return Math.round((startOfDay(ms) - startOfDay(now)) / DAY);
}

export function formatTime(ms: number): string {
  const date = new Date(ms);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Viernes 8 de enero" */
export function formatFullDay(ms: number): string {
  const text = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(ms);
  return capitalize(text.replace(',', ''));
}

/** "Hoy", "Mañana", "Ayer" o "Viernes 8 de enero". */
export function formatDay(ms: number, now: number): string {
  const days = daysFromToday(ms, now);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  if (days === -1) return 'Ayer';
  return formatFullDay(ms);
}

/** "Estadio Akron" → "Akron": el ícono o el texto de al lado ya dicen que es un estadio. */
export const venueName = (venue: string): string => venue.replace(/^Estadio /, '');

export function isLive(match: Match): boolean {
  return match.status === 'live' || match.status === 'halftime';
}

export function hasScore(match: Match): boolean {
  return match.home.score !== null && match.away.score !== null;
}

export type StatusTone = 'live' | 'finished' | 'upcoming' | 'warning';

export function matchStatus(match: Match, now: number): { text: string; tone: StatusTone } {
  const kickoff = Date.parse(match.kickoff);
  switch (match.status) {
    case 'live': {
      const parts = ['En vivo'];
      if (match.stage) parts.push(match.stage);
      if (match.minute && match.stage !== 'Penales') parts.push(`Min ${match.minute}'`);
      return { text: parts.join(' • '), tone: 'live' };
    }
    case 'halftime':
      return { text: 'En vivo • Medio Tiempo', tone: 'live' };
    case 'finished':
      return { text: match.stage ? `Finalizado • ${match.stage}` : 'Finalizado', tone: 'finished' };
    case 'delayed':
      return { text: 'Partido demorado', tone: 'warning' };
    case 'suspended':
      return { text: 'Partido suspendido', tone: 'warning' };
    case 'postponed':
      return { text: 'Partido aplazado', tone: 'warning' };
    case 'cancelled':
      return { text: 'Partido cancelado', tone: 'warning' };
    case 'scheduled': {
      if (!match.timeConfirmed) return { text: `${formatDay(kickoff, now)} • Hora por confirmar`, tone: 'upcoming' };
      const wait = kickoff - now;
      if (wait > 0 && wait < SOON) return { text: `En ${formatWait(wait)} • ${formatTime(kickoff)}`, tone: 'upcoming' };
      const when = `${formatDay(kickoff, now)} ${formatTime(kickoff)}`;
      const text = kickoff <= now ? 'Está por comenzar' : daysFromToday(kickoff, now) === 0 ? `Por iniciar • ${when}` : when;
      return { text, tone: 'upcoming' };
    }
  }
}

/** "4:30" y "PM" por separado, para mostrar la hora en grande. */
export function splitTime(ms: number): { time: string; period: string } {
  const [time = '', period = ''] = formatTime(ms).split(' ');
  return { time, period };
}

/**
 * Estado para la tarjeta, donde la hora ya va en grande a un lado. Si el título
 * de la lista ya dice el día tampoco se repite; null si no queda nada que decir.
 */
export function cardStatus(match: Match, now: number, dayShown: boolean): { text: string; tone: StatusTone } | null {
  if (match.status !== 'scheduled') return matchStatus(match, now);
  const kickoff = Date.parse(match.kickoff);
  const wait = kickoff - now;
  const tone = 'upcoming';
  if (!match.timeConfirmed) return dayShown ? { text: 'Hora por confirmar', tone } : matchStatus(match, now);
  if (wait <= 0) return { text: 'Está por comenzar', tone };
  if (wait < SOON) return { text: `En ${formatWait(wait)}`, tone };
  return dayShown ? null : { text: formatDay(kickoff, now), tone };
}

/** El equipo que perdió, para bajarle el tono en la lista. null si empataron o no ha terminado. */
export function loser(match: Match): Side | null {
  if (match.status !== 'finished' || !hasScore(match)) return null;
  const points = (side: Side) => (match[side].score ?? 0) + (match[side].penalties ?? 0) / 100;
  const difference = points('home') - points('away');
  return difference === 0 ? null : difference > 0 ? 'away' : 'home';
}

export function formatAge(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `hace ${seconds} seg`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? 'hace 1 hora' : `hace ${hours} horas`;
}

/** "35 min", "1 hora" o "1 hora y 20 min". */
function formatWait(ms: number): string {
  const total = Math.ceil(ms / MINUTE);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const parts = [];
  if (hours > 0) parts.push(hours === 1 ? '1 hora' : `${hours} horas`);
  if (minutes > 0) parts.push(`${minutes} min`);
  return parts.join(' y ');
}

/** Primero el equipo favorito, luego los partidos en vivo y después por hora. */
export function sortForToday(matches: Match[], favoriteId: string | null): Match[] {
  const rank = (match: Match) => {
    if (isFavorite(match, favoriteId)) return 0;
    if (isLive(match)) return 1;
    return match.status === 'finished' ? 3 : 2;
  };
  return [...matches].sort((a, b) => rank(a) - rank(b) || Date.parse(a.kickoff) - Date.parse(b.kickoff));
}

export function isFavorite(match: Match, favoriteId: string | null): boolean {
  return favoriteId !== null && (match.home.team.id === favoriteId || match.away.team.id === favoriteId);
}

export interface TodayGroup {
  title: string;
  matches: Match[];
}

/** El partido pendiente del equipo favorito va aparte, hasta arriba; los demás, según su momento. */
export function groupForToday(matches: Match[], favoriteId: string | null): { featured: Match[]; groups: TodayGroup[] } {
  const sorted = sortForToday(matches, favoriteId);
  const isPending = (match: Match) => isLive(match) || match.status === 'scheduled' || match.status === 'delayed';
  const featured = sorted.filter((match) => isFavorite(match, favoriteId) && isPending(match));
  const rest = sorted.filter((match) => !featured.includes(match));
  const groups = [
    { title: 'Jugándose ahora', matches: rest.filter(isLive) },
    { title: 'Por iniciar hoy', matches: rest.filter((match) => match.status === 'scheduled') },
    {
      title: 'Demorados o suspendidos',
      matches: rest.filter((match) => !isLive(match) && match.status !== 'scheduled' && match.status !== 'finished'),
    },
    { title: 'Ya terminaron', matches: rest.filter((match) => match.status === 'finished') },
  ];
  return { featured, groups: groups.filter((group) => group.matches.length > 0) };
}
