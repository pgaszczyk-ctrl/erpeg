import { TEST } from '../version';
import { terenMakiety } from '../ui/makieta';
import { PX_PER_M as P } from '../map/CityMap';
import { tx } from '../i18n';

// The normal game treats every enemy inside 120 px as combat, locking the
// stairs. Show a lookout in the preview and start the encounter on approach.
export function previewRury(player, city, yaw, params) {
  if (!TEST || !terenMakiety || city.loch || params.get('makieta') !== 'rury' || params.get('widok') !== '3d') return;
  const scene = player.scene,
    registry = scene.game.registry;
  const origin = registry.get('rury3dStart') ?? { x: player.x, y: player.y };
  registry.set('rury3dStart', origin);
  function point(u, v) {
    const x = origin.x + P * (Math.cos(yaw) * u + Math.sin(yaw) * v);
    const y = origin.y + P * (-Math.sin(yaw) * u + Math.cos(yaw) * v);
    return city.isFree(x, y, 1, 1) ? { x, y } : city.reachableNear(x, y);
  }
  scene.lochy?.addTutorial({ ...point(-3.9, -6), id: 'rury-3d-piwnica', rodzaj: 'podziemia', seed: 17351 });
  if (registry.get('rury3dVictory')) return;
  const lookout = { ...point(1.3, -21), kindId: 'bandyta', nazwaWalki: tx('Bandyta', 'Bandit'), visible: true, hp: 1 };
  let bandit;
  return () => {
    if (bandit) {
      if (bandit.isDead && !registry.get('rury3dVictory')) registry.set('rury3dVictory', true);
      return;
    }
    if (Math.hypot(player.x - lookout.x, player.y - lookout.y) > 11 * P) return lookout;
    bandit = scene.spawnEnemy(lookout.x, lookout.y, undefined, 'bandyta');
    bandit.temp = true;
    // Keep this encounter inside the preview's safe spawn area. Live AI handles attacks.
    bandit.cwiczebny = true;
  };
}
