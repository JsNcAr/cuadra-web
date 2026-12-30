import { useCallback, useEffect, useRef } from 'react';
import type { Summary } from '../../data/query';
import type { Filters } from '../../data/filters';
import type { Operation } from '../../data/figures';
import { fullMoney, shortMoney } from '../../i18n/format';
import { useLanguage, useMessages } from '../../i18n/messages';
import { Choice } from '../map/Choice';
import { BudgetSlider } from './BudgetSlider';
import { Histogram } from './Histogram';

interface Props {
  operation: Operation;
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
  summary: Summary | undefined;
  amenities: string[];
}

const AREAS = [0, 40, 60, 90];
const MINIMUMS = { bedrooms: [0, 1, 2, 3, 4], bathrooms: [0, 1, 2, 3], parking: [0, 1, 2] };
const STATIONS = [0, 500, 1000];

export function FilterPanel({ operation, filters, onChange, summary, amenities }: Props) {
  const messages = useMessages();
  const text = messages.filters;
  const language = useLanguage();
  const { from, to, bins } = summary?.histogram ?? { from: 0, to: 0, bins: [] };
  const share = filters.max === null ? 1 : Math.min(1, (filters.max - from) / (to - from || 1));
  const round = operation === 'rent' ? 50_000 : 5_000_000;
  const label = operation === 'rent' ? text.budget : text.price;

  // The latest handler, so that a new one does not restart the slider's pause.
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const setMax = useCallback((max: number | null) => {
    change.current({ max });
  }, []);

  const bound = (key: 'min' | 'max', name: string) => (
    <label>
      {name}
      <input
        // A new value from elsewhere replaces what is in the field.
        key={`${operation} ${filters[key] ?? ''}`}
        type="number"
        inputMode="numeric"
        min="0"
        step={round}
        defaultValue={filters[key] ?? ''}
        onBlur={(event) => {
          onChange({ [key]: Number(event.target.value) || null });
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
    </label>
  );

  const minimum = (key: keyof typeof MINIMUMS) => (
    <fieldset>
      <legend>{text[key]}</legend>
      <Choice
        label={text[key]}
        value={String(filters[key])}
        options={MINIMUMS[key].map((n) => [String(n), n ? `${n}+` : text.any] as const)}
        onChange={(value) => {
          onChange({ [key]: Number(value) });
        }}
      />
    </fieldset>
  );

  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  return (
    <div className="filters">
      <fieldset>
        <legend>
          {label}
          {filters.max !== null && `: ≤ ${fullMoney(filters.max, language)}`}
        </legend>
        <Histogram bins={bins} until={share} />
        <BudgetSlider
          key={operation}
          label={label}
          from={from}
          to={to}
          round={round}
          value={filters.max}
          onChange={setMax}
          write={(value) => shortMoney(value, language)}
        />
        <div className="bounds">
          {bound('min', text.from)}
          {bound('max', text.to)}
        </div>
      </fieldset>

      <fieldset>
        <legend>{text.area}</legend>
        <Choice
          label={text.area}
          value={String(filters.area)}
          options={AREAS.map((n) => [String(n), n ? `${n} m²` : text.anyArea] as const)}
          onChange={(value) => {
            onChange({ area: Number(value) });
          }}
        />
      </fieldset>
      {minimum('bedrooms')}
      {minimum('bathrooms')}
      {minimum('parking')}

      <fieldset>
        <legend>{text.stratum}</legend>
        <div className="choice">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              className="button"
              aria-pressed={filters.stratum.includes(n)}
              onClick={() => {
                onChange({ stratum: toggle(filters.stratum, n).sort() });
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{text.station}</legend>
        <Choice
          label={text.station}
          value={String(filters.station)}
          options={STATIONS.map(
            (n) =>
              [String(n), !n ? text.anyDistance : n < 1000 ? `${n} m` : `${n / 1000} km`] as const,
          )}
          onChange={(value) => {
            onChange({ station: Number(value) });
          }}
        />
      </fieldset>

      <details>
        <summary>{text.more}</summary>
        {amenities.map((name) => (
          <label key={name} className="check">
            <input
              type="checkbox"
              checked={filters.amenities.includes(name)}
              onChange={() => {
                onChange({ amenities: toggle(filters.amenities, name).sort() });
              }}
            />
            {(messages.amenities as Record<string, string>)[name] ?? name}
          </label>
        ))}
        <label className="check">
          <input
            type="checkbox"
            checked={filters.past}
            onChange={() => {
              onChange({ past: !filters.past });
            }}
          />
          {text.past}
        </label>
      </details>
    </div>
  );
}
