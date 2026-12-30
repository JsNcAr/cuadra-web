import { useLanguage } from '../../i18n/messages';
import { method } from './method';
import { Prose, Sections } from './Text';

export function Component() {
  const text = method[useLanguage()];
  return (
    <Prose title={text.title}>
      <Sections sections={text.sections} />
    </Prose>
  );
}
