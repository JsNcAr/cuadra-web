/** Where the data lives. Read on open, so one build runs anywhere (NWR-11). */
export interface Settings {
  apiUrl: string;
  filesUrl: string;
  basemapUrl: string;
  /** Where removal requests go; a server without it names no address. */
  contact?: string;
}

const KEYS = ['apiUrl', 'filesUrl', 'basemapUrl'] as const;

export function parseSettings(value: unknown): Settings {
  const found = (value ?? {}) as Record<string, unknown>;
  for (const key of KEYS) {
    if (typeof found[key] !== 'string' || !found[key]) {
      throw new Error(`config.json: ${key} is missing`);
    }
  }
  return found as unknown as Settings;
}

export async function loadSettings(): Promise<Settings> {
  const response = await fetch('/config.json', { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`config.json: ${response.status}`);
  return parseSettings(await response.json());
}
