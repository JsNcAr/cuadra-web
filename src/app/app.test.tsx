import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './routes';
import { parseSettings } from './settings';

// MapLibre needs a real browser; the browser tests cover the map.
vi.mock('../features/map/MapView', () => ({ default: () => null }));

const settings = { apiUrl: '/api/v1', filesUrl: '/files', basemapUrl: '/basemap' };
const answer = (url: string) =>
  url === '/config.json'
    ? Promise.resolve(new Response(JSON.stringify(settings)))
    : Promise.resolve(new Response('', { status: 503 }));

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('opens in Spanish and switches to English', async () => {
  vi.stubGlobal('fetch', answer);
  open('/');
  expect(await screen.findByRole('heading')).toHaveTextContent('Arriendo y venta');
  expect(document.documentElement.lang).toBe('es');
  await userEvent.click(screen.getByRole('link', { name: 'English' }));
  expect(await screen.findByRole('heading')).toHaveTextContent('rent and buy');
  expect(document.documentElement.lang).toBe('en');
});

it('keeps the choice of rent or sale in the address', async () => {
  vi.stubGlobal('fetch', answer);
  const router = open('/');
  await userEvent.click(await screen.findByRole('button', { name: 'Venta' }));
  expect(router.state.location.search).toBe('?op=venta');
  await userEvent.click(screen.getByRole('button', { name: 'Arriendo' }));
  expect(router.state.location.search).toBe('');
});

it('says so when the prices cannot be loaded', async () => {
  vi.stubGlobal('fetch', answer);
  open('/');
  expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los precios.');
});

it('says so when the settings fail, and tries again', async () => {
  const fetch = vi.fn().mockRejectedValueOnce(new Error('down')).mockImplementation(answer);
  vi.stubGlobal('fetch', fetch);
  open('/en');
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading')).toHaveTextContent('Homes to rent and buy', {
    normalizeWhitespace: true,
  });
});

it('refuses settings with a gap', () => {
  expect(() => parseSettings({ ...settings, filesUrl: '' })).toThrow('filesUrl');
});
