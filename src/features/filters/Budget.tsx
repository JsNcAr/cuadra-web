/** The budget or price range: a slider over a histogram, and exact fields. */
import { useEffect, useRef, useState } from 'react';
import type { Operation } from '../../data/figures';
import type { Filters } from '../../data/filters';
import type { Summary } from '../../data/query';
import { fullMoney } from '../../i18n/format';
import { useLanguage, useMessages } from '../../i18n/messages';
import { Histogram } from './Histogram';

const STEPS = 100;
/** Long enough to drag past; a browser refuses an address rewritten on every step. */
const PAUSE = 150;

interface Props {
  operation: Operation;
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
  histogram: Summary['histogram'] | undefined;
}

export function Budget({ operation, filters, onChange, histogram }: Props) {
  const text = useMessages().filters;
  const language = useLanguage();
  const { from, to, bins } = histogram ?? { from: 0, to: 0, bins: [] };
  const round = operation === 'rent' ? 50_000 : 5_000_000;
  const label = operation === 'rent' ? text.budget : text.price;

  // Where the thumb is while it has not been applied.
  const [draft, setDraft] = useState<number | null>(null);
  const amountAt = (step: number) =>
    step >= STEPS ? null : Math.round((from + ((to - from) * step) / STEPS) / round) * round;
  // What the thumb says now, ahead of the map.
  const max = draft === null ? filters.max : amountAt(draft);
  const step =
    draft ??
    (filters.max === null
      ? STEPS
      : Math.round(Math.min(1, (filters.max - from) / (to - from || 1)) * STEPS));

  // The latest handler, so that a new one does not restart the pause.
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  useEffect(() => {
    if (draft === null) return;
    const timer = setTimeout(() => {
      change.current({ max });
      setDraft(null);
    }, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [draft, max]);

  const bound = (key: 'min' | 'max', name: string, value: number | null) => (
    <label>
      {name}
      <input
        // A new value from elsewhere replaces what is in the field.
        key={`${operation} ${value ?? ''}`}
        type="number"
        inputMode="numeric"
        min="0"
        step={round}
        defaultValue={value ?? ''}
        onBlur={(event) => {
          onChange({ [key]: Number(event.target.value) || null });
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
    </label>
  );

  return (
    <fieldset>
      <legend>
        {label}
        {max !== null && `: ≤ ${fullMoney(max, language)}`}
      </legend>
      <Histogram bins={bins} until={step / STEPS} />
      <input
        type="range"
        aria-label={label}
        aria-valuetext={fullMoney(max ?? to, language)}
        min="0"
        max={STEPS}
        value={step}
        onChange={(event) => {
          setDraft(Number(event.target.value));
        }}
      />
      <div className="bounds">
        {bound('min', text.from, filters.min)}
        {bound('max', text.to, max)}
      </div>
    </fieldset>
  );
}
