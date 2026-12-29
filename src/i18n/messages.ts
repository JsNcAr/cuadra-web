import { createContext, useContext } from 'react';
import { en } from './en';
import { es } from './es';

export type Language = 'es' | 'en';
export type Messages = typeof es;

export const messages: Record<Language, Messages> = { es, en };

export const LanguageContext = createContext<Language>('es');

export const useLanguage = () => useContext(LanguageContext);
export const useMessages = () => messages[useLanguage()];

/** English addresses are the Spanish ones under /en. */
export function inLanguage(path: string, language: Language): string {
  const plain = path.replace(/^\/en(?=\/|$)/, '') || '/';
  if (language === 'es') return plain;
  return plain === '/' ? '/en' : `/en${plain}`;
}
