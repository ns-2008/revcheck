"""Verify the built dataset: split leakage, near-duplicate crops across splits, balance."""
import csv
from collections import Counter, defaultdict
from pathlib import Path

import imagehash
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
CROPS = HERE / "data" / "crops"
rows = list(csv.DictReader(open(CROPS / "manifest.csv")))

# 1. Each original photo and each near-duplicate group must sit in exactly one split.
for key in ("original", "group"):
    spl = defaultdict(set)
    for r in rows:
        spl[r[key]].add(r["split"])
    bad = [k for k, v in spl.items() if len(v) > 1]
    print(f"{key}s spanning more than one split: {len(bad)} of {len(spl)}")

# 2. Independent check: near-identical crops (pHash distance <= 4) in different splits.
hashes = {s: [] for s in ("train", "val", "test")}
for r in rows:
    if r["kind"] == "bg":
        continue
    with Image.open(CROPS / r["path"]) as im:
        hashes[r["split"]].append(int(str(imagehash.phash(im)), 16))
tr = np.array(hashes["train"], dtype=np.uint64)
for s in ("val", "test"):
    near = 0
    for h in hashes[s]:
        x = np.bitwise_xor(tr, np.uint64(h))
        if min(bin(int(v)).count("1") for v in x) <= 4:
            near += 1
    print(f"{s} light crops with a near-identical train crop: {near} of {len(hashes[s])} ({near / len(hashes[s]):.1%})")

# 3. Balance and composition.
c = Counter(r["class"] for r in rows)
mx = max(v for k, v in c.items() if k != "other")
print("\nclass totals (imbalance vs largest light class):")
for k, v in sorted(c.items()):
    print(f"  {k:20s} {v:6d}  {v / mx:5.2f}x")
print("\nother =", Counter(r["kind"] == "bg" and "background" or "unknown light" for r in rows if r["class"] == "other"))
print("\ncrops per source:", dict(Counter(r["source"] for r in rows)))
print("photos per split:", {s: len({r['original'] for r in rows if r['split'] == s}) for s in ("train", "val", "test")})
