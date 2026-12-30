import { Link } from 'react-router';
import type { Release } from '../../data/release';
import { inLanguage, useLanguage, useMessages } from '../../i18n/messages';

interface Props {
  title: string;
  /** The limits between the steps. */
  limits: number[];
  colors: readonly string[];
  release: Release;
  /** What a mark in the labels means, if any is in use. */
  note: string | null;
  /** How a limit is written: money, or a number of homes. */
  write: (value: number) => string;
  /** What the hatching means. */
  hatched: string;
}

/** Colour swatches are SVG, because inline styles are not allowed. */
function Swatch({ color }: { color?: string | undefined }) {
  return (
    <svg className="swatch" viewBox="0 0 8 8" preserveAspectRatio="none" aria-hidden="true">
      {color ? (
        <rect width="8" height="8" fill={color} />
      ) : (
        <path d="M-2 2L2-2M0 8L8 0M6 10L10 6" stroke="currentColor" strokeWidth="1.5" />
      )}
    </svg>
  );
}

export function Legend({ title, limits, colors, release, note, write, hatched }: Props) {
  const messages = useMessages();
  const text = messages.map;
  const language = useLanguage();
  const date = release.date.toLocaleDateString(language === 'es' ? 'es-CO' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'America/Bogota',
  });

  return (
    <section className="panel legend" aria-label={title}>
      <p>
        <strong>{title}</strong> {note && <span>{note}</span>}{' '}
        <span>
          {text.dataFrom} {date}
        </span>{' '}
        <Link to={inLanguage('/metodologia', language)}>{messages.method}</Link>
      </p>
      <div className="key">
        {/* One bar; each price stands where its colour gives way to the next. */}
        <ol className="scale">
          {colors.map((color, i) => {
            const limit = limits[i];
            return (
              <li key={color}>
                <Swatch color={color} />
                {limit !== undefined && <span className="limit">{write(limit)}</span>}
              </li>
            );
          })}
        </ol>
        <p className="few">
          <Swatch />
          {hatched}
        </p>
      </div>
    </section>
  );
}
