# Collecting our own warning-light photos

RevCheck's prototype model is trained **only** on photos we take ourselves, with each car owner's permission. (The Roboflow datasets are not used: see `DATASETS.md`.)

## The trick: the bulb check

Turn the key (or press Start **without** your foot on the brake/clutch) to **ignition ON, engine OFF**. Most cars light every warning lamp for a few seconds, or keep them on until the engine starts. Check engine, battery, oil pressure, ABS, airbag, seatbelt and brake (with the handbrake up) are lit together, so one sitting gives every class.

Do not run the engine indoors, and do not drive while photographing.

## Classes for the prototype (7 + other)

| Folder | Symbol |
|---|---|
| `check_engine` | Engine outline |
| `battery` | Battery with + and − |
| `oil_pressure` | Oil can with drip |
| `abs` | "ABS" in a circle |
| `airbag` | Seated person with a ball, or "AIRBAG"/"SRS" |
| `seatbelt` | Person wearing a belt |
| `brake_system` | "!" or "BRAKE" or "P" in a circle (handbrake up) |
| `other` | Anything that is **not** one of the above: other lit lamps (indicator arrows, headlight, fog, traction control, door open), unlit parts of the dashboard, speedometer digits, the fuel gauge |

Tyre pressure, coolant temperature and low fuel are left out of the prototype: they are not reliably lit in the bulb check. Recognising them is a stated limitation.

## How to take each photo

- Use the phone's normal camera. Hold it 10–25 cm from the dashboard so **one symbol fills about half the frame**, centred, like the reticle in the app.
- **5 photos per symbol per car**, each slightly different: straight on, from the left, from the right, a bit further away, a bit closer. One in daylight and one with the car in shade or a garage if you can.
- **10 "other" photos per car.**
- Avoid your reflection and the flash. A little blur or glare is fine: real users will have it.
- One car in a sitting: about 45 photos, about 10 minutes.

## Where to put them

```
own-photos/
  cars.csv
  car01/check_engine/*.jpg
  car01/battery/*.jpg
  ...
  car01/other/*.jpg
  car02/...
```

Copy each car's photos from the phone into its own `carNN` folder, sorted into the class folders. File names do not matter. JPG, JPEG, PNG and HEIC are accepted (iPhone: choose "Most Compatible" in Settings → Camera → Formats to get JPG, or the script converts HEIC).

Add one line per car to `cars.csv`:

```
car_id,car,owner,permission,photographer,date
car01,Maruti Swift 2019,Owner Name,yes,Your Name,2026-12-09
```

`permission` must be `yes`: the owner agreed that photos of their dashboard may be used to train and demonstrate RevCheck. Photos of cars without a `yes` line are ignored.

These photos and `cars.csv` are **private** and are not committed to git.

## Minimum for the experimental prototype

| | Minimum | Better |
|---|---|---|
| Cars | **8** | 12+ (different makes) |
| Photos per lit symbol per car | 5 | 8 |
| Photos per class in total | 40 | 60–100 |
| "Other" photos per car | 10 | 15 |
| Total photos | **about 360** | 600+ |

Splits are made **by car**, never by photo: with 8 cars, 5 train, 1 validation, 2 test. The test cars are never seen in training, so the test score shows how the model does on a dashboard it has never seen. With so few cars, the score will be rough (±10–15 percentage points); it is reported as an experimental result, not a reliability claim.

A car that has no lamp for a class (e.g. no ABS) is fine: leave that folder empty.

## Then

```
cd tools\warning-lights
.\.venv\Scripts\python check_photos.py      # counts, permissions, problems
.\.venv\Scripts\python train_own.py         # trains, evaluates, exports
```
