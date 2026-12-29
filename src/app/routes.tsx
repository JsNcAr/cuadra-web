import type { RouteObject } from 'react-router';
import { Layout } from './Layout';
import { Home, NotFound } from './pages';

const pages: RouteObject[] = [
  { index: true, element: <Home /> },
  { path: '*', element: <NotFound /> },
];

export const routes: RouteObject[] = [
  { path: '/', element: <Layout language="es" />, children: pages },
  { path: '/en', element: <Layout language="en" />, children: pages },
];
