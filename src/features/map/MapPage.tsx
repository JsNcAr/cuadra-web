import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useOutletContext } from 'react-router';
import { useSettings } from '../../app/settingsContext';
import { findByLink } from '../../data/api';
import { countLimits, limits, stepOf, type Level } from '../../data/figures';
import { activeFilters, NO_FILTERS } from '../../data/filters';
import { zoneName } from '../../data/names';
import type { Bounds } from '../../data/query';
import { count, LOCALE, shortMoney } from '../../i18n/format';
import { inLanguage, useLanguage, useMessages } from '../../i18n/messages';
import { SCALES } from '../../map/colors';
import type { ViewLevel } from '../../map/levels';
import { placeLabel } from '../filters/places';
import { PlaceSearch } from '../filters/PlaceSearch';
import { FilterPanel } from '../filters/FilterPanel';
import { HomeList } from '../list/HomeList';
import { DetailPanel } from '../detail/DetailPanel';
import { Choice } from './Choice';
import { captions, describe } from './describe';
import { Legend } from './Legend';
import { Sidebar, type Size, type Tab } from './Sidebar';
import { useData, usePoints } from './useData';
import { useViewState } from './useViewState';

const MapView = lazy(() => import('./MapView'));

// The breakpoint of global.css; media queries take no token.
const PHONE = '(max-width: 800px)'; // ds-allow-hardcode

interface Area {
  level: Level;
  code: string;
}

