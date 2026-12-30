/**
 * The homes close up: a price on each, and one "N casas" for those that would
 * overlap. Drawn by the map itself, as there can be thousands.
 */
import type * as maplibregl from 'maplibre-gl';

export interface Home {
  /** Its row in the map file. */
  row: number;
  longitude: number;
  latitude: number;
  label: string;
}

/** A barrio's name, standing behind its homes. */
export interface GreyName {
  text: string;
  position: [longitude: number, latitude: number];
}

export interface HomeTexts {
  /** "casas", after the number of a group. */
  homes: string;
  /** For the number itself. */
  locale: string;
}

export interface HomeEvents {
  opened: (row: number) => void;
  /** A group of homes at one address, which zooming cannot part. */
  crowded: () => void;
}

/** As far in as the map goes; homes still together here share their address. */
export const MAX_ZOOM = 19;
const FONT = ['Noto Sans Medium'];
const INK = '#17222d';

/** A rounded box that stretches around its text. */
function pill(fill: string, edge: string): [ImageData, Partial<maplibregl.StyleImageMetadata>] {
  const [size, radius] = [32, 12];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return [new ImageData(size, size), {}];
  context.fillStyle = fill;
  context.strokeStyle = edge;
  context.lineWidth = 2;
  context.roundRect(1, 1, size - 2, size - 2, radius);
  context.fill();
  context.stroke();
  const stretch: [number, number][] = [[radius, size - radius]];
  return [
    context.getImageData(0, 0, size, size),
    { pixelRatio: 2, stretchX: stretch, stretchY: stretch, content: [6, 6, size - 6, size - 6] },
  ];
}

const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features,
});
const point = (coordinates: [number, number], properties: object): GeoJSON.Feature => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties,
});

export class HomeLayers {
  private readonly map: maplibregl.Map;
  private readonly events: HomeEvents;
  private names = '';

  constructor(map: maplibregl.Map, from: number, texts: HomeTexts, events: HomeEvents) {
    this.map = map;
    this.events = events;
    map.addImage('home', ...pill('#ffffff', INK));
    map.addImage('group', ...pill(INK, '#ffffff'));
    map.addSource('names', { type: 'geojson', data: collection([]) });
    map.addSource('homes', {
      type: 'geojson',
      data: collection([]),
      cluster: true,
      // About a label wide, so that neighbouring labels hardly touch.
      clusterRadius: 60,
      // Homes of one building stay a group however far in.
      clusterMaxZoom: MAX_ZOOM,
      maxzoom: MAX_ZOOM + 1,
    });
    map.addLayer({
      id: 'names',
      type: 'symbol',
      source: 'names',
      minzoom: from,
      layout: {
        'text-field': ['get', 'text'],
        'text-font': FONT,
        'text-size': 13,
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: { 'text-color': '#5b6672', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
    });
    const symbols = (
      id: 'home' | 'group',
      filter: maplibregl.FilterSpecification,
      field: maplibregl.ExpressionSpecification,
      color: string,
    ) => {
      map.addLayer({
        id,
        type: 'symbol',
        source: 'homes',
        minzoom: from,
        filter,
        layout: {
          'text-field': field,
          'text-font': FONT,
          'text-size': 12,
          'icon-image': id,
          'icon-text-fit': 'both',
          // Nothing may be hidden: every home is here or in a group.
          'icon-allow-overlap': true,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': color },
      });
    };
    symbols('home', ['!', ['has', 'point_count']], ['get', 'label'], INK);
    symbols(
      'group',
      ['has', 'point_count'],
      [
        'concat',
        ['number-format', ['get', 'point_count'], { locale: texts.locale }],
        ` ${texts.homes}`,
      ],
      '#ffffff',
    );

    map.on('click', 'group', (event) => {
      void this.open(event);
    });
    map.on('click', 'home', (event) => {
      const found = event.features?.[0];
      if (found) this.events.opened(Number(found.properties.row));
    });
    for (const layer of ['home', 'group']) {
      map.on('mouseenter', layer, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', layer, () => {
        map.getCanvas().style.cursor = '';
      });
    }
  }

  show(homes: Home[]): void {
    this.set(
      'homes',
      homes.map(({ row, longitude, latitude, label }) =>
        point([longitude, latitude], { row, label }),
      ),
    );
  }

  showNames(names: GreyName[]): void {
    const written = JSON.stringify(names);
    if (written === this.names) return;
    this.names = written;
    this.set(
      'names',
      names.map(({ position, text }) => point(position, { text })),
    );
  }

  /** Is there a home or a group under this point of the screen? */
  covers(at: maplibregl.PointLike): boolean {
    return this.map.queryRenderedFeatures(at, { layers: ['home', 'group'] }).length > 0;
  }

  private set(source: string, features: GeoJSON.Feature[]): void {
    void this.map.getSource<maplibregl.GeoJSONSource>(source)?.setData(collection(features));
  }

  /** Zooms in until the group comes apart, if it ever does. */
  private async open(event: maplibregl.MapLayerMouseEvent): Promise<void> {
    const found = event.features?.[0];
    if (!found) return;
    const source = this.map.getSource<maplibregl.GeoJSONSource>('homes');
    const zoom = await source?.getClusterExpansionZoom(Number(found.properties.cluster_id));
    if (zoom === undefined || zoom > MAX_ZOOM) this.events.crowded();
    this.map.easeTo({ center: event.lngLat, zoom: Math.min(zoom ?? MAX_ZOOM, MAX_ZOOM) });
  }
}
