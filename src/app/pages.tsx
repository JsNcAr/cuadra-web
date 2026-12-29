import { Link } from 'react-router';
import { inLanguage, useLanguage, useMessages } from '../i18n/messages';

export function Home() {
  const text = useMessages();
  return (
    <>
      <h1>{text.home.heading}</h1>
      <p>{text.home.soon}</p>
    </>
  );
}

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
