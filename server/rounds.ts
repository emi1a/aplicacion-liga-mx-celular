/**
 * ESPN no publica el número de jornada, así que se deduce del calendario:
 * cada jornada es un bloque de días en el que cada equipo juega una sola vez.
 * Los partidos adelantados o reprogramados se devuelven a la jornada donde
 * les falta partido a sus dos equipos.
 */
export interface Fixture {
  id: string;
  kickoff: string;
  homeId: string;
  awayId: string;
}

const HOUR = 3_600_000;
const NEW_BLOCK_GAP = 36 * HOUR;

const time = (fixture: Fixture) => Date.parse(fixture.kickoff);
const teamsOf = (fixture: Fixture) => [fixture.homeId, fixture.awayId];

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function countGames(fixtures: Fixture[]): Map<string, number> {
  const games = new Map<string, number>();
  for (const team of fixtures.flatMap(teamsOf)) games.set(team, (games.get(team) ?? 0) + 1);
  return games;
}

/** Quita del bloque los partidos que hacen jugar dos veces a un equipo. */
function removeRepeats(block: Fixture[]): { kept: Fixture[]; removed: Fixture[] } {
  let kept = [...block];
  const removed: Fixture[] = [];
  for (;;) {
    const games = countGames(kept);
    const center = median(kept.map(time));
    const repeats = (f: Fixture) => teamsOf(f).filter((team) => (games.get(team) ?? 0) > 1).length;
    const worst = kept
      .filter((f) => repeats(f) > 0)
      .sort((a, b) => repeats(b) - repeats(a) || Math.abs(time(b) - center) - Math.abs(time(a) - center))[0];
    if (!worst) return { kept, removed };
    kept = kept.filter((f) => f !== worst);
    removed.push(worst);
  }
}

/** Devuelve el número de jornada (desde 1) de cada partido de la fase regular. */
export function inferRounds(fixtures: Fixture[]): Map<string, number> {
  const sorted = [...fixtures].sort((a, b) => time(a) - time(b));
  const totalRounds = Math.max(0, ...countGames(sorted).values());

  const blocks: Fixture[][] = [];
  let previous: Fixture | undefined;
  for (const fixture of sorted) {
    const current = blocks.at(-1);
    if (current && previous && time(fixture) - time(previous) < NEW_BLOCK_GAP) current.push(fixture);
    else blocks.push([fixture]);
    previous = fixture;
  }

  const pending: Fixture[] = [];
  const cleaned = blocks.map((block) => {
    const { kept, removed } = removeRepeats(block);
    pending.push(...removed);
    return kept;
  });

  // Los bloques más completos son las jornadas; el resto son partidos sueltos.
  const largest = new Set([...cleaned].sort((a, b) => b.length - a.length).slice(0, totalRounds));
  const rounds = cleaned.filter((block) => largest.has(block));
  const centers = rounds.map((block) => median(block.map(time)));
  pending.push(...cleaned.filter((block) => !largest.has(block)).flat());

  while (pending.length > 0) {
    const options = pending
      .map((fixture) => {
        const free = rounds
          .map((_, index) => ({ index, distance: Math.abs((centers[index] ?? 0) - time(fixture)) }))
          .filter(({ index }) => {
            const busy = new Set(rounds[index]?.flatMap(teamsOf));
            return !teamsOf(fixture).some((team) => busy.has(team));
          })
          .sort((a, b) => a.distance - b.distance);
        return { fixture, free };
      })
      // Primero los que tienen menos opciones, para no quitarles su lugar.
      .sort((a, b) => a.free.length - b.free.length || (a.free[0]?.distance ?? 0) - (b.free[0]?.distance ?? 0));

    const next = options.find((option) => option.free.length > 0) ?? options[0];
    if (!next) break;
    const nearest = centers
      .map((center, index) => ({ index, distance: Math.abs(center - time(next.fixture)) }))
      .sort((a, b) => a.distance - b.distance)[0];
    const target = next.free[0] ?? nearest;
    if (target) rounds[target.index]?.push(next.fixture);
    pending.splice(pending.indexOf(next.fixture), 1);
  }

  return new Map(rounds.flatMap((block, index) => block.map((f) => [f.id, index + 1] as const)));
}
