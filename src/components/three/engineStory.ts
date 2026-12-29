import type { EnginePartId } from './engineParts';

/** One camera shot. Scrolling moves smoothly from each shot to the next. */
export interface Shot {
  /** 0 = assembled, 1 = fully apart. */
  explode: number;
  /** Which way the engine faces, in radians. */
  yaw: number;
  /** Half the width of the view at the engine: smaller is closer. */
  halfWidth: number;
  /** Height the camera looks at. Lower values move the engine up the screen. */
  lookY: number;
  /** Camera height as a share of its distance: higher looks down more. */
  tilt: number;
  /** Part that lights up while this shot is on screen. */
  focus: EnginePartId | null;
}

/** Home, top to bottom: hello, listen, look, explore, get help. */
export const SHOTS: Shot[] = [
  { explode: 0, yaw: -0.95, halfWidth: 1.75, lookY: 0.75, tilt: 0.34, focus: null },
  { explode: 0.62, yaw: -0.5, halfWidth: 1.4, lookY: -0.45, tilt: 0.36, focus: 'pistons' },
  { explode: 0.75, yaw: 0.75, halfWidth: 1.7, lookY: -2.6, tilt: 0.3, focus: 'pan' },
  { explode: 1, yaw: -0.6, halfWidth: 2.25, lookY: -0.35, tilt: 0.12, focus: null },
  { explode: 0, yaw: -2.3, halfWidth: 1.75, lookY: -1.15, tilt: 0.32, focus: null },
];
export const EXPLORE = 3;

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
    explode: mix(a.explode, b.explode, t),
    yaw: mix(a.yaw, b.yaw, t),
    halfWidth: mix(a.halfWidth, b.halfWidth, t),
    lookY: mix(a.lookY, b.lookY, t),
    tilt: mix(a.tilt, b.tilt, t),
    focus: Math.abs(p - Math.round(p)) < 0.3 ? nearest.focus : null,
  };
}
