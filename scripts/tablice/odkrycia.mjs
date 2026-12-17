import { PX_PER_M } from '../../src/map/CityMap.ts';
import { discoveryPlan } from '../../src/map/planOdkryc.ts';
import { punktPamieci } from '../../src/content/miejscaPamieci.ts';

// Only the original index has four-field legacy records. Their ids live
// in existing saves. They never enter any other map's input.
export function odkrycia(city, legacy = []) {
  const kept = legacy.filter(([x,y])=>city.insideCity(x,y)&&city.isFree(x,y,5,5)&&!punktPamieci(city,x,y));
  for (const [x,y,t,n] of kept) city.addDiscovery(x,y,t,n);
  const generate = discoveryPlan(city, PX_PER_M, punktPamieci);
  return kept.concat(generate({x0:city.minX,y0:city.minY,x1:city.width,y1:city.height}));
}
