import type { Figures } from './figures';
import type { Answer } from './figures.worker';

/** Downloads and summarises a map file off the main thread, so nothing freezes. */
export function loadFigures(url: string, signal?: AbortSignal): Promise<Figures> {
  const worker = new Worker(new URL('./figures.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Figures>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if ('figures' in data) resolve(data.figures);
      else reject(new Error(data.error));
    };
    worker.onerror = () => {
      reject(new Error('the figures worker failed'));
    };
    signal?.addEventListener('abort', () => {
      reject(new Error('cancelled'));
    });
    // A worker has no address of its own to resolve a relative one against.
    worker.postMessage(new URL(url, location.href).href);
  }).finally(() => {
    worker.terminate();
  });
}
