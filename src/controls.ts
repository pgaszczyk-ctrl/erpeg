import { klawisz, skroty } from './skroty';
// On-screen touch controls, read by the player alongside the keyboard.
//
// Touches are handled with native DOM events instead of Phaser pointers:
// every touch event carries the full list of fingers on the screen, so the
// state is rebuilt from it each time and can never get stuck if a single
// touchend goes missing (system gestures, finger sliding off the screen...).
// Phaser's own touch input is disabled in main.ts.
//
// The keyboard is handled the same way for a similar reason: Phaser skips
// keyup events that another listener (e.g. a browser extension) already
// handled, or that share a timestamp with the previous one, which left keys
// "held" forever. Here any keyup releases the key, whatever happened to it.

import { live } from './walka/live';
import { naEkranie } from './obrot';

export let JOY_RADIUS = 56;
/** The compact HUD on small phones draws a smaller joystick (ui/kompakt.ts); the thumb's reach follows it. */
export function ustawPromienJoysticka(r: number) {
  JOY_RADIUS = r;
}

/** Explicit interaction input, shared by E, the HUD and object clicks. */
let interakcja: { x: number; y: number; target?: WorldInteraction | null } | null = null;
export type InteractionKind = 'talk' | 'enter' | 'use';
export interface WorldInteraction { kind: InteractionKind; run: () => void }
/** Installed by the active game scene; querying never performs an action. */
export const worldInteraction = { orbit: null as ReturnType<typeof import('./widok3d/controls').orbit> | null, at: null as ((x: number, y: number) => WorldInteraction | null) | null, current: null as (() => WorldInteraction | null) | null };
export function requestInteraction() { interakcja = { x: -1, y: -1, target: worldInteraction.current?.() }; }
/** A double tap/click since the last call: where (CSS px on the game), or (-1, -1) = near the hero (E key). */
export function consumeInteraction() {
  const i = interakcja;
  interakcja = null;
  return i;
}
let unik = false;
export function requestUnik() { unik = true; }
export function consumeUnik() {
  const zadany = unik;
  unik = false;
  return zadany;
}
let strongRequest = false;
/** The strong attack / skill button or Q since the last call. */
export function consumeStrong() {
  const s = strongRequest;
  strongRequest = false;
  return s;
}
export function requestStrong() {
  strongRequest = true;
}
export function requestHeal() {
  healRequest = true;
}
/** The HTML attack button (ui/sterowanie.ts): pressed (a swing; holding aims a bow/wand) and let go. */
export function pressAttack() {
  // The attack stick decides on release (exp-lore): a quick tap attacks, a drag aims, a long hold is the strong blow.
  touchInput.attackHeld = true;
  startHold('touch', -9);
  holdOrigin.x = 0;
  holdOrigin.y = 0;
}
export function dragAttack(dx: number, dy: number) {
  if (!hold.active || hold.id !== -9) return;
  hold.dx = dx;
  hold.dy = dy;
  if (Math.hypot(dx, dy) > 14) hold.dragged = true;
}
export function releaseAttack() {
  touchInput.attackHeld = false;
  if (!hold.active || hold.id !== -9) return;
  if (!hold.dragged && performance.now() - hold.start < TAP_ATAK_MS) {
    touchInput.attack = true;
  }
  endHold();
}
/** Shorter than this (and no drag) on the attack stick is a plain tap = attack (the game's AIM_DELAY). */
const TAP_ATAK_MS = 250;
const DBL_MS = 380;
const DBL_PX = 36;
let lastTap: { x: number; y: number; t: number } | null = null;
/** A short tap (or click) at (x, y): a second one soon after near the first is an interaction. */
function tapped(x: number, y: number, nativeDouble = false) {
  const now = performance.now();
  if (nativeDouble || (lastTap && now - lastTap.t < DBL_MS && Math.hypot(x - lastTap.x, y - lastTap.y) < DBL_PX)) {
    interakcja = { x, y };
    lastTap = null;
    return;
  }
  lastTap = { x, y, t: now };
}
const tapStarts = new Map<number, { x: number; y: number; t: number }>();
/** Where the joystick is shown while idle (a hint; set by UIScene's layout). */
export const joyHome = { x: 0, y: 0 };
/** The attack button (set by UIScene's layout): only a touch on it attacks. */
export const attackHome = { x: 0, y: 0, r: 40 };
/** The heal button (drawn by UIScene when there is something to heal with). */
export const healHome = { x: 0, y: 0, r: 20, on: false };
let healRequest = false;
/** A tap/click on the heal button or the H key since the last call. */
export function consumeHeal() {
  const h = healRequest;
  healRequest = false;
  return h;
}
const onHeal = (x: number, y: number) => healHome.on && Math.hypot(x - healHome.x, y - healHome.y) < healHome.r * 1.3;
/** Last time the player steered (for the "use the joystick" hint). */
export const activity = { last: 0 };

