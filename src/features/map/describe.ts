import type { Figures, Level, Operation } from '../../data/figures';
import { zoneName } from '../../data/names';
import type { Zones } from '../../data/release';
import type { Captions } from '../../map/PriceMap';
import { count, shortMoney } from '../../i18n/format';
import type { Language, Messages } from '../../i18n/messages';

/** From this many homes a median is solid; below, it is marked as approximate. */
export const SOLID = 30;

export function describe(
  area: { level: Level; code: string },
  figures: Figures,
  choice: { metric: 'total' | 'perM2'; operation: Operation; minimum: number },
  text: Messages['map'],
  language: Language,
): { price: string; homes: string } {
  const zone = figures[area.level][area.code];
  const homes = zone?.homes ?? 0;
  let price = text.noPrice;
  if (zone && homes >= choice.minimum) {
    const unit =
      choice.metric === 'perM2' ? '/m²' : choice.operation === 'rent' ? text.perMonth : '';
    const about = homes < SOLID ? '≈ ' : '';
    price = `${about}${shortMoney(zone[choice.metric], language)}${unit}`;
  }
  return { price, homes: `${count(homes, language)} ${homes === 1 ? text.home : text.homes}` };
}

/** What is written on each area: its name, how many homes and, if enough, the price. */
export function captions(
  zones: Record<Level, Zones>,
  figures: Figures,
  choice: { metric: 'total' | 'perM2'; minimum: number },
  language: Language,
): Captions {
  const level = (name: Level) =>
    Object.fromEntries(
      zones[name].features.map(({ properties: { code, name: raw } }) => {
        const zone = figures[name][code];
        const homes = zone?.homes ?? 0;
        const about = homes < SOLID ? '≈ ' : '';
        const price =
          zone && homes >= choice.minimum
            ? `${about}${shortMoney(zone[choice.metric], language)}`
            : null;
        return [
          code,
          { name: zoneName(name, code, raw), homes, count: count(homes, language), price },
        ];
      }),
    );
  return { localidad: level('localidad'), barrio: level('barrio') };
}
