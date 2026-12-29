import type { LocationResult } from '@/lib/location';

/** Beyond this, the sample mechanics are not "nearby" and the map says so. */
const NEARBY_KM = 40;

export type PinSource = 'sample' | 'moved' | 'locating' | LocationResult['status'];

export function pinHint(source: PinSource, km: number, web = false) {
  switch (source) {
    case 'sample':
      return 'Sample location · Tap the arrow to use yours';
    case 'moved':
      return 'Pin moved by you · Sample mechanics';
    case 'locating':
      return 'Finding your location…';
    case 'found':
      return km > NEARBY_KM
        ? `Your location · Sample mechanics are ${Math.round(km).toLocaleString('en')} km away, in Bengaluru`
        : 'Your location · Sample mechanics';
    case 'denied':
      return web ? 'Location is not allowed for this website' : 'Location is not allowed. Tap here to open Settings';
    case 'off':
      return 'Location is switched off on this device';
    case 'unavailable':
      return 'Could not find your location. Try again outdoors';
  }
}
