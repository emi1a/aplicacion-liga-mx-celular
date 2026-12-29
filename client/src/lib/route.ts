import { useEffect, useState } from 'react';

export type Tab = 'hoy' | 'jornadas' | 'tabla';
export type Route = { tab: Tab; matchId?: undefined } | { tab?: undefined; matchId: string };

export function parseRoute(hash: string): Route {
  const [page, id] = hash.replace(/^#\/?/, '').split('/');
  if (page === 'partido' && id) return { matchId: decodeURIComponent(id) };
  return { tab: page === 'jornadas' || page === 'tabla' ? page : 'hoy' };
}

export const matchHref = (id: string) => `#/partido/${encodeURIComponent(id)}`;

/** Rutas con # para que el botón "Atrás" del teléfono funcione como se espera. */
export function useRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parseRoute(hash);
}
