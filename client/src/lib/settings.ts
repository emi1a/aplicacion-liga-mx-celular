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

/** Mismo color que la cabecera (--color-header) para que la barra del teléfono combine. */
const THEME_COLOR = { claro: '#0f172a', oscuro: '#020617' };

function applyTheme(dark: boolean): void {
  const theme = dark ? 'oscuro' : 'claro';
  document.documentElement.dataset['theme'] = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

function onSystemChange(notify: () => void): () => void {
  systemDark.addEventListener('change', notify);
  return () => systemDark.removeEventListener('change', notify);
}

/** Lo que la persona eligió o, si nunca tocó el botón, lo que diga su teléfono. */
export function useDarkMode(): [boolean, () => void] {
  const [stored, setStored] = useStored(KEYS.theme);
  const system = useSyncExternalStore(onSystemChange, () => systemDark.matches);
  const dark = isDark(stored, system);
  useLayoutEffect(() => applyTheme(dark), [dark]);
  return [dark, () => setStored(dark ? 'claro' : 'oscuro')];
}

// Se aplican antes de pintar para que la letra y los colores no "brinquen" al abrir la app.
applyBigText(read(KEYS.bigText) === '1');
applyTheme(isDark(read(KEYS.theme), systemDark.matches));
