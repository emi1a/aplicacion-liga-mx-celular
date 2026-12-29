import type { Side, TeamStatRow } from '../shared/types.ts';

export interface StatDefinition {
  id: string;
  label: string;
  espn: string;
  apiFootball: string;
  percent?: boolean;
  moreIsBetter?: boolean;
}

/** En el orden en que se muestran, con el nombre que les da cada API. */
const STATS: readonly StatDefinition[] = [
  { id: 'possession', label: 'Posesión', espn: 'possessionPct', apiFootball: 'Ball Possession', percent: true },
  { id: 'shots', label: 'Remates', espn: 'totalShots', apiFootball: 'Total Shots' },
  { id: 'shotsOnTarget', label: 'Remates al arco', espn: 'shotsOnTarget', apiFootball: 'Shots on Goal' },
  { id: 'corners', label: 'Tiros de esquina', espn: 'wonCorners', apiFootball: 'Corner Kicks' },
  { id: 'saves', label: 'Atajadas', espn: 'saves', apiFootball: 'Goalkeeper Saves' },
  { id: 'passes', label: 'Pases', espn: 'totalPasses', apiFootball: 'Total passes' },
  { id: 'accuratePasses', label: 'Pases buenos', espn: 'accuratePasses', apiFootball: 'Passes accurate' },
  { id: 'fouls', label: 'Faltas', espn: 'foulsCommitted', apiFootball: 'Fouls', moreIsBetter: false },
  { id: 'offsides', label: 'Posición adelantada', espn: 'offsides', apiFootball: 'Offsides', moreIsBetter: false },
  { id: 'yellowCards', label: 'Tarjetas amarillas', espn: 'yellowCards', apiFootball: 'Yellow Cards', moreIsBetter: false },
  { id: 'redCards', label: 'Tarjetas rojas', espn: 'redCards', apiFootball: 'Red Cards', moreIsBetter: false },
];

/** Arma las filas con lo que la fuente publique; omite el dato que falte en cualquiera de los equipos. */
export function toStatRows(read: (side: Side, stat: StatDefinition) => number | null): TeamStatRow[] {
  const rows = STATS.flatMap((stat): TeamStatRow[] => {
    const home = read('home', stat);
    const away = read('away', stat);
    if (home === null || away === null || !Number.isFinite(home + away)) return [];
    const row = { id: stat.id, label: stat.label, percent: stat.percent ?? false, moreIsBetter: stat.moreIsBetter ?? true };
    // La posesión siempre debe sumar 100 después de redondear.
    if (stat.id === 'possession') {
      return home + away > 0 ? [{ ...row, home: Math.round(home), away: 100 - Math.round(home) }] : [];
    }
    return [{ ...row, home, away }];
  });

  // Las APIs dan la precisión muy redondeada (0.8); se calcula con los pases.
  const passes = rows.find((row) => row.id === 'passes');
  const index = rows.findIndex((row) => row.id === 'accuratePasses');
  const accurate = rows[index];
  if (accurate) {
    if (passes && passes.home > 0 && passes.away > 0) {
      rows[index] = {
        ...accurate,
        id: 'passAccuracy',
        label: 'Precisión de pases',
        home: Math.round((accurate.home / passes.home) * 100),
        away: Math.round((accurate.away / passes.away) * 100),
        percent: true,
      };
    } else rows.splice(index, 1);
  }
  return rows;
}
