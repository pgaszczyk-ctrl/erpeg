import type Phaser from 'phaser';
import { offline } from '../api';
import { EXP_V2 } from '../balans/zapis';
import { PO_DEMO_START } from '../content/demo';
import { expNaPoziom } from '../content/progresja';
import { demo, powitanie } from '../demo';
import { tx } from '../i18n';
import { freshGear } from '../inventory';
import { DEFAULT_LOOK } from '../look';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { session, startSession } from '../quests';
import type { GameScene } from '../scenes/GameScene';
import { getMap, prepareMap } from '../travel';
import { beginMapIntro, flyToGameLocation, revealLoadedGame, showLoginMap } from '../ui/loadingMap';
import { przedWejsciem } from '../ui/poziomo';

type PilotId = 'Gniewko' | 'Mira';

// Compute the same home on both devices, keeping the second hero on the
// walkable side of any wall. PO_DEMO_START is the ordinary post-dream spawn.
function pairStart(city: CityMap, x: number, y: number) {
  const home = city.reachableNear(x, y);
  for (const metres of [14, 12, 10, 17, 19]) {
    for (let i = 0; i < 32; ++i) {
      const dx = PX_PER_M * Math.cos(i * Math.PI / 16);
      const dy = PX_PER_M * Math.sin(i * Math.PI / 16);
      let clear = true;
      for (let j = 1; j <= metres; ++j) {
        if (!city.isFree(home.x + j * dx, home.y + j * dy + 5, 4, 4)) {
          clear = false;
          break;
        }
      }
      if (clear) return { home, guest: { x:home.x + metres * dx, y:home.y + metres * dy } };
    }
  }
  throw Error(tx('Brak miejsca na wspólny start.', 'No room to start together.'));
}

export async function startPilot(game: Phaser.Game, id: PilotId) {
  if (id !== 'Gniewko' && id !== 'Mira') throw Error('Invalid pilot seat');
  offline.demo = true;
  demo.on = false;
  powitanie.czeka = false;
  showLoginMap();
  przedWejsciem();
  beginMapIntro();
  const city = await getMap('lublin');
  const at = city.fromLatLon(PO_DEMO_START.lat, PO_DEMO_START.lon);
  await city.ensure(at.x, at.y, 600 * PX_PER_M);
  const {home, guest} = pairStart(city, at.x, at.y);
  const second = id === 'Mira';
  const position = second ? guest : home;

  // A fresh in-memory session. The pilot has no login code and must never
  // displace a saved hero, consume an interrupted journey or resume a save.
  startSession({
    token: 'pilot:' + id,
    player: {
      name: id, idik: '', start_place: PO_DEMO_START.nazwa,
      start_x: home.x, start_y: home.y, map_scale: PX_PER_M,
      exp: expNaPoziom(3), dead: false, died_at: null, age: 12, immortal: true,
      konto: false, trudnosc_wybrana: true,
      save: {
        wersjaExp: EXP_V2, story: { st: 'koniec', walked: 0 },
        flagi: { samouczek: 1 }, missions: { 'prolog.recruit.v1': 'done' },
        equip: { ...freshGear().equip, bron: 'miecz_rekruta' },
        bag: [{ item: 'luk_rekruta' }, { item: 'rozdzka_szkolna' }],
        look: second
          ? { ...DEFAULT_LOOK, guard3d: 'k', wyg: { f: 'dlugie', s: 1, w: 4 } }
          : { ...DEFAULT_LOOK, guard3d: 'm', modul: { g: '16', c: '16', p: 'm', s: 0, w: 2, u: 2, u2: 1 } },
      }
    },
  }, false);
  const {lat, lon} = city.toLatLon(position.x, position.y);
  flyToGameLocation(lat, lon);
  session.arrive = { ...position };
  await prepareMap(city);
  game.registry.set('city', city);
  const scene = game.scene.getScene('game') as GameScene;
  const created = new Promise<void>(resolve => scene.events.once('create', resolve));
  game.scene.start('game');
  await created;
  await scene.waitForWorld();
  await revealLoadedGame(() => scene.waitForWorld());
}
