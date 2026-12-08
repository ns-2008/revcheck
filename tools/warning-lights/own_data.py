"""Load RevCheck's own warning-light photos: permission check and split by car."""
import csv
import hashlib
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_ROOT = HERE / "own-photos"
CLASSES = ["abs", "airbag", "battery", "brake_system", "check_engine", "oil_pressure", "other", "seatbelt"]
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif"}
SEED = "revcheck-2026"


@dataclass
class Photo:
    path: Path
    cls: str
    car: str
    split: str = ""


def read_cars(root: Path):
    """Cars with an explicit permission=yes line in cars.csv."""
    f = root / "cars.csv"
    if not f.exists():
        return {}, []
    ok, problems = {}, []
    for row in csv.DictReader(open(f, encoding="utf-8-sig")):
        cid = (row.get("car_id") or "").strip()
        if not cid:
            continue
        if (row.get("permission") or "").strip().lower() != "yes":
            problems.append(f"{cid}: permission is not 'yes', its photos are ignored")
            continue
        if not (row.get("owner") or "").strip():
            problems.append(f"{cid}: owner is empty, its photos are ignored")
            continue
        ok[cid] = row
    return ok, problems


def assign_splits(cars: list[str]):
    """Whole cars go to one split. About 25% test, 12.5% val, at least one car each."""
    order = sorted(cars, key=lambda c: hashlib.sha1(f"{SEED}:{c}".encode()).hexdigest())
    n = len(order)
    n_test = max(1, round(n * 0.25)) if n >= 3 else 0
    n_val = max(1, round(n * 0.125)) if n >= 3 else 0
    return {c: "test" if i < n_test else "val" if i < n_test + n_val else "train" for i, c in enumerate(order)}


def load(root: Path = DEFAULT_ROOT):
    cars, problems = read_cars(root)
    photos = []
    for d in sorted(p for p in root.glob("*") if p.is_dir()):
        if d.name not in cars:
            n = sum(1 for f in d.rglob("*") if f.suffix.lower() in EXTS)
            if n:
                problems.append(f"{d.name}: {n} photos but no permitted line in cars.csv, ignored")
            continue
        for cdir in sorted(p for p in d.iterdir() if p.is_dir()):
            if cdir.name not in CLASSES:
                problems.append(f"{d.name}/{cdir.name}: unknown class folder, ignored")
                continue
            for f in sorted(cdir.iterdir()):
                if f.suffix.lower() in EXTS:
                    photos.append(Photo(f, cdir.name, d.name))
    splits = assign_splits(sorted({p.car for p in photos}))
    for p in photos:
        p.split = splits[p.car]
    return photos, splits, problems


def summary(photos):
    c = Counter((p.cls, p.split) for p in photos)
    cars = Counter((p.cls, p.car) for p in photos)
    lines = ["class".ljust(14) + "train   val  test  cars"]
    for k in CLASSES:
        ncars = sum(1 for (cl, _), v in cars.items() if cl == k and v)
        lines.append(k.ljust(14) + "".join(str(c[(k, s)]).rjust(6) for s in ("train", "val", "test")) + str(ncars).rjust(6))
    return "\n".join(lines)
