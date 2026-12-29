import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { OperationSwitch } from '../features/map/OperationSwitch';
import { inLanguage, LanguageContext, messages, type Language } from '../i18n/messages';
import { SettingsGate } from './SettingsGate';

export function Layout({ language }: { language: Language }) {
  const { pathname, search } = useLocation();
  const text = messages[language];
  const other: Language = language === 'es' ? 'en' : 'es';
  const onMap = inLanguage(pathname, 'es') === '/';

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = text.title;
  }, [language, text]);

  return (
    <LanguageContext value={language}>
      <div className="page">
        <header className="bar">
          <Link className="brand" to={inLanguage('/', language)}>
            Cuadra
          </Link>
          {onMap && <OperationSwitch />}
          <Link className="button" lang={other} to={inLanguage(pathname, other) + search}>
            {text.otherLanguage}
          </Link>
        </header>
        <main className={onMap ? 'stage' : 'content'}>
          <SettingsGate>
            <Outlet />
          </SettingsGate>
        </main>
      </div>
    </LanguageContext>
  );
}
