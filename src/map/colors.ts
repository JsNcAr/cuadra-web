export const SCALES = {
  default: ['#5b8def', '#4cc88a', '#f5dc05', '#fb821b', '#e22d48'],
  blueRed: ['#4475b4', '#87c3e5', '#ffee93', '#fd8d59', '#d72e26'],
} as const;

export type Scale = keyof typeof SCALES;

export const FILL_OPACITY = 0.68;
/** Fainter once single homes are what matters. */
export const HOMES_OPACITY = 0.27;
