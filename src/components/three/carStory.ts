import type { CarPartId } from './carParts';

/** One camera shot. Scrolling moves smoothly from each shot to the next. */
export interface Shot {
  /** Point on the car (front is x, up is y, driver's right is z) held in the middle of the view. */
  at: readonly [number, number, number];
  /** Which way the car faces, in radians. It keeps turning the same way, so scrolling walks round it. */
  yaw: number;
  /** Half the width of the view at the car: smaller is closer. */
  halfWidth: number;
  /** Moves the car up the screen, as a share of halfWidth, to clear the text. */
  rise: number;
  /** Camera height as a share of its distance: higher looks down more. */
  tilt: number;
  /** 0 = assembled, 1 = fully apart. */
  explode: number;
  hood: number;
  roof: number;
  wheels: number;
  /** Part that lights up while this shot is on screen. */
  focus: CarPartId | null;
}

const CLOSED = { explode: 0, hood: 0, roof: 0, wheels: 0 };

/** Home, top to bottom: the car, engine, dashboard, battery, wheel, everything apart, goodbye. */
export const SHOTS: Shot[] = [
  { ...CLOSED, at: [0, 0.6, 0], yaw: -1.05, halfWidth: 2.05, rise: -0.28, tilt: 0.2, focus: null },
  { ...CLOSED, hood: 1, at: [1.35, 0.68, 0], yaw: -0.85, halfWidth: 0.95, rise: 0.45, tilt: 0.5, focus: 'engine' },
  { ...CLOSED, roof: 1, at: [0.48, 0.9, 0.34], yaw: 1.5, halfWidth: 0.34, rise: 0.62, tilt: 0.56, focus: null },
  { ...CLOSED, hood: 1, at: [1.12, 0.72, -0.44], yaw: 3.35, halfWidth: 0.58, rise: 0.6, tilt: 0.62, focus: 'battery' },
  { ...CLOSED, wheels: 1, at: [1.36, 0.36, -1.1], yaw: 3.75, halfWidth: 0.72, rise: 0.55, tilt: 0.12, focus: 'wheels' },
  { explode: 1, hood: 0, roof: 0, wheels: 0, at: [0, 1.0, 0], yaw: 5.4, halfWidth: 2.2, rise: 0.12, tilt: 0.16, focus: null },
  { ...CLOSED, at: [0, 0.6, 0], yaw: 8.35, halfWidth: 2.0, rise: 0.55, tilt: 0.24, focus: null },
];
/** The shot where parts can be tapped. */
export const EXPLORE = 5;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The shot at a scroll position, where 1.5 is halfway from the second to the third. */
export function shotAt(progress: number): Shot {
  const p = Math.min(SHOTS.length - 1, Math.max(0, progress));
  const i = Math.min(SHOTS.length - 2, Math.floor(p));
  const a = SHOTS[i]!;
  const b = SHOTS[i + 1]!;
  // Rest a little on every shot, and ease between them.
  const r = Math.min(1, Math.max(0, (p - i - 0.1) / 0.8));
  const t = r * r * (3 - 2 * r);
  const nearest = SHOTS[Math.round(p)]!;
  return {
    at: [mix(a.at[0], b.at[0], t), mix(a.at[1], b.at[1], t), mix(a.at[2], b.at[2], t)],
    yaw: mix(a.yaw, b.yaw, t),
    halfWidth: mix(a.halfWidth, b.halfWidth, t),
    rise: mix(a.rise, b.rise, t),
    tilt: mix(a.tilt, b.tilt, t),
    explode: mix(a.explode, b.explode, t),
    hood: mix(a.hood, b.hood, t),
    roof: mix(a.roof, b.roof, t),
    wheels: mix(a.wheels, b.wheels, t),
    focus: Math.abs(p - Math.round(p)) < 0.3 ? nearest.focus : null,
  };
}
