import { layers, namedFlavor } from '@protomaps/basemaps';
import type { StyleSpecification } from 'maplibre-gl';
import type { Language } from '../i18n/messages';

export const FLAVOR = namedFlavor('light');

/** Icons would need a sprite file, so layers with them are left out. */
export function baseStyle(basemap: string, language: Language): StyleSpecification {
  const found = layers('base', FLAVOR, { lang: language });
  return {
    version: 8,
    glyphs: `${location.origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      base: {
        type: 'vector',
        url: `pmtiles://${basemap}/bogota.pmtiles`,
        attribution: '© OpenStreetMap · IDECA, CC BY 4.0',
      },
    },
    // Beyond the extract the map is plain land, not a grey block.
    layers: found
      .map((l) =>
        l.type === 'background' ? { ...l, paint: { 'background-color': FLAVOR.earth } } : l,
      )
      .filter((l) => !(l.type === 'symbol' && l.layout && 'icon-image' in l.layout)),
  };
}
