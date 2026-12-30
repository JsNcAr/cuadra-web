import type { Section } from './Text';

interface Page {
  title: string;
  intro: string;
  sections: Section[];
  code: string;
  more: string;
}

export const how: Record<'es' | 'en', Page> = {
  es: {
    title: 'Cómo funciona',
    intro:
      'Cuadra reúne avisos de apartamentos en arriendo y venta en Bogotá y los muestra en un mapa, para saber cuánto cuesta vivir en cada zona y encontrar una casa dentro de un presupuesto. Es un proyecto personal, gratuito y sin ánimo de lucro.',
    sections: [
      {
        heading: 'De dónde vienen los datos',
        list: [
          'Los avisos, de Finca Raíz y Metrocuadrado: las páginas de búsqueda públicas del primero y el servicio de búsqueda que usa el sitio del segundo.',
          'Las localidades, los barrios (sectores catastrales), el estrato por manzana, las estaciones de TransMilenio y los parques, de Datos Abiertos Bogotá.',
          'Los centros comerciales, de la lista publicada por el proyecto Builker.',
        ],
      },
      {
        heading: 'Qué se hace con ellos',
        list: [
          'Se descartan los valores imposibles, como un área de cero.',
          'A cada aviso se le asignan su localidad, su barrio y sus distancias, según su ubicación.',
          'Se agrupan los avisos que parecen ser la misma casa.',
          'Se señalan los datos inusuales o contradictorios.',
          'Se publica todo como una versión fechada, que no cambia después. Por ahora, una al mes.',
        ],
      },
      {
        heading: 'Qué no se publica',
        paragraphs: [
          'Ni nombres, teléfonos o correos de quien publica, ni las descripciones ni las fotos de los avisos, ni matrículas inmobiliarias o números de apartamento. Para contactar a alguien, cada casa enlaza a su aviso en el portal.',
        ],
      },
    ],
    code: 'El código es abierto:',
    more: 'Cómo se calculan las cifras',
  },
  en: {
    title: 'How it works',
    intro:
      'Cuadra gathers adverts for apartments to rent and buy in Bogotá and shows them on a map, to tell what it costs to live in each area and to find a home within a budget. It is a personal project, free and not for profit.',
    sections: [
      {
        heading: 'Where the data comes from',
        list: [
          'The adverts, from Finca Raíz and Metrocuadrado: the public search pages of the first and the search service that the second’s own website uses.',
          'Localidades, barrios (cadastral sectors), stratum by block, TransMilenio stations and parks, from Bogotá’s open data portal.',
          'Shopping centres, from the list published by the Builker project.',
        ],
      },
      {
        heading: 'What is done with it',
        list: [
          'Impossible values are dropped, such as an area of zero.',
          'Each advert gets its localidad, barrio and distances from its location.',
          'Adverts that look like the same home are grouped.',
          'Unusual or contradicting figures are marked.',
          'All of it is published as a dated release, which does not change afterwards. For now, one a month.',
        ],
      },
      {
        heading: 'What is not published',
        paragraphs: [
          'No names, phone numbers or email addresses of who advertises, no advert descriptions or photos, and no property registry or apartment numbers. To contact someone, every home links to its advert on the portal.',
        ],
      },
    ],
    code: 'The code is open:',
    more: 'How the figures are worked out',
  },
};
