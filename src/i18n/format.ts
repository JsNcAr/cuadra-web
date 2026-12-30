import type { Language } from './messages';

export const LOCALE: Record<Language, string> = { es: 'es-CO', en: 'en-US' };

export function count(value: number, language: Language): string {
  return value.toLocaleString(LOCALE[language]);
}

/** Money for labels: $2,1 M in Spanish, $2.1 M in English. */
export function shortMoney(value: number, language: Language): string {
  const number = (scaled: number, decimals: number) =>
    scaled.toLocaleString(LOCALE[language], {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  if (value >= 1e9) return `$${number(value / 1e9, 1)} ${language === 'es' ? 'MM' : 'B'}`;
  if (value >= 1e6) return `$${number(value / 1e6, value < 1e8 ? 1 : 0)} M`;
  return `$${number(value / 1e3, 0)}${language === 'es' ? ' mil' : 'k'}`;
}

/** Money in full, for the detail panel. */
export function fullMoney(value: number, language: Language): string {
  return `$${count(Math.round(value), language)}`;
}
