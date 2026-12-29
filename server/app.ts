import express, { type NextFunction, type Request, type Response } from 'express';
import type { ApiResponse } from '../shared/types.ts';
import { NotFoundError } from './http.ts';
import { DemoProvider } from './providers/demo.ts';
import type { MatchProvider, Sourced } from './providers/provider.ts';

const MATCH_ID = /^(af-)?\d{1,12}$/;

export function createApp(provider: MatchProvider) {
  const app = express();
  app.disable('x-powered-by');

  /** `?demo=<segundos>` responde con la simulación en lugar de los datos reales. */
  const pick = (request: Request): MatchProvider => {
    const seconds = Number(request.query['demo'] ?? Number.NaN);
    return Number.isFinite(seconds) ? new DemoProvider(seconds) : provider;
  };

  const route = <T>(path: string, load: (provider: MatchProvider, id: string) => Promise<Sourced<T>>) => {
    app.get(path, async (request, response) => {
      const result = await load(pick(request), String(request.params['id'] ?? ''));
      const body: ApiResponse<T> = { ...result, serverNow: Date.now() };
      response.set('Cache-Control', 'no-store').json(body);
    });
  };

  route('/api/today', (source) => source.getToday());
  route('/api/rounds', (source) => source.getRounds());
  route('/api/rounds/:id', (source, id) => source.getRound(id));
  route('/api/standings', (source) => source.getStandings());
  route('/api/matches/:id', async (source, id) => {
    if (!(source instanceof DemoProvider) && !MATCH_ID.test(id)) throw new NotFoundError('Id de partido no válido');
    return source.getMatch(id);
  });

  app.use('/api', (_request, _response) => {
    throw new NotFoundError('Ruta desconocida');
  });

  app.use('/api', (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    const missing = error instanceof NotFoundError;
    if (!missing) console.error('[api]', error);
    response
      .status(missing ? 404 : 502)
      .set('Cache-Control', 'no-store')
      .json({ error: missing ? 'No encontramos esa información.' : 'No pudimos obtener los datos en este momento.' });
  });

  return app;
}