export function MapPage() {
  const { apiUrl, basemapUrl } = useSettings();
  const bar = useOutletContext<HTMLElement | null>();
  const messages = useMessages();
  const text = messages.map;
  const language = useLanguage();
  const {
    operation,
    metric,
    scale,
    set,
    filters,
    filter,
    order,
    setOrder,
    position,
    setPosition,
    selected,
    select,
    resolve,
  } = useViewState();
  const [view, setView] = useState<ViewLevel>('localidad');
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [focus, setFocus] = useState<{ places: string[] } | null>(null);
  const [hovered, setHovered] = useState<Area | null>(null);
  const [tapped, setTapped] = useState<Area | null>(null);
  const [tab, setTab] = useState<Tab>('filters');
  const [size, setSize] = useState<Size>('closed');
  const [baseFailed, setBaseFailed] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [marker, setMarker] = useState<{ longitude: number; latitude: number } | null>(null);
  const [barriosRequested, setBarriosRequested] = useState(false);

  const hasBarrioPlace =
    filters.places.some((id) => !id.startsWith('l')) ||
    (focus?.places.some((id) => !id.startsWith('l')) ?? false);
  const needBarrios = barriosRequested || view !== 'localidad' || hasBarrioPlace;

  const {
    file,
    release,
    zones,
    base,
    summary,
    places,
    failed,
    retry,
    barriosFailed,
    retryBarrios,
  } = useData(operation, filters, { barrios: needBarrios });

  // Prefetch barrio outlines during idle time after the city view is ready.
  useEffect(() => {
    if (needBarrios || !zones?.localidad || !summary) return;
    const start = () => {
      setBarriosRequested(true);
    };
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(start, { timeout: 2000 });
      return () => {
        cancelIdleCallback(id);
      };
    }
    const id = window.setTimeout(start, 1500);
    return () => {
      window.clearTimeout(id);
    };
  }, [needBarrios, zones?.localidad, summary]);
  const colors = SCALES[scale];
  const points = usePoints(file, filters, view === 'homes');
  const homes = useMemo(
    () =>
      (points.data ?? []).map(({ row, longitude, latitude, cost, perM2 }) => ({
        row,
        longitude,
        latitude,
        label: shortMoney(metric === 'perM2' ? perM2 : cost, language),
      })),
    [points.data, metric, language],
  );
  // The same object until the language changes: a new one makes a new map.
  const mapTexts = useMemo(
    () => ({ ...text.controls, homes: text.homes, locale: LOCALE[language] }),
    [text, language],
  );
  const minimum = release?.minimum ?? 0;
  // With a budget, colour says how many homes fit it (WR-51).
  const fit = filters.min !== null || filters.max !== null;

  const between = useMemo(() => {
    if (!base || !summary) return null;
    if (fit) {
      return {
        localidad: countLimits(summary.figures.localidad, colors.length),
        barrio: countLimits(summary.figures.barrio, colors.length),
      };
    }
    const prices = limits(base.figures, metric, minimum, colors.length);
    return { localidad: prices, barrio: prices };
  }, [base, summary, fit, metric, minimum, colors]);

  const content = useMemo(() => {
    if (!zones || !summary || !between || !minimum) return null;
    const steps = (level: Level) =>
      Object.fromEntries(
        Object.entries(summary.figures[level]).map(([code, zone]) => [
          code,
          fit
            ? stepOf(zone.homes, between[level])
            : zone.homes >= minimum
              ? stepOf(zone[metric], between[level])
              : -1,
        ]),
      );
    return {
      zones,
      steps: { localidad: steps('localidad'), barrio: steps('barrio') },
      captions: captions(zones, summary.figures, { metric, minimum, fit }, text, language),
      colors,
    };
  }, [zones, summary, between, fit, metric, minimum, text, language, colors]);

  // Choosing a place also moves the map to what is chosen.
  const choose = (chosen: string[]) => {
    filter({ places: chosen });
    setFocus({ places: chosen });
  };

  // A pasted link opens its advert, whichever operation it is for (WR-14).
  const follow = async (link: string) => {
    const found = await findByLink(apiUrl, link);
    if (!found) return false;
    const other = operation === 'rent' ? 'sale' : 'rent';
    const has = operation === 'rent' ? found.rent_price_cop : found.sale_price_cop;
    select({ id: found.listing_id }, has === null ? other : operation);
    return true;
  };

  const nameOf = (area: Area) => {
    const found = zones?.[area.level]?.features.find((f) => f.properties.code === area.code);
    return found ? zoneName(area.level, area.code, found.properties.name) : null;
  };
  const figuresOf = (area: Area) =>
    summary && describe(area, summary.figures, { metric, operation, minimum, fit }, text, language);
  // An area of the level left behind by zooming is not under the pointer any more.
  const under =
    hovered && (hovered.level === 'localidad') === (view === 'localidad') ? hovered : null;

  const filtered = activeFilters(filters).length > 0;
  const words = messages.filters;
  let status = text.loading;
  if (summary) {
    status = summary.count
      ? words.matches(count(summary.count, language), summary.count === 1)
      : [words.none, summary.loosen && words.loosen(words.names[summary.loosen])]
          .filter(Boolean)
          .join(' ');
  }
  const chosen = places?.places.filter((p) => filters.places.includes(p.id)) ?? [];
  const price = metric === 'perM2' ? text.pricePerM2 : text[operation];
  const level: Level = view === 'localidad' ? 'localidad' : 'barrio';

  return (
    <>
      <h1 className="hidden">{messages.home.heading}</h1>
      {bar &&
        createPortal(
          <PlaceSearch
            places={places?.places ?? []}
            chosen={filters.places}
            onLink={follow}
            onChoose={(id) => {
              choose([...filters.places, id]);
            }}
          />,
          bar,
        )}
      <Sidebar
        tab={tab}
        onTab={setTab}
        size={size}
        onSize={setSize}
        status={status}
        aside={summary?.unmapped ? words.unmapped(count(summary.unmapped, language)) : null}
        filtered={filtered}
        onClear={() => {
          filter(NO_FILTERS);
        }}
        zone={
          tapped && nameOf(tapped) ? (
            <div className="zone">
              <h2>{nameOf(tapped)}</h2>
              {Object.values(figuresOf(tapped) ?? {}).map((line) => (
                <p key={line}>{line}</p>
              ))}
              <button
                type="button"
                className="button"
                onClick={() => {
                  const id = tapped.level === 'localidad' ? `l${tapped.code}` : tapped.code;
                  choose([id]);
                  setTab('list');
                }}
              >
                {words.seeHomes}
              </button>
            </div>
          ) : (
            <p>{words.tapArea}</p>
          )
        }
      >
        {chosen.length > 0 && (
          <ul className="tags">
            {chosen.map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  className="button"
                  aria-label={words.remove(placeLabel(place))}
                  onClick={() => {
                    filter({ places: filters.places.filter((id) => id !== place.id) });
                  }}
                >
                  {placeLabel(place)} ×
                </button>
              </li>
            ))}
          </ul>
        )}
        {tab === 'list' ? (
          <HomeList
            file={file}
            operation={operation}
            filters={filters}
            bounds={bounds}
            order={order}
            onOrder={setOrder}
            places={places?.places ?? []}
            onOpen={(row) => {
              select({ row });
            }}
          />
        ) : (
          <FilterPanel
            operation={operation}
            filters={filters}
            onChange={filter}
            summary={summary}
            amenities={places?.amenities ?? []}
          />
        )}
      </Sidebar>

      <div className="stage">
        {unsupported ? (
          <p role="alert" className="panel middle">
            {text.noWebgl}
          </p>
        ) : (
          <Suspense fallback={null}>
            <MapView
              basemap={basemapUrl}
              language={language}
              content={content}
              texts={mapTexts}
              homes={homes}
              marker={selected ? marker : null}
              opened={(row) => {
                select({ row });
              }}
              crowded={() => {
                setTab('list');
                setSize((now) => (now === 'closed' ? 'half' : now));
              }}
              start={position}
              focus={focus}
              view={setView}
              hover={setHovered}
              moved={(inView, at) => {
                setBounds(inView);
                setPosition(at);
              }}
              picked={(area) => {
                // On a phone a tap says what the area is; the sheet has the rest.
                if (!window.matchMedia(PHONE).matches) return false;
                setTapped(area);
                setTab('zone');
                if (size === 'closed') setSize('half');
                return true;
              }}
              needBarrios={() => {
                setBarriosRequested(true);
              }}
              baseFailed={() => {
                setBaseFailed(true);
              }}
              unsupported={() => {
                setUnsupported(true);
              }}
            />
          </Suspense>
        )}

        <div className="panel where">
          <strong>{text.levels[view]}</strong>
          {under && nameOf(under) && (
            <p>
              {nameOf(under)}
              {Object.values(figuresOf(under) ?? {}).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
          )}
        </div>

        <div className="panel options">
          <Choice
            label={text.priceLabel}
            value={metric}
            options={[
              ['total', text.total],
              ['perM2', text.perM2],
            ]}
            onChange={(value) => {
              set('metric', value);
            }}
          />
          <Choice
            label={text.colorsLabel}
            value={scale}
            options={[
              ['default', text.scaleDefault],
              ['blueRed', text.scaleBlueRed],
            ]}
            onChange={(value) => {
              set('scale', value);
            }}
          />
        </div>

        {failed ? (
          <div role="alert" className="panel middle">
            <p>{text.failed}</p>
            <button type="button" className="button" onClick={retry}>
              {messages.retry}
            </button>
          </div>
        ) : (
          !content && (
            <p role="status" className="panel middle">
              {text.loading}
            </p>
          )
        )}
        {baseFailed && (
          <p role="status" className="panel notice">
            {text.baseFailed}
          </p>
        )}
        {barriosFailed && view !== 'localidad' && (
          <div role="status" className="panel notice">
            <p>{text.barriosFailed}</p>
            <button type="button" className="button" onClick={retryBarrios}>
              {messages.retry}
            </button>
          </div>
        )}
        {release && between && (
          <Legend
            title={fit ? text.fitTitle : price}
            limits={between[level]}
            colors={colors}
            release={release}
            note={fit ? null : text.approximateNote(release.minimum)}
            write={(value) => (fit ? count(value, language) : shortMoney(value, language))}
            hatched={fit ? text.none : text.tooFew(release.minimum)}
          />
        )}
      </div>

      {selected && (
        <DetailPanel
          selection={selected}
          operation={operation}
          onResolved={(id) => {
            resolve(id, selected.row);
          }}
          onLocated={setMarker}
          onClose={() => {
            select(null);
          }}
          onBarrio={(code) => {
            select(null);
            choose([code]);
          }}
          page={(id) => (
            <Link
              to={`${inLanguage('/aviso', language)}/${id}${operation === 'sale' ? '?op=venta' : ''}`}
            >
              {messages.detail.page}
            </Link>
          )}
        />
      )}
    </>
  );
}
