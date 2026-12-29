import { useSearchParams } from 'react-router';
import type { Operation } from '../../data/figures';
import type { Scale } from '../../map/colors';

/** What is shown lives in the address, so a copied link shows the same (WR-12). */
const CHOICES = {
  operation: { name: 'op', values: { rent: null, sale: 'venta' } },
  metric: { name: 'precio', values: { total: null, perM2: 'm2' } },
  scale: { name: 'colores', values: { default: null, blueRed: 'azul-rojo' } },
} as const;

export interface ViewState {
  operation: Operation;
  metric: 'total' | 'perM2';
  scale: Scale;
}

export function useViewState() {
  const [params, setParams] = useSearchParams();
  const read = <K extends keyof ViewState>(key: K): ViewState[K] => {
    const { name, values } = CHOICES[key];
    const found = Object.entries(values).find(([, written]) => written === params.get(name));
    return (found?.[0] ?? Object.keys(values)[0]) as ViewState[K];
  };
  const set = <K extends keyof ViewState>(key: K, value: ViewState[K]) => {
    const { name, values } = CHOICES[key];
    const written = (values as Record<string, string | null>)[value];
    const next = new URLSearchParams(params);
    if (written) next.set(name, written);
    else next.delete(name);
    setParams(next, { replace: true });
  };
  return {
    operation: read('operation'),
    metric: read('metric'),
    scale: read('scale'),
    set,
  };
}
