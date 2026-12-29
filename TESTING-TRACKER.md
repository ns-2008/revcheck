# RevCheck — Testing Tracker

_Last updated: 2026-12-29._ What has been verified, where, and what still needs a physical device,
a trained model, or real-world testing. Update the Status column as items are checked.

**Legend:** ✅ verified · 🟡 partly verified · ⬜ not yet tested · ⛔ blocked

## Verified so far

| Area | How | Status |
|---|---|---|
| Typecheck (`tsc`) and lint | CLI | ✅ |
| Unit tests (28): DSP on synthetic engine signals, kinematics, model-output rules, result labelling | `npm test` | ✅ |
| All screens render in the black-and-white design at 375×812 | Web preview | ✅ |
| Home story: seven chapters, camera moves, buttons, 320 and 375 wide | Headless browser | ✅ 2026-12-29 |
| Demo samples recorded and labelled "(demo)" | Web preview | ✅ |
| Credits screen lists every photo, author, licence and link | Web preview | ✅ |

| Unit tests (69), including car picking and draw-call budget, the mechanic search, every Won't start path, lamp colour and location | `npm test` | ✅ 2026-12-29 |
| 3D car: tap all six parts, drag momentum, vertical swipe still scrolls, zero drawing on other tabs, Reduce Motion, no-WebGL fallback | Headless browser at 375×812, counting GPU draw calls | ✅ 2026-12-29 |
| All 16 buttons on Diagnose, Mechanics, Activity and Profile open the right screen; filled and empty history; 320-wide phone | Headless browser | ✅ 2026-12-29 |
| Mechanic request from the map, a result, battery help, towing and a mechanic's page: searches first, saves nothing before Confirm, cancel works | Headless browser | ✅ 2026-12-29 |
| Won't start: three questions, Back, result page, 320-wide phone | Headless browser | ✅ 2026-12-29 |
| iOS and Android bundles compile with the new code | `expo export` | ✅ 2026-12-29 |
| Unit tests (78), adding the map maths and camera safety | `npm test` | ✅ 2026-12-29 |
| Public web build: all 18 screens opened by direct link at 360, 390, 412, 768, 844 (landscape), 1366, 1440 and 1920 wide, no errors | Headless Edge | ✅ 2026-12-29 |
| Web map: drag, wheel, pinch, zoom buttons, move the car, request to "on the way"; location allowed and denied | Headless Edge, mouse and touch | ✅ 2026-12-29 |
| Web microphone: a generated engine sound at 820 RPM measured as 820 RPM | Headless Edge, sound file as microphone. Not a real engine | ✅ 2026-12-29 |
| Web camera: a drawn amber symbol read as amber | Headless Edge, video file as camera. Not a real dashboard | ✅ 2026-12-29 |

## Now — new work to check on iPhone in Expo Go (2026-12-29)

| # | Check | Expected | Status |
|---|---|---|---|
| N1 | Open the app, then scroll Home slowly to the end | The 3D car fills the screen at once. The camera visits the engine, dashboard, battery and wheel, the car comes apart, then the rear view, and the text eases in and out | ⬜ |
| N2 | Drag sideways, let go | It keeps turning and slows down. Swiping up or down still scrolls the page | ⬜ |
| N3 | On "Tap a part", tap each part | It lights up, the others dim, and its name appears. Tap again to clear | ⬜ |
| N4 | Metal looks like metal, not black | Reflections depend on the phone's GPU; there is a fallback | ⬜ |
| N5 | Smoothness and heat after a minute; lock and unlock the phone on Home | No stutter, no crash, car resumes | ⬜ |
| N6 | Settings → Accessibility → Motion → Reduce Motion, reopen the app | Car is still until dragged, tapped or scrolled | ⬜ |
| N7 | Warning light: photograph a **red** and an **amber** lit symbol in a real car | "Red light in your photo" / "Amber light in your photo", labelled Measured. Note any wrong colour | ⬜ |
| N8 | Warning light: photograph something with no lamp | "No clear lamp colour" | ⬜ |
| N9 | Match a symbol | Result page with meaning and advice, "matched by you", Estimate | ⬜ |
| N10 | Map → arrow → Allow | Pin moves to where you really are; far from Bengaluru it says the samples are "placed around you" | ⬜ |
| N12 | Diagnose, Mechanics, Activity, Profile: scroll and switch tabs | Titles slide in, sections ease in, photos drift, buttons sink when pressed. No stutter, nothing stays invisible | ⬜ |
| N13 | Mechanics → map → Request a mechanic | Nothing is booked on opening. It searches for about 9 seconds, offers someone, and books only after Confirm. Try Cancel and Find someone else | ⬜ |
| N14 | Diagnose → It won't start | One question at a time with a moving picture; the answer moves on by itself; the result says "Likely…" with no percentage | ⬜ |
| N11 | Map → deny location | Says it is not allowed; tapping opens Settings | ⬜ |

