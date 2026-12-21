import { hash } from '../architecture/geometry';
import type { Place } from '../map/CityMap';
import { SIEKIERA } from '../content/sklepy';

type Counter = Pick<Place, 'id' | 'kind' | 'name' | 'gearType' | 'sellerKey'>;
const general = ['kupiec', 'przekupka'] as const;
const variants = 5;

/** Only general merchants share a pool across brands. Every specialist keeps their own trade. */
function cast(place: Counter): readonly string[] {
  switch (place.kind) {
    case 'workshop': return ['mechanik'];
    case 'alchemist': return ['zielarka'];
    case 'maker': return ['przekupka']; // produce stand
    case 'gear': {
      // Only old maps lack the OSM subtype. Use the existing equipment rule for those.
      const sporting = place.gearType ? place.gearType === 'sports' || place.gearType === 'outdoor'
        : SIEKIERA.sportowy.test(place.name);
      return sporting ? ['mysliwy'] : ['kowal'];
    }
    default: return general;
  }
}

export function shopPortrait(place: Counter, science = false): string {
  if (science) return 'portrety/bohater_14.webp';
  const pool = cast(place);
  const roll = hash('portrait:' + (place.sellerKey ?? place.id)) % (pool.length * variants);
  const variant = 1 + Math.floor(roll / pool.length);
  return 'sklepy/' + pool[roll % pool.length] + (variant === 1 ? '' : '-' + variant) + '.webp';
}
