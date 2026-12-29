import { DEFAULT_USER_PIN, type Mechanic } from '@/data/revcheck';
import { distanceKm, type Coordinate, type LocationResult } from '@/lib/location';

/** The sample mechanics are written for Bengaluru. Further away than this, they are placed around the driver instead. */
const NEARBY_KM = 40;

export const isFarFromSamples = (pin: Coordinate) => distanceKm(pin, DEFAULT_USER_PIN) > NEARBY_KM;

/** The same sample mechanics at the same distances, but around the driver. The map says so. */
export function samplesAround(mechanics: Mechanic[], pin: Coordinate): Mechanic[] {
  if (!isFarFromSamples(pin)) return mechanics;
  // A degree of longitude is shorter away from the equator.
  const squeeze = Math.cos((DEFAULT_USER_PIN.latitude * Math.PI) / 180) / Math.max(0.1, Math.cos((pin.latitude * Math.PI) / 180));
  const move = (c: Coordinate) => ({
    latitude: pin.latitude + (c.latitude - DEFAULT_USER_PIN.latitude),
    longitude: pin.longitude + (c.longitude - DEFAULT_USER_PIN.longitude) * squeeze,
  });
  return mechanics.map((m) => ({ ...m, coordinate: move(m.coordinate), routeToPin: m.routeToPin.map(move) }));
}

export type PinSource = 'sample' | 'moved' | 'locating' | LocationResult['status'];

export function pinHint(source: PinSource, placed: boolean, web = false) {
  switch (source) {
    case 'sample':
      return 'Sample location · Tap the arrow to use yours';
    case 'moved':
      return 'Pin moved by you · Sample mechanics';
    case 'locating':
      return 'Finding your location…';
    case 'found':
      return placed ? 'Your location · Sample mechanics, placed around you' : 'Your location · Sample mechanics';
    case 'denied':
      return web ? 'Location is not allowed for this website' : 'Location is not allowed. Tap here to open Settings';
    case 'off':
      return 'Location is switched off on this device';
    case 'unavailable':
      return 'Could not find your location. Try again outdoors';
  }
}
