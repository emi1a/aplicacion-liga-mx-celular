import { Check } from 'lucide-react';
import type { Standings } from '../../../shared/types.ts';
import { useLiveData } from '../lib/api.ts';
import { Crest } from './Crest.tsx';
import { Dialog } from './Dialog.tsx';
import { LoadState } from './Freshness.tsx';
import { RowsSkeleton } from './Skeleton.tsx';

interface Props {
  favorite: string | null;
  onChoose: (teamId: string | null) => void;
  onClose: () => void;
}

export function FavoriteDialog({ favorite, onChoose, onClose }: Props) {
  const live = useLiveData<Standings>('/api/standings');
  const teams = live.data?.rows.map((row) => row.team).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const choose = (id: string | null) => {
    onChoose(id);
    onClose();
  };

  return (
    <Dialog title="Elige tu equipo" onClose={onClose}>
      <p className="mb-4">Sus partidos aparecerán primero y resaltados.</p>
      {!teams && <LoadState live={live} skeleton={<RowsSkeleton label="Cargando equipos…" count={8} />} />}
      <ul className="space-y-2">
        {teams?.map((team) => {
          const selected = team.id === favorite;
          return (
            <li key={team.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => choose(team.id)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-lg font-bold active:bg-soft ${
                  selected ? 'border-gold bg-warn' : 'border-line bg-card'
                }`}
              >
                <Crest team={team} size={36} />
                <span className="mr-auto">{team.name}</span>
                {selected && <Check aria-hidden size={26} className="text-star" />}
              </button>
            </li>
          );
        })}
      </ul>
      {favorite && (
        <button
          type="button"
          onClick={() => choose(null)}
          className="btn mt-4 min-h-14 w-full"
        >
          Quitar mi equipo
        </button>
      )}
    </Dialog>
  );
}
