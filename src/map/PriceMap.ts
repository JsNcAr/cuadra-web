/** The map: the base map and the two levels of coloured areas. Only map/ knows MapLibre. */
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import type { Zones } from '../data/release';
import type { Language } from '../i18n/messages';
import { FILL_OPACITY, HOMES_OPACITY } from './colors';
import { BARRIOS_FROM, HOMES_FROM, viewLevel, type ViewLevel } from './levels';
import { baseStyle } from './style';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol('pmtiles', new Protocol().tile);

const CITY: [[number, number], [number, number]] = [
  [-74.23, 4.46],
  [-73.99, 4.83],
];
/** Room for the legend under the city. */
const FIT = { padding: { top: 16, bottom: 80, left: 16, right: 16 } };
const LEVELS = ['localidad', 'barrio'] as const;
/** The colour step of an area: 0 to 4, or -1 when it has too few homes. */
export type Steps = Record<(typeof LEVELS)[number], Record<string, number>>;

export interface PriceMapEvents {
  view: (level: ViewLevel) => void;
  hover: (area: { level: 'localidad' | 'barrio'; code: string } | null) => void;
  baseFailed: () => void;
}

/** Diagonal grey lines: "not enough data", never a colour of the scale. */
function hatching(): ImageData {
  const size = 8;
  const image = new ImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const line = (x + y) % size < 2;
      image.data.set(line ? [130, 138, 146, 170] : [255, 255, 255, 60], (y * size + x) * 4);
    }
  }
  return image;
}

export class PriceMap {
  private readonly map: maplibregl.Map;
  private readonly loaded: Promise<void>;
  private cityZoom = 10;
  private data: { zones: Record<'localidad' | 'barrio', Zones>; steps: Steps } | null = null;
  private colors: readonly string[] = [];
  private readonly events: PriceMapEvents;

  constructor(container: HTMLElement, basemap: string, language: Language, events: PriceMapEvents) {
    this.events = events;
    this.map = new maplibregl.Map({
      container,
      style: baseStyle(new URL(basemap, location.href).href, language),
      bounds: CITY,
      fitBoundsOptions: FIT,
      // Wide enough that a wide window can still show the whole city.
      maxBounds: [
        [-75.1, 4.1],
        [-73.1, 5.2],
      ],
      dragRotate: false,
      pitchWithRotate: false,
      // Labels appear at once, so the map is complete when movement stops.
      fadeDuration: 0,
      attributionControl: { compact: true },
    });
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    this.map.on('error', (event) => {
      if ('sourceId' in event && event.sourceId === 'base') events.baseFailed();
    });
    this.loaded = new Promise((resolve) => {
      void this.map.once('style.load', () => {
        this.addAreas();
        resolve();
      });
    });
    this.map.on('zoom', () => {
      events.view(this.level());
    });
  }

  /** Draws the areas, or redraws them with new colours. The view stays. */
  async show(
    zones: Record<'localidad' | 'barrio', Zones>,
    steps: Steps,
    colors: readonly string[],
  ): Promise<void> {
    this.data = { zones, steps };
    this.colors = colors;
    await this.loaded;
    this.paint();
  }

  remove(): void {
    this.map.remove();
  }

  private level(): ViewLevel {
    return viewLevel(this.map.getZoom(), this.cityZoom);
  }

  private addAreas(): void {
    const map = this.map;
    this.cityZoom = map.cameraForBounds(CITY, FIT)?.zoom ?? map.getZoom();
    map.setMinZoom(this.cityZoom - 0.3);
    map.addImage('hatching', hatching());
    // Under the streets, so they stay readable and the colours keep their strength.
    const streets = map.getStyle().layers.find((l) => l.id.startsWith('roads'))?.id;
    const barriosFrom = this.cityZoom + BARRIOS_FROM;
    const opacity: maplibregl.ExpressionSpecification = [
      'step',
      ['zoom'],
      FILL_OPACITY,
      this.cityZoom + HOMES_FROM,
      HOMES_OPACITY,
    ];

    for (const level of LEVELS) {
      const zooms = level === 'localidad' ? { maxzoom: barriosFrom } : { minzoom: barriosFrom };
      map.addSource(level, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer(
        {
          id: `${level}-fill`,
          type: 'fill',
          source: level,
          ...zooms,
          filter: ['>=', ['get', 'step'], 0],
          paint: { 'fill-opacity': opacity },
        },
        streets,
      );
      map.addLayer(
        {
          id: `${level}-few`,
          type: 'fill',
          source: level,
          ...zooms,
          filter: ['==', ['get', 'step'], -1],
          paint: { 'fill-pattern': 'hatching', 'fill-opacity': opacity },
        },
        streets,
      );
      map.addLayer(
        {
          id: `${level}-line`,
          type: 'line',
          source: level,
          ...zooms,
          paint: { 'line-color': '#4a5560', 'line-width': level === 'localidad' ? 1.2 : 0.6 },
        },
        streets,
      );
      for (const layer of [`${level}-fill`, `${level}-few`]) {
        map.on('mousemove', layer, (event) => {
          const code = event.features?.[0]?.properties.code as string | undefined;
          if (code) this.events.hover({ level, code });
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layer, () => {
          this.events.hover(null);
          map.getCanvas().style.cursor = '';
        });
        map.on('click', layer, (event) => {
          const code = event.features?.[0]?.properties.code as string | undefined;
          if (code) this.zoomTo(level, code);
        });
      }
    }
    // Localidad limits stay visible around the barrios.
    map.addLayer(
      {
        id: 'localidad-around',
        type: 'line',
        source: 'localidad',
        minzoom: barriosFrom,
        paint: { 'line-color': '#17222d', 'line-width': 1.8, 'line-opacity': 0.6 },
      },
      streets,
    );
    this.events.view(this.level());
  }

  private paint(): void {
    if (!this.data) return;
    const { zones, steps } = this.data;
    const color: maplibregl.ExpressionSpecification = [
      'to-color',
      ['at', ['get', 'step'], ['literal', [...this.colors]]],
    ];
    for (const level of LEVELS) {
      const features = zones[level].features.map((feature) => ({
        ...feature,
        properties: {
          code: feature.properties.code,
          step: steps[level][feature.properties.code] ?? -1,
        },
      }));
      void this.map
        .getSource<maplibregl.GeoJSONSource>(level)
        ?.setData({ type: 'FeatureCollection', features });
      this.map.setPaintProperty(`${level}-fill`, 'fill-color', color);
    }
  }

  private zoomTo(level: 'localidad' | 'barrio', code: string): void {
    const feature = this.data?.zones[level].features.find((f) => f.properties.code === code);
    if (!feature) return;
    const bounds = new maplibregl.LngLatBounds();
    const { geometry } = feature;
    const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
    for (const ring of rings) for (const [x = 0, y = 0] of ring) bounds.extend([x, y]);
    // Far enough in to reach the next level.
    const next = this.cityZoom + (level === 'localidad' ? BARRIOS_FROM : HOMES_FROM) + 0.1;
    const fit = this.map.cameraForBounds(bounds, { padding: 40 })?.zoom ?? next;
    this.map.easeTo({ center: bounds.getCenter(), zoom: Math.max(fit, next) });
  }
}
