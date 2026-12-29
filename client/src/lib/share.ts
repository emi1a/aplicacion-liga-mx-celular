import type { Match } from '../../../shared/types.ts';
import { formatFullDay, formatTime, hasScore, matchStatus } from './format.ts';

/** "América 2 – 1 Chivas (En vivo • Min 74') • Liga MX" */
export function shareText(match: Match, now: number, isDemo: boolean): string {
  const { home, away } = match;
  const teams = hasScore(match)
    ? `${home.team.name} ${home.score} – ${away.score} ${away.team.name}`
    : `${home.team.name} contra ${away.team.name}`;
  // Un "Hoy" o "En 35 min" confunde a quien lee el mensaje más tarde.
  const kickoff = Date.parse(match.kickoff);
  let status =
    match.status === 'scheduled'
      ? `${formatFullDay(kickoff)}, ${match.timeConfirmed ? formatTime(kickoff) : 'hora por confirmar'}`
      : matchStatus(match, now).text;
  if (home.penalties !== null && away.penalties !== null) {
    if (match.stage !== 'Penales') status += ' • Penales';
    status += ` ${home.penalties} – ${away.penalties}`;
  }
  return `${teams} (${status}) • Liga MX${isDemo ? ' (partido de ejemplo)' : ''}`;
}

export const whatsAppUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Abre el menú de compartir del teléfono; si no existe o falla, WhatsApp directamente. */
export async function share(text: string): Promise<void> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      // Cerrar el menú sin elegir a nadie no es una falla.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const url = whatsAppUrl(text);
  const opened = window.open(url, '_blank');
  if (opened) opened.opener = null;
  else window.location.href = url;
}
