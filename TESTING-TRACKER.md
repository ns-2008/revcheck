# RevCheck — Testing Tracker

_Last updated: 2026-12-08._ What has been verified, where, and what still needs a physical device,
a trained model, or real-world testing. Update the Status column as items are checked.

**Legend:** ✅ verified · 🟡 partly verified · ⬜ not yet tested · ⛔ blocked

## Verified so far

| Area | How | Status |
|---|---|---|
| Typecheck (`tsc`) and lint | CLI | ✅ |
| Unit tests (28): DSP on synthetic engine signals, kinematics, model-output rules, result labelling | `npm test` | ✅ |
| All screens render in the black-and-white design at 375×812 | Web preview | ✅ |
| Home parallax, 3D engine render/explode/drag | Web preview | ✅ |
| Demo samples recorded and labelled "(demo)" | Web preview | ✅ |
| Credits screen lists every photo, author, licence and link | Web preview | ✅ |

## Milestone 1 — Expo Go on iPhone (next)

| # | Check | Notes | Status |
|---|---|---|---|
| 1 | App opens; black splash; dark status bar | New icon only shows in a dev build, not Expo Go | ⬜ |
| 2 | Home parallax is smooth; reduce-motion respected | Settings → Accessibility → Motion | ⬜ |
| 3 | 3D engine renders via expo-gl; drag rotates, vertical scroll still works | First native run of R3F/expo-gl; studio reflections use PMREM, which may be unsupported on some GL contexts (falls back to lights only) | ⬜ |
| 4 | Engine sound: microphone permission prompt and denial path | | ⬜ |
| 5 | Engine sound: live spectrum moves while recording | | ⬜ |
| 6 | Engine sound: real idle → RPM close to the car's tachometer | Choose the right cylinder count. Compare several cars; note distance and phone model | ⬜ |
| 7 | Engine sound: quiet room → "No clear engine rhythm"; tapping the mic → "Too loud" | Quality gates | ⬜ |
| 8 | Engine sound: Save to report → appears in Diagnose and Activity as Measured | | ⬜ |
| 9 | Warning light: camera permission flow, preview, flash toggle | | ⬜ |
| 10 | Warning light: screen says "Needs the RevCheck development build" in Expo Go | Expected: TFLite is not in Expo Go | ⬜ |
| 10a | Warning light: "Test camera capture" shows "Camera check passed" with photo size, capture ms and prepare ms | Exercises real capture + crop/resize/JPEG decode on iOS without a model. Record the timings here | ⬜ |
| 10b | Warning light: deny camera, then the screen offers "Open settings"; allow in Settings and return | | ⬜ |
| 10c | Warning light: leave and reopen the scanner 5 times; no freeze or black preview | | ⬜ |
| 11 | Map (react-native-maps on iOS = Apple Maps) renders, pins, dispatch panel labelled simulated | | ⬜ |
| 12 | Every tab and pushed screen: safe areas, text sizes, no clipped text | | ⬜ |
| 13 | Persistence: history, profile and vehicle survive an app restart | | ⬜ |

## Needs a trained model (own photos only)

| # | Check | Status |
|---|---|---|
| M0 | Roboflow datasets checked, built and rejected for training (stock photos under a declared CC BY licence); see `tools/warning-lights/DATASET_REPORT.md` | ✅ 2026-12-08 |
| M0b | Own-photo pipeline (`check_photos.py`, `train_own.py`) runs end to end; permission rule, split by car, TFLite export (3.75 MB, matches Keras 50/50), laptop timing 1.1 ms. Verified on placeholder shapes only | ✅ 2026-12-08 |
| M1 | Collect photos: at least 8 cars with `permission=yes`, 40+ photos per class (see `COLLECTING_PHOTOS.md`); `check_photos.py` says READY | ⛔ needs photos |
| M2 | Run `train_own.py`; record test accuracy, per-class precision/recall, confusion matrix, threshold, limitations | ⛔ |
| M3 | Install `warning_lights.tflite`, set `MODEL_ASSET`, update `classes.ts` to the model's 8 classes | ⛔ |
| M4 | Development build (needs approval): on a real dashboard, recognised / unable to recognise / other behave as designed; time on the phone | ⛔ |
## Needs a physical Android device (development build)

| # | Check | Notes | Status |
|---|---|---|---|
| A0 | Preview APK (EAS build 71378267) installed on the owner's Android phone: app works (reported 2026-12-08) | Individual items below not yet checked one by one | ✅ |
| A8 | **Map screen does not open on Android** (preview APK) | Known issue, deferred by the owner. Likely Google Maps API key / react-native-maps config on Android | ❌ deferred |
| A1 | Original camera crash is gone | Fixes: expo-camera plugin, no fullscreen Modal, capture only after `onCameraReady`, mount errors surfaced. If it still crashes, capture `adb logcat` | ⬜ |
| A2 | `react-native-fast-tflite` loads under the New Architecture | Directory metadata says "untested on New Architecture" | ⬜ |
| A3 | Photo → crop → decode → inference runs and is fast enough (<1 s) | Crop now maps the on-screen reticle to photo pixels (cover scaling); confirm on Android camera aspect ratios | ⬜ |
| A4 | Engine sound on Android microphones (sample rate actually delivered, low-frequency response) | | ⬜ |
| A5 | 3D engine performance and shadows on mid-range Android GPUs | | ⬜ |
| A6 | Adaptive icon, themed (monochrome) icon, black splash | | ⬜ |
| A7 | Release build still starts (earlier R8/WorkManager fix kept) | | ⬜ |

## Real-world validation (beyond device testing)

- Engine RPM accuracy across engines (3/4/6-cylinder, petrol/diesel, motorbikes) against a tachometer or OBD reading.
- Whether rhythm-variation thresholds (2% / 5%) match what drivers would call a rough idle — collect labelled recordings before changing them.
- Warning-light model accuracy on dashboards not in the training set.

## Known issues

| Issue | Severity | Notes |
|---|---|---|
| No trained warning-light model | High (feature inactive) | Scanner says so; demo samples available |
| Current result is in memory only | Low | `/result` empty after restart; history persists |
| `npm audit` critical/moderate in Expo CLI tooling | Low | Dev tooling only; pre-existing |
| Quantised (uint8) model output is scaled by 1/255, not dequantised with the model's scale/zero-point | Low | Notebook exports float32 output, so unaffected unless the export changes |
