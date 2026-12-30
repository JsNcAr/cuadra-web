import { useState } from 'react';
import type { Filters } from '../../data/filters';
import type { Operation } from '../../data/figures';
import { ORDERS, type Bounds, type Order, type Place } from '../../data/query';
import { count, fullMoney } from '../../i18n/format';
import { useLanguage, useMessages } from '../../i18n/messages';
import { placeLabel } from '../filters/places';
import { useHomes } from '../map/useData';

const PAGE = 50;

interface Props {
  file: string | null;
  operation: Operation;
  filters: Filters;
  bounds: Bounds | null;
  order: Order;
  onOrder: (order: Order) => void;
  places: Place[];
  onOpen: (row: number) => void;
}

/** The matching homes in the view (WR-09), one row each (WR-11). */
export function HomeList({
  file,
  operation,
  filters,
  bounds,
  order,
  onOrder,
  places,
  onOpen,
}: Props) {
  const messages = useMessages();
  const text = messages.list;
  const language = useLanguage();
  const [limit, setLimit] = useState(PAGE);
  const homes = useHomes(file, filters, bounds, order, limit);
  const rows = homes.data?.rows ?? [];
  const total = homes.data?.total ?? 0;
  const names = new Map(places.map((p) => [p.id, placeLabel(p)]));
  const more = () => {
    if (rows.length < total) setLimit(rows.length + PAGE);
  };

  return (
    <div className="list">
      <label>
        {text.order}{' '}
        <select
          value={order}
          onChange={(event) => {
            setLimit(PAGE);
            onOrder(event.target.value as Order);
          }}
        >
          {ORDERS.map((value) => (
            <option key={value} value={value}>
              {text.orders[value]}
            </option>
          ))}
        </select>
      </label>
      {homes.isError && (
        <p role="alert">
          {text.failed}{' '}
          <button
            type="button"
            className="button"
            onClick={() => {
              void homes.refetch();
            }}
          >
            {messages.retry}
          </button>
        </p>
      )}
      {!homes.data && !homes.isError && <p role="status">{text.loading}</p>}
      {homes.data && <p>{total ? text.inView(count(total, language), total === 1) : text.none}</p>}
      <ul
        // Keyboard users scroll it too.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={messages.filters.tabs.list}
        onScroll={({ currentTarget: at }) => {
          if (at.scrollHeight - at.scrollTop - at.clientHeight < 200 && !homes.isFetching) more();
        }}
      >
        {rows.map((home) => (
          <li key={home.id}>
            <button
              type="button"
              onClick={() => {
                onOpen(home.row);
              }}
            >
              <strong>
                {fullMoney(home.cost, language)}
                {operation === 'rent' && messages.map.perMonth}
              </strong>
              <span>
                {[
                  `${Math.round(home.area)} m²`,
                  home.bedrooms !== null && text.bedrooms(home.bedrooms),
                  home.stratum !== null && text.stratum(home.stratum),
                  home.barrio && names.get(home.barrio),
                  !home.statesFee && text.noFee,
                  home.adverts > 1 && text.adverts(home.adverts),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </button>
          </li>
        ))}
        {rows.length < total && (
          <li>
            <button type="button" className="button" onClick={more}>
              {text.more}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
