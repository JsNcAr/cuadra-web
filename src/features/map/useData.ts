/** The release files and what the worker makes of them. */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSettings } from '../../app/settingsContext';
import { askList, askPlaces, askPoints, askSummary } from '../../data/client';
import type { Operation } from '../../data/figures';
import { NO_FILTERS, type Filters } from '../../data/filters';
import type { Bounds, Order } from '../../data/query';
import { loadCurrent, loadRelease, loadZone } from '../../data/release';

export function useData(
  operation: Operation,
  filters: Filters,
  options: { zones?: boolean; barrios?: boolean } = {},
) {
  const { zones: wantZones = true, barrios: wantBarrios = false } = options;
  const { filesUrl } = useSettings();
  // Release files never change under their name; only which one is current does.
  const current = useQuery({
    queryKey: ['current', filesUrl],
    queryFn: ({ signal }) => loadCurrent(filesUrl, signal),
  });
  const name = current.data;
  const file = name ? `${filesUrl}/${name}/map_${operation}.json` : null;
  const release = useQuery({
    queryKey: ['release', name],
    queryFn: ({ signal }) => loadRelease(filesUrl, name ?? '', signal),
    enabled: !!name,
    staleTime: Infinity,
  });
  const localidades = useQuery({
    queryKey: ['zones', name, 'localidad'],
    queryFn: ({ signal }) => loadZone(filesUrl, name ?? '', 'localidad', signal),
    enabled: !!name && wantZones,
    staleTime: Infinity,
  });
  const barrios = useQuery({
    queryKey: ['zones', name, 'barrio'],
    queryFn: ({ signal }) => loadZone(filesUrl, name ?? '', 'barrio', signal),
    enabled: !!name && wantZones && wantBarrios,
    staleTime: Infinity,
  });
  // Unfiltered: the colour ranges come from here and stay under any filter.
  const base = useQuery({
    queryKey: ['summary', file, NO_FILTERS],
    queryFn: () => askSummary(file ?? '', NO_FILTERS),
    enabled: !!file,
    staleTime: Infinity,
  });
  const found = useQuery({
    queryKey: ['summary', file, filters],
    queryFn: () => askSummary(file ?? '', filters),
    enabled: !!file,
    staleTime: Infinity,
    // The last answer stays on screen while the next is worked out.
    placeholderData: keepPreviousData,
  });
  const places = useQuery({
    queryKey: ['places', file],
    queryFn: () => askPlaces(file ?? ''),
    enabled: !!file,
    staleTime: Infinity,
  });

  // Barrio outlines fail separately so the city map keeps working.
  const queries = [current, release, ...(wantZones ? [localidades] : []), base, found, places];
  return {
    file,
    release: release.data,
    zones: localidades.data
      ? { localidad: localidades.data, barrio: barrios.data ?? null }
      : undefined,
    base: base.data,
    summary: found.data,
    places: places.data,
    failed: queries.some((q) => q.isError),
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
    },
    barriosFailed: barrios.isError,
    retryBarrios: () => {
      void barrios.refetch();
    },
  };
}

/** The homes for the map, asked for only when it is close enough to show them. */
export function usePoints(file: string | null, filters: Filters, wanted: boolean) {
  return useQuery({
    queryKey: ['points', file, filters],
    queryFn: () => askPoints(file ?? '', filters),
    enabled: !!file && wanted,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
}

export function useHomes(
  file: string | null,
  filters: Filters,
  bounds: Bounds | null,
  order: Order,
  limit: number,
) {
  return useQuery({
    queryKey: ['list', file, filters, bounds, order, limit],
    queryFn: () => askList(file ?? '', filters, bounds ?? [0, 0, 0, 0], order, limit),
    enabled: !!file && !!bounds,
    // Every pan is a new view; there is nothing to keep.
    gcTime: 10_000,
    placeholderData: keepPreviousData,
  });
}
