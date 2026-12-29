import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ApiResponse } from '../../../shared/types.ts';

/** Momento (ms) en que se encendió el Modo Demo, o null con datos reales. */
export const DemoContext = createContext<number | null>(null);

export interface LiveData<T> {
  data: T | null;
  /** Momento del dato según el reloj del teléfono, para calcular "hace X seg". */
  updatedAt: number | null;
  stale: boolean;
  failed: boolean;
  loading: boolean;
  refresh: () => void;
}

const LIVE_INTERVAL = 25_000;
/** En la demostración el partido avanza un minuto cada 4 segundos. */
const DEMO_INTERVAL = 4_000;

interface State<T> {
  url: string | null;
  data: T | null;
  updatedAt: number | null;
  stale: boolean;
  failed: boolean;
}

/** Carga un recurso y lo mantiene al día mientras la app está a la vista. */
export function useLiveData<T>(path: string | null): LiveData<T> {
  const demoStart = useContext(DemoContext);
  const url = path && `${path}|${demoStart ?? ''}`;
  const [state, setState] = useState<State<T>>({ url: null, data: null, updatedAt: null, stale: false, failed: false });
  const [loading, setLoading] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!path || inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setLoading(true);
    const timeout = setTimeout(() => controller.abort('timeout'), 20_000);
    try {
      const query = demoStart === null ? '' : `?demo=${Math.floor((Date.now() - demoStart) / 1000)}`;
      const response = await fetch(path + query, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as ApiResponse<T>;
      setState({
        url,
        data: body.data,
        updatedAt: Date.now() - Math.max(0, body.serverNow - body.updatedAt),
        stale: body.stale,
        failed: false,
      });
    } catch {
      // Si se canceló por cambiar de pantalla no es una falla.
      if (inFlight.current === controller) {
        setState((previous) =>
          previous.url === url
            ? { ...previous, failed: true }
            : { url, data: null, updatedAt: null, stale: false, failed: true },
        );
      }
    } finally {
      clearTimeout(timeout);
      if (inFlight.current === controller) {
        inFlight.current = null;
        setLoading(false);
      }
    }
  }, [path, url, demoStart]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, demoStart === null ? LIVE_INTERVAL : DEMO_INTERVAL);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
      const controller = inFlight.current;
      inFlight.current = null;
      controller?.abort();
    };
  }, [load, demoStart]);

  // Nunca se muestran los datos de otra pantalla mientras llegan los nuevos.
  const current = state.url === url;
  return {
    data: current ? state.data : null,
    updatedAt: current ? state.updatedAt : null,
    stale: current && state.stale,
    failed: current && state.failed,
    loading,
    refresh: () => void load(),
  };
}

export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
