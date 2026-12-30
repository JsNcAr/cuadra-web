/** The open home beside the map, or over its lower part on a phone. */
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { Operation } from '../../data/figures';
import { useMessages } from '../../i18n/messages';
import { HomeDetail } from './HomeDetail';
import { useHome, type Selection } from './useHome';

interface Props {
  selection: Selection;
  operation: Operation;
  /** Its identifier is known, for the address to hold. */
  onResolved: (id: string) => void;
  onLocated: (at: { longitude: number; latitude: number } | null) => void;
  onClose: () => void;
  onBarrio: (code: string) => void;
  /** A link to its own page. */
  page: (id: string) => ReactNode;
}

export function DetailPanel(props: Props) {
  const { selection, operation, onResolved, onLocated } = props;
  const text = useMessages().detail;
  const home = useHome(selection, operation);
  const heading = useRef<HTMLHeadingElement>(null);

  // Where the reader was, to go back there on closing.
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const at = document.activeElement;
    if (at instanceof HTMLElement && at !== document.body && at !== heading.current) {
      opener.current = at;
    }
    heading.current?.focus();
  }, [selection.row, selection.id]);

  const { onClose } = props;
  const close = useCallback(() => {
    // The list may have moved on since; the map is then the nearest place.
    const back = opener.current?.isConnected
      ? opener.current
      : document.querySelector<HTMLElement>('.maplibregl-canvas');
    onClose();
    back?.focus();
  }, [onClose]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      // Full screen and the search box have their own use for Escape.
      const busy = !!document.fullscreenElement || event.target instanceof HTMLInputElement;
      if (event.key === 'Escape' && !busy) close();
    };
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('keydown', escape);
    };
  }, [close]);

  const { id } = home;
  useEffect(() => {
    if (id && !selection.id) onResolved(id);
  });

  const longitude = home.listing ? home.listing.longitude : (home.facts?.longitude ?? null);
  const latitude = home.listing ? home.listing.latitude : (home.facts?.latitude ?? null);
  useEffect(() => {
    onLocated(longitude === null || latitude === null ? null : { longitude, latitude });
  }, [longitude, latitude, onLocated]);

  return (
    <aside className="detail" aria-labelledby="detail-title">
      <div className="detail-bar">
        <h2 id="detail-title" ref={heading} tabIndex={-1}>
          {text.title}
        </h2>
        <button type="button" className="button" onClick={close}>
          {text.close}
        </button>
      </div>
      <div className="detail-body">
        <HomeDetail home={home} operation={operation} onBarrio={props.onBarrio} />
        {id && <p>{props.page(id)}</p>}
      </div>
    </aside>
  );
}
