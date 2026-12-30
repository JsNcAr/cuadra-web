/**
 * One home: its adverts from the release, which work with the API stopped, and
 * its details and the barrio's figures from the API.
 */
import { useQuery } from '@tanstack/react-query';
import { useSettings } from '../../app/settingsContext';
import { ApiError, getListing, getMarket, type ListingDetail } from '../../data/api';
import { askHome, askLocate } from '../../data/client';
import type { Operation } from '../../data/figures';
import { loadCurrent, loadLinks } from '../../data/release';

export interface Selection {
  id: string | null;
  /** Its row in the map file, a hint that a new release may make stale. */
  row: number | null;
}

const price = (listing: ListingDetail, operation: Operation) =>
  operation === 'rent' ? listing.rent_price_cop : listing.sale_price_cop;

/** Once more, unless the API gave a clear answer such as "gone" or "too many". */
const retry = (failures: number, error: Error) =>
  failures < 1 && !(error instanceof ApiError && error.status < 500);

export function useHome(selection: Selection, operation: Operation) {
  const { apiUrl, filesUrl } = useSettings();
  const current = useQuery({
    queryKey: ['current', filesUrl],
    queryFn: ({ signal }) => loadCurrent(filesUrl, signal),
  });
  const name = current.data;
  const file = name ? `${filesUrl}/${name}/map_${operation}.json` : null;

  const fromRows = async (rows: number[], signal: AbortSignal) =>
    loadLinks(filesUrl, name ?? '', operation, rows, signal);

  // Opened from the map or the list: the row is known.
  const local = useQuery({
    queryKey: ['home', file, selection.row],
    queryFn: async ({ signal }) => {
      const found = await askHome(file ?? '', selection.row ?? 0);
      return { adverts: await fromRows(found.rows, signal), facts: found.facts };
    },
    enabled: !!file && selection.row !== null,
    staleTime: Infinity,
  });
  const first = local.data?.adverts[0];
  // A row that now holds another advert says nothing about this one.
  const stale = !!selection.id && !!first && first.id !== selection.id;
  const known = stale ? undefined : local.data;
  const id = selection.id ?? first?.id ?? null;

  const listing = useQuery({
    queryKey: ['listing', apiUrl, id],
    queryFn: ({ signal }) => getListing(apiUrl, id ?? '', signal),
    enabled: !!id,
    retry,
  });

  // Opened by its identifier alone: find its rows, for the home's other adverts.
  const data = listing.data;
  const search = !!file && !!data && (selection.row === null || stale);
  const located = useQuery({
    queryKey: ['located', file, id],
    queryFn: async ({ signal }) => {
      if (!data) return null;
      const amount = price(data, operation);
      if (amount === null || data.area_m2 === null) return null;
      const rows = await askLocate(file ?? '', {
        price: amount,
        area: data.area_m2,
        latitude: data.latitude,
        longitude: data.longitude,
      });
      const own = (await fromRows(rows, signal)).find((a) => a.id === id);
      if (!own) return null;
      const found = await askHome(file ?? '', own.row);
      return { adverts: await fromRows(found.rows, signal), facts: found.facts };
    },
    enabled: search,
    staleTime: Infinity,
  });

  const release = known ?? located.data ?? null;
  const market = useQuery({
    queryKey: ['market', apiUrl, data?.barrio_code, operation],
    queryFn: ({ signal }) => getMarket(apiUrl, data?.barrio_code ?? '', operation, signal),
    enabled: !!data?.barrio_code,
    retry,
  });

  return {
    id,
    listing: data ?? null,
    facts: release?.facts ?? null,
    /** One per portal advert; only the listing's own when its rows are not found. */
    adverts: release?.adverts.length
      ? release.adverts
      : data && id
        ? [{ row: -1, id, url: data.url }]
        : [],
    /** The figures to compare with: of its stratum, or of all when it states none. */
    usual: market.data?.find((f) => f.stratum === (data?.stratum ?? 0)) ?? null,
    error: listing.error ?? (local.isError && !id ? local.error : null),
    retry: () => {
      if (local.isError) void local.refetch();
      void listing.refetch();
    },
    loading: listing.isFetching || (!!id && !data && !listing.isError),
  };
}

export type Home = ReturnType<typeof useHome>;
