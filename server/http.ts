export class NotFoundError extends Error {}

export async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) throw new NotFoundError(`No encontrado: ${url}`);
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  return response.json();
}
