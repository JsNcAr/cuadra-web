import type { Section } from './Text';

interface Page {
  title: string;
  downloads: string;
  release: (name: string, date: string) => string;
  file: string;
  size: string;
  siteFiles: string;
  unavailable: string;
  api: string;
  licence: Section;
  sources: Section;
  removal: string;
  howToRemove: string;
  write: string;
  issues: string;
}

export const data: Record<'es' | 'en', Page> = {
  es: {
    title: 'Datos',
    downloads: 'Descargas',
    release: (name, date) => `Versión ${name}, generada el ${date}.`,
    file: 'Archivo',
    size: 'Tamaño',
    siteFiles: 'Archivos que usa este sitio',
    unavailable: 'No pudimos cargar la lista de descargas. Intenta más tarde.',
    api: 'Documentación de la API',
    licence: {
      heading: 'Licencia',
      paragraphs: [
        'Los datos se publican bajo CC BY-NC-SA 4.0: puedes usarlos y compartirlos citando a «Cuadra, https://github.com/JsNcAr/cuadra-api», sin fines comerciales, y lo que derives conserva la misma licencia. El código usa la licencia MIT.',
      ],
    },
    sources: {
      heading: 'Atribuciones',
      list: [
        'Límites, estrato, TransMilenio y parques: Datos Abiertos Bogotá (IDECA y entidades distritales), CC BY 4.0.',
        'Mapa base: © colaboradores de OpenStreetMap, con archivos de Protomaps.',
        'Centros comerciales: lista del proyecto Builker, Apache 2.0.',
      ],
    },
    removal: 'Pedir que se retire un aviso',
    howToRemove:
      'Puede pedirlo quien sea dueño de la casa, quien la anuncia o el portal. Envía el enlace del aviso; se atiende en un máximo de 7 días y se retira también de las descargas.',
    write: 'Escribe a',
    issues: 'Abre una solicitud en GitHub',
  },
  en: {
    title: 'Data',
    downloads: 'Downloads',
    release: (name, date) => `Release ${name}, built on ${date}.`,
    file: 'File',
    size: 'Size',
    siteFiles: 'Files this site uses',
    unavailable: 'We could not load the list of downloads. Try again later.',
    api: 'API documentation',
    licence: {
      heading: 'Licence',
      paragraphs: [
        'The data is published under CC BY-NC-SA 4.0: use and share it crediting “Cuadra, https://github.com/JsNcAr/cuadra-api”, not for commercial purposes, and keep the same licence on what you derive from it. The code is under the MIT licence.',
      ],
    },
    sources: {
      heading: 'Attributions',
      list: [
        'Boundaries, stratum, TransMilenio and parks: Bogotá open data (IDECA and city agencies), CC BY 4.0.',
        'Base map: © OpenStreetMap contributors, with files from Protomaps.',
        'Shopping centres: the list of the Builker project, Apache 2.0.',
      ],
    },
    removal: 'Ask for an advert to be removed',
    howToRemove:
      'The owner of the home, whoever advertises it or the portal may ask. Send the link to the advert; it is handled within 7 days and removed from the downloads too.',
    write: 'Write to',
    issues: 'Open a request on GitHub',
  },
};
