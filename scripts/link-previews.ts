/** The built index.html with the title, description and preview tags of one page. */
import type { PageText } from '../src/app/pageText.ts';

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function pageHtml(
  html: string,
  { title, description }: PageText,
  language: 'es' | 'en',
  /** The public address of this page; without one, no address or image is named. */
  url: URL | null,
): string {
  const tags = [
    ['og:type', 'website'],
    ['og:site_name', 'Cuadra'],
    ['og:locale', language === 'es' ? 'es_CO' : 'en_US'],
    ['og:title', title],
    ['og:description', description],
    ...(url
      ? [
          ['og:url', url.href],
          ['og:image', new URL('/preview.jpg', url).href],
          ['og:image:width', '1200'],
          ['og:image:height', '630'],
          ['twitter:card', 'summary_large_image'],
        ]
      : []),
  ].map(([name = '', value = '']) => `<meta property="${name}" content="${escape(value)}" />`);

  return html
    .replace(/<html lang="\w+">/, `<html lang="${language}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () =>
      [`<meta name="description" content="${escape(description)}" />`, ...tags].join('\n    '),
    );
}
