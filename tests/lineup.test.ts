import { describe, expect, it } from 'vitest';
import { playerFacts } from '../client/src/lib/lineup.ts';
import { demoClock, DEMO_LOOP_SECONDS, demoEvents, DemoProvider } from '../server/providers/demo.ts';
import type { Side } from '../shared/types.ts';

describe('resumen de cada jugador', async () => {
  const last = DEMO_LOOP_SECONDS - 1;
  const events = demoEvents(demoClock(last));
  const { lineups } = (await new DemoProvider(last).getMatch('demo-vivo')).data;
  const facts = (side: Side, name: string) =>
    playerFacts(lineups[side]!.starters.find((player) => player.name === name)!, side, events);

  it('junta goles, tarjetas y cambios en orden', () => {
    expect(facts('home', 'Daniel Robles')).toEqual({ goals: 1, yellow: false, red: false, summary: ["Gol al 7'", "Salió al 81'"] });
    expect(facts('home', 'Iván Cortés').summary).toEqual(["Pase de gol al 7'", "Gol de penal al 42'", "Falló un penal al 76'"]);
    expect(facts('away', 'Marco Salgado')).toMatchObject({ yellow: true, red: true, summary: ["Tarjeta amarilla al 11'", "Tarjeta roja al 64'"] });
    expect(facts('home', 'Bruno Cervantes').summary).toEqual([]);
  });

  it('el autogol no cuenta como gol suyo', () => {
    expect(facts('home', 'Luis Montoya')).toMatchObject({ goals: 0, summary: ["Autogol al 58'"] });
  });

  it('avisa que salió aunque la fuente no publique el cambio', () => {
    const player = { ...lineups.home!.starters[1]!, wentOff: true };
    expect(playerFacts(player, 'home', []).summary).toEqual(['Salió de cambio']);
  });
});
