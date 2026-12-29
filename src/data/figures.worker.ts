import { zoneFigures, type Figures, type MapFile } from './figures';

export type Answer = { figures: Figures } | { error: string };

self.onmessage = async ({ data: url }: MessageEvent<string>) => {
  let answer: Answer;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    answer = { figures: zoneFigures((await response.json()) as MapFile) };
  } catch (error) {
    answer = { error: String(error) };
  }
  self.postMessage(answer);
};
