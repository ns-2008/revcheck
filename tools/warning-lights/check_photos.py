"""Check collected photos before training: permissions, counts per class and split, readiness."""
import sys
from pathlib import Path

from own_data import CLASSES, DEFAULT_ROOT, load, summary

MIN_CARS, MIN_PER_CLASS, MIN_TEST_PER_CLASS = 8, 40, 5

root = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_ROOT
photos, splits, problems = load(root)
print(f"{len(photos)} usable photos from {len(splits)} permitted cars")
print("cars by split:", {s: sorted(c for c, v in splits.items() if v == s) for s in ("train", "val", "test")})
print()
print(summary(photos))
for p in problems:
    print("PROBLEM:", p)

missing = []
if len(splits) < MIN_CARS:
    missing.append(f"need at least {MIN_CARS} cars (have {len(splits)})")
for c in CLASSES:
    n = sum(p.cls == c for p in photos)
    t = sum(p.cls == c and p.split == "test" for p in photos)
    if n < MIN_PER_CLASS:
        missing.append(f"{c}: {n}/{MIN_PER_CLASS} photos")
    if t < MIN_TEST_PER_CLASS:
        missing.append(f"{c}: only {t} test photos (test cars lack this light?)")
print()
print("READY for the prototype." if not missing else "NOT READY:\n  " + "\n  ".join(missing))
