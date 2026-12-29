/** The parts of the 3D car that can be tapped, top to bottom when it is apart. */
export const CAR_PARTS = [
  {
    id: 'body',
    name: 'Body',
    blurb: 'The painted shell. It carries the lights, and folds in a crash to protect the cabin.',
  },
  {
    id: 'cabin',
    name: 'Cabin and dashboard',
    blurb: 'Where the car talks to you. A warning light here is often the first sign of a problem.',
  },
  {
    id: 'engine',
    name: 'Engine',
    blurb: 'Four pistons turn fuel into motion. Their rhythm is what the engine-sound check measures.',
  },
  {
    id: 'battery',
    name: 'Battery',
    blurb: 'Powers the starter motor. A flat one is a very common reason a car will not start.',
  },
  {
    id: 'exhaust',
    name: 'Exhaust',
    blurb: 'Cleans and quietens the gases leaving the engine. A leak makes the car louder.',
  },
  {
    id: 'wheels',
    name: 'Wheels and brakes',
    blurb: 'Pads squeeze a metal disc behind each wheel. Grinding means the pads may be worn through.',
  },
] as const;

export type CarPartId = (typeof CAR_PARTS)[number]['id'];

export function carPart(id: CarPartId) {
  return CAR_PARTS.find((p) => p.id === id)!;
}

/** Next or previous part, wrapping round. Starts from the top when nothing is selected. */
export function stepPart(current: CarPartId | null, step: 1 | -1): CarPartId {
  const n = CAR_PARTS.length;
  const i = CAR_PARTS.findIndex((p) => p.id === current);
  if (i < 0) return CAR_PARTS[step === 1 ? 0 : n - 1]!.id;
  return CAR_PARTS[(i + step + n) % n]!.id;
}
