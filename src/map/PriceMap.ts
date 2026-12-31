/** The map: the base map and the two levels of coloured areas. Only map/ knows MapLibre. */
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import type { Zones } from '../data/release';
import type { Language } from '../i18n/messages';
import {
  HomeLayers,
  MAX_ZOOM,
  type GreyName,
  type Home,
  type HomeEvents,
  type HomeTexts,
} from './homes';
import { FILL_OPACITY, HOMES_OPACITY } from './colors';
import { CENTRES } from './labels/centres';
import { mercator, Shape, type Box } from './labels/geometry';
import { Layout, type Area, type Label, type View } from './labels/layout';
import { nameLayouts } from './labels/names';
import { Overlay, type CardText } from './labels/Overlay';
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
/** While panning, labels are placed anew this often, in milliseconds. */
const RELAYOUT = 120;
const LEVELS = ['localidad', 'barrio'] as const;
/** The colour step of an area: from 0, or -1 when it has too few homes. */
export type Steps = Record<(typeof LEVELS)[number], Record<string, number>>;

/** What is written on an area. */
export interface Caption {
  name: string;
  homes: number;
  count: string;
  price: string | null;
  /** What a card says under the name. */
  card: string;
}
export type Captions = Record<(typeof LEVELS)[number], Record<string, Caption>>;

export interface Content {
  zones: { localidad: Zones; barrio: Zones | null };
  steps: Steps;
  captions: Captions;
  colors: readonly string[];
}

/** Words of the map's own buttons. */
export interface ControlTexts {
  zoomIn: string;
  zoomOut: string;
  wholeCity: string;
  enterFullscreen: string;
  exitFullscreen: string;
}

export type { Home };

export interface Position {
  zoom: number;
  latitude: number;
  longitude: number;
}

export interface PriceMapEvents extends HomeEvents {
  view: (level: ViewLevel) => void;
  /** After a move: what is in view, and the position, or null for the whole city. */
  moved: (bounds: [number, number, number, number], position: Position | null) => void;
  /** An area was clicked. True when the page takes it, so the map stays put. */
  picked: (area: { level: 'localidad' | 'barrio'; code: string }) => boolean;
  hover: (area: { level: 'localidad' | 'barrio'; code: string } | null) => void;
  /** Called before zooming or focusing into barrios, so outlines can start loading. */
  needBarrios?: () => void;
  baseFailed: () => void;
}

