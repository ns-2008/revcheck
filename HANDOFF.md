# RevCheck — Project Handoff

_Last updated: 2026-12-08 (end of session). Read this first when resuming._

The folder and package are named `skillswap`, but the app is **RevCheck**, a vehicle
diagnostics and roadside-mechanic app built with Expo SDK 58 and Expo Router.

---

## 1. How to resume (exact commands)

Run these from PowerShell in `C:\Users\neils\Documents\skillswap`.

```powershell
cd C:\Users\neils\Documents\skillswap
```

Start the web preview with a cleared Metro cache, then open http://localhost:8081:

```powershell
npx expo start --web --clear --port 8081
```

Start for a phone using Expo Go or a dev build (scan the QR code):

```powershell
npx expo start --clear
```

Typecheck and lint (both must pass before calling any task done):

```powershell
npx tsc --noEmit
```

```powershell
npx expo lint --no-cache
```

Git is **not on PATH** on this machine. Use GitHub Desktop, or its bundled git:

```powershell
& "$env:LOCALAPPDATA\GitHubDesktop\app-3.7.2\resources\app\git\cmd\git.exe" status
```

Inside Claude Code, the preview config is `.claude/launch.json`, named "expo-web"
(it runs `expo start --web --clear --port 8081`).

**If the preview shows a blank screen or errors:** it is usually stale hot-reload state in an
already-open tab. Errors like `useRevCheck must be used inside RevCheckProvider`,
`Cannot initialize hmrClient twice`, or a missing deleted module (`VehicleToggle`) all
come from that. Fix it by restarting with `--clear` and hard-reloading the browser tab (Ctrl+Shift+R).

**EAS builds:** do **not** start one without the user's explicit approval. When approved,
git was previously unavailable, so builds ran with `EAS_NO_VCS=1`:

```powershell
$env:EAS_NO_VCS=1; npx eas-cli@latest build --platform android --profile preview
```

---

## 2. Tomorrow's design direction (DECIDED, NOT YET IMPLEMENTED)

This **replaces** the current split of a black Home and a navy Diagnose.

### One visual identity across the entire app
Use **only** these colours:
- Deep black backgrounds.
- Charcoal blocks, cards, panels and buttons.
- Slightly lighter charcoal for subtle depth and hierarchy.
- White typography and accents.
- Muted grey secondary text and borders.

**Absolutely no blue, navy, mint green, bright green, cyan or other colourful accents.**
This applies to Home, Diagnose, Mechanics, Activity, Profile, every individual feature
screen (engine, warning, triage, battery, map, towing, booking, prices, result, obd),
modals, bottom sheets, buttons, chips, menus and the tab bar. Nothing should look like a
different app.

Open question for the implementer: severity still needs to be readable. Warnings and
critical are currently amber and red. Either keep them as small functional status marks,
or express them in greyscale with text and icon weight. Ask the user before deciding.

### Home: cinematic black supercar
- The car no longer has to be the GTC4Lusso. Any suitable supercar is fine, including a LaFerrari.
- The reference is the Porsche commercial website aesthetic: a black supercar in a black or
  near-black studio, where the car and background blend into **one continuous composition**.
- Subtle white highlights reveal the silhouette, curves and bodywork, with carefully controlled reflections.
- Transitions between car, background and text should feel natural, with white type integrated into the composition.
- **Most important:** the car must NOT look like a photo inside a rectangular frame on black.
  It should emerge from the darkness, with no visible image edges. Use a dark-background
  photo plus edge gradients or masking, never a boxed image.
- No greenery, roads, daylight, mountains or busy backgrounds.
- Use genuine automotive photography with proper usage rights (CC licence or similar),
  never AI-generated cars. Credit the photo in Profile → About, as is done for the current photo.

### Diagnose: a different vehicle
- Do **not** reuse the Home car image. Use a separate premium vehicle visual.
- The layout stays inspired by the Mercedes/MBito diagnostic dashboard: vehicle centrepiece,
  make/model selector, connected status, category row, fault counts and recent results.
- Recolour it to the black and charcoal identity with white accents (no navy).

### Must be preserved
Home, Diagnose and its features, Mechanics and mechanic profiles, Activity and history,
Profile and profile editing, vehicle catalogue and selection, local persistence, navigation,
and **every demo-data label, disclaimer and honesty indicator**.

---

## 3. Standing rules (from the user)

- No EAS build without explicit approval.
- No unnecessary dependencies. Install with `npx expo install`.
- Never fabricate diagnostic readings or "No issues found". Label simulated features Demo/Estimate.
- Don't replace working features with static mockups or fake integrations.
- Real photography only, never AI-generated car images.
- Keep photo attribution in Profile → About.
- Work incrementally, test every screen, and run typecheck and lint before declaring done.
- Minimal animation, no glow or flashy effects, no overly rounded cards.
- The camera crash is paused until the user returns to it.

---

## 4. Completed work

1. **Android release startup crash (fixed and confirmed on device).** R8 stripped
   WorkManager's `WorkDatabase_Impl`, which react-native-maps pulls in. The fix sets
   `expo-build-properties.android = { enableMinifyInReleaseBuilds: false }` and removes the
   broken `extraProguardRules`. The original config is in `app.json.backup`.
