import type { RouteObject } from 'react-router';
import { Failed } from './Failed';
import { Layout } from './Layout';
import { ListingPage } from '../features/detail/ListingPage';
import { TablePage } from '../features/table/TablePage';
import { MapPage } from '../features/map/MapPage';
import { NotFound } from './pages';

const pages: RouteObject[] = [
  { index: true, element: <MapPage /> },
  { path: 'tabla', element: <TablePage /> },
  // Pages of text are loaded when opened, to keep the map's first load small.
  { path: 'como-funciona', lazy: () => import('../features/about/HowPage') },
  { path: 'metodologia', lazy: () => import('../features/about/MethodPage') },
  { path: 'datos', lazy: () => import('../features/about/DataPage') },
  { path: 'aviso/:id', element: <ListingPage /> },
  { path: '*', element: <NotFound /> },
];

// Inside the layout, so the bar stays when a page fails.
const children: RouteObject[] = [{ errorElement: <Failed />, children: pages }];

export const routes: RouteObject[] = [
  { path: '/', element: <Layout language="es" />, children },
  { path: '/en', element: <Layout language="en" />, children },
];
