/** The pages of the site. What is chosen on one stays chosen on the next. */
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

  return (
    // A new one on each page, so that it closes on arrival.
    <details className="menu" key={pathname}>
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
