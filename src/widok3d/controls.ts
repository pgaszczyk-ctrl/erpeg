import type { View3D } from './world';
import { dialogRail } from '../controls';

// controls.ts passes only touches on empty ground. Joystick, ACT, attack and
// dialog fingers keep their existing owner, including while orbiting.
export function orbit(view: View3D, canvas: HTMLCanvasElement) {
  const fingers = new Map<number, { x: number; y: number }>();
  const span = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  let mouse = false;
  const abort = new AbortController(),
    options = { signal: abort.signal };
  canvas.addEventListener(
    'mousedown',
    (e) => {
      if (e.button === 2 && !dialogRail.wheel) mouse = true;
    },
    options,
  );
  window.addEventListener(
    'mousemove',
    (e) => {
      if (mouse && e.buttons === 2) view.turn(e.movementX, e.movementY);
    },
    options,
  );
  window.addEventListener('mouseup', () => (mouse = false), options);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (dialogRail.wheel) return;
      e.preventDefault();
      view.zoom(Math.exp(e.deltaY * 0.0012));
    },
    { ...options, passive: false },
  );
  return {
    down(id: number, p: { x: number; y: number }) {
      fingers.set(id, p);
    },
    move(id: number, p: { x: number; y: number }) {
      const old = fingers.get(id);
      if (!old) return;
      const before = fingers.size === 2 ? span() : 0;
      fingers.set(id, p);
      if (before) view.zoom(before / Math.max(1, span()));
      else if (fingers.size === 1) view.turn(p.x - old.x, p.y - old.y);
    },
    up(id: number) {
      fingers.delete(id);
    },
    reset() {
      fingers.clear();
      mouse = false;
    },
    dispose() {
      abort.abort();
      fingers.clear();
    },
  };
}
