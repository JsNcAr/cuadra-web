import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState } from 'react';
import { limits, stepOf, type Level } from '../../data/figures';
import { loadFigures } from '../../data/loadFigures';
import { zoneName } from '../../data/names';
import { loadCurrent, loadRelease, loadZones } from '../../data/release';
import { useSettings } from '../../app/settingsContext';
import { useLanguage, useMessages } from '../../i18n/messages';
import { SCALES } from '../../map/colors';
import type { ViewLevel } from '../../map/levels';
import { Choice } from './Choice';
import { captions, describe } from './describe';
import { Legend } from './Legend';
import { useViewState } from './useViewState';

const MapView = lazy(() => import('./MapView'));

export function MapPage() {
  const { filesUrl, basemapUrl } = useSettings();
  const messages = useMessages();
  const text = messages.map;
  const language = useLanguage();
  const { operation, metric, scale, set } = useViewState();
  const [view, setView] = useState<ViewLevel>('localidad');
  const [hovered, setHovered] = useState<{ level: Level; code: string } | null>(null);
  const [baseFailed, setBaseFailed] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  // Release files never change under their name; only which one is current does.
  const current = useQuery({
    queryKey: ['current', filesUrl],
    queryFn: ({ signal }) => loadCurrent(filesUrl, signal),
  });
  const name = current.data;
  // The figures and outlines do not wait for this one.
  const release = useQuery({
    queryKey: ['release', name],
    queryFn: ({ signal }) => loadRelease(filesUrl, name ?? '', signal),
    enabled: !!name,
    staleTime: Infinity,
  });
  const zones = useQuery({
    queryKey: ['zones', name],
    queryFn: ({ signal }) => loadZones(filesUrl, name ?? '', signal),
    enabled: !!name,
    staleTime: Infinity,
  });
  const figures = useQuery({
    queryKey: ['figures', name, operation],
    queryFn: ({ signal }) => loadFigures(`${filesUrl}/${name}/map_${operation}.json`, signal),
    enabled: !!name,
    staleTime: Infinity,
  });

  const minimum = release.data?.minimum ?? 0;
  const between = useMemo(
    () => (figures.data ? limits(figures.data, metric, minimum, SCALES[scale].length) : []),
    [figures.data, metric, minimum, scale],
  );
  const content = useMemo(() => {
    if (!zones.data || !figures.data || !minimum) return null;
    const steps = (level: Level) =>
      Object.fromEntries(
        Object.entries(figures.data[level]).map(([code, zone]) => [
          code,
          zone.homes >= minimum ? stepOf(zone[metric], between) : -1,
        ]),
      );
    return {
      zones: zones.data,
      steps: { localidad: steps('localidad'), barrio: steps('barrio') },
      captions: captions(zones.data, figures.data, { metric, minimum }, language),
      colors: SCALES[scale],
    };
  }, [zones.data, figures.data, metric, minimum, between, language, scale]);

  const queries = [current, release, zones, figures];
  const failed = queries.some((query) => query.isError);
  // An area of the level left behind by zooming is not under the pointer any more.
  const area =
    hovered && (hovered.level === 'localidad') === (view === 'localidad') ? hovered : null;
  const zone =
    area && zones.data?.[area.level].features.find((f) => f.properties.code === area.code);
  const price = metric === 'perM2' ? text.pricePerM2 : text[operation];

  return (
    <>
      <h1 className="hidden">{messages.home.heading}</h1>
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
            texts={text.controls}
            view={setView}
            hover={setHovered}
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
        {area && zone && figures.data && (
          <p>
            {zoneName(area.level, area.code, zone.properties.name)}
            {Object.values(
              describe(area, figures.data, { metric, operation, minimum }, text, language),
            ).map((line) => (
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
          <button
            type="button"
            className="button"
            onClick={() => {
              for (const query of queries) {
                if (query.isError) void query.refetch();
              }
            }}
          >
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
      {release.data && figures.data && (
        <Legend title={price} limits={between} colors={SCALES[scale]} release={release.data} />
      )}
    </>
  );
}
