import { useState } from 'react';
import type { Team } from '../../../shared/types.ts';

/** Escudo decorativo (el nombre siempre va al lado); si no carga, muestra la inicial. */
export function Crest({ team, size }: { team: Team; size: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!team.logo || broken === team.logo) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size, fontSize: size / 2 }}
        className="flex shrink-0 items-center justify-center rounded-full bg-slate-700 font-extrabold text-white"
      >
        {team.name.charAt(0)}
      </span>
    );
  }
  return (
    <img
      src={team.logo}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
      onError={() => setBroken(team.logo)}
    />
  );
}
