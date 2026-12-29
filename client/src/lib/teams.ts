/** Nombres que caben en el botón de la cabecera, por la clave estable de cada equipo (`Team.id`). */
const SHORT_NAMES: Record<string, string> = {
  america: 'América',
  atlante: 'Atlante',
  atlas: 'Atlas',
  'san-luis': 'San Luis',
  chivas: 'Chivas',
  'cruz-azul': 'Cruz Azul',
  juarez: 'Juárez',
  leon: 'León',
  mazatlan: 'Mazatlán',
  monterrey: 'Monterrey',
  necaxa: 'Necaxa',
  pachuca: 'Pachuca',
  puebla: 'Puebla',
  pumas: 'Pumas',
  queretaro: 'Querétaro',
  santos: 'Santos',
  tigres: 'Tigres',
  tijuana: 'Tijuana',
  toluca: 'Toluca',
};

/** null si es un equipo recién ascendido que todavía no está en la lista. */
export const shortTeamName = (id: string): string | null => SHORT_NAMES[id] ?? null;
