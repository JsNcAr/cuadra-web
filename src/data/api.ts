/**
 * The calls to cuadra-api that the site makes. The types are the parts of
 * its openapi.json that the site reads.
 */
import type { Operation } from './figures';

export interface Listing {
  listing_id: string;
  url: string | null;
  sale_price_cop: number | null;
  /** Monthly, without the admin fee. */
  rent_price_cop: number | null;
  admin_fee_cop: number | null;
  area_m2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking_spaces: number | null;
  stratum: number | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geo_precision: string;
  barrio_code: string | null;
  barrio: string | null;
  localidad: string | null;
  amenities: string[];
  nearby: Record<string, { name: string | null; distance_m: number }>;
  is_active: boolean;
  quality_flags: string[];
  data_conflicts: string[];
}

export interface ListingDetail extends Listing {
  price_history: { operation: Operation; observed_at: string; price_cop: number | null }[];
}

export interface Figures {
  stratum: number;
  p25_price_m2_cop: number | null;
  median_price_m2_cop: number | null;
  p75_price_m2_cop: number | null;
  status: 'ok' | 'small_sample';
}

export interface ReleaseFile {
  name: string;
  size: number;
  sha256: string;
  url: string;
}

export interface ApiRelease {
  name: string;
  built_at: string;
  is_current: boolean;
  files: ReleaseFile[];
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`the API answered ${status}`);
    this.status = status;
  }
}

async function get<T>(api: string, path: string, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(10_000);
  const response = await fetch(`${api}${path}`, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new ApiError(response.status);
  return ((await response.json()) as { data: T }).data;
}

export const getListing = (api: string, id: string, signal?: AbortSignal) =>
  get<ListingDetail>(api, `/listings/${encodeURIComponent(id)}`, signal);

/** The advert a portal's link or code names, if the release has it. */
export const findByLink = async (api: string, link: string) =>
  (await get<Listing[]>(api, `/listings?link=${encodeURIComponent(link)}`))[0] ?? null;

export const getMarket = (
  api: string,
  barrio: string,
  operation: Operation,
  signal?: AbortSignal,
) =>
  get<Figures[]>(
    api,
    `/market?level=barrio&code=${encodeURIComponent(barrio)}&operation=${operation}`,
    signal,
  );

export const getReleases = (api: string, signal?: AbortSignal) =>
  get<ApiRelease[]>(api, '/releases', signal);

/** A pasted text that is a link to a portal, not the name of a place. */
export const isPortalLink = (text: string) =>
  /(fincaraiz\.com\.co|metrocuadrado\.com)\//i.test(text);
