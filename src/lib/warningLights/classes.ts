/**
 * Warning-light classes the on-device model recognises.
 *
 * ORDER MATTERS: index i here is output i of the model. The training
 * notebook (tools/warning-lights/train_warning_lights.ipynb) builds the
 * dataset from folders sorted alphabetically, which produces exactly this
 * order. If you add a class, add a folder with the same id and retrain.
 *
 * Meanings follow the common ISO 2575 symbols. Advice is general guidance,
 * not a diagnosis of the specific fault behind the light.
 */
export type WarningLevel = 'stop' | 'caution' | 'info';
export type LampColour = 'red' | 'amber' | 'green' | 'blue';

export interface WarningLightClass {
  id: string;
  name: string;
  level: WarningLevel;
  /** Colours this lamp usually has; used only to order the matching list. */
  colours: LampColour[];
  meaning: string;
  advice: string;
  specialty: string;
  mechanicId: string;
}

export const WARNING_LIGHT_CLASSES: WarningLightClass[] = [
  {
    id: 'abs',
    name: 'ABS warning',
    level: 'caution',
    colours: ['amber'],
    meaning: 'The anti-lock braking system has a fault and may be disabled.',
    advice: 'Normal brakes still work, but wheels can lock under hard braking. Drive gently and have it checked soon.',
    specialty: 'Brakes & Suspension',
    mechanicId: 'mech-karthik',
  },
  {
    id: 'airbag',
    name: 'Airbag / SRS warning',
    level: 'stop',
    colours: ['red', 'amber'],
    meaning: 'The supplemental restraint system has a fault; airbags may not deploy.',
    advice: 'The car can be driven, but occupant protection may be reduced. Get it inspected as soon as possible.',
    specialty: 'Electrical & Alternator',
    mechanicId: 'mech-imran',
  },
  {
    id: 'battery',
    name: 'Charging system warning',
    level: 'stop',
    colours: ['red'],
    meaning: 'The battery is not being charged while the engine runs.',
    advice: 'Switch off non-essential electrics and head for help; the car may stall when the battery runs down.',
    specialty: 'Electrical & Alternator',
    mechanicId: 'mech-imran',
  },
  {
    id: 'brake_system',
    name: 'Brake system warning',
    level: 'stop',
    colours: ['red', 'amber'],
    meaning: 'Parking brake is on, brake fluid is low, or the brake system has a fault.',
    advice: 'Check the parking brake is released. If the light stays on, stop safely and do not continue driving.',
    specialty: 'Brakes & Suspension',
    mechanicId: 'mech-karthik',
  },
  {
    id: 'check_engine',
    name: 'Check engine (MIL)',
    level: 'caution',
    colours: ['amber'],
    meaning: 'The engine management system has stored a fault code.',
    advice: 'If steady, book a check soon. If flashing, reduce speed and stop driving: it can indicate a misfire.',
    specialty: 'Engine & Exhaust',
    mechanicId: 'mech-ramesh',
  },
  {
    id: 'coolant_temperature',
    name: 'Engine temperature warning',
    level: 'stop',
    colours: ['red'],
    meaning: 'The engine is overheating or coolant is low.',
    advice: 'Stop safely and switch off the engine. Do not open the coolant cap while hot.',
    specialty: 'Engine & Exhaust',
    mechanicId: 'mech-ramesh',
  },
  {
    id: 'low_fuel',
    name: 'Low fuel',
    level: 'info',
    colours: ['amber'],
    meaning: 'The fuel level is low.',
    advice: 'Refuel soon.',
    specialty: 'Engine & Exhaust',
    mechanicId: 'mech-ramesh',
  },
  {
    id: 'oil_pressure',
    name: 'Oil pressure warning',
    level: 'stop',
    colours: ['red'],
    meaning: 'Engine oil pressure is too low.',
    advice: 'Stop safely and switch off the engine immediately; running without oil pressure can destroy the engine.',
    specialty: 'Engine & Exhaust',
    mechanicId: 'mech-ramesh',
  },
  {
    id: 'other',
    name: 'Not recognised',
    level: 'info',
    colours: [],
    meaning: 'This does not look like one of the warning lights RevCheck knows.',
    advice: 'Check your owner’s manual for this symbol.',
    specialty: 'Engine & Exhaust',
    mechanicId: 'mech-ramesh',
  },
  {
    id: 'seatbelt',
    name: 'Seatbelt reminder',
    level: 'info',
    colours: ['red'],
    meaning: 'A seatbelt is not fastened.',
    advice: 'Fasten all seatbelts.',
    specialty: 'Electrical & Alternator',
    mechanicId: 'mech-imran',
  },
  {
    id: 'tyre_pressure',
    name: 'Tyre pressure (TPMS)',
    level: 'caution',
    colours: ['amber'],
    meaning: 'One or more tyres are significantly under-inflated.',
    advice: 'Check and inflate the tyres to the pressure on the door-pillar sticker; inspect for punctures.',
    specialty: 'Brakes & Suspension',
    mechanicId: 'mech-karthik',
  },
];

/** Below this top-class probability RevCheck says it is not sure instead of naming a light. */
export const MIN_CONFIDENCE = 0.6;
