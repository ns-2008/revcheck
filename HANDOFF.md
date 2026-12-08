# RevCheck — Project Handoff

_Last updated: 2026-12-08. Read this first when resuming. Device testing status lives in
[TESTING-TRACKER.md](TESTING-TRACKER.md)._

The folder and package are named `skillswap`, but the app is **RevCheck**, a vehicle
diagnostics and roadside-mechanic app built with Expo SDK 58 and Expo Router.

**Next milestone:** review the whole app in **Expo Go on iPhone**, list issues, then arrange the
Android development build (EAS) — only with the user's explicit approval.

---

## 1. How to resume

Run from PowerShell in `C:\Users\neils\Documents\skillswap`.

```powershell
npx expo start --clear
```
Scan the QR code with the iPhone camera to open in Expo Go.

```powershell
npx expo start --web --clear --port 8081
```
Web preview at http://localhost:8081 (in Claude Code: `.claude/launch.json` → "expo-web").

Checks (all must pass before calling a task done):

```powershell
npx tsc --noEmit
```
```powershell
npx expo lint --no-cache
```
```powershell
npm test
```

Git is not on PATH. Use GitHub Desktop or its bundled git:

```powershell
& "$env:LOCALAPPDATA\GitHubDesktop\app-3.7.2\resources\app\git\cmd\git.exe" status
```

**Preview gotchas:** after installing packages or editing `metro.config.js`, restart Metro with
`--clear`. "Unknown module", "Failed to fetch" or `useRevCheck must be used inside RevCheckProvider`
in the web preview are stale-bundle/hot-reload artefacts: restart and hard-reload.
`expo-doctor` reports `.expo/` as not ignored only because it cannot find `git` on PATH; it is ignored.

**EAS builds:** never without explicit approval. The app now contains native modules Expo Go
lacks (TFLite), so real warning-light recognition needs a development build:
`npx eas-cli@latest build --platform android --profile development`.

---

## 2. Design language (implemented)

- **Colours:** black, charcoal, white, muted grey. Red **only** for genuine warnings (critical
  results, red rim light on the 3D engine). No blue, cyan, mint or colourful gradients.
- **Type:** large uppercase titles (800 weight, letter-spaced), overline section labels, light
  (300) numerals for stats.
- **Structure:** hairline rules instead of boxed cards; full-bleed photos that fade into black on
  every edge (never framed); square-cornered controls; outline buttons.
- **Shared kit:** `src/components/editorial/index.tsx` — `Page`, `PageHeader` (optional cinematic
  photo header), `SectionLabel`, `Rows`/`Row`, `FilterBar`, `Stats`. `SubScreenHeader` for pushed screens.
