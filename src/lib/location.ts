import * as Location from 'expo-location';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export type LocationResult =
  | { status: 'found'; coordinate: Coordinate }
  | { status: 'denied' }
  | { status: 'off' }
  | { status: 'unavailable' };

const TIMEOUT_MS = 12_000;

/**
 * The phone's real position, once, while the app is open. Asks for permission
 * the first time. Nothing is stored or sent anywhere.
 */
export async function findMyLocation(): Promise<LocationResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { status: 'off' };

    // A fresh fix can hang indoors, so fall back to a recent one.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), TIMEOUT_MS);
    });
    const position = (await Promise.race([fresh, timeout])) ?? (await Location.getLastKnownPositionAsync({ maxAge: 300_000 }));
    clearTimeout(timer);
    if (!position) return { status: 'unavailable' };
    const { latitude, longitude } = position.coords;
    return { status: 'found', coordinate: { latitude, longitude } };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: Coordinate, b: Coordinate) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