2. **Redesign (2026-12-08 direction: black Home and navy Diagnose).**
   - Design tokens in `src/theme/tokens.ts` and a UI kit in `src/components/ui/`.
   - Five tabs (`src/app/(tabs)/`): Home, Diagnose, Mechanics, Activity, Profile.
   - **Home:** black, GTC4Lusso photo, outlined buttons, photo credit.
   - **Diagnose:** vehicle card, "Not connected" status, category row (Engine sound, Warning
     light, Won't start, Battery, Fault codes) with counts, a summary, and recent results with severity and source badges.
   - **Mechanics:** sample listings labelled "Demo data", specialty filter, services list.
   - **Mechanic profile** (`/mechanic/[id]`): verification checklist (all "Not yet checked"), an explanation of the reliability deposit, and request and booking actions.
   - **Activity:** history grouped by day, with filters for diagnostics, requests, bookings and repairs.
   - **Profile:** personal details, vehicle, clear history (tap twice), About with photo credit and Ferrari trademark disclaimer.
   - `/profile-edit` (validated fields), `/vehicle` (catalogue with cars and bikes, year and registration), `/obd` (honest "No adapter connected").
   - **Persistence:** AsyncStorage keys `revcheck.history.v1`, `revcheck.profile.v1` and `revcheck.vehicle.v1`.
   - **Honesty:** demo results are labelled "Demo data", a demo "normal" result shows "Sample result" (never "No issues"), and demo activity entries are marked "(demo)".
   - **Legacy feature screens** were recoloured to dark through the `RevCheckColors` remap in `src/data/revcheck.ts`.
   - **Web support:** `MechanicMap.web.tsx` fallback, because react-native-maps breaks web SSR.
3. Typecheck and lint passed and all five tabs were verified in the web preview on 2026-12-08.

---

## 5. Unfinished work and known issues

- **Camera crash (paused):** tapping the camera feature on Android crashes the app back to Home.
  The root cause has not been found, because no adb device was connected. The `expo-camera`
  plugin is **not** in `app.json` plugins and the camera permission config should be checked
  first. The camera flow is in `src/components/revcheck/WarningLightModal.tsx`; it currently
  discards the photo and returns a preset, so this is a demo.
- **Legacy feature screens** (`engine`, `warning`, `triage`, `map`, `battery`, `towing`, `booking`,
  `prices`, `result`) are recoloured, not restructured. They still render the old
  `FeatureScreen.tsx`, Engine sound crowds several actions onto one screen, and the scenario
  data still says "AI" and "92% Confidence".
- **`app.json`** still has `userInterfaceStyle: "light"` and a cream splash background (#FAF7F2), so the splash should change to black.
- Not yet tested on Android since the redesign. All verification so far was in the web preview.
- Mechanics, verification, deposit, dispatch and booking are all demo or local only. There is no backend.
- OBD-II adapter support is not implemented, and nothing is faked.
- An Expo patch update is available (58.1.1) but has not been applied.
- `crash.txt` is the original release crash log, kept for reference.

---

## 6. Project structure (key files)

```
app.json                 Expo config (name RevCheck, package com.neil_s08.revcheck, EAS account neil_s08)
app.json.backup          Pre-fix config backup
eas.json                 Build profiles: development, preview (APK), production
.claude/launch.json      Web preview config for Claude Code
src/app/_layout.tsx      Root: providers, dark theme, Stack
src/app/(tabs)/          _layout (js-tabs), index (Home), diagnose, mechanics, activity, profile
src/app/mechanic/[id].tsx, vehicle.tsx, profile-edit.tsx, obd.tsx, design-system.tsx (dev only)
src/app/{engine,warning,triage,map,battery,towing,booking,prices,result}.tsx  → legacy FeatureScreen
src/theme/tokens.ts      Palette, spacing, radius, type, severity  ← change here for the redesign
src/components/ui/       AppText, Button, Badge/SeverityChip/SourceBadge, Card, Chips, Field,
                         Layout (Screen/Reveal/SectionHeader/StatTile), ListRow, RingGauge, Sparkline
src/components/revcheck/ FeatureScreen, BottomSheet, WarningLightModal, AudioWaveform,
                         MechanicMap(.web), VehicleHero
src/context/             RevCheckContext (activity + diagnostics history), ProfileContext
src/data/                revcheck.ts (scenarios, mechanics, legacy colours), diagnostics.ts,
                         vehicles.ts (catalogue + photos), credits.ts (photo attribution)
assets/images/hero-gtc4lusso.jpg  Ferrari GTC4Lusso T (Wikimedia Commons, CC BY 4.0, Ferrari)
```

**Stack:** Expo 58.1.0, React Native 0.88.1, React 19.3, TypeScript 6, typed routes, React
Compiler, web output "server". Import `Tabs` from `expo-router/js-tabs`. Use `StyleSheet.absoluteFill`,
because `absoluteFillObject` was removed in RN 0.88.

---

## 7. Next steps (in order)

1. Start the preview and confirm everything still runs.
2. Rework `src/theme/tokens.ts` to the black, charcoal, white and grey palette, and remove `navy*`,
   `steel`, `green` and accent colours. Settle the severity-colour question with the user.
3. Update `RevCheckColors` in `src/data/revcheck.ts` and the remaining hard-coded colours to match.
4. Find and license a dark-studio black supercar photo for Home, and rebuild the Home hero as a frameless composition.
5. Find a separate licensed vehicle image for Diagnose, then recolour Diagnose.
6. Go through every tab, feature screen, modal and sheet for consistency, testing each one.
7. Then restructure the legacy feature screens, update the splash colours in `app.json`, and resume the camera crash.
