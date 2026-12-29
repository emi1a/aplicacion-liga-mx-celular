import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { TeamStatRow } from '../shared/types.ts';
import { Header } from '../client/src/components/Header.tsx';
import { MatchCard } from '../client/src/components/MatchCard.tsx';
import { MatchCardsSkeleton } from '../client/src/components/Skeleton.tsx';
import { StatsList } from '../client/src/components/StatsList.tsx';
import { homeShare } from '../client/src/lib/stats.ts';
import { shortTeamName } from '../client/src/lib/teams.ts';
import { DemoProvider } from '../server/providers/demo.ts';
import { KNOWN_TEAMS } from '../server/teams.ts';

const { data: detail } = await new DemoProvider(200).getMatch('demo-vivo');
const { match } = detail;

describe('tarjeta de partido', () => {
  const card = (favorite: string | null) =>
    renderToStaticMarkup(createElement(MatchCard, { match, favorite, now: Date.parse(match.kickoff) }))
      // React antepone la precarga de los escudos.
      .replace(/<link [^>]*>/g, '');

  it('toda la tarjeta es un solo enlace al partido', () => {
    const html = card(null);
    expect(html).toMatch(/^<a href="#\/partido\/demo-vivo"/);
    expect(html).toMatch(/<\/a>$/);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain('<button');
    expect(html).toContain('Ver partido');
  });

  it('solo lleva borde dorado si juega el equipo favorito', () => {
    expect(card(match.home.team.id)).toContain('border-gold');
    expect(card(match.home.team.id)).toContain('Tu equipo');
    expect(card('toluca')).not.toContain('border-gold');
  });
});

describe('cabecera', () => {
  const header = (favorite: string | null, hasLive = false) => {
    const nothing = () => {};
    return renderToStaticMarkup(
      createElement(Header, { favorite, hasLive, onFavorite: nothing, onOptions: nothing }),
    );
  };

  it('muestra el nombre corto del favorito, o "Mi equipo" si no hay o no se conoce', () => {
    expect(header('san-luis')).toContain('San Luis');
    expect(header(null)).toContain('Mi equipo');
    expect(header('recien-ascendido')).toContain('Mi equipo');
  });

  it('avisa si hay partidos en vivo', () => {
    expect(header(null, true)).toContain('Hay partidos en vivo');
    expect(header(null)).not.toContain('Hay partidos en vivo');
  });

  it('todos los equipos conocidos tienen un nombre corto que cabe', () => {
    for (const { id } of KNOWN_TEAMS) {
      expect(shortTeamName(id), id).not.toBeNull();
      expect(shortTeamName(id)!.length, id).toBeLessThanOrEqual(9);
    }
  });
});

describe('barras de estadísticas', () => {
  const row = (home: number, away: number, percent = false): TeamStatRow => ({
    id: 'x', label: 'X', home, away, percent, moreIsBetter: true,
  });

  it('reparte el total entre los dos equipos', () => {
    expect(homeShare(row(9, 3))).toBe(75);
    expect(homeShare(row(0, 4))).toBe(0);
    expect(homeShare(row(58, 42, true))).toBe(58);
  });

  it('no dibuja nada si no hay qué repartir', () => {
    expect(homeShare(row(0, 0))).toBeNull();
    expect(homeShare(row(86, 79, true))).toBeNull();
  });

  it('pinta una barra por cada fila que se puede repartir', () => {
    const html = renderToStaticMarkup(createElement(StatsList, { detail }));
    const expected = detail.stats.filter((item) => homeShare(item) !== null).length;
    expect(expected).toBeGreaterThan(3);
    expect(html.match(/<tr aria-hidden/g)).toHaveLength(expected);
  });
});

it('el esqueleto avisa que está cargando', () => {
  const html = renderToStaticMarkup(createElement(MatchCardsSkeleton, { count: 2 }));
  expect(html).toContain('role="status"');
  expect(html).toContain('Cargando partidos…');
});
