import { useCallback, useState } from 'react';

/** El almacenamiento puede estar bloqueado (modo privado); la app debe seguir funcionando. */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento la preferencia dura solo esta visita.
  }
}

export function useStored(key: string): [string | null, (value: string | null) => void] {
  const [value, setValue] = useState(() => read(key));
  const update = useCallback(
    (next: string | null) => {
      write(key, next);
      setValue(next);
    },
    [key],
  );
  return [value, update];
}

export const KEYS = {
  favorite: 'ligamx.equipo',
  bigText: 'ligamx.letra-grande',
  demoStart: 'ligamx.demo-inicio',
} as const;

export function applyBigText(enabled: boolean): void {
  document.documentElement.toggleAttribute('data-big-text', enabled);
}

// Se aplica antes de pintar para que la letra no "brinque" al abrir la app.
applyBigText(read(KEYS.bigText) === '1');
