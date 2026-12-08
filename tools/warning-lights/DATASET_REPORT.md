# Warning-light dataset preparation report

Prepared 2026-12-08 with `build_crops.py` and `check_dataset.py` (Python 3.12 venv). **No model has been trained.** Licence review: see `DATASETS.md`.

## 1. Download and extraction

All 7 approved datasets downloaded and extracted with a `data.yaml`, images and labels.

| Dataset | Images in export | Crops used | Note |
|---|---|---|---|
| snapmyauto/dashlight | 4,654 | most | Merge of several others |
| ts-rek4f/car-dashboard-icons | 1,335 | yes | Export includes Roboflow augmentation copies (page lists 725) |
| joe-ehtxb/car-dashboard-icons-kai | 534 | yes | |
| car-dashboard-detection | 92 | 71 | |
| carwarningee474/car-dashboard | 25 | 144 | |
| shourya-chambial/dashboard-icons | 36 | 0 | All 36 already present in dashlight (removed as duplicates) |
| datacluster-labs/car-dashboard | 50 | 0 | Only labels whole dashboards (`analog_/digital_car_dashboard`), not symbols. Excluded |

## 2. Cleaning

| Step | Result |
|---|---|
| Roboflow augmentation copies and re-uploads (same original file name, incl. `_jpeg_jpg` variants) | Removed. 4,932 unique originals remain |
| Near-identical photos across datasets (perceptual hash, distance ≤ 6) | Merged into 4,022 photo groups |
| Frames of the same video / gallery (`VID_…-0006`, `Toyota-Yaris_3-12`) | Grouped together |
| Whole-dashboard boxes | Excluded |
| Synthetic collages (`<colour>_N_rot_…px`: cut-out icons pasted on plain backgrounds) | 1,109 originals. **Flagged and kept out of validation and test**; usable only to supplement training |
| Val/test crops that nearly match any training crop (pHash ≤ 4) | 78 val and 86 test crops dropped |

## 3. Label mapping (all verified)

Every source class name was mapped by rule and checked by hand: 30 names map to the 10 RevCheck symbols, 2 whole-dashboard names are excluded, and 25 other real symbols (traction control, ESP, door open, fog light, washer fluid, power steering, glow plug, main beam, …) become **other**. "Other" also includes one real background patch per photo with no light in it.

Known source label error: at least one traction-control icon is labelled `brake_system` in a synthetic collage (seen during inspection). Synthetic collages are training-only; label noise of this kind will be measured once a model exists.

## 4. Splits (70/15/15 by photo group, fixed seed)

Counts are **crops** (one per labelled light). Val and test contain real photographs only.

| Class | Train real | Train synthetic | Val | Test |
|---|---|---|---|---|
| abs | 306 | 1,105 | 88 | 118 |
| airbag | 351 | 1,102 | 76 | 123 |
| battery | 516 | 1,104 | 130 | 183 |
| brake_system | 654 | 1,107 | 138 | 129 |
| check_engine | 718 | 1,104 | 146 | 206 |
| coolant_temperature | **165** | 1,103 | **41** | **30** |
| low_fuel | 501 | 0 | 99 | 113 |
| oil_pressure | 464 | 1,104 | 103 | 145 |
| other | 3,734 | 1,970 | 897 | 997 |
| seatbelt | 1,057 | 0 | 238 | 211 |
| tyre_pressure | 313 | 1,104 | 72 | 156 |

## 5. Leakage checks

- Original photographs in more than one split: **0**.
- Photo groups in more than one split: **0**.
- Before fixes, about 19–22% of val/test crops had a near-identical training crop (synthetic collages reuse the same cut-outs). After fixes, the remaining matches were removed from val/test.
- Not fully solvable: consecutive dashcam-style photos numbered as separate files (e.g. `dashboard314` / `dashboard320`) can show the same car seconds apart. The near-duplicate filter removes the closest cases only.

## 6. Problems to resolve before training

1. **Licensing / provenance (blocking).** The uploaders declared CC BY 4.0, but some images are plainly third-party stock photos:
   - File names: iStock (17), Shutterstock (3), Adobe Stock (2), Getty Images (1), "stock-photo…" (1).
   - At least one image without a stock name shows a visible **shutterstock.com watermark**; another shows a channel logo.
   - About 470 are screenshots (`Screen-Shot-…`) of unknown origin.
   The uploader cannot relicense stock photos under CC BY, so for these images the declared licence is not valid, and other unmarked images may be the same.
2. **Imbalance.** Coolant temperature has only 165 real training crops and 30 test crops; abs, airbag and tyre pressure have ~300 real training crops; synthetic collages make up most training data for 8 classes.
3. **Small test sets per class** (30–206 crops) mean per-class accuracy figures will carry wide uncertainty (for 30 test crops, roughly ±15 percentage points).
4. **Video concentration.** All 252 `VID_` frames come from few videos and landed in test as whole groups (correct for leakage, but they weigh heavily in the test score). Will report test results with and without them.
