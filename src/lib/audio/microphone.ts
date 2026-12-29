import { requestRecordingPermissionsAsync } from 'expo-audio';

/** Live microphone samples. Browsers have their own version in microphone.web.ts. */
export { setAudioModeAsync, useAudioStream } from 'expo-audio';

/** Asks for the microphone. False when the user, or the phone, says no. */
export async function requestMicrophone(): Promise<boolean> {
  return (await requestRecordingPermissionsAsync()).granted;
}