export const touchInput = {
  x: 0, // -1..1
  y: 0, // -1..1
  attack: false, // set on press, cleared by the game once handled
  attackHeld: false,
  joyActive: false,
  used: false, // a real touch happened, so show the on-screen controls
  joyOriginX: 0,
  joyOriginY: 0,
  joyX: 0,
  joyY: 0,
};

/**
 * Press-and-hold for ranged attacks. A press already swings the weapon in
 * hand; holding it longer (or dragging the finger) aims, and letting go
 * shoots. `dx/dy` is the drag (touch), the mouse position is in `mouse`.
 */
export const hold = {
  active: false,
  start: 0,
  mode: 'touch' as 'touch' | 'mouse' | 'key',
  dx: 0,
  dy: 0,
  dragged: false,
  id: -1,
  gest: 0,
  przerwania: 0,
};
export const mouse = { x: 0, y: 0 };


/**
 * A dialog too tall for the screen (UIScene.showDialog): its brass rail can be dragged or tapped to scroll,
 * like the Kufer's own rail (ui/character.ts). Set only while such a dialog is open; a mouse wheel over the
 * game scrolls it too. Touches/clicks the rail swallows never reach the joystick or a dialog button.
 */
export const dialogRail: {
  open: boolean;
  hit: ((x: number, y: number) => boolean) | null;
  set: ((y: number) => void) | null;
  wheel: ((dy: number) => void) | null;
} = { open: false, hit: null, set: null, wheel: null };
let railTouchId: number | null = null;
/**
 * A finger on a scrollable dialog (owner, 8 Dec 2026: „przesuwać po guzikach w dół, a od razu klika”): it
 * scrolls while it moves, and only a touch that barely moved picks a button – on release, not on press.
 */
let dialogTouch: { id: number; y0: number; last: number; moved: boolean } | null = null;
const DIALOG_DRAG_PX = 10;
let railMouseDown = false;
/** Set when a hold ends; the game reads and clears it. */
export let release: { gest: number; klik?: { x: number; y: number }; mode: 'touch' | 'mouse' | 'key'; dx: number; dy: number; dragged: boolean; held: number } | null = null;

export function consumeRelease() {
  const r = release;
  release = null;
  return r;
}

function startHold(mode: 'touch' | 'mouse' | 'key', id = -1) {
  Object.assign(hold, { active: true, start: performance.now(), mode, dx: 0, dy: 0, dragged: false, id, gest: hold.gest + 1 });
}

function endHold() {
  if (!hold.active) return;
  hold.active = false;
  release = { gest: hold.gest, klik: hold.mode === 'mouse' ? { ...holdOrigin } : undefined, mode: hold.mode, dx: hold.dx, dy: hold.dy, dragged: hold.dragged, held: performance.now() - hold.start };
}

// Called on every new finger, mouse click (with coordinates) or attack
// key (with -1, -1); used e.g. to leave the game-over screen.
type TapListener = (x: number, y: number) => void;
const tapListeners = new Set<TapListener>();

/** Subscribes to taps/clicks/attack keys; returns an unsubscribe function. */
/** A key pressed while typing in a text field (bug report, codes…) is the player's text, never a game key (report 58). */
export function typingInField(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  // Range navigation stays native, but E/WASD/Space must still work after selecting a skill.
  if (t?.tagName === 'INPUT' && (t as HTMLInputElement).type === 'range')
    return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key);
  return !!t && ((t.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'range') || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
}

/** The ☰ menu button's corner of the screen (CSS px; UIScene opens the menu on a tap there). */
export const onMenuButton = (x: number, y: number) => x >= 0 && x < 60 && y >= 0 && y < 60;

export function onTap(fn: TapListener) {
  tapListeners.add(fn);
  return () => tapListeners.delete(fn);
}

let joyId: number | null = null;
/** A short touch that barely moves the joystick counts as an attack. */
const JOY_TAP_MS = 260;
const JOY_TAP_DRAG = 10;
const joyTap = { start: 0, maxDrag: 0 };
const holdOrigin = { x: 0, y: 0 };
let attackIds = new Set<number>();

const KEY_DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const ATTACK_KEYS = new Set(['Space', 'KeyJ', 'Enter']);
const heldKeys = new Set<string>();
// Latch on the event itself. A tap can begin and end between two slow frames.
let recznie = false;

