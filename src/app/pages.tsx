import { Link } from 'react-router';
import { inLanguage, useLanguage, useMessages } from '../i18n/messages';

export function NotFound() {
  const text = useMessages();
  const language = useLanguage();
  return (
    <>
      <h1>{text.notFound.heading}</h1>
      <Link className="button" to={inLanguage('/', language)}>
        {text.notFound.back}
      </Link>
    </>
  );
}
