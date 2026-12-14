import type { CityMap } from '../map/CityMap';
import type { MapRenderer } from '../map/MapRenderer';
import type { Player } from '../objects/Player';
import type { InteractionTarget } from '../interaction';
type Point = { x: number; y: number };
interface Frame {
  dark: number;
  equipment: { bron: string | null; zbroja: string | null; helm: string | null; buty: string | null };
  weaponKind?: 'luk' | 'magia';
  selected: string | null;
  enemies: readonly (Point & {
    kindId?: string;
    nazwaWalki?: string;
    peaceful?: boolean;
    hp: number;
    visible: boolean;
    isDead: boolean;
  })[];
  shots: readonly Point[];
  pickups: readonly (Point & { active: boolean; visible: boolean })[];
  people: readonly Point[];
  entrances: readonly (Point & { id: string | number })[];
  targets: readonly InteractionTarget[];
}
export interface View3D {
  screen: HTMLCanvasElement;
  tick(frame: Frame, dt: number): void;
  axes(x: number, y: number): Point;
  project(x: number, y: number, lift?: number): Point;
  toWorld(x: number, y: number): Point;
  turn(x: number, y: number): void;
  hit(strong?: boolean, spin?: boolean): void;
  toggle(): boolean;
  zoom(scale: number): void;
  dispose(): void;
  stats(): {
    walkers: number;
    eyeDistance: number;
    attack: number;
    weather: string;
    pipe?: Point;
    pipes: number;
    tiles: number;
    queue: number;
    fps: number;
    yaw: number;
    dist: number;
    triangles: number;
    calls: number;
  };
}
export function createWorld(host: { city: CityMap; player: Player; mapView: MapRenderer }): View3D;
