/**
 * Nine steps from blue to red, far enough apart to tell neighbours apart as
 * blended on the map, also with colour blindness (colors.test.ts).
 */
export const SCALES = {
  default: [
    '#5a85f5',
    '#00c5e9',
    '#00bd6f',
    '#9ddd7c',
    '#f8f200',
    '#ebb200',
    '#ed814e',
    '#ef3509',
    '#de0053',
  ],
  blueRed: [
    '#0069b4',
    '#6a91b1',
    '#7ec8ff',
    '#82eab1',
    '#ffff86',
    '#ffbc31',
    '#ee8b6f',
    '#eb4614',
    '#d80233',
  ],
} as const;

export type Scale = keyof typeof SCALES;

export const FILL_OPACITY = 0.68;
/** Fainter once single homes are what matters. */
export const HOMES_OPACITY = 0.27;
