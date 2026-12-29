import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as Location from 'expo-location';

import { distanceKm, findMyLocation } from '@/lib/location';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
}));
const api = Location as unknown as Record<string, jest.Mock<() => Promise<unknown>>>;
const at = (latitude: number, longitude: number) => ({ coords: { latitude, longitude } });

describe('finding the phone', () => {
  beforeEach(() => {
    api.requestForegroundPermissionsAsync!.mockResolvedValue({ granted: true });
    api.hasServicesEnabledAsync!.mockResolvedValue(true);
    api.getCurrentPositionAsync!.mockResolvedValue(at(19.07, 72.88));
    api.getLastKnownPositionAsync!.mockResolvedValue(null);
  });

  it('returns the real position', async () => {
    expect(await findMyLocation()).toEqual({ status: 'found', coordinate: { latitude: 19.07, longitude: 72.88 } });
  });
  it('never invents a position when permission is refused or location is off', async () => {
    api.requestForegroundPermissionsAsync!.mockResolvedValue({ granted: false });
    expect(await findMyLocation()).toEqual({ status: 'denied' });
    api.requestForegroundPermissionsAsync!.mockResolvedValue({ granted: true });
    api.hasServicesEnabledAsync!.mockResolvedValue(false);
    expect(await findMyLocation()).toEqual({ status: 'off' });
  });
  it('uses a recent position when a fresh one fails, otherwise says unavailable', async () => {
    api.getCurrentPositionAsync!.mockRejectedValue(new Error('no fix'));
    expect(await findMyLocation()).toEqual({ status: 'unavailable' });
    api.getLastKnownPositionAsync!.mockResolvedValue(at(1, 2));
    expect(await findMyLocation()).toEqual({ status: 'found', coordinate: { latitude: 1, longitude: 2 } });
  });
  it('measures distance (Mumbai to Bengaluru is about 845 km)', () => {
    const d = distanceKm({ latitude: 19.076, longitude: 72.8777 }, { latitude: 12.9716, longitude: 77.5946 });
    expect(d).toBeGreaterThan(830);
    expect(d).toBeLessThan(860);
  });
});
