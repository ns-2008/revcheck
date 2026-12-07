import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useRevCheck } from '@/context/RevCheckContext';
import { DEFAULT_VEHICLE_ID, findVehicle, VEHICLE_CATALOGUE, type VehicleModel } from '@/data/vehicles';

/** Personal details. Stored on this device only until accounts exist. */
export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  city: string;
}

export interface UserVehicle {
  modelId: string;
  year: string;
  registration: string;
}

interface ProfileContextValue {
  loaded: boolean;
  profile: UserProfile;
  saveProfile: (p: UserProfile) => Promise<void>;
  vehicle: UserVehicle;
  vehicleModel: VehicleModel;
  saveVehicle: (v: UserVehicle) => Promise<void>;
}

const PROFILE_KEY = 'revcheck.profile.v1';
const VEHICLE_KEY = 'revcheck.vehicle.v1';

const EMPTY_PROFILE: UserProfile = { name: '', phone: '', email: '', city: '' };
const DEFAULT_VEHICLE: UserVehicle = { modelId: DEFAULT_VEHICLE_ID, year: '', registration: '' };

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { setVehicleType } = useRevCheck();
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(EMPTY_PROFILE);
  const [vehicle, setVehicle] = useState<UserVehicle>(DEFAULT_VEHICLE);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [p, v] = await Promise.all([AsyncStorage.getItem(PROFILE_KEY), AsyncStorage.getItem(VEHICLE_KEY)]);
        if (cancelled) return;
        if (p) setProfile({ ...EMPTY_PROFILE, ...JSON.parse(p) });
        if (v) {
          const parsed: UserVehicle = { ...DEFAULT_VEHICLE, ...JSON.parse(v) };
          if (findVehicle(parsed.modelId)) setVehicle(parsed);
        }
      } catch {
        // Corrupt or unavailable storage: keep defaults rather than crash.
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const vehicleModel = findVehicle(vehicle.modelId) ?? VEHICLE_CATALOGUE[0];

  // Keep the diagnostic engine's car/bike mode in step with the chosen vehicle.
  useEffect(() => {
    setVehicleType(vehicleModel.kind);
  }, [setVehicleType, vehicleModel.kind]);

  const saveProfile = useCallback(async (p: UserProfile) => {
    setProfile(p);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  }, []);

  const saveVehicle = useCallback(async (v: UserVehicle) => {
    setVehicle(v);
    await AsyncStorage.setItem(VEHICLE_KEY, JSON.stringify(v));
  }, []);

  const value = useMemo(
    () => ({ loaded, profile, saveProfile, vehicle, vehicleModel, saveVehicle }),
    [loaded, profile, saveProfile, vehicle, vehicleModel, saveVehicle],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider');
  return ctx;
}
