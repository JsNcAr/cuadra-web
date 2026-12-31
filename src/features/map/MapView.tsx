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
  /** Where the open home is. */
  marker: { longitude: number; latitude: number } | null;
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
  marker,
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
          needBarrios: () => {
            latest.current.needBarrios?.();
          },
          baseFailed: () => {
            latest.current.baseFailed();
          },
          moved: (bounds, position) => {
            latest.current.moved(bounds, position);
          },
          picked: (area) => latest.current.picked(area),
          opened: (row) => {
            latest.current.opened(row);
          },
          crowded: () => {
            latest.current.crowded();
          },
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

  // By value, so that the same place does not move the map back to it.
  const { longitude, latitude } = marker ?? {};
  useEffect(() => {
    if (!map) return;
    const at = longitude === undefined || latitude === undefined ? null : { longitude, latitude };
    void map.mark(at);
  }, [map, longitude, latitude]);

  useEffect(() => {
    if (map && focus) void map.focus(focus.places);
  }, [map, focus]);

  return <div className="map" ref={container} />;
}
