/**
 * The trained warning-light model.
 *
 * No model ships yet. After training with
 * tools/warning-lights/train_warning_lights.ipynb, copy the exported
 * `warning_lights.tflite` into assets/models/ and replace `null` below with:
 *
 *   require('@/assets/models/warning_lights.tflite')
 *
 * Also remove `react-native-fast-tflite` and `react-native-nitro-modules` from
 * `expo.autolinking` in package.json and add the `react-native-fast-tflite` plugin
 * back to app.json. Both are left out of builds while there is no model to run.
 *
 * Until then the scanner says the model is not installed. It never guesses.
 */
export const MODEL_ASSET: number | null = null;
