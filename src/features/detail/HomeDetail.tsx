/** Everything about one home (WR-20 to WR-25), in a panel or a page. */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError, type ListingDetail } from '../../data/api';
import type { Operation } from '../../data/figures';
import { zoneName } from '../../data/names';
import { count, fullMoney, LOCALE } from '../../i18n/format';
import { inLanguage, useLanguage, useMessages } from '../../i18n/messages';
import type { Home } from './useHome';

const PORTALS: Record<string, string> = {
  'fincaraiz.com.co': 'Finca Raíz',
  'metrocuadrado.com': 'Metrocuadrado',
};

function portalOf(url: string): string {
  const host = URL.parse(url)?.hostname.replace(/^www\./, '') ?? '';
  return PORTALS[host] ?? host;
}

interface Props {
  home: Home;
  operation: Operation;
  /** Shows the homes of a barrio on the map. */
  onBarrio: (code: string) => void;
}

export function HomeDetail({ home, operation, onBarrio }: Props) {
  const messages = useMessages();
  const text = messages.detail;
  const language = useLanguage();
  const { listing, facts, adverts, usual } = home;
  const money = (value: number) => fullMoney(value, language);
  const known = <T,>(value: T | null | undefined, write: (value: T) => ReactNode = String) =>
    value === null || value === undefined ? text.unknown : write(value);

  // What the API says, or meanwhile what the map file does.
  const price =
    (operation === 'rent' ? listing?.rent_price_cop : listing?.sale_price_cop) ??
    facts?.price ??
    null;
  const fee = operation === 'rent' ? (listing?.admin_fee_cop ?? null) : null;
  const area = listing?.area_m2 ?? facts?.area ?? null;
  const perM2 = price && area ? Math.round(price / area) : null;
  const barrio = listing?.barrio ? zoneName('barrio', '', listing.barrio) : null;
  const amenities = listing?.amenities ?? facts?.amenities ?? [];
  const names = messages.amenities as Record<string, string>;

  const error = home.error;
  const problem = !error
    ? null
    : error instanceof ApiError && error.status === 404
      ? text.gone
      : error instanceof ApiError && error.status === 429
        ? text.busy
        : text.unavailable;

  return (
    <div className="home">
      {listing && !listing.is_active && <p className="warning">{text.gone}</p>}
      {problem && (
        <p role="alert">
          {problem}{' '}
          {problem !== text.gone && (
            <button type="button" className="button" onClick={home.retry}>
              {messages.retry}
            </button>
          )}
        </p>
      )}
      {home.loading && <p role="status">{text.loading}</p>}

      {price !== null && (
        <p className="price">
          <strong>
            {money(price + (fee ?? 0))}
            {operation === 'rent' && messages.map.perMonth}
          </strong>
          {operation === 'rent' && listing && (
            <span>{fee === null ? text.noFee : text.fee(money(fee))}</span>
          )}
        </p>
      )}

      {adverts.map((advert) =>
        advert.url ? (
          <a
            key={advert.id}
            className="button advert"
            href={advert.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {text.advert(portalOf(advert.url))}
          </a>
        ) : null,
      )}

      {listing && (listing.quality_flags.length > 0 || listing.data_conflicts.length > 0) && (
        <Warnings listing={listing} operation={operation} />
      )}

      <dl>
        <dt>{text.area}</dt>
        <dd>{known(area, (a) => `${count(Math.round(a), language)} m²`)}</dd>
        <dt>{text.bedrooms}</dt>
        <dd>{known(listing ? listing.bedrooms : facts?.bedrooms)}</dd>
        <dt>{text.bathrooms}</dt>
        <dd>{known(listing ? listing.bathrooms : facts?.bathrooms)}</dd>
        <dt>{text.parking}</dt>
        <dd>{known(listing ? listing.parking_spaces : facts?.parking)}</dd>
        <dt>{text.stratum}</dt>
        <dd>{known(listing ? listing.stratum : facts?.stratum)}</dd>
        {listing && (
          <>
            <dt>{text.barrio}</dt>
            <dd>
              {known(barrio)}
              {listing.localidad && ` (${zoneName('localidad', '', listing.localidad)})`}
            </dd>
            <dt>{text.address}</dt>
            <dd>{known(listing.address)}</dd>
          </>
        )}
      </dl>

      {listing && (
        <section>
          <h2>{text.perM2}</h2>
          <p>
            <strong>{known(perM2, money)}</strong>
          </p>
          {usual?.status === 'ok' &&
          usual.p25_price_m2_cop !== null &&
          usual.p75_price_m2_cop !== null &&
          barrio &&
          perM2 ? (
            <p>
              {text.usual(barrio, usual.stratum || null)}{' '}
              {`${money(usual.p25_price_m2_cop)} – ${money(usual.p75_price_m2_cop)}.`}{' '}
              <strong>
                {
                  text.verdict[
                    perM2 < usual.p25_price_m2_cop
                      ? 'below'
                      : perM2 > usual.p75_price_m2_cop
                        ? 'above'
                        : 'within'
                  ]
                }
              </strong>
            </p>
          ) : (
            <p>{text.noData}</p>
          )}
          <Link to={inLanguage('/metodologia', language)}>{messages.method}</Link>
        </section>
      )}

      <section>
        <h2>{text.amenities}</h2>
        <p>{amenities.length ? amenities.map((a) => names[a] ?? a).join(', ') : text.unknown}</p>
      </section>

      {listing && (
        <>
          <section>
            <h2>{text.distances}</h2>
            {Object.keys(listing.nearby).length ? (
              <ul>
                {Object.entries(listing.nearby).map(([kind, near]) => (
                  <li key={kind}>
                    {text.places[kind] ?? kind}:{' '}
                    {near.name && `${zoneName('barrio', '', near.name)}, `}
                    {count(near.distance_m, language)} m
                  </li>
                ))}
              </ul>
            ) : (
              <p>{text.unknown}</p>
            )}
          </section>
          <section>
            <h2>{text.history}</h2>
            <ul>
              {listing.price_history
                .filter((point) => point.operation === operation)
                .map((point) => (
                  <li key={point.observed_at}>
                    {new Date(point.observed_at).toLocaleDateString(LOCALE[language], {
                      dateStyle: 'medium',
                      timeZone: 'America/Bogota',
                    })}
                    : {point.price_cop === null ? text.hidden : money(point.price_cop)}
                  </li>
                ))}
            </ul>
          </section>
          {listing.latitude === null ? (
            <p>{text.nowhere}</p>
          ) : (
            listing.geo_precision === 'approximate' && <p>{text.approximate}</p>
          )}
        </>
      )}

      {listing && !listing.is_active && listing.barrio_code && (
        <button
          type="button"
          className="button"
          onClick={() => {
            onBarrio(listing.barrio_code ?? '');
          }}
        >
          {text.sameBarrio}
        </button>
      )}
    </div>
  );
}

function Warnings({ listing, operation }: { listing: ListingDetail; operation: Operation }) {
  const text = useMessages().detail;
  // A flag may name the operation it is about: "rent:price_m2_outlier".
  const flags = listing.quality_flags.flatMap((flag) => {
    const [first = '', second] = flag.split(':');
    if (second === undefined) return text.flags[first] ?? text.flagged;
    return first === operation ? (text.flags[second] ?? text.flagged) : [];
  });
  const fields = listing.data_conflicts.map((field) => text.fields[field] ?? field);
  const all = [...flags, ...(fields.length ? [text.conflict(fields.join(', '))] : [])];
  if (!all.length) return null;
  return (
    <section className="warning">
      <h2>{text.warnings}</h2>
      {all.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}
