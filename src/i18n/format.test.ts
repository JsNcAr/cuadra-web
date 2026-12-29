import { count, fullMoney, shortMoney } from './format';
import { en } from './en';
import { es } from './es';
import { inLanguage } from './messages';

const keys = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child
      ? keys(child as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

it('writes numbers for each language', () => {
  expect([count(1234, 'es'), count(1234, 'en')]).toEqual(['1.234', '1,234']);
  expect([shortMoney(850_000, 'es'), shortMoney(850_000, 'en')]).toEqual(['$850 mil', '$850k']);
  expect([shortMoney(2_100_000, 'es'), shortMoney(2_100_000, 'en')]).toEqual(['$2,1 M', '$2.1 M']);
  expect(shortMoney(350_000_000, 'es')).toBe('$350 M');
  expect([shortMoney(1.25e9, 'es'), shortMoney(1.25e9, 'en')]).toEqual(['$1,3 MM', '$1.3 B']);
  expect(fullMoney(2_100_000, 'es')).toBe('$2.100.000');
});

it('has every text in both languages', () => {
  expect(keys(en)).toEqual(keys(es));
  expect(Object.values(en).filter((value) => value === '')).toEqual([]);
});

it('moves an address between languages', () => {
  expect(inLanguage('/', 'en')).toBe('/en');
  expect(inLanguage('/en', 'es')).toBe('/');
  expect(inLanguage('/barrio/1', 'en')).toBe('/en/barrio/1');
  expect(inLanguage('/en/barrio/1', 'es')).toBe('/barrio/1');
  expect(inLanguage('/energia', 'es')).toBe('/energia');
});
