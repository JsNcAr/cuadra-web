import { useId, useState } from 'react';
import { ApiError, isPortalLink } from '../../data/api';
import type { Place } from '../../data/query';
import { useMessages } from '../../i18n/messages';
import { placeLabel, plain } from './places';

interface Props {
  places: Place[];
  chosen: string[];
  onChoose: (id: string) => void;
  /** Opens the advert a pasted link names; false when there is none. */
  onLink: (link: string) => Promise<boolean>;
}

/** A box that offers barrios and localidades as their names are typed (WR-04). */
export function PlaceSearch({ places, chosen, onChoose, onLink }: Props) {
  const messages = useMessages();
  const text = messages.filters;
  const [problem, setProblem] = useState<'notFound' | 'unavailable' | 'busy' | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useId();
  const wanted = plain(query.trim());
  const found = wanted
    ? places
        .filter((p) => !chosen.includes(p.id))
        .map((place) => ({ place, label: placeLabel(place) }))
        .filter(({ label }) => plain(label).includes(wanted))
        // Names that start with it come first.
        .sort(
          (a, b) =>
            Number(!plain(a.label).startsWith(wanted)) - Number(!plain(b.label).startsWith(wanted)),
        )
        .slice(0, 8)
    : [];

  const link = isPortalLink(query) ? query.trim() : null;
  const follow = async () => {
    try {
      if (await onLink(link ?? '')) setQuery('');
      else setProblem('notFound');
    } catch (error) {
      setProblem(error instanceof ApiError && error.status === 429 ? 'busy' : 'unavailable');
    }
  };

  const choose = (id: string) => {
    onChoose(id);
    setQuery('');
  };

  return (
    <div className="search">
      <input
        type="search"
        role="combobox"
        aria-label={text.search}
        aria-expanded={found.length > 0 || !!link}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={found.length ? `${list}-${active}` : undefined}
        placeholder={text.searchHint}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setProblem(null);
          setActive(0);
        }}
        onKeyDown={(event) => {
          const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
          if (step && found.length) {
            event.preventDefault();
            setActive((active + step + found.length) % found.length);
          } else if (event.key === 'Enter' && link) {
            void follow();
          } else if (event.key === 'Enter') {
            const at = found[active];
            if (at) choose(at.place.id);
          } else if (event.key === 'Escape') {
            setQuery('');
          }
        }}
      />
      <ul id={list} role="listbox" aria-label={text.search} hidden={!found.length}>
        {found.map(({ place, label }, i) => (
          <li
            key={place.id}
            id={`${list}-${i}`}
            role="option"
            aria-selected={i === active}
            // Before the box loses focus.
            onMouseDown={(event) => {
              event.preventDefault();
              choose(place.id);
            }}
          >
            {label}
          </li>
        ))}
      </ul>
      {link && (
        <div className="suggestion">
          {problem ? (
            <p role="alert">{messages.detail[problem]}</p>
          ) : (
            <button
              type="button"
              className="button"
              onClick={() => {
                void follow();
              }}
            >
              {messages.detail.openLink}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
