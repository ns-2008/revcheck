# RevCheck

A vehicle diagnostics companion app, built with **Expo SDK 58 / React Native 0.88** and Expo Router. College prototype by Neil.

### [▶ Try it in your browser](https://ns-2008.github.io/revcheck/)

No sign-up and nothing to install. It fits phones, tablets and laptops. On an iPhone, Safari's **Share → Add to Home Screen** opens it full screen like an app.

<p align="center">
  <img src="docs/screenshots/car.gif" width="280" alt="A dark 3D car: the camera flies to the engine, dashboard, battery and wheel, then the car comes apart" />
</p>

| Home | 3D car | Warning light | Engine sound |
|---|---|---|---|
| ![Home screen](docs/screenshots/home.png) | ![The car taken apart with the engine selected](docs/screenshots/car.png) | ![Oil pressure warning explained](docs/screenshots/result.png) | ![Engine sound recorder](docs/screenshots/sound.png) |

| Diagnose | Won't start | Finding a mechanic | Profile |
|---|---|---|---|
| ![Three choices: it sounds odd, a light came on, it won't start](docs/screenshots/diagnose.png) | ![One question with a start button and three answers](docs/screenshots/wont-start.png) | ![Searching for a mechanic, step by step](docs/screenshots/search.png) | ![Profile screen led by the car](docs/screenshots/profile.png) |

The same app on a laptop:

![Home on a laptop: menu on top, title on the left, 3D car on the right](docs/screenshots/laptop.png)

<sub>Captured from the running app in the web preview. The car is real-time 3D built in code, not a video or a downloaded model.</sub>

RevCheck helps a driver understand what their car is telling them and find help. It has a monochrome, premium design and is **honest about every result**: each one is labelled **Measured** (computed from real sensor data), **Estimate** (interpreted by rules or a formula) or **Demo** (pre-written sample data).

## Features

| Feature | Status |
|---|---|
| **Engine-sound analysis**: records 10 s from the microphone and measures firing frequency (FFT + harmonic summation), rhythm steadiness, loudness and an MFCC fingerprint; estimates idle RPM from the cylinder count | Working: real on-device signal processing, unit-tested |
| **Warning-light camera**: photographs a dashboard light, reads its colour from the pixels, then the driver matches the symbol to see what it means and what to do | Camera capture works on iPhone, Android and in browsers that offer a camera. Colour reading and matching are unit-tested, not yet tried on a real car. RevCheck does not name the symbol by itself yet: see below |
| **Interactive 3D car** (three.js, React Three Fiber, expo-gl): scrolling Home flies the camera to the engine, dashboard, battery and wheels, then takes the car apart; drag to turn it, tap a part to learn what it does | Working on iPhone and in browsers; new Android version not yet tested on a phone |
| **Mechanics map** with your location: Apple Maps on iPhone, OpenStreetMap on Android and the web | Working in browsers; new Android version not yet tested on a phone. The mechanics shown are sample data |
| **"Won't start"**: up to three plain questions, one per screen, that lead to a likely cause | Working (rules, labelled Estimate) |
| **Requesting a mechanic**: searches, offers someone, and books only after the driver confirms | Simulated with sample mechanics, and labelled so |
| Mechanics, booking, prices, map | UI prototype with clearly labelled demo data, no backend |
| Activity history, profile and vehicle, persisted on the device | Working |

## How the 3D car works

- **Built from curves.** An original, unbranded coupe. A few curves describe the body, and every panel, lamp and shut line is cut from that one surface.
- **Real motion.** Under the hood is a working four-cylinder engine. Piston height comes from the slider-crank equation, so pistons, rods and crankshaft stay linked at every angle.
- **Light on the GPU.** Parts are merged by material: 37 draw calls and about 72,000 triangles a frame with the car closed, shadows included. What cannot be seen is not drawn. Resolution is capped at 2x, and slow phones drop shadows instead of frames.
- **Draws only when visible.** Rendering stops on another tab or in the background.
- **Safe to fail.** A still image shows first and stays if 3D cannot start. With Reduce Motion on, nothing moves by itself.
- **Accessible.** Screen readers can step through the parts and hear what each one does.

## Why the camera does not name symbols by itself yet

The on-device pipeline exists (capture → crop → resize → TFLite inference → confidence threshold → "not sure"). Training a model needs real dashboard photos with a clear licence. The free public datasets that were reviewed contained stock photos re-labelled as CC BY, so they were rejected. A workflow for collecting our own photos with owner permission is in [`tools/warning-lights/`](tools/warning-lights/COLLECTING_PHOTOS.md). Until a model is trained, the app reads the colour, asks the driver to match the symbol, and says who made the match instead of guessing.

## Run it

```bash
git clone https://github.com/ns-2008/revcheck.git
cd revcheck
npm install
npx expo start          # scan the QR code with Expo Go (iOS / Android)
npx tsc --noEmit        # typecheck
npx expo lint           # lint
npm test                # unit tests (Jest)
```

Android APK builds use EAS: `npx eas-cli@latest build -p android --profile preview`.

The web demo is built with `node scripts/build-web-demo.js` and served from the `gh-pages` branch.

## Project layout

```
src/app                  screens (Expo Router)
src/components           UI kit, editorial layout, 3D car, camera and engine-sound screens
src/lib/audio            DSP and engine-sound analysis
src/lib/triage.ts        "Won't start" questions and likely causes
src/lib/helpRequest.ts   search, offer, confirm: the stages of requesting a mechanic
src/lib/warningLights    warning-light classes and on-device classifier
tools/warning-lights     dataset licence review and training scripts (Python)
```

## Known limitations

- Naming a warning light automatically needs a trained model and a development build (TFLite is not in Expo Go).
- Lamp-colour reading is unit-tested but has not yet been validated on a range of real dashboards.
- The new Android map, camera and 3D changes have not been tested on an Android phone yet.
- Some browsers inside other apps offer websites no camera or microphone. RevCheck says so; Safari and Chrome work.
- RevCheck identifies symbols and measures sound; it does **not** diagnose mechanical faults.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Photo credits and licences are listed in the app under **Profile → Image credits & licences**.

## Licence

[MIT](LICENSE)
