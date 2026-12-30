import type { RouteObject } from 'react-router';
import { Layout } from './Layout';
import { ListingPage } from '../features/detail/ListingPage';
import { TablePage } from '../features/table/TablePage';
import { MapPage } from '../features/map/MapPage';
import { NotFound } from './pages';

const pages: RouteObject[] = [
  { index: true, element: <MapPage /> },
  { path: 'tabla', element: <TablePage /> },
  { path: 'aviso/:id', element: <ListingPage /> },
  { path: '*', element: <NotFound /> },
];

export const routes: RouteObject[] = [
  { path: '/', element: <Layout language="es" />, children: pages },
  { path: '/en', element: <Layout language="en" />, children: pages },
];
