import { useEffect, useRef, useState } from 'react';
import type { Language } from '../../i18n/messages';
import {
  PriceMap,
  type Content,
  type ControlTexts,
  type Home,
  type Position,
  type PriceMapEvents,
} from '../../map/PriceMap';

interface Props extends PriceMapEvents {
  basemap: string;
  language: Language;
  content: Content | null;
  texts: ControlTexts & { homes: string; locale: string };
  /** The homes to draw close up. */
  homes: Home[];
  unsupported: () => void;
  /** Where to open; later changes are ignored. */
  start: Position | null;
  /** Places to move to; a new object moves again. */
  focus: { places: string[] } | null;
}

/** Keeps one map alive and hands it what changes. Loaded after the page shows. */
export default function MapView({
  basemap,
  language,
  content,
  texts,
  homes,
  start,
  focus,
  ...events
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<PriceMap | null>(null);
  const latest = useRef(events);
  const [opening] = useState(start);

  useEffect(() => {
    latest.current = events;
  });

  useEffect(() => {
    if (!container.current) return;
    let created: PriceMap;
    try {
      created = new PriceMap(
        container.current,
        basemap,
        language,
        texts,
        {
          view: (level) => {
            latest.current.view(level);
          },
          hover: (area) => {
            latest.current.hover(area);
          },
          baseFailed: () => {
            latest.current.baseFailed();
          },
          moved: (bounds, position) => {
            latest.current.moved(bounds, position);
          },
          picked: (area) => latest.current.picked(area),
        },
        opening,
      );
    } catch {
      latest.current.unsupported(); // no WebGL
      return;
    }
    setMap(created);
    return () => {
      created.remove();
      setMap(null);
    };
  }, [basemap, language, texts, opening]);

  useEffect(() => {
    if (map && content) void map.show(content);
  }, [map, content]);

  useEffect(() => {
    if (map) void map.showHomes(homes);
  }, [map, homes]);

  useEffect(() => {
    if (map && focus) void map.focus(focus.places);
  }, [map, focus]);

  return <div className="map" ref={container} />;
}
