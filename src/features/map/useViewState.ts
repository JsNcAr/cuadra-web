import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { readFilters, writeFilters, type Filters } from '../../data/filters';
import type { Operation } from '../../data/figures';
import { ORDERS, type Order } from '../../data/query';
import type { Scale } from '../../map/colors';
import type { Position } from '../../map/PriceMap';

/** What is shown lives in the address, so a copied link shows the same (WR-12). */
const CHOICES = {
  operation: { name: 'op', values: { rent: null, sale: 'venta' } },
  metric: { name: 'precio', values: { total: null, perM2: 'm2' } },
  scale: { name: 'colores', values: { default: null, blueRed: 'azul-rojo' } },
} as const;

interface Choices {
  operation: Operation;
  metric: 'total' | 'perM2';
  scale: Scale;
}

function readPosition(value: string | null): Position | null {
  const [zoom, latitude, longitude] = (value ?? '').split(',').map(Number);
  return zoom && latitude && longitude ? { zoom, latitude, longitude } : null;
}

export function useViewState() {
  const [params, setParams] = useSearchParams();
  // Writes build on the last one, not on the last render: the map may report a
  // move between a write and the render that follows it.
  const written = useRef(params);
  useEffect(() => {
    written.current = params;
  }, [params]);
  const put = (next: URLSearchParams) => {
    if (next.toString() === written.current.toString()) return;
    written.current = next;
    setParams(next, { replace: true });
  };
  const read = <K extends keyof Choices>(key: K): Choices[K] => {
    const { name, values } = CHOICES[key];
    const found = Object.entries(values).find(([, written]) => written === params.get(name));
    return (found?.[0] ?? Object.keys(values)[0]) as Choices[K];
  };
  const withName = (name: string, value: string | null) => {
    const next = new URLSearchParams(written.current);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  };

  const filters = readFilters(params);
  const order: Order = ORDERS.find((o) => o === params.get('orden')) ?? 'price';

  const row = params.get('fila');
  const selected = {
    id: params.get('casa'),
    row: row !== null && /^\d+$/.test(row) ? Number(row) : null,
  };

  return {
    operation: read('operation'),
    metric: read('metric'),
    scale: read('scale'),
    set: <K extends keyof Choices>(key: K, value: Choices[K]) => {
      const { name, values } = CHOICES[key];
      const next = withName(name, (values as Record<string, string | null>)[value] ?? null);
      // A monthly rent budget means nothing for a sale price, nor the open home.
      if (key === 'operation') for (const name of ['casa', 'fila']) next.delete(name);
      put(key === 'operation' ? writeFilters(next, { ...filters, min: null, max: null }) : next);
    },
    filters,
    filter: (changes: Partial<Filters>) => {
      put(writeFilters(written.current, { ...readFilters(written.current), ...changes }));
    },
    /** The home open in the panel. */
    selected: selected.id === null && selected.row === null ? null : selected,
    /** Null closes the panel. An advert found by a pasted link may change the operation. */
    select: (home: { id?: string | null; row?: number | null } | null, operation?: Operation) => {
      const next = withName('casa', home?.id ?? null);
      if (home?.row === null || home?.row === undefined) next.delete('fila');
      else next.set('fila', String(home.row));
      if (operation === 'sale') next.set('op', 'venta');
      if (operation === 'rent') next.delete('op');
      put(next);
    },
    /**
     * Adds the identifier of the home opened by its row, unless it was closed or
     * another opened while the identifier was loading.
     */
    resolve: (id: string, row: number | null) => {
      const now = written.current;
      if (now.get('fila') === String(row) && !now.has('casa')) put(withName('casa', id));
    },
    order,
    setOrder: (value: Order) => {
      put(withName('orden', value === 'price' ? null : value));
    },
    position: readPosition(params.get('pos')),
    /** Null for the whole city, which needs no address. */
    setPosition: (at: Position | null) => {
      const written =
        at && `${at.zoom.toFixed(2)},${at.latitude.toFixed(4)},${at.longitude.toFixed(4)}`;
      put(withName('pos', written));
    },
  };
}
