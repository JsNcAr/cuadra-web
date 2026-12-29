import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from './routes';
import { parseSettings } from './settings';

const settings = { apiUrl: '/api/v1', filesUrl: '/files', basemapUrl: '/basemap' };
const answer = () => Promise.resolve(new Response(JSON.stringify(settings)));

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

afterEach(() => vi.unstubAllGlobals());

it('opens in Spanish and switches to English', async () => {
  vi.stubGlobal('fetch', answer);
  open('/');
  expect(await screen.findByRole('heading')).toHaveTextContent('Arriendo y venta');
  expect(document.documentElement.lang).toBe('es');
  await userEvent.click(screen.getByRole('link', { name: 'English' }));
  expect(screen.getByRole('heading')).toHaveTextContent('rent and buy');
  expect(document.documentElement.lang).toBe('en');
});

it('says so when the settings fail, and tries again', async () => {
  const fetch = vi.fn().mockRejectedValueOnce(new Error('down')).mockImplementation(answer);
  vi.stubGlobal('fetch', fetch);
  open('/en');
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading')).toHaveTextContent('Homes to rent');
});

it('refuses settings with a gap', () => {
  expect(() => parseSettings({ ...settings, filesUrl: '' })).toThrow('filesUrl');
});
