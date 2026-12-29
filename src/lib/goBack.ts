import { router } from 'expo-router';

/** Back, or Home when the screen was opened directly from a link and there is nothing behind it. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
