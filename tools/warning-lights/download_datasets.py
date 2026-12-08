"""Download the licence-approved warning-light datasets from Roboflow Universe.

Only the datasets listed in DATASETS.md as approved are fetched. The API key is
read from the ROBOFLOW_API_KEY environment variable and is never written to disk.

    $env:ROBOFLOW_API_KEY = '...'   # set it yourself in the terminal
    .venv\\Scripts\\python download_datasets.py
"""
import json
import os
import sys
from pathlib import Path

from roboflow import Roboflow

# (workspace, project, licence) - approved on 2026-12-08, see DATASETS.md
APPROVED = [
    ("snapmyauto", "dashlight", "CC BY 4.0"),
    ("ts-rek4f", "car-dashboard-icons-gsrxy", "CC BY 4.0"),
    ("joe-ehtxb", "car-dashboard-icons-kai", "CC BY 4.0"),
    ("car-dashboard-detection", "car-dashboard-detection", "MIT"),
    ("datacluster-labs-agryi", "car-dashboard-ipzo7", "CC BY 4.0"),
    ("shourya-chambial-axqy0", "dashboard-icons", "CC BY 4.0"),
    ("carwarningee474", "car-dashboard-qbp18", "CC BY 4.0"),
]

ROOT = Path(__file__).resolve().parent / "data" / "raw"


def main() -> None:
    key = os.environ.get("ROBOFLOW_API_KEY")
    if not key:
        sys.exit("Set ROBOFLOW_API_KEY in this terminal first.")
    rf = Roboflow(api_key=key)
    ROOT.mkdir(parents=True, exist_ok=True)
    record = []
    for ws, proj, licence in APPROVED:
        project = rf.workspace(ws).project(proj)
        versions = project.versions()
        if not versions:
            print(f"SKIP {ws}/{proj}: no dataset versions")
            continue
        v = max(versions, key=lambda x: int(str(x.version).split("/")[-1]))
        n = int(str(v.version).split("/")[-1])
        dest = ROOT / f"{ws}__{proj}"
        v.download("yolov8", location=str(dest), overwrite=True)
        record.append({"workspace": ws, "project": proj, "version": n, "licence": licence,
                       "url": f"https://universe.roboflow.com/{ws}/{proj}/dataset/{n}"})
        print(f"OK   {ws}/{proj} v{n}")
    (ROOT / "sources.json").write_text(json.dumps(record, indent=2))


if __name__ == "__main__":
    main()
