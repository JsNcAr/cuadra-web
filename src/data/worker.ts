/** Holds one map file and answers questions about it, off the main thread. */
import { prepare, summarise, listHomes, homePoints, homeAt, locate, type Dataset } from './query';
import type { MapFile } from './figures';
import type { Request, Response as Reply } from './client';

let data: Promise<Dataset> | null = null;

async function load(url: string): Promise<Dataset> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return prepare((await response.json()) as MapFile);
}

async function answer(request: Request): Promise<unknown> {
  data ??= load(request.url);
  const found = await data;
  switch (request.kind) {
    case 'summary':
      return summarise(found, request.filters);
    case 'list':
      return listHomes(found, request.filters, request.bounds, request.order, request.limit);
    case 'points':
      return homePoints(found, request.filters);
    case 'home':
      return homeAt(found, request.row);
    case 'locate':
      return locate(found, request.wanted);
    case 'places':
      return { places: found.places, amenities: found.amenities };
  }
}

self.onmessage = async ({
  data: { id, request },
}: MessageEvent<{ id: number; request: Request }>) => {
  let reply: Reply;
  try {
    reply = { id, result: await answer(request) };
  } catch (error) {
    data = null; // so that trying again downloads again
    reply = { id, error: String(error) };
  }
  self.postMessage(reply);
};
