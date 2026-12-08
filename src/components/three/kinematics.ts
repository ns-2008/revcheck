/** Inline-four geometry and slider-crank kinematics for the 3D engine. */
export const CRANK_R = 0.28; // crank throw radius
export const ROD_L = 0.95; // connecting rod length
/** Inline-four firing layout: throws at 0°, 180°, 180°, 0°. */
export const PHASE = [0, Math.PI, Math.PI, 0];

/** Height of the piston pin above the crank axis at crank angle theta (slider-crank). */
export function pistonHeight(theta: number, r = CRANK_R, l = ROD_L) {
  const s = r * Math.sin(theta);
  return r * Math.cos(theta) + Math.sqrt(l * l - s * s);
}