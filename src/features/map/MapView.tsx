import { useEffect, useRef, useState } from 'react';
import type { Zones } from '../../data/release';
import type { Language } from '../../i18n/messages';
import { PriceMap, type PriceMapEvents, type Steps } from '../../map/PriceMap';

interface Props extends PriceMapEvents {
  basemap: string;
  language: Language;
  areas: { zones: Record<'localidad' | 'barrio', Zones>; steps: Steps } | null;
  colors: readonly string[];
  unsupported: () => void;
}

/** Keeps one map alive and hands it what changes. Loaded after the page shows. */
export default function MapView({ basemap, language, areas, colors, ...events }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<PriceMap | null>(null);
  const latest = useRef(events);

  useEffect(() => {
    latest.current = events;
  });

  useEffect(() => {
    if (!container.current) return;
    let created: PriceMap;
    try {
      created = new PriceMap(container.current, basemap, language, {
        view: (level) => {
          latest.current.view(level);
        },
        hover: (area) => {
          latest.current.hover(area);
        },
        baseFailed: () => {
          latest.current.baseFailed();
        },
      });
    } catch {
      latest.current.unsupported(); // no WebGL
      return;
    }
    setMap(created);
    return () => {
      created.remove();
      setMap(null);
    };
  }, [basemap, language]);

  useEffect(() => {
    if (map && areas) void map.show(areas.zones, areas.steps, colors);
  }, [map, areas, colors]);

  return <div className="map" ref={container} />;
}
