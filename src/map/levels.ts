/** Zoom levels, as multiples of the view of the whole city (WR-58). */
export const BARRIOS_FROM = Math.log2(3);
export const HOMES_FROM = Math.log2(9);

export type ViewLevel = 'localidad' | 'barrio' | 'homes';

export function viewLevel(zoom: number, cityZoom: number): ViewLevel {
  if (zoom < cityZoom + BARRIOS_FROM) return 'localidad';
  return zoom < cityZoom + HOMES_FROM ? 'barrio' : 'homes';
}
