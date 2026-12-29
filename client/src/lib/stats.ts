import type { TeamStatRow } from '../../../shared/types.ts';

/**
 * Parte del total que le toca al local, de 0 a 100, para dibujar la barra.
 * null si no hay nada que repartir: los dos en cero, o porcentajes que no son
 * partes del mismo total (la precisión de pases de cada equipo es independiente).
 */
export function homeShare({ home, away, percent }: TeamStatRow): number | null {
  const total = home + away;
  if (total <= 0 || (percent && total !== 100)) return null;
  return (home * 100) / total;
}
