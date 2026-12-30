/** The pages of the site. What is chosen on one stays chosen on the next. */
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { inLanguage, useLanguage, useMessages } from '../i18n/messages';

export function Menu() {
  const text = useMessages().menu;
  const language = useLanguage();
  const { pathname, search } = useLocation();
  const kept = new URLSearchParams(search);
  for (const name of ['casa', 'fila', 'nivel']) kept.delete(name);
  const pages = [
    ['/', text.map],
    ['/tabla', text.table],
    ['/como-funciona', text.how],
    ['/metodologia', text.method],
    ['/datos', text.data],
  ] as const;

  const menu = useRef<HTMLDetailsElement>(null);
  // Closed by Escape, and by going elsewhere with the pointer or the keyboard.
  useEffect(() => {
    const close = (event: Event) => {
      const at = menu.current;
      if (!at?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return;
        // The open home must not take the same key.
        event.stopPropagation();
        at.querySelector('summary')?.focus();
      } else if (event.target instanceof Node && at.contains(event.target)) return;
      at.open = false;
    };
    const events = ['keydown', 'pointerdown', 'focusin'] as const;
    for (const type of events) document.addEventListener(type, close);
    return () => {
      for (const type of events) document.removeEventListener(type, close);
    };
  }, []);

  return (
    // A new one on each page, so that it closes on arrival.
    <details className="menu" key={pathname} ref={menu}>
      <summary className="button">{text.label}</summary>
      <nav aria-label={text.label}>
        {pages.map(([path, name]) => (
          <Link
            key={path}
            to={{ pathname: inLanguage(path, language), search: kept.toString() }}
            aria-current={inLanguage(pathname, 'es') === path ? 'page' : undefined}
          >
            {name}
          </Link>
        ))}
      </nav>
    </details>
  );
}
