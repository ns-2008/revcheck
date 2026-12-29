/** The parts of the 3D engine that can be tapped, top to bottom. */
export const ENGINE_PARTS = [
  {
    id: 'cover',
    name: 'Cam cover',
    blurb: 'Seals the top of the engine and keeps oil around the camshafts and valves.',
  },
  {
    id: 'head',
    name: 'Cylinder head',
    blurb: 'Holds the valves and spark plugs. Fresh air enters here and exhaust leaves.',
  },
  {
    id: 'pistons',
    name: 'Pistons and rods',
    blurb: 'Each burn pushes a piston down. Its connecting rod passes that push to the crankshaft.',
  },
  {
    id: 'block',
    name: 'Cylinder block',
    blurb: 'The main casting. The pistons slide in its bores while coolant carries heat away.',
  },
  {
    id: 'crank',
    name: 'Crankshaft',
    blurb: 'Turns piston strokes into rotation. A four-cylinder fires twice per turn: the rhythm the engine-sound check measures.',
  },
  {
    id: 'pan',
    name: 'Oil pan',
    blurb: 'Stores the oil that the pump circulates. Running low can trigger the oil-pressure light.',
  },
] as const;

export type EnginePartId = (typeof ENGINE_PARTS)[number]['id'];

export function enginePart(id: EnginePartId) {
  return ENGINE_PARTS.find((p) => p.id === id)!;
}

/** Next or previous part, wrapping round. Starts from the top when nothing is selected. */
export function stepPart(current: EnginePartId | null, step: 1 | -1): EnginePartId {
  const n = ENGINE_PARTS.length;
  const i = ENGINE_PARTS.findIndex((p) => p.id === current);
  if (i < 0) return ENGINE_PARTS[step === 1 ? 0 : n - 1]!.id;
  return ENGINE_PARTS[(i + step + n) % n]!.id;
}