function sameSteps(a: Record<string, number>, b: Record<string, number>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

function sameCaptions(a: Record<string, Caption>, b: Record<string, Caption>): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => {
    const x = a[key];
    const y = b[key];
    if (!x || !y) return false;
    return (
      x.name === y.name &&
      x.homes === y.homes &&
      x.count === y.count &&
      x.price === y.price &&
      x.card === y.card
    );
  });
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
  private content: Content | null = null;
  private areas: Record<(typeof LEVELS)[number], Area[]> = { localidad: [], barrio: [] };
  /** Shapes outlive changes of figures: their masks are costly to make. */
  private readonly shapes = new Map<Zones, Shape[]>();
  /** Last painted data per level, so arriving barrios do not re-send localidades. */
  private readonly painted: Partial<
    Record<
      (typeof LEVELS)[number],
      {
        zones: Zones;
        steps: Record<string, number>;
        colors: readonly string[];
        captions: Record<string, Caption>;
      }
    >
  > = {};
  private localidadLimited: boolean | null = null;
  private pendingFocus: string[] | null = null;
  private readonly overlay: Overlay;
  private readonly layout: Layout;
  /** The view of the labels on screen; null when they must be placed anew. */
  private placed: { view: View; controls: string; at: number } | null = null;
  private readonly events: PriceMapEvents;

  private readonly homeTexts: HomeTexts;
  private homeLayers: HomeLayers | null = null;

  private marker: maplibregl.Marker | null = null;

  private seen = '';
  private at: Position | null = null;

  constructor(
    container: HTMLElement,
    basemap: string,
    language: Language,
    texts: ControlTexts & HomeTexts,
    events: PriceMapEvents,
    start: Position | null,
  ) {
    this.homeTexts = texts;
    this.events = events;
    this.map = new maplibregl.Map({
      container,
      style: baseStyle(new URL(basemap, location.href).href, language),
      ...(start
        ? { center: [start.longitude, start.latitude], zoom: start.zoom }
        : { bounds: CITY, fitBoundsOptions: FIT }),
      // Wide enough that a wide window can still show the whole city.
      maxBounds: [
        [-75.1, 4.1],
        [-73.1, 5.2],
      ],
      maxZoom: MAX_ZOOM,
      dragRotate: false,
      pitchWithRotate: false,
      // Labels appear at once, so the map is complete when movement stops.
      fadeDuration: 0,
      touchPitch: false,
      attributionControl: { compact: true },
      locale: {
        'NavigationControl.ZoomIn': texts.zoomIn,
        'NavigationControl.ZoomOut': texts.zoomOut,
        'FullscreenControl.Enter': texts.enterFullscreen,
        'FullscreenControl.Exit': texts.exitFullscreen,
      },
    });
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    this.map.addControl(
      cityControl(texts.wholeCity, () => this.map.fitBounds(CITY, FIT)),
      'bottom-right',
    );
    // The whole stage goes full screen, so the legend comes along.
    const stage = container.parentElement ?? container;
    this.map.addControl(new maplibregl.FullscreenControl({ container: stage }), 'bottom-right');
    // Inside the canvas container, so dragging and scrolling over a card still move the map.
    this.overlay = new Overlay(this.map.getCanvasContainer(), {
      pick: (code) => {
        this.zoomTo('localidad', code);
      },
      point: (code) => {
        this.map.setFilter('pointed', ['==', ['get', 'code'], code ?? '']);
      },
    });
    this.layout = new Layout(this.overlay.measure);
    this.map.on('error', (event) => {
      if ('sourceId' in event && event.sourceId === 'base') events.baseFailed();
    });
    this.loaded = new Promise((resolve) => {
      void this.map.once('style.load', () => {
        this.addAreas();
        resolve();
        this.report();
      });
    });
    this.map.on('zoom', () => {
      events.view(this.level());
    });
    // Labels follow every frame, so they never come loose from their areas.
    this.map.on('render', () => {
      this.label();
    });
    this.map.on('moveend', () => {
      this.redraw();
      this.report();
    });
    this.map.on('resize', () => {
      this.redraw();
    });
  }

  /** Draws the areas and their labels, or redraws them with new figures. The view stays. */
  async show(content: Content): Promise<void> {
    this.content = content;
    await this.loaded;
    this.paint();
    this.redraw();
    if (this.pendingFocus && content.zones.barrio) {
      const places = this.pendingFocus;
      this.pendingFocus = null;
      void this.focus(places);
    }
  }

  async showHomes(homes: Home[]): Promise<void> {
    await this.loaded;
    this.homeLayers?.show(homes);
  }

  /** Marks the open home, and goes to it if it is not in close view. */
  async mark(at: { longitude: number; latitude: number } | null): Promise<void> {
    await this.loaded;
    this.marker?.remove();
    this.marker = null;
    if (!at) return;
    // An element of our own: the library's carries inline styles.
    const element = document.createElement('div');
    element.className = 'marker';
    const center: [number, number] = [at.longitude, at.latitude];
    // Above the spot, so that the price there can still be read.
    this.marker = new maplibregl.Marker({ element, anchor: 'bottom', offset: [0, -12] })
      .setLngLat(center)
      .addTo(this.map);
    const close = this.cityZoom + HOMES_FROM + 1;
    if (this.map.getZoom() < close || !this.map.getBounds().contains(center)) {
      this.map.easeTo({ center, zoom: Math.max(this.map.getZoom(), close) });
    }
  }

  remove(): void {
    this.overlay.remove();
    this.map.remove();
  }

  private areasOf(level: (typeof LEVELS)[number]): Area[] {
    const zones = this.content?.zones[level];
    if (!this.content || !zones) return [];
    let shapes = this.shapes.get(zones);
    if (!shapes) {
      shapes = zones.features.map(({ properties, geometry }) => {
        const rings =
          geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
        return new Shape(
          properties.code,
          rings.map((ring) => ring.map(([x = 0, y = 0]) => mercator(x, y))),
        );
      });
      this.shapes.set(zones, shapes);
    }
    const captions = this.content.captions[level];
    return shapes.map((shape) => {
      const caption = captions[shape.code];
      const centre = level === 'localidad' ? CENTRES[shape.code] : undefined;
      return {
        shape,
        names: nameLayouts(caption?.name ?? ''),
        count: caption?.count ?? '',
        price: caption?.price ?? null,
        homes: caption?.homes ?? 0,
        centre: centre && mercator(...centre),
      };
    });
  }

  private label(): void {
    if (!this.content) return;
    const container = this.map.getContainer();
    const { clientWidth: width, clientHeight: height } = container;
    const scale = 512 * 2 ** this.map.getZoom();
    const center = this.map.getCenter();
    const [x, y] = mercator(center.lng, center.lat);
    const view = { width, height, scale, x: width / 2 - x * scale, y: height / 2 - y * scale };
    const controls = this.controls(container);
    const key = JSON.stringify(controls);
    const last = this.placed;
    const now = performance.now();
    if (last?.controls === key && last.view.scale === scale) {
      // Frames also come from tiles arriving, with the view unchanged.
      const [dx, dy] = [view.x - last.view.x, view.y - last.view.y];
      if (!dx && !dy) return;
      if (now - last.at < RELAYOUT) {
        this.overlay.shift(dx, dy);
        return;
      }
    }
    this.placed = { view, controls: key, at: now };

    const level = this.level();
    const found = this.layout.run(
      level,
      this.areas[level === 'localidad' ? 'localidad' : 'barrio'],
      view,
      controls,
    );
    // Close up the map writes the names itself, behind the homes.
    this.homeLayers?.showNames(level === 'homes' ? this.greyNames(found.labels) : []);
    this.overlay.draw(level === 'homes' ? [] : found.labels, found.cards, this.cardTexts());
  }

  private greyNames(labels: Label[]): GreyName[] {
    return labels.flatMap(({ lines, box }) => {
      const name = lines.find((line) => line.kind === 'grey');
      if (!name) return [];
      const at = this.map.unproject([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]);
      return { text: name.text, position: [at.lng, at.lat] };
    });
  }

  private redraw(): void {
    this.placed = null;
    this.map.triggerRepaint();
  }

  private cardTexts(): Map<string, CardText> {
    const texts = new Map<string, CardText>();
    if (!this.content) return texts;
    const { captions, steps, colors } = this.content;
    for (const [code, caption] of Object.entries(captions.localidad)) {
      texts.set(code, {
        name: caption.name,
        price: caption.card,
        color: colors[steps.localidad[code] ?? -1] ?? null,
      });
    }
    return texts;
  }

  /** Boxes of the panels and buttons lying over the map, in its own pixels. */
  private controls(container: HTMLElement): Box[] {
    const origin = container.getBoundingClientRect();
    const stage = container.parentElement ?? container;
    return [...stage.querySelectorAll('.panel, .maplibregl-ctrl')].map((element) => {
      const box = element.getBoundingClientRect();
      return [
        box.left - origin.left,
        box.top - origin.top,
        box.right - origin.left,
        box.bottom - origin.top,
      ];
    });
  }

  private report(): void {
    const bounds = this.map.getBounds();
    this.events.moved(
      [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
      this.position(),
    );
  }

  /** Null for the whole city. */
  private position(): Position | null {
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    // A change of size moves neither, and is no reason to write a position.
    const view = `${zoom} ${center.lng} ${center.lat}`;
    if (view === this.seen) return this.at;
    this.seen = view;
    const city = this.map.cameraForBounds(CITY, FIT);
    const at = city?.center && maplibregl.LngLat.convert(city.center);
    const whole =
      at &&
      Math.abs(zoom - (city.zoom ?? 0)) < 0.01 &&
      Math.abs(center.lng - at.lng) < 0.002 &&
      Math.abs(center.lat - at.lat) < 0.002;
    this.at = whole ? null : { zoom, latitude: center.lat, longitude: center.lng };
    return this.at;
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
      if (level === 'barrio') {
        map.addLayer(
          {
            id: `${level}-line`,
            type: 'line',
            source: level,
            ...zooms,
            paint: { 'line-color': '#4a5560', 'line-width': 0.6 },
          },
          streets,
        );
      }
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
          // A click on a home is not one on the area under it.
          if (!code || this.homeLayers?.covers(event.point)) return;
          if (!this.events.picked({ level, code })) this.zoomTo(level, code);
        });
      }
    }
    // Localidad limits lie over the streets, with a white edge, so that two areas
    // of one colour are still two areas. Static lines cost next to nothing.
    const names = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
    const outline = (id: string, color: string, width: number) => {
      map.addLayer(
        {
          id,
          type: 'line',
          source: 'localidad',
          layout: { 'line-join': 'round' },
          paint: {
            'line-color': color,
            'line-width': ['step', ['zoom'], width, barriosFrom, width * 0.8],
          },
        },
        names,
      );
    };
    outline('localidad-edge', '#ffffff', 2.8);
    outline('localidad-around', '#3d4a57', 1);
    // The area of the card under the pointer.
    map.addLayer({
      id: 'pointed',
      type: 'line',
      source: 'localidad',
      filter: ['==', ['get', 'code'], ''],
      paint: { 'line-color': '#17222d', 'line-width': 3.5 },
    });
    this.homeLayers = new HomeLayers(map, this.cityZoom + HOMES_FROM, this.homeTexts, this.events);
    this.events.view(this.level());
  }

  private paint(): void {
    if (!this.content) return;
    const { zones, steps, colors, captions } = this.content;
    const color: maplibregl.ExpressionSpecification = [
      'to-color',
      ['at', ['get', 'step'], ['literal', [...colors]]],
    ];
    for (const level of LEVELS) {
      const collection = zones[level];
      if (!collection) continue;
      const prev = this.painted[level];
      const stepsChanged =
        prev?.zones !== collection ||
        prev.colors !== colors ||
        !sameSteps(prev.steps, steps[level]);
      if (stepsChanged) {
        const features = collection.features.map((feature) => ({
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
      if (prev?.zones !== collection || !sameCaptions(prev.captions, captions[level])) {
        this.areas[level] = this.areasOf(level);
      }
      this.painted[level] = {
        zones: collection,
        steps: steps[level],
        colors,
        captions: captions[level],
      };
    }
    // Keep localidad fills visible past the barrio threshold until barrios arrive.
    const hasBarrios = zones.barrio !== null;
    if (this.localidadLimited !== hasBarrios) {
      this.localidadLimited = hasBarrios;
      const maxZoom = hasBarrios ? this.cityZoom + BARRIOS_FROM : MAX_ZOOM + 1;
      for (const id of ['localidad-fill', 'localidad-few']) {
        this.map.setLayerZoomRange(id, 0, maxZoom);
      }
    }
  }

  /**
   * Moves to show the chosen places (ids as in the filters). One place is shown at
   * the barrio level; homes have no dots of their own to go further for.
   */
  async focus(places: string[]): Promise<void> {
    await this.loaded;
    const needsBarrio = places.some((id) => !id.startsWith('l'));
    if (!this.content || (needsBarrio && !this.content.zones.barrio)) {
      this.pendingFocus = places;
      if (needsBarrio) this.events.needBarrios?.();
      return;
    }
    this.pendingFocus = null;
    const bounds = this.boundsOf(
      places.map((id) =>
        id.startsWith('l')
          ? { level: 'localidad', code: id.slice(1) }
          : { level: 'barrio', code: id },
      ),
    );
    if (!bounds) return;
    this.easeTo(bounds, places.length > 1 ? 0 : BARRIOS_FROM + 0.1, HOMES_FROM - 0.1);
  }

  private zoomTo(level: (typeof LEVELS)[number], code: string): void {
    if (level === 'localidad') this.events.needBarrios?.();
    const bounds = this.boundsOf([{ level, code }]);
    if (!bounds) return;
    // Far enough in to reach the next level, and for a localidad no further:
    // a small one would otherwise jump past its barrios.
    if (level === 'localidad') this.easeTo(bounds, BARRIOS_FROM + 0.1, HOMES_FROM - 0.1);
    else this.easeTo(bounds, HOMES_FROM + 0.1, Infinity);
  }

  private boundsOf(
    areas: { level: (typeof LEVELS)[number]; code: string }[],
  ): maplibregl.LngLatBounds | null {
    const bounds = new maplibregl.LngLatBounds();
    for (const { level, code } of areas) {
      const feature = this.content?.zones[level]?.features.find((f) => f.properties.code === code);
      if (!feature) continue;
      const { geometry } = feature;
      const rings =
        geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
      for (const ring of rings) for (const [x = 0, y = 0] of ring) bounds.extend([x, y]);
    }
    return bounds.isEmpty() ? null : bounds;
  }

  /** Centres the bounds, no further out or in than these levels over the city view. */
  private easeTo(bounds: maplibregl.LngLatBounds, least: number, most: number): void {
    const padding = { top: 40, bottom: 100, left: 40, right: 40 }; // clear of the legend
    const fit = this.map.cameraForBounds(bounds, { padding });
    const zoom = Math.min(
      this.cityZoom + most,
      Math.max(this.cityZoom + least, fit?.zoom ?? this.cityZoom),
    );
    this.map.easeTo({ center: fit?.center ?? bounds.getCenter(), zoom });
  }
}

/** A button beside the zoom ones that goes back to the whole city. */
function cityControl(title: string, go: () => void): maplibregl.IControl {
  const box = document.createElement('div');
  box.className = 'maplibregl-ctrl maplibregl-ctrl-group';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'whole-city';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.textContent = '⌂';
  button.addEventListener('click', go);
  box.append(button);
  return {
    onAdd: () => box,
    onRemove: () => {
      box.remove();
    },
  };
}
