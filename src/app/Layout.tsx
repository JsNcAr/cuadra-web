import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { OperationSwitch } from '../features/map/OperationSwitch';
import { inLanguage, LanguageContext, messages, type Language } from '../i18n/messages';
import { Menu } from './Menu';
import { PAGES } from './pageText';
import { SettingsGate } from './SettingsGate';

export function Layout({ language }: { language: Language }) {
  const { pathname, search } = useLocation();
  const text = messages[language];
  const other: Language = language === 'es' ? 'en' : 'es';
  const onMap = inLanguage(pathname, 'es') === '/';
  const onTable = inLanguage(pathname, 'es') === '/tabla';
  // The map page puts its search box in the bar.
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    // Only the fixed pages have a title of their own.
    const path = inLanguage(pathname, 'es');
    const other = path.startsWith('/aviso/') ? text.detail.title : text.notFound.heading;
    document.title = PAGES[path]?.[language].title ?? `${other} · Cuadra`;
  }, [language, text, pathname]);

  return (
    <LanguageContext value={language}>
      <div className="page">
        <header className="bar">
          <Link className="brand" to={inLanguage('/', language)}>
            Cuadra
          </Link>
          {(onMap || onTable) && <OperationSwitch />}
          {onMap && <div className="bar-slot" ref={setSlot} />}
          <Link className="button" lang={other} to={inLanguage(pathname, other) + search}>
            {text.otherLanguage}
          </Link>
          <Menu />
        </header>
        <main className={onMap ? 'work' : 'content'}>
          <SettingsGate>
            <Outlet context={slot} />
          </SettingsGate>
        </main>
      </div>
    </LanguageContext>
  );
}