/** Keyboard direction from the held arrow/WASD keys, each axis -1..1. */
export function keyboardDir() {
  let x = 0;
  let y = 0;
  for (const code of heldKeys) {
    const d = KEY_DIRS[code];
    if (d) {
      x += d[0];
      y += d[1];
    }
  }
  return { x: Math.sign(x), y: Math.sign(y), recznie };
}

/** True once per attack press (key, click or tap on the right side). */
/** Where the mouse clicked for the pending swing (screen px), if it was a click. */
let pendingAim: { x: number; y: number } | null = null;
/** After consumeAttack: the click position of that swing, or null (keyboard, touch). */
export let attackAim: { x: number; y: number } | null = null;

export function consumeAttack() {
  const a = touchInput.attack;
  touchInput.attack = false;
  attackAim = a ? pendingAim : null;
  pendingAim = null;
  return a;
}

/**
 * A press that belonged to a dialog (choosing an answer) is not an attack: no swing, no hold, no strong blow
 * after the dialog closes (owner, 12 Oct 2026). The joystick, if any, stays.
 */
export function cancelPress() {
  hold.przerwania++;
  if (hold.id === -9) touchInput.attackHeld = false;
  hold.active = false;
  release = null;
  pendingAim = null;
  touchInput.attack = false;
}

export function resetKeys() {
  heldKeys.clear();
  recznie = false;
}

export function resetTouch() {
  unik = false;
  worldInteraction.orbit?.reset();
  interakcja = null;
  lastTap = null;
  tapStarts.clear();
  cancelPress();
  joyId = null;
  attackIds = new Set();
  railTouchId = null;
  dialogTouch = null;
  railMouseDown = false;
  touchInput.x = touchInput.y = 0;
  touchInput.attack = false;
  touchInput.attackHeld = false;
  touchInput.joyActive = false;
}

