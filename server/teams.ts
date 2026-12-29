import type { Team } from '../shared/types.ts';

/** Nombre con el que la gente conoce a cada equipo, y cómo lo llama cada API. */
export const KNOWN_TEAMS: ReadonlyArray<{ id: string; name: string; aliases: readonly string[] }> = [
  { id: 'america', name: 'América', aliases: ['club america'] },
  { id: 'atlante', name: 'Atlante', aliases: [] },
  { id: 'atlas', name: 'Atlas', aliases: [] },
  { id: 'san-luis', name: 'Atlético San Luis', aliases: ['atletico de san luis', 'atletico san luis', 'san luis'] },
  { id: 'chivas', name: 'Chivas', aliases: ['guadalajara', 'guadalajara chivas', 'cd guadalajara'] },
  { id: 'cruz-azul', name: 'Cruz Azul', aliases: [] },
  { id: 'juarez', name: 'Juárez', aliases: ['fc juarez'] },
  { id: 'leon', name: 'León', aliases: ['club leon'] },
  { id: 'mazatlan', name: 'Mazatlán', aliases: ['mazatlan fc'] },
  { id: 'monterrey', name: 'Monterrey', aliases: ['cf monterrey'] },
  { id: 'necaxa', name: 'Necaxa', aliases: ['club necaxa'] },
  { id: 'pachuca', name: 'Pachuca', aliases: [] },
  { id: 'puebla', name: 'Puebla', aliases: ['club puebla'] },
  { id: 'pumas', name: 'Pumas', aliases: ['pumas unam', 'unam', 'u n a m pumas'] },
  { id: 'queretaro', name: 'Querétaro', aliases: ['club queretaro', 'queretaro fc'] },
  { id: 'santos', name: 'Santos Laguna', aliases: ['santos'] },
  { id: 'tigres', name: 'Tigres', aliases: ['tigres uanl', 'uanl'] },
  { id: 'tijuana', name: 'Tijuana', aliases: ['club tijuana', 'xolos'] },
  { id: 'toluca', name: 'Toluca', aliases: ['deportivo toluca'] },
];

function simplify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const byAlias = new Map(
  KNOWN_TEAMS.flatMap((team) => [team.name, ...team.aliases].map((alias) => [simplify(alias), team] as const)),
);

/** Todo menos el nombre de pila: "K. Walker" → "Walker"; "Kenedy" se queda igual. */
export function shortName(name: string): string {
  return name.trim().replace(/^\S+\s+/, '');
}

export function toTeam(rawName: string | null | undefined, logo: string | null | undefined): Team {
  const name = rawName?.trim() || 'Por definir';
  const known = byAlias.get(simplify(name));
  return {
    id: known?.id ?? (simplify(name).replaceAll(' ', '-') || 'por-definir'),
    name: known?.name ?? name,
    logo: logo || null,
  };
}
