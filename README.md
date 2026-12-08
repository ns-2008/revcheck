# RevCheck

A vehicle diagnostics companion app, built with **Expo SDK 58 / React Native 0.88** and Expo Router. College prototype by Neil.

RevCheck helps a driver understand what their car is telling them and find help. It has a monochrome, premium design and is **honest about every result**: each one is labelled **Measured** (computed from real sensor data), **Estimate** (interpreted by rules or a formula) or **Demo** (pre-written sample data).

## Features

| Feature | Status |
|---|---|
| **Engine-sound analysis**: records 10 s from the microphone and measures firing frequency (FFT + harmonic summation), rhythm steadiness, loudness and an MFCC fingerprint; estimates idle RPM from the cylinder count | Working: real on-device signal processing, unit-tested |
| **Warning-light camera**: live preview, permission handling, capture, retake, crop to the on-screen frame and preparation for an on-device TFLite model | Camera working on iOS and Android. Recognition paused: see below |
| **Interactive 3D engine** on Home (React Three Fiber + expo-gl): drag to rotate, animated pistons | Working |
| **"Won't start" triage**: question-based likely causes | Working (rules, labelled Estimate) |
| Mechanics, booking, prices, roadside dispatch, map | UI prototype with clearly labelled demo data, no backend |
| Activity history, profile and vehicle, persisted on the device | Working |

## Why warning-light recognition is paused

The full on-device pipeline exists (capture → crop → resize → TFLite inference → confidence threshold → "unable to recognise"). Training a model needs real dashboard photos with a clear licence. The free public datasets that were reviewed contained stock photos re-labelled as CC BY, so they were rejected. A workflow for collecting our own photos with owner permission is in [`tools/warning-lights/`](tools/warning-lights/COLLECTING_PHOTOS.md). Until a model is trained, the app says so instead of guessing.

## Run it

```bash
npm install
npx expo start          # scan the QR code with Expo Go (iOS / Android)
npx tsc --noEmit        # typecheck
npx expo lint           # lint
npm test                # unit tests (Jest)
```

Android APK builds use EAS: `npx eas-cli@latest build -p android --profile preview`.

## Project layout

```
src/app                  screens (Expo Router)
src/components           UI kit, editorial layout, 3D engine, camera and engine-sound screens
src/lib/audio            DSP and engine-sound analysis
src/lib/warningLights    warning-light classes and on-device classifier
tools/warning-lights     dataset licence review and training scripts (Python)
```

## Known limitations

- Warning-light recognition needs a trained model and a development build (TFLite is not in Expo Go).
- The map screen does not open on the Android APK yet.
- RevCheck identifies symbols and measures sound; it does **not** diagnose mechanical faults.

Photo credits and licences are listed in the app under **Profile → Image credits & licences**.

## Licence

[MIT](LICENSE)
