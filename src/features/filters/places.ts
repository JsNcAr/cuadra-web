import { zoneName } from '../../data/names';
import type { Place } from '../../data/query';

/** Typing without accents or capitals finds the same place. */
export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function placeLabel(place: Place): string {
  const name = zoneName(place.level, place.code, place.name);
  return place.within ? `${name} (${place.within})` : name;
}