- **Honesty labels:** `SourceBadge` = **Measured** (from the device's own sensors), **Estimate**
  (interpreted: model, rules or a formula), **Demo data** (pre-written). Every demo is labelled.
- Inspired by premium automotive websites; no Porsche (or other) branding or assets copied.

---

## 3. Standing rules (from the user)

- No EAS build or APK without explicit approval.
- No unnecessary dependencies; install with `npx expo install`. No paid APIs or hardware.
- Never fabricate diagnostics, "No issues found", or confidence numbers. Sound alone does not diagnose faults.
- Real licensed photography only (no AI images); credit every photo (`src/data/credits.ts`, shown on the Credits screen).
- OBD-II is out of scope for now. Local commits only; don't push unless asked. Don't rename the folder.
- Typecheck, lint and tests before declaring anything done.

---

## 4. What's built (by phase)

| Phase | What | Key files |
|---|---|---|
| 2 | Cinematic Home hero (licensed greyscale photo, frameless) | `src/app/(tabs)/index.tsx` |
| 3 | Scroll-linked parallax (Reanimated, real scroll position, reduced-motion aware) | same |
| 4 | Real-time 3D inline-four: slider-crank kinematics, scroll explodes it, drag rotates it, studio lighting, fits phone screens | `src/components/three/*` |
| 5 | Diagnose, Mechanics, Activity, Profile redesigned; credits on their own screen | `src/app/(tabs)/*`, `src/app/credits.tsx` |
| 6 | Warning-light scanner: camera crash mitigations + on-device TFLite pipeline + Colab training notebook | `WarningLightModal.tsx`, `src/lib/warningLights/*`, `tools/warning-lights/` |
| 6½ | TFLite loaded lazily so the app runs in Expo Go | `classifier.ts` |
| 7 | Engine sound: raw PCM from `expo-audio` `useAudioStream`; FFT, MFCC, firing frequency, RPM estimate, rhythm/loudness variation, quality gates | `src/lib/audio/*`, `EngineSoundScreen.tsx` |
| 8 | 28 unit tests; legacy screens rebuilt; monochrome icon set; black splash; SDK patch updates | `src/__tests__`, `ServiceScreens.tsx`, `tools/brand/make-icons.ps1` |

### Warning-light recognition (Phase 6)
Photo → centre crop (reticle area) → 224×224 → JPEG decode (`jpeg-js`) → TFLite
(`react-native-fast-tflite` + `react-native-nitro-modules`). Names a symbol only at ≥60% confidence,
otherwise "Not sure" with the closest matches; an `other` class lets it say "not a warning light".
It identifies the **symbol**, never the fault behind it. Results are labelled **Estimate**.
**No model ships yet** — `src/lib/warningLights/modelAsset.ts` is `null`, and the scanner says so.
To add one: train with `tools/warning-lights/train_warning_lights.ipynb` (Colab), copy
`warning_lights.tflite` into `assets/models/`, set `MODEL_ASSET = require('@/assets/models/warning_lights.tflite')`.
Class order is in `src/lib/warningLights/classes.ts` and must match the notebook's folders.

### Engine sound (Phase 7)
Verified API: `useAudioStream` (expo-audio 58) delivers float32 PCM buffers from the microphone on
iOS/Android/web, and expo-audio is included in Expo Go. Records 10 s at 48 kHz. Reports:
- **Measured:** firing frequency (harmonic summation on a decimated signal), rhythm variation
  (drift between 1 s windows), loudness variation, dominant frequency, level (dBFS), MFCC fingerprint (saved).
- **Estimate:** idle RPM = firing Hz × 120 ÷ cylinders (four-stroke; user picks cylinder count).
- Steadiness wording: Steady (<2%), Some variation (2–5%), Irregular (>5%) — with "only an inspection can tell why".
- Rejects recordings that are too short, too quiet, clipped, or have no clear rhythm.
- The old loudness-to-fault classifier (fake "Timing chain 96%") was removed. Its scenarios remain as **Demo samples** only.

---

## 5. What is simulated (and labelled)

- Mechanic listings, ratings, ETAs, dispatch tracking, bookings, prices, verification and deposits — sample data, no backend; "Demo data" / "Simulated dispatch" shown.
- Warning-light and engine **demo samples** (pre-written results, labelled Demo; activity entries end "(demo)").
- Triage ("Won't start") gives a likely cause from the user's answers — rules, labelled Estimate.
- OBD-II: not implemented; the screen says "No adapter connected".

---

## 6. Outstanding issues

See [TESTING-TRACKER.md](TESTING-TRACKER.md) for the full list. Headlines:
- No trained warning-light model yet (needs a dataset and a Colab run).
- Camera crash fix and recognition untested on a physical Android device.
- Engine-sound recording path untested with a real microphone (maths is unit-tested).
- `react-native-fast-tflite` is flagged "untested on New Architecture" by React Native Directory metadata (it is Nitro-based; verify in the dev build).
- `npm audit`: critical `cross-spawn` and moderate `minimatch` inside Expo CLI tooling (pre-existing, not shipped in the app).
- The current diagnostic result is held in memory, so `/result` is empty after an app restart (history is persisted).

---

## 7. Project structure

```
app.json / eas.json / metro.config.js (tflite asset ext)
src/app/(tabs)/          index (Home), diagnose, mechanics, activity, profile
src/app/                 engine, warning, triage, battery, booking, prices, map, towing, result,
                         credits, vehicle, profile-edit, obd, mechanic/[id], design-system (dev)
src/components/editorial Shared editorial kit
src/components/revcheck  EngineSoundScreen, WarningLightModal (scanner), ServiceScreens,
                         SubScreenHeader, MechanicMap(.web), SilentTriageWizard, VehicleHero, Icon
src/components/three     EngineSection, EngineModel, EngineCanvas(.web), kinematics
src/components/ui        AppText, Button, Badge/SeverityChip/SourceBadge, …
src/lib/audio            dsp.ts, engineAnalysis.ts (+ tests)
src/lib/warningLights    classes.ts, classifier.ts(.web), modelAsset.ts
src/data                 revcheck.ts, diagnostics.ts (labelling rules), vehicles.ts, credits.ts
src/__tests__            kinematics, model-output and labelling tests
tools/warning-lights     train_warning_lights.ipynb (+ .py source)
tools/brand              make-icons.ps1 (code-drawn monochrome icon set)
```

**Stack:** Expo 58.1.x, React Native 0.88, React 19, TypeScript, typed routes, React Compiler,
Reanimated 4.7, three 0.187 + @react-three/fiber 9 + expo-gl, expo-camera, expo-audio,
react-native-fast-tflite 3 + nitro-modules, jest-expo.
