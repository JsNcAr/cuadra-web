import { Link } from 'react-router';
import { inLanguage, useLanguage } from '../../i18n/messages';
import { how } from './how';
import { Prose, Sections } from './Text';

export function Component() {
  const language = useLanguage();
  const text = how[language];
  return (
    <Prose title={text.title}>
      <p>{text.intro}</p>
      <Sections sections={text.sections} />
      <p>
        {text.code} <a href="https://github.com/JsNcAr/cuadra-api">cuadra-api</a>
        {' · '}
        <a href="https://github.com/JsNcAr/cuadra-web">cuadra-web</a>
      </p>
      <p>
        <Link to={inLanguage('/metodologia', language)}>{text.more}</Link>
      </p>
    </Prose>
  );
}
