"""Turn the downloaded detection datasets into a classification dataset.

1. Map each dataset's class names onto RevCheck's 11 classes (unmapped real
   lights become "other").
2. Drop Roboflow augmentation copies (same original stem) so each original
   photograph is used once.
3. Group near-identical photographs across datasets with a perceptual hash
   (forks and merges share photos).
4. Assign whole groups to train/val/test (70/15/15) with a fixed hash, so the
   same original photograph never appears in two splits.
5. Crop each labelled light (square, with context) to 224x224, and take real
   background crops from the same photos for "other".

Writes data/crops/<split>/<class>/*.jpg and data/crops/manifest.csv.
"""
import csv
import hashlib
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

import imagehash
import numpy as np
import yaml
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
RAW = HERE / "data" / "raw"
OUT = HERE / "data" / "crops"
SIZE = 224
PAD = 1.4  # crop side = longest box side * PAD
PHASH_MAX_DIST = 6
SEED = 1234

CLASSES = ["abs", "airbag", "battery", "brake_system", "check_engine", "coolant_temperature",
           "low_fuel", "oil_pressure", "other", "seatbelt", "tyre_pressure"]

# Ordered rules: first match wins. Anything unmatched is a real light RevCheck does not know -> "other".
RULES = [
    ("tyre_pressure", r"tire|tyre|tpms"),
    ("abs", r"\babs\b|anti.?lock"),
    ("airbag", r"airbag|air bag|\bsrs\b"),
    ("seatbelt", r"seat.?belt|\bseat\b"),
    ("low_fuel", r"fuel"),
    ("oil_pressure", r"\boil\b"),
    ("coolant_temperature", r"coolant|overheat|engine.?temp"),
    ("battery", r"battery|charging|alternator"),
    ("brake_system", r"brake|braking"),
    ("check_engine", r"check.?engine|engine.?(malfunction|warning)|\bmil\b|^engine$"),
]


# Boxes around a whole dashboard, not a single symbol: not usable as any class.
EXCLUDE = r"car dashboard$"


def map_class(name: str) -> str:
    n = name.lower().replace("_", " ").replace("-", " ")
    if re.search(EXCLUDE, n):
        return "exclude"
    if "transmission" in n or "shift" in n or "start" in n:
        return "other"
    for cls, pattern in RULES:
        if re.search(pattern, n):
            return cls
    return "other"


def original_stem(p: Path) -> str:
    stem = re.split(r"\.rf\.", p.stem, flags=re.I)[0].lower()
    while re.search(r"_(?:jpe?g|png|webp)$", stem):  # car_67_jpeg_jpg -> car_67
        stem = re.sub(r"_(?:jpe?g|png|webp)$", "", stem)
    return stem


def is_synthetic(stem: str) -> bool:
    """Roboflow-generated collages of cut-out icons on plain colour backgrounds, e.g. Black_175_rot_0px."""
    return "_rot_" in stem


def sequence_key(stem: str) -> str | None:
    """Frames of one video / one gallery share a key, e.g. vid_2024_1130_mp4-12 -> vid_2024_1130_mp4."""
    m = re.match(r"^(.*?\d+)-\d+-?$", stem)
    return m.group(1) if m else None


def split_of(group: str) -> str:
    h = int(hashlib.sha1(f"{SEED}:{group}".encode()).hexdigest(), 16) % 100
    return "train" if h < 70 else "val" if h < 85 else "test"


def boxes_for(label: Path, w: int, h: int):
    out = []
    if not label.exists():
        return out
    for line in label.read_text().split("\n"):
        parts = line.split()
        if len(parts) < 5:
            continue
        cid, vals = int(parts[0]), list(map(float, parts[1:]))
        if len(vals) == 4:
            cx, cy, bw, bh = vals
            x0, y0, x1, y1 = cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2
        else:  # polygon
            xs, ys = vals[0::2], vals[1::2]
            x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
        out.append((cid, x0 * w, y0 * h, x1 * w, y1 * h))
    return out


def square_crop(img: Image.Image, x0, y0, x1, y1, pad=PAD):
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = max(x1 - x0, y1 - y0) * pad
    side = max(side, 16)
    box = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))
    return img.crop(box).resize((SIZE, SIZE), Image.Resampling.BILINEAR)  # out-of-bounds areas fill black


def overlaps(a, b):
    return not (a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1])


