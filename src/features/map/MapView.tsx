import { useEffect, useRef, useState } from 'react';
import type { Language } from '../../i18n/messages';
import { PriceMap, type Content, type ControlTexts, type PriceMapEvents } from '../../map/PriceMap';

interface Props extends PriceMapEvents {
  basemap: string;
  language: Language;
  content: Content | null;
  texts: ControlTexts;
  unsupported: () => void;
}

/** Keeps one map alive and hands it what changes. Loaded after the page shows. */
export default function MapView({ basemap, language, content, texts, ...events }: Props) {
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
      created = new PriceMap(container.current, basemap, language, texts, {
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
  }, [basemap, language, texts]);

  useEffect(() => {
    if (map && content) void map.show(content);
  }, [map, content]);

  return <div className="map" ref={container} />;
}
