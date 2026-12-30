/**
 * Title and description of each fixed page. The app sets the title from here,
 * and the build writes both into an HTML file per page, because what draws link
 * previews runs no script (NWR-12). No imports: vite.config.ts reads it too.
 */
export interface PageText {
  title: string;
  description: string;
}

/** By Spanish address; the English one is the same under /en. */
export const PAGES: Record<string, Record<'es' | 'en', PageText>> = {
  '/': {
    es: {
      title: 'Cuadra: precios de vivienda en Bogotá',
      description: 'Precios de arriendo y venta de apartamentos en Bogotá, en un mapa.',
    },
    en: {
      title: 'Cuadra: home prices in Bogotá',
      description: 'Apartment rents and sale prices in Bogotá, on a map.',
    },
  },
  '/tabla': {
    es: {
      title: 'Precios por zona · Cuadra',
      description: 'El precio típico de cada localidad y barrio de Bogotá, en una tabla.',
    },
    en: {
      title: 'Prices by zone · Cuadra',
      description: 'The typical price of every localidad and barrio of Bogotá, in a table.',
    },
  },
  '/como-funciona': {
    es: {
      title: 'Cómo funciona · Cuadra',
      description: 'De dónde vienen los datos de Cuadra y qué se hace con ellos.',
    },
    en: {
      title: 'How it works · Cuadra',
      description: 'Where Cuadra’s data comes from and what is done with it.',
    },
  },
  '/metodologia': {
    es: {
      title: 'Metodología · Cuadra',
      description: 'Cómo se calculan los precios de Cuadra y cuáles son sus límites.',
    },
    en: {
      title: 'Methodology · Cuadra',
      description: 'How Cuadra’s prices are worked out, and their limits.',
    },
  },
  '/datos': {
    es: {
      title: 'Datos · Cuadra',
      description: 'Descargas, licencia, atribuciones y cómo pedir que se retire un aviso.',
    },
    en: {
      title: 'Data · Cuadra',
      description: 'Downloads, licence, attributions and how to ask for a removal.',
    },
  },
};
