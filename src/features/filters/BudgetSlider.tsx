import { useEffect, useState } from 'react';

const STEPS = 100;
/** Long enough to drag past; a browser refuses an address rewritten on every step. */
const PAUSE = 150;

interface Props {
  label: string;
  from: number;
  to: number;
  round: number;
  /** Null for no limit, which is the right end. */
  value: number | null;
  onChange: (value: number | null) => void;
  write: (value: number) => string;
}

export function BudgetSlider({ label, from, to, round, value, onChange, write }: Props) {
  const stepOf = (of: number | null) =>
    of === null ? STEPS : Math.round(Math.min(1, (of - from) / (to - from || 1)) * STEPS);
  // Where the thumb is while it has not been applied.
  const [draft, setDraft] = useState<number | null>(null);
  const step = draft ?? stepOf(value);
  const amount = Math.round((from + ((to - from) * step) / STEPS) / round) * round;

  useEffect(() => {
    if (draft === null) return;
    const timer = setTimeout(() => {
      onChange(draft >= STEPS ? null : amount);
      setDraft(null);
    }, PAUSE);
    return () => {
      clearTimeout(timer);
    };
  }, [draft, amount, onChange]);

  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={write(step >= STEPS ? to : amount)}
      min="0"
      max={STEPS}
      value={step}
      onChange={(event) => {
        setDraft(Number(event.target.value));
      }}
    />
  );
}
