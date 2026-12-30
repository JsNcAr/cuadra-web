/** Asks the worker of a map file. One worker per file, kept while the page is open. */
import type { Filters } from './filters';
import type { Bounds, Facts, HomePoint, HomeRow, Order, Place, Summary, Wanted } from './query';

export type Request = { url: string } & (
  | { kind: 'summary'; filters: Filters }
  | { kind: 'list'; filters: Filters; bounds: Bounds; order: Order; limit: number }
  | { kind: 'points'; filters: Filters }
  | { kind: 'home'; row: number }
  | { kind: 'locate'; wanted: Wanted }
  | { kind: 'places' }
);
export type Response = { id: number } & ({ result: unknown } | { error: string });

interface Waiting {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

const workers = new Map<string, (request: Request) => Promise<unknown>>();

function start(): (request: Request) => Promise<unknown> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const waiting = new Map<number, Waiting>();
  let next = 0;
  worker.onmessage = ({ data }: MessageEvent<Response>) => {
    const found = waiting.get(data.id);
    waiting.delete(data.id);
    if ('result' in data) found?.resolve(data.result);
    else found?.reject(new Error(data.error));
  };
  worker.onerror = () => {
    for (const { reject } of waiting.values()) reject(new Error('the data worker failed'));
    waiting.clear();
  };
  return (request) =>
    new Promise((resolve, reject) => {
      const id = next++;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, request });
    });
}

function ask(request: Request): Promise<unknown> {
  // A worker has no address of its own to resolve a relative one against.
  const url = new URL(request.url, location.href).href;
  let send = workers.get(url);
  if (!send) workers.set(url, (send = start()));
  return send({ ...request, url });
}

export const askSummary = (url: string, filters: Filters) =>
  ask({ url, kind: 'summary', filters }) as Promise<Summary>;

export const askList = (
  url: string,
  filters: Filters,
  bounds: Bounds,
  order: Order,
  limit: number,
) =>
  ask({ url, kind: 'list', filters, bounds, order, limit }) as Promise<{
    rows: HomeRow[];
    total: number;
  }>;

export const askPoints = (url: string, filters: Filters) =>
  ask({ url, kind: 'points', filters }) as Promise<HomePoint[]>;

export const askHome = (url: string, row: number) =>
  ask({ url, kind: 'home', row }) as Promise<{ rows: number[]; facts: Facts | null }>;

export const askLocate = (url: string, wanted: Wanted) =>
  ask({ url, kind: 'locate', wanted }) as Promise<number[]>;

export const askPlaces = (url: string) =>
  ask({ url, kind: 'places' }) as Promise<{ places: Place[]; amenities: string[] }>;
