import { useCallback, useLayoutEffect, useState, useSyncExternalStore } from 'react';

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
  /** "claro" u "oscuro"; también la lee index.html. Sin valor se sigue la preferencia del teléfono. */
  theme: 'ligamx.tema',
  /** "0" apaga la vibración al caer un gol. */
  vibrate: 'ligamx.vibrar',
  demoStart: 'ligamx.demo-inicio',
} as const;

export function applyBigText(enabled: boolean): void {
  document.documentElement.toggleAttribute('data-big-text', enabled);
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

const isDark = (stored: string | null, system: boolean) => (stored === null ? system : stored === 'oscuro');

/** Mismo color que la cabecera (--color-shell) para que la barra del teléfono combine. */
const THEME_COLOR = { claro: '#123d29', oscuro: '#14301f' };

function applyTheme(dark: boolean): void {
  const theme = dark ? 'oscuro' : 'claro';
  document.documentElement.dataset['theme'] = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

function onSystemChange(notify: () => void): () => void {
  systemDark.addEventListener('change', notify);
  return () => systemDark.removeEventListener('change', notify);
}

export type ThemeChoice = 'claro' | 'oscuro' | 'automatico';

/** Lo que la persona eligió; en automático (o si nunca eligió) manda la preferencia del teléfono. */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const [stored, setStored] = useStored(KEYS.theme);
  const system = useSyncExternalStore(onSystemChange, () => systemDark.matches);
  const dark = isDark(stored, system);
  useLayoutEffect(() => applyTheme(dark), [dark]);
  const choice = stored === 'claro' || stored === 'oscuro' ? stored : 'automatico';
  return [choice, (next) => setStored(next === 'automatico' ? null : next)];
}

// Se aplican antes de pintar para que la letra y los colores no "brinquen" al abrir la app.
applyBigText(read(KEYS.bigText) === '1');
applyTheme(isDark(read(KEYS.theme), systemDark.matches));