## Web demo on real devices

| # | Check | Status |
|---|---|---|
| W1 | iPhone Safari: Home scrolls smoothly, 3D car shows, record a sound, take a photo, map | ⬜ |
| W2 | Android Chrome: the same | ⬜ |
| W3 | Opened from inside the LinkedIn app: pages work; camera and microphone may be refused with a clear message | ⬜ |

## Milestone 1 — Expo Go on iPhone

| # | Check | Notes | Status |
|---|---|---|---|
| 1 | App opens; black splash; dark status bar | New icon only shows in a dev build, not Expo Go | ⬜ |
| 2 | Home scroll is smooth; reduce-motion respected | Settings → Accessibility → Motion | ⬜ |
| 3 | 3D car renders via expo-gl; drag rotates, vertical scroll still works | First native run of R3F/expo-gl; studio reflections use PMREM, which may be unsupported on some GL contexts (falls back to lights only) | ⬜ |
| 4 | Engine sound: microphone permission prompt and denial path | | ⬜ |
| 5 | Engine sound: live spectrum moves while recording | | ⬜ |
| 6 | Engine sound: real idle → RPM close to the car's tachometer | Choose the right cylinder count. Compare several cars; note distance and phone model | ⬜ |
| 7 | Engine sound: quiet room → "No clear engine rhythm"; tapping the mic → "Too loud" | Quality gates | ⬜ |
| 8 | Engine sound: Save to report → appears in Diagnose and Activity as Measured | | ⬜ |
| 9 | Warning light: camera permission flow, preview, flash toggle | | ⬜ |
| 10 | Replaced by N7–N9 | | — |
| 10a | Replaced by N7 | | — |
| 10b | Warning light: deny camera, then the screen offers "Open settings"; allow in Settings and return | | ⬜ |
| 10c | Warning light: leave and reopen the scanner 5 times; no freeze or black preview | | ⬜ |
| 11 | Map (react-native-maps on iOS = Apple Maps) renders, pins, request panel labelled Demo data | | ⬜ |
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
| A8 | **Map screen does not open on Android** (preview APK) | Cause: Google Maps without a key. Replaced by our own OpenStreetMap map. Check: open, drag, pinch, request a mechanic | ⬜ new APK |
| A1 | Original camera crash is gone | Fixes: expo-camera plugin, no fullscreen Modal, capture only after `onCameraReady`, mount errors surfaced. If it still crashes, capture `adb logcat` | ⬜ |
| A2 | `react-native-fast-tflite` loads under the New Architecture | Left out of builds until there is a model | ⛔ needs a model |
| A3 | Photo → crop → decode → inference runs and is fast enough (<1 s) | Crop now maps the on-screen reticle to photo pixels (cover scaling); confirm on Android camera aspect ratios | ⬜ |
| A4 | Engine sound on Android microphones (sample rate actually delivered, low-frequency response) | | ⬜ |
| A5 | 3D car performance and shadows on mid-range Android GPUs | | ⬜ |
| A6 | Adaptive icon, themed (monochrome) icon, black splash | | ⬜ |
| A9 | Animations: titles slide in, sections rise, tabs shift, buttons sink, Home car follows the scroll | If nothing moves, check Settings → Accessibility → Remove animations, and battery saver | ⬜ |
| A7 | Release build still starts (earlier R8/WorkManager fix kept) | | ⬜ |

## Real-world validation (beyond device testing)

- Engine RPM accuracy across engines (3/4/6-cylinder, petrol/diesel, motorbikes) against a tachometer or OBD reading.
- Whether rhythm-variation thresholds (2% / 5%) match what drivers would call a rough idle — collect labelled recordings before changing them.
- Warning-light model accuracy on dashboards not in the training set.

## Known issues

| Issue | Severity | Notes |
|---|---|---|
| No trained warning-light model | High | RevCheck reads the lamp colour and the driver matches the symbol; it does not name symbols by itself |
| Lamp colour not validated on real dashboards | Medium | Tested on generated lamps and one real photo of red instrument lighting |
| Current result is in memory only | Low | `/result` empty after restart; history persists |
| `npm audit` critical/moderate in Expo CLI tooling | Low | Dev tooling only; pre-existing |
| Quantised (uint8) model output is scaled by 1/255, not dequantised with the model's scale/zero-point | Low | Notebook exports float32 output, so unaffected unless the export changes |
