# Warning-light datasets: licence review

> **Decision 2026-12-08: the Roboflow datasets below are NOT used for training.** Inspection found stock photos (iStock, Shutterstock, Adobe Stock, Getty, a visible shutterstock.com watermark) inside data declared CC BY 4.0, so the declared licences cannot be relied on. The downloads in `data/raw` and `DATASET_REPORT.md` are kept only as a record. RevCheck trains on its own photographs instead: see `COLLECTING_PHOTOS.md`.

Checked on 2026-12-08 on each dataset's Roboflow Universe page. (The approved ones were later downloaded for inspection only.)

The "License" on Roboflow is **declared by the uploader**. Roboflow does not verify that the uploader owned, or had permission to relicense, each photo. CC BY 4.0 permits commercial use with attribution (credit the creator, link the licence, state changes).

| Dataset | Declared licence | Task | Images | Status |
|---|---|---|---|---|
| [snapmyauto / dashlight](https://universe.roboflow.com/snapmyauto/dashlight) | CC BY 4.0 | Object detection, 16 classes | 4,654 | Candidate. A **merge** of the sources below plus others, so it overlaps them |
| [joe-ehtxb / Car Dashboard Icons Kai](https://universe.roboflow.com/joe-ehtxb/car-dashboard-icons-kai) | CC BY 4.0 | Object detection | 534 | Candidate |
| [ts-rek4f / Car Dashboard Icons](https://universe.roboflow.com/ts-rek4f/car-dashboard-icons-gsrxy) | CC BY 4.0 | Object detection, 13 classes | 725 | Candidate |
| [mostafa-mohy / Car Dashboard Icons](https://universe.roboflow.com/mostafa-mohy/car-dashboard-icons-gsrxy-hscfo) | CC BY 4.0 | Object detection, 13 classes | 636 | **Duplicate**: a fork of ts-rek4f (same slug). Skip |
| [shourya-chambial / Dashboard icons](https://universe.roboflow.com/shourya-chambial-axqy0/dashboard-icons) | CC BY 4.0 | Object detection, 18 classes | 36 | Candidate (small) |
| [car-dashboard-detection](https://universe.roboflow.com/car-dashboard-detection/car-dashboard-detection) | MIT | Object detection | 54 | Candidate (small) |
| [carwarningee474 / car dashboard](https://universe.roboflow.com/carwarningee474/car-dashboard-qbp18) | CC BY 4.0 | Object detection | 25 | Candidate (small) |
| [DataCluster Labs / Car Dashboard](https://universe.roboflow.com/datacluster-labs-agryi/car-dashboard-ipzo7) | CC BY 4.0 | Object detection | 50 | Candidate (small). Publisher sells data commercially; licence on the page is CC BY 4.0 |
| [EmbeddedFinalProject / warning light](https://universe.roboflow.com/embeddedfinalproject/warning-light-puyi9) | CC BY 4.0 | Object detection | **0** | Rejected: empty |

Pretrained models (not datasets):

| Model | Licence | Status |
|---|---|---|
| [snapmyauto/dashlight](https://github.com/snapmyauto/dashlight) weights | AGPL-3.0 (Ultralytics) | Rejected: would put the app under AGPL |
| [TylerBFabela/warning-light-identifier](https://github.com/TylerBFabela/warning-light-identifier) model | CC BY-SA 4.0 (code MIT) | Rejected: share-alike; also mostly synthetic training data |

## Risks and handling

- **Provenance:** some photos may have been collected from the web by the uploaders. Declared CC BY 4.0 is the best available evidence but not proof of ownership.
- **Overlap:** forks and merges share photos. All images will be de-duplicated with perceptual hashing **before** splitting, and splits are grouped by original photo, so the same photo never lands in both train and test.
- **Domain:** photos are mostly close-ups; real-world accuracy on other phones and cars must be checked on a real dashboard.
- **Download:** Roboflow exports need a (free) Roboflow account and API key, created by the project owner.
