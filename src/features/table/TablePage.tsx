/** The map's figures as a sortable table (WR-32), under the same filters. */
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { activeFilters } from '../../data/filters';
import type { Level } from '../../data/figures';
import { count, fullMoney, LOCALE } from '../../i18n/format';
import { inLanguage, useLanguage, useMessages } from '../../i18n/messages';
import { Choice } from '../map/Choice';
import { SOLID } from '../map/describe';
import { useData } from '../map/useData';
import { useViewState } from '../map/useViewState';
import { sortRows, tableRows, type Column } from './rows';

const COLUMNS: Column[] = ['name', 'within', 'homes', 'total', 'perM2'];

export function TablePage() {
  const messages = useMessages();
  const text = messages.table;
  const language = useLanguage();
  const { operation, filters } = useViewState();
  const [params, setParams] = useSearchParams();
  const level: Level = params.get('nivel') === 'barrio' ? 'barrio' : 'localidad';
  const [sort, setSort] = useState<{ column: Column; descending: boolean }>({
    column: 'name',
    descending: false,
  });
  const { release, summary, places, failed, retry } = useData(operation, filters, {
    zones: false,
  });

  const rows = useMemo(
    () =>
      release && summary && places
        ? tableRows(places.places, summary.figures, level, release.minimum)
        : null,
    [release, summary, places, level],
  );
  const sorted = rows && sortRows(rows, sort.column, sort.descending);
  const columns = COLUMNS.filter((c) => c !== 'within' || level === 'barrio');
  const headings: Record<Column, string> = {
    name: messages.map.levels[level],
    within: text.within,
    homes: text.homes,
    total: messages.map[operation],
    perM2: messages.map.pricePerM2,
  };

  return (
    <>
      <h1>{text.title}</h1>
      {release && (
        <p>
          {messages.map.dataFrom}{' '}
          {release.date.toLocaleDateString(LOCALE[language], {
            dateStyle: 'long',
            timeZone: 'America/Bogota',
          })}
          . {text.note(release.minimum)}
          {activeFilters(filters).length > 0 && ` ${text.filtered}`}{' '}
          <Link to={inLanguage('/metodologia', language)}>{messages.method}</Link>
        </p>
      )}
      <Choice
        label={text.level}
        value={level}
        options={[
          ['localidad', messages.map.levels.localidad],
          ['barrio', messages.map.levels.barrio],
        ]}
        onChange={(value) => {
          const next = new URLSearchParams(params);
          if (value === 'barrio') next.set('nivel', value);
          else next.delete('nivel');
          setParams(next, { replace: true });
        }}
      />
      {failed ? (
        <div role="alert">
          <p>{messages.map.failed}</p>
          <button type="button" className="button" onClick={retry}>
            {messages.retry}
          </button>
        </div>
      ) : !sorted ? (
        <p role="status">{messages.map.loading}</p>
      ) : (
        // Wide tables scroll on their own, by keyboard too.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div className="table-scroll" tabIndex={0} role="region" aria-label={text.title}>
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    aria-sort={
                      sort.column !== column
                        ? undefined
                        : sort.descending
                          ? 'descending'
                          : 'ascending'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSort({
                          column,
                          descending: sort.column === column && !sort.descending,
                        });
                      }}
                    >
                      {headings[column]}
                      {sort.column === column && (
                        <span aria-hidden="true">{sort.descending ? ' ↓' : ' ↑'}</span>
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => {
                const about = row.homes < SOLID ? '≈ ' : '';
                const money = (value: number | null) =>
                  value === null ? text.tooFew : `${about}${fullMoney(value, language)}`;
                return (
                  <tr key={row.id}>
                    <th scope="row">{row.name}</th>
                    {level === 'barrio' && <td className="words">{row.within}</td>}
                    <td>{count(row.homes, language)}</td>
                    <td>{money(row.total)}</td>
                    <td>{money(row.perM2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