def main() -> None:
    rng = random.Random(SEED)
    sources = json.loads((RAW / "sources.json").read_text())
    images, unmapped, mapped_log = [], Counter(), set()
    seen_stems = set()
    for src in sources:
        d = RAW / f"{src['workspace']}__{src['project']}"
        names = yaml.safe_load((d / "data.yaml").read_text())["names"]
        if isinstance(names, dict):
            names = [names[k] for k in sorted(names)]
        mapping = [map_class(n) for n in names]
        for n, m in zip(names, mapping):
            if m == "other":
                unmapped[n] += 1
            mapped_log.add((m, n))
        for img_path in sorted(d.glob("*/images/*")):
            stem = original_stem(img_path)
            if stem in seen_stems:
                continue  # augmentation copy or exact re-upload
            seen_stems.add(stem)
            label = img_path.parent.parent / "labels" / (img_path.stem + ".txt")
            images.append((src, img_path, label, mapping))

    print("Mapped source names:")
    for m, n in sorted(mapped_log):
        if m != "other":
            print(f"  {m:20s} <- {n}")
    print(f"{len(images)} unique original photographs")

    # Perceptual-hash grouping (union-find) to catch the same photo across datasets.
    hashes = []
    for _, p, _, _ in images:
        with Image.open(p) as im:
            hashes.append(int(str(imagehash.phash(ImageOps.exif_transpose(im))), 16))
    hv = np.array(hashes, dtype=np.uint64)
    parent = list(range(len(images)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(len(hv)):
        x = np.bitwise_xor(hv[i + 1:], hv[i])
        dist = np.array([bin(int(v)).count("1") for v in x]) if len(x) else np.array([])
        for j in np.nonzero(dist <= PHASH_MAX_DIST)[0]:
            parent[find(i + 1 + int(j))] = find(i)
    first_of_seq = {}
    for i, (_, p, _, _) in enumerate(images):
        key = sequence_key(original_stem(p))
        if key:
            if key in first_of_seq:
                parent[find(i)] = find(first_of_seq[key])
            else:
                first_of_seq[key] = i
    groups = [find(i) for i in range(len(images))]
    print(f"{len(set(groups))} distinct photo groups after near-duplicate merging")

    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for idx, (src, p, label, mapping) in enumerate(images):
        synthetic = is_synthetic(original_stem(p))
        # Synthetic collages may only supplement training; validation and test are real photographs.
        split = "train" if synthetic else split_of(f"g{groups[idx]}")
        with Image.open(p) as raw:
            img = ImageOps.exif_transpose(raw).convert("RGB")
        w, h = img.size
        bxs = boxes_for(label, w, h)
        for k, (cid, x0, y0, x1, y1) in enumerate(bxs):
            if cid >= len(mapping) or (x1 - x0) < 8 or (y1 - y0) < 8:
                continue
            cls = mapping[cid]
            if cls == "exclude":
                continue
            rows.append((split, cls, square_crop(img, x0, y0, x1, y1), src, p, groups[idx], f"box{k}", synthetic))
        # One real background crop per photo for "other", away from every labelled light.
        if bxs:
            side = int(np.median([max(b[3] - b[1], b[4] - b[2]) for b in bxs]) * PAD)
            side = max(24, min(side, w - 1, h - 1))
            for _ in range(20):
                x, y = rng.randint(0, w - side), rng.randint(0, h - side)
                cand = (x, y, x + side, y + side)
                if not any(overlaps(cand, b[1:]) for b in bxs):
                    rows.append((split, "other", img.crop(cand).resize((SIZE, SIZE)), src, p, groups[idx], "bg", synthetic))
                    break

    # Drop val/test light crops that nearly match any training crop (same cut-out reused in a
    # synthetic collage, or near-identical video frames). They would inflate the test score.
    train_h = np.array([int(str(imagehash.phash(r[2])), 16) for r in rows if r[0] == "train" and r[6] != "bg"],
                       dtype=np.uint64)
    dropped = Counter()
    for i, r in enumerate(rows):
        if r[0] in ("val", "test") and r[6] != "bg":
            x = np.bitwise_xor(train_h, np.uint64(int(str(imagehash.phash(r[2])), 16)))
            if min(bin(int(v)).count("1") for v in x) <= 4:
                rows[i] = ("excluded",) + r[1:]
                dropped[r[0]] += 1
    print("val/test crops dropped as near-duplicates of training crops:", dict(dropped))

    with open(OUT / "manifest.csv", "w", newline="") as f:
        wr = csv.writer(f)
        wr.writerow(["path", "split", "class", "source", "licence", "original", "group", "kind", "synthetic"])
        for n, (split, cls, crop, src, p, g, kind, synthetic) in enumerate(rows):
            rel = Path(split) / cls / f"{n:06d}.jpg"
            (OUT / rel).parent.mkdir(parents=True, exist_ok=True)
            crop.save(OUT / rel, quality=95)
            wr.writerow([rel.as_posix(), split, cls, f"{src['workspace']}/{src['project']}", src["licence"],
                         p.relative_to(RAW).as_posix(), g, kind, int(synthetic)])

    counts = Counter((r[0], r[1], r[7]) for r in rows)
    print("\nclass".ljust(24) + "train(real) train(synth)  val(real) test(real)")
    for c in CLASSES:
        print(c.ljust(23) + str(counts[("train", c, False)]).rjust(11) + str(counts[("train", c, True)]).rjust(13)
              + str(counts[("val", c, False)]).rjust(11) + str(counts[("test", c, False)]).rjust(11))
    print("\nSource class names mapped to 'other':", dict(unmapped))


if __name__ == "__main__":
    main()
