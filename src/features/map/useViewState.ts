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
  const put = (next: URLSearchParams) => {
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  };
  const read = <K extends keyof Choices>(key: K): Choices[K] => {
    const { name, values } = CHOICES[key];
    const found = Object.entries(values).find(([, written]) => written === params.get(name));
    return (found?.[0] ?? Object.keys(values)[0]) as Choices[K];
  };
  const withName = (name: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  };

  const filters = readFilters(params);
  const order: Order = ORDERS.find((o) => o === params.get('orden')) ?? 'price';

  return {
    operation: read('operation'),
    metric: read('metric'),
    scale: read('scale'),
    set: <K extends keyof Choices>(key: K, value: Choices[K]) => {
      const { name, values } = CHOICES[key];
      const next = withName(name, (values as Record<string, string | null>)[value] ?? null);
      // A monthly rent budget means nothing for a sale price.
      put(key === 'operation' ? writeFilters(next, { ...filters, min: null, max: null }) : next);
    },
    filters,
    filter: (changes: Partial<Filters>) => {
      put(writeFilters(params, { ...filters, ...changes }));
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
