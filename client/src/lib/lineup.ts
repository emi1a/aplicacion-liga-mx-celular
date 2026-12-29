import { FORMATIONS } from '../../../shared/formations.ts';
import type { Lineup, MatchEvent, Player, Side } from '../../../shared/types.ts';

/** Más de cinco fichas en una fila no caben en un teléfono de 360 px. */
const MAX_PER_ROW = 5;

function splitRow(players: Player[]): Player[][] {
  const size = Math.ceil(players.length / Math.ceil(players.length / MAX_PER_ROW));
  const rows: Player[][] = [];
  for (let start = 0; start < players.length; start += size) rows.push(players.slice(start, start + size));
  return rows;
}

/** Titulares por filas, de portería a ataque y de izquierda a derecha según el propio jugador. */
export function pitchRows({ formation, starters }: Lineup): Player[][] {
  const byPlace = new Map(starters.map((player) => [player.formationPlace, player]));
  const rows = FORMATIONS[formation ?? '']?.map((row) => row.flatMap((place) => byPlace.get(place) ?? []));
  // Solo si cada titular tiene su propio lugar; con un dato faltante o repetido alguien desaparecería.
  if (rows && starters.length === 11 && rows.flat().length === 11) return rows;

  const lines: Record<string, Player[]> = { Portero: [], Defensa: [], Mediocampista: [], Delantero: [] };
  for (const player of starters) (lines[player.position ?? ''] ?? lines['Mediocampista'])?.push(player);
  return Object.values(lines).flatMap((line) => (line.length > 0 ? splitRow(line) : []));
}

export interface PlayerFacts {
  goals: number;
  yellow: boolean;
  red: boolean;
  /** "Gol al 34'", "Salió al 72'"… en el orden en que pasaron. */
  summary: string[];
}

export function playerFacts(player: Player, side: Side, events: MatchEvent[]): PlayerFacts {
  const facts: PlayerFacts = { goals: 0, yellow: false, red: false, summary: [] };
  for (const event of events) {
    const add = (text: string) => facts.summary.push(event.minute ? `${text} al ${event.minute}'` : text);
    // El autogol cuenta para el rival, así que llega con el equipo contrario al del jugador.
    const ownGoal = event.kind === 'goal' && event.detail === 'Autogol';
    if ((event.side === side) === ownGoal) continue;

    if (event.playerIn === player.name) add('Entró');
    if (event.playerOut === player.name) add('Salió');
    if (event.assist === player.name) add('Pase de gol');
    if (event.player !== player.name) continue;
    if (ownGoal) add('Autogol');
    else if (event.kind === 'goal') {
      facts.goals += 1;
      add(event.detail === 'De penal' ? 'Gol de penal' : 'Gol');
    } else if (event.kind === 'yellow') {
      facts.yellow = true;
      add('Tarjeta amarilla');
    } else if (event.kind === 'red') {
      facts.red = true;
      add('Tarjeta roja');
    } else if (event.kind === 'penalty-missed') add('Falló un penal');
    else if (event.kind === 'shootout') add(event.scored ? 'Anotó en la tanda de penales' : 'Falló en la tanda de penales');
  }
  if (player.wentOff && !facts.summary.some((text) => text.startsWith('Salió'))) facts.summary.push('Salió de cambio');
  return facts;
}

/**
 * Ancho aproximado de la palabra más larga, en múltiplos del tamaño de letra.
 * Sirve para achicar solo los apellidos que no caben, en vez de cortarlos.
 */
export function longestWordWidth(text: string): number {
  const widthOf = (word: string) =>
    [...word].reduce((sum, letter) => {
      if (/[iíljtfrI.'-]/.test(letter)) return sum + 0.38;
      if (/[mwMW]/.test(letter)) return sum + 0.95;
      return sum + (/\p{Lu}/u.test(letter) ? 0.72 : 0.61);
    }, 0);
  return Math.max(...text.split(/\s+|(?<=-)/).map(widthOf));
}
