import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * A graphics driver fault closes the whole app, and no code can catch it. So
 * Android notes when the 3D starts and clears the note once it is drawing. Two
 * starts in a row that never got that far mean this phone cannot run it, and
 * Home then keeps its still picture instead of crashing again.
 */
const KEY = `revcheck.3d-starting.${Constants.expoConfig?.version ?? ''}`;

export async function mayStart3D(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const unfinished = Number(await AsyncStorage.getItem(KEY)) || 0;
    if (unfinished >= 2) return false;
    await AsyncStorage.setItem(KEY, String(unfinished + 1));
  } catch {
    // Storage trouble should not cost the user the 3D car.
  }
  return true;
}

export function started3D() {
  if (Platform.OS === 'android') void AsyncStorage.removeItem(KEY).catch(() => {});
}
