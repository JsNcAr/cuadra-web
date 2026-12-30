/** Downloads, licence, attributions and removal (WR-42, WR-43). */
import { useQuery } from '@tanstack/react-query';
import { useSettings } from '../../app/settingsContext';
import { getReleases, type ReleaseFile } from '../../data/api';
import { count, LOCALE } from '../../i18n/format';
import { useLanguage, useMessages } from '../../i18n/messages';
import { data } from './data';
import { Prose, Sections } from './Text';

/** What the map and its links are drawn from, of little use as a download. */
const forTheSite = /^(links_|map_|zones_)/;

export function Component() {
  const { apiUrl, contact } = useSettings();
  const language = useLanguage();
  const text = data[language];
  const messages = useMessages();
  const releases = useQuery({
    queryKey: ['releases', apiUrl],
    queryFn: ({ signal }) => getReleases(apiUrl, signal),
  });
  const release = releases.data?.find((r) => r.is_current);
  // The .gz copies are what a server sends in place of the file.
  const files = release?.files.filter((f) => !f.name.endsWith('.gz')) ?? [];

  const table = (rows: ReleaseFile[], label: string) => (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table>
        <thead>
          <tr>
            <th scope="col">{text.file}</th>
            <th scope="col">{text.size}</th>
            <th scope="col" className="words">
              SHA-256
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((file) => (
            <tr key={file.name}>
              <th scope="row">
                <a href={file.url} download>
                  {file.name}
                </a>
              </th>
              <td>{count(Math.ceil(file.size / 1024), language)} KB</td>
              <td className="words">
                <code>{file.sha256}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Prose title={text.title}>
      <section>
        <h2>{text.downloads}</h2>
        {releases.isPending && (
          <p role="status" className="pending">
            {messages.loading}
          </p>
        )}
        {releases.isError ? (
          <p role="alert">
            {text.unavailable}{' '}
            <button
              type="button"
              className="button"
              onClick={() => {
                void releases.refetch();
              }}
            >
              {messages.retry}
            </button>
          </p>
        ) : (
          release && (
            <>
              <p>
                {text.release(
                  release.name,
                  new Date(release.built_at).toLocaleDateString(LOCALE[language], {
                    dateStyle: 'long',
                    timeZone: 'America/Bogota',
                  }),
                )}
              </p>
              {table(
                files.filter((f) => !forTheSite.test(f.name)),
                text.downloads,
              )}
              <details>
                <summary>{text.siteFiles}</summary>
                {table(
                  files.filter((f) => forTheSite.test(f.name)),
                  text.siteFiles,
                )}
              </details>
            </>
          )
        )}
        <p>
          <a href={`${apiUrl}/docs`}>{text.api}</a>
        </p>
      </section>
      <Sections sections={[text.licence, text.sources]} />
      <section>
        <h2>{text.removal}</h2>
        <p>{text.howToRemove}</p>
        <p>
          {contact ? (
            <>
              {text.write} <a href={`mailto:${contact}`}>{contact}</a>
            </>
          ) : (
            <a href="https://github.com/JsNcAr/cuadra-web/issues">{text.issues}</a>
          )}
        </p>
      </section>
    </Prose>
  );
}