export function installTouchControls(el: HTMLElement) {
  const local = (t: Touch) => {
    const p = naEkranie(t.clientX, t.clientY);
    return { x: p.x - el.offsetLeft, y: p.y - el.offsetTop };
  };

  /** The knob follows the thumb (up to the rim); further out = faster. */
  const steer = (p: { x: number; y: number }) => {
    let dx = p.x - touchInput.joyOriginX;
    let dy = p.y - touchInput.joyOriginY;
    const len = Math.hypot(dx, dy);
    joyTap.maxDrag = Math.max(joyTap.maxDrag, len);
    if (len > JOY_RADIUS) {
      dx = (dx / len) * JOY_RADIUS;
      dy = (dy / len) * JOY_RADIUS;
    }
    touchInput.joyX = touchInput.joyOriginX + dx;
    touchInput.joyY = touchInput.joyOriginY + dy;
    touchInput.x = dx / JOY_RADIUS;
    touchInput.y = dy / JOY_RADIUS;
    activity.last = performance.now();
  };

  const sync = (e: TouchEvent) => {
    const alive = new Set(Array.from(e.touches, (t) => t.identifier));
    if (railTouchId !== null && !alive.has(railTouchId)) railTouchId = null;
    if (joyId !== null && !alive.has(joyId)) {
      joyId = null;
      touchInput.x = touchInput.y = 0;
      // A quick tap on the joystick (no steering) is a sword swing: one-handed play.
      if (e.type !== 'touchcancel' && !live() && performance.now() - joyTap.start < JOY_TAP_MS && joyTap.maxDrag < JOY_TAP_DRAG) touchInput.attack = true;
    }
    for (const id of attackIds) if (!alive.has(id)) attackIds.delete(id);
    // The HTML attack stick (id -9) is not a canvas touch: a moving joystick thumb must not end its aim (owner, 8 Dec 2026:
    // „nie da się strzelać chodząc”) – it ends on its own pointerup (releaseAttack).
    if (hold.active && hold.mode === 'touch' && hold.id !== -9 && !alive.has(hold.id)) {
      if (e.type === 'touchcancel') cancelPress();
      else endHold();
    }
    touchInput.joyActive = joyId !== null;
    touchInput.attackHeld = attackIds.size > 0;
  };

  const start = (e: TouchEvent) => {
    e.preventDefault();
    touchInput.used = true;
    sync(e);
    for (const t of Array.from(e.changedTouches)) {
      const p = local(t);
      if (dialogRail.hit?.(p.x, p.y)) {
        railTouchId = t.identifier;
        dialogRail.set?.(p.y);
        continue;
      }
      if (dialogRail.wheel) {
        // Taps wait for the finger to lift (see dialogTouch); other fingers do nothing meanwhile.
        if (!dialogTouch) dialogTouch = { id: t.identifier, y0: p.y, last: p.y, moved: false };
        continue;
      }
      // A short dialog owns the touch too. Do not schedule a map tap on release.
      if (dialogRail.open) {
        tapListeners.forEach(fn => fn(p.x, p.y));
        continue;
      }
      if (live()) {
        // Fixed joystick bottom-left: a thumb anywhere near it steers from its centre.
        if (joyId === null && p.y > 70 && Math.hypot(p.x - joyHome.x, p.y - joyHome.y) < JOY_RADIUS * 2.4) {
          joyId = t.identifier;
          touchInput.joyOriginX = joyHome.x;
          touchInput.joyOriginY = joyHome.y;
          joyTap.start = performance.now();
          joyTap.maxDrag = 0;
          steer(p);
        } else if (!onMenuButton(p.x, p.y)) {
          tapStarts.set(t.identifier, { x: p.x, y: p.y, t: performance.now() });
          worldInteraction.orbit?.down(t.identifier,p);
        }
        tapListeners.forEach((fn) => fn(p.x, p.y));
        continue;
      }
      if (onHeal(p.x, p.y)) {
        healRequest = true;
      } else if (joyId !== null && p.y > 70) {
        // No attack button any more (owner): a second finger anywhere is the old button –
        // a tap swings, holding it aims and shoots (bow, magic).
        attackIds.add(t.identifier);
        touchInput.attack = true;
        if (!hold.active) {
          startHold('touch', t.identifier);
          holdOrigin.x = p.x;
          holdOrigin.y = p.y;
        }
      } else if (joyId === null && p.y > 70) {
        // (the top band is the HUD: menu button, hearts, map)
        // The joystick appears wherever the thumb lands, and goes when it lifts.
        joyId = t.identifier;
        touchInput.joyOriginX = p.x;
        touchInput.joyOriginY = p.y;
        joyTap.start = performance.now();
        joyTap.maxDrag = 0;
        steer(p);
      }
      // After the attack flag is set, so a HUD button can cancel the swing.
      tapListeners.forEach((fn) => fn(p.x, p.y));
    }
    sync(e);
  };

  const move = (e: TouchEvent) => {
    e.preventDefault();
    sync(e);
    for (const t of Array.from(e.touches)) {
      if (t.identifier === railTouchId) {
        dialogRail.set?.(local(t).y);
        continue;
      }
      if (dialogTouch && t.identifier === dialogTouch.id) {
        const y = local(t).y;
        if (!dialogTouch.moved && Math.abs(y - dialogTouch.y0) > DIALOG_DRAG_PX) dialogTouch.moved = true;
        if (dialogTouch.moved) dialogRail.wheel?.(dialogTouch.last - y);
        dialogTouch.last = y;
        continue;
      }
      if (hold.active && hold.mode === 'touch' && t.identifier === hold.id) {
        const p = local(t);
        hold.dx = p.x - holdOrigin.x;
        hold.dy = p.y - holdOrigin.y;
        if (Math.hypot(hold.dx, hold.dy) > 14) hold.dragged = true;
      }
      if (t.identifier === joyId) steer(local(t));
      else if(worldInteraction.orbit && tapStarts.has(t.identifier)) {
        const p=local(t), start=tapStarts.get(t.identifier)!;
        worldInteraction.orbit.move(t.identifier,p);
        if(Math.hypot(p.x-start.x,p.y-start.y)>10)start.t=-Infinity;
      }
    }
  };

  const end = (e: TouchEvent) => {
    // Only swallow touches on the game itself, so taps on HTML menus still click.
    if (e.cancelable && el.contains(e.target as Node)) e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (dialogTouch && t.identifier === dialogTouch.id) {
        const d = dialogTouch;
        dialogTouch = null;
        const p = local(t);
        if (e.type === 'touchend' && !d.moved && dialogRail.wheel) tapListeners.forEach((fn) => fn(p.x, p.y));
        continue;
      }
      worldInteraction.orbit?.up(t.identifier);
      const tap = tapStarts.get(t.identifier);
      if (tap) {
        tapStarts.delete(t.identifier);
        const p = local(t);
        if (e.type === 'touchend' && Math.hypot(p.x - tap.x, p.y - tap.y) < 14 && performance.now() - tap.t < 450) {
          const target=live()?worldInteraction.at?.(p.x,p.y):null;
          if(target)target.run();else tapped(p.x,p.y);
        }
      }
    }
    sync(e);
  };

  const opts = { passive: false };
  el.addEventListener('touchstart', start, opts);
  el.addEventListener('touchmove', move, opts);
  // Fingers can be lifted outside the game element, so listen on window too.
  window.addEventListener('touchend', end, opts);
  window.addEventListener('touchcancel', end, opts);
  const resetAll = () => {
    resetTouch();
    resetKeys();
  };
  window.addEventListener('blur', resetAll);
  document.addEventListener('visibilitychange', resetAll);

  // Capture phase on window so we see keys before anything else can
  // swallow them; defaultPrevented is deliberately ignored.
  // While an HTML screen (start menu) is open, keys belong to it.
  const menuOpen = () => !!document.querySelector('#menu, .m-screen, #loading-map:not([hidden])');
  window.addEventListener(
    'keydown',
    (e) => {
      if (menuOpen() || typingInField(e) || document.getElementById('character') || e.ctrlKey || e.metaKey || e.altKey) return;
      const code = e.code || e.key;
      if (KEY_DIRS[code]) {
        heldKeys.add(code);
        const { x, y } = keyboardDir();
        if (x && y) recznie = true;
        activity.last = performance.now();
        e.preventDefault();
      } else if (live() ? klawisz(e) === skroty.lecz : code === 'KeyH') {
        if (!e.repeat) healRequest = true;
      } else if (live() && klawisz(e) === skroty.akcja) {
        if (!e.repeat) requestInteraction();
      } else if (live() && klawisz(e) === skroty.unik) {
        if (!e.repeat) requestUnik();
      } else if (live() && klawisz(e) === skroty.moc) {
        if (!e.repeat) strongRequest = true;
      } else if (ATTACK_KEYS.has(code)) {
        if (!e.repeat) {
          touchInput.attack = true;
          if (code === 'Space' || code === 'KeyJ') startHold('key');
          tapListeners.forEach((fn) => fn(-1, -1));
        }
        e.preventDefault();
      }
    },
    true,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      heldKeys.delete(e.code || e.key);
      if (!heldKeys.size) recznie = false;
      if (hold.active && hold.mode === 'key' && (e.code === 'Space' || e.code === 'KeyJ')) endHold();
      // A released modifier or unknown key can hide other keyups on some
      // systems; with no direction keys reported down we start clean.
      if (e.key === 'Meta' || e.key === 'Alt' || e.key === 'Control') resetKeys();
    },
    true,
  );

  // Mouse: a left click on the game swings the sword too.
  el.addEventListener('mousemove', (e) => {
    mouse.x = e.offsetX;
    mouse.y = e.offsetY;
    if (hold.active && hold.mode === 'mouse' && Math.hypot(mouse.x - holdOrigin.x, mouse.y - holdOrigin.y) > 14) hold.dragged = true;
    if (railMouseDown) {
      dialogRail.set?.(e.offsetY);
      return;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) railMouseDown = false;
    if (e.button === 0 && hold.active && hold.mode === 'mouse') endHold();
  });
  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    mouse.x = e.offsetX;
    mouse.y = e.offsetY;
    if (dialogRail.hit?.(e.offsetX, e.offsetY)) {
      railMouseDown = true;
      dialogRail.set?.(e.offsetY);
      return;
    }
    // A sign or item behind a menu button must never take its click.
    if (dialogRail.open) {
      tapListeners.forEach(fn => fn(e.offsetX, e.offsetY));
      return;
    }
    if (onHeal(e.offsetX, e.offsetY)) {
      healRequest = true;
      return;
    }
    // Resolve again on click: the hero, camera or object may have moved since hover.
    if (live() && !onMenuButton(e.offsetX, e.offsetY)) {
      const target = worldInteraction.at?.(e.offsetX, e.offsetY);
      if (target) { cancelPress(); target.run(); return; }
    }
    // A click on the ☰ menu button only opens the menu: no swing, so no talk with someone standing near.
    if (!onMenuButton(e.offsetX, e.offsetY)) {
      startHold('mouse');
      holdOrigin.x = e.offsetX;
      holdOrigin.y = e.offsetY;
      touchInput.attack = true;
      pendingAim = { x: e.offsetX, y: e.offsetY }; // the swing goes towards the click
    }
    tapListeners.forEach((fn) => fn(e.offsetX, e.offsetY));
  });
  // A computer's wheel scrolls an open dialog too tall for the screen (no need to find its rail).
  el.addEventListener('wheel', (e) => {
    if (!dialogRail.wheel) return;
    e.preventDefault();
    dialogRail.wheel(e.deltaY);
  }, { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

