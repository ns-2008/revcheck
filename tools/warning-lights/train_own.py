"""Train, evaluate and export RevCheck's prototype warning-light classifier.

Uses only our own permitted photos (own_data.py), split by car.
Writes runs/<version>/: warning_lights.tflite, warning_lights.json, report.md,
confusion_matrix.png, metrics.json, config.json.

    .venv\\Scripts\\python train_own.py [--data DIR] [--epochs N] [--fine-tune-epochs N]
"""
import argparse
import json
import random
import time
from datetime import datetime
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

from own_data import CLASSES, DEFAULT_ROOT, HERE, load

try:
    from pillow_heif import register_heif_opener

    register_heif_opener()
except ImportError:
    pass

import tensorflow as tf  # noqa: E402
from sklearn.metrics import classification_report, confusion_matrix  # noqa: E402

SIZE = 224
CACHE = 320  # photos are first centre-cropped and cached at this size
CACHE_CROP = 0.85  # fraction of the short side kept in the cache
EVAL_CROP = 0.7  # of the cache = ~0.6 of the photo, like the app's reticle
TARGET_PRECISION = 0.90


def load_image(path: Path):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
    w, h = im.size
    s = int(min(w, h) * CACHE_CROP)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize((CACHE, CACHE), Image.Resampling.BILINEAR)
    return np.asarray(im, dtype=np.uint8)


def centre(x, frac=EVAL_CROP):
    s = int(CACHE * frac)
    o = (CACHE - s) // 2
    return tf.image.resize(x[:, o:o + s, o:o + s, :], (SIZE, SIZE))


def make_model(n):
    base = tf.keras.applications.MobileNetV3Small(
        input_shape=(SIZE, SIZE, 3), include_top=False, weights="imagenet",
        include_preprocessing=True, pooling="avg")  # takes raw 0-255 RGB, like the app sends
    base.trainable = False
    inp = tf.keras.Input((SIZE, SIZE, 3))
    x = base(inp, training=False)
    x = tf.keras.layers.Dropout(0.3)(x)
    out = tf.keras.layers.Dense(n, activation="softmax")(x)
    return tf.keras.Model(inp, out), base


def augmenter():
    return tf.keras.Sequential([
        tf.keras.layers.RandomRotation(0.05, fill_mode="reflect"),
        tf.keras.layers.RandomBrightness(0.25, value_range=(0, 255)),
        tf.keras.layers.RandomContrast(0.3),
    ])


def random_crop_batch(x, y):
    frac = tf.random.uniform([], 0.5, 1.0)  # symbol fills a varying part of the frame
    s = tf.cast(CACHE * frac, tf.int32)
    x = tf.image.random_crop(x, tf.stack([tf.shape(x)[0], s, s, 3]))
    return tf.image.resize(x, (SIZE, SIZE)), y


def choose_threshold(probs, y, other_idx):
    """Lowest threshold whose accepted predictions reach TARGET_PRECISION on validation."""
    table = []
    for t in np.round(np.arange(0.30, 0.96, 0.05), 2):
        top = probs.argmax(1)
        acc = probs.max(1) >= t
        n = int(acc.sum())
        correct = int(((top == y) & acc).sum())
        table.append({"threshold": float(t), "accepted": n / len(y), "precision": correct / n if n else None})
    ok = [r for r in table if r["precision"] is not None and r["precision"] >= TARGET_PRECISION]
    best = ok[0] if ok else max((r for r in table if r["precision"] is not None), key=lambda r: r["precision"])
    return best["threshold"], table, bool(ok)


def decide(probs, threshold, other_idx):
    """App logic: low confidence -> unable to recognise (-1); otherwise the top class."""
    top = probs.argmax(1)
    return np.where(probs.max(1) >= threshold, top, -1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=DEFAULT_ROOT)
    ap.add_argument("--epochs", type=int, default=20)
    ap.add_argument("--fine-tune-epochs", type=int, default=15)
    ap.add_argument("--out", type=Path, default=HERE / "runs")
    args = ap.parse_args()

    random.seed(0), np.random.seed(0), tf.random.set_seed(0)
    photos, splits, problems = load(args.data)
    for p in problems:
        print("PROBLEM:", p)
    idx = {c: i for i, c in enumerate(CLASSES)}
    data = {}
    for s in ("train", "val", "test"):
        items = [p for p in photos if p.split == s]
        data[s] = (np.stack([load_image(p.path) for p in items]) if items else np.zeros((0, CACHE, CACHE, 3), np.uint8),
                   np.array([idx[p.cls] for p in items], dtype=np.int64), items)
        print(s, len(items), "photos")
    if not len(data["train"][1]) or not len(data["val"][1]) or not len(data["test"][1]):
        raise SystemExit("Need photos in train, val and test (at least 3 permitted cars).")

    xtr, ytr, _ = data["train"]
    counts = np.bincount(ytr, minlength=len(CLASSES))
    weights = {i: (len(ytr) / (len(CLASSES) * c)) if c else 0.0 for i, c in enumerate(counts)}

    wvec = tf.constant([weights[i] for i in range(len(CLASSES))], tf.float32)
    aug = augmenter()
    train_ds = (tf.data.Dataset.from_tensor_slices((xtr, ytr)).shuffle(len(ytr), seed=0).batch(16)
                .map(lambda x, y: random_crop_batch(tf.cast(x, tf.float32), y))
                .map(lambda x, y: (tf.clip_by_value(aug(x, training=True), 0, 255), y, tf.gather(wvec, y))).prefetch(2))
    val_x = centre(tf.cast(data["val"][0], tf.float32))
    val_y = data["val"][1]

    model, base = make_model(len(CLASSES))
    stop = tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True, monitor="val_loss")
    model.compile(tf.keras.optimizers.Adam(1e-3), loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    t0 = time.time()
    h1 = model.fit(train_ds, validation_data=(val_x, val_y), epochs=args.epochs, callbacks=[stop], verbose=2)
    base.trainable = True
    for layer in base.layers[:-40]:
        layer.trainable = False
    for layer in base.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False
    model.compile(tf.keras.optimizers.Adam(1e-5), loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    h2 = model.fit(train_ds, validation_data=(val_x, val_y), epochs=args.fine_tune_epochs,
                   callbacks=[stop], verbose=2)
    train_s = time.time() - t0

    other = idx["other"]
    val_probs = model.predict(val_x, verbose=0)
    threshold, table, met = choose_threshold(val_probs, val_y, other)

    test_x = centre(tf.cast(data["test"][0], tf.float32))
    test_y = data["test"][1]
    probs = model.predict(test_x, verbose=0)
    top = probs.argmax(1)
    dec = decide(probs, threshold, other)
    present = sorted(set(test_y) | set(top))
    rep = classification_report(test_y, top, labels=list(range(len(CLASSES))), target_names=CLASSES,
                                zero_division=0, output_dict=True)
    cm = confusion_matrix(test_y, top, labels=list(range(len(CLASSES))))

    lights = test_y != other
    behaviour = {
        "test_photos": int(len(test_y)),
        "top1_accuracy": float((top == test_y).mean()),
        "unable_to_recognise_rate": float((dec == -1).mean()),
        "accepted_precision": float((dec[dec >= 0] == test_y[dec >= 0]).mean()) if (dec >= 0).any() else None,
        "lights_named_wrongly": int(((dec >= 0) & (dec != other) & (dec != test_y) & lights).sum()),
        "lights_missed_as_other": int(((dec == other) & lights).sum()),
        "lights_unable": int(((dec == -1) & lights).sum()),
        "non_lights_named_as_light": int(((dec >= 0) & (dec != other) & ~lights).sum()),
        "non_lights": int((~lights).sum()),
        "lights": int(lights.sum()),
    }

    version = "own-" + datetime.now().strftime("%Y%m%d-%H%M")
    out = args.out / version
    out.mkdir(parents=True, exist_ok=True)

    conv = tf.lite.TFLiteConverter.from_keras_model(model)
    # No quantisation: the model is small (~4 MB) and quantising changed answers in testing.
    (out / "warning_lights.tflite").write_bytes(conv.convert())
    size_mb = (out / "warning_lights.tflite").stat().st_size / 1e6

    interp = tf.lite.Interpreter(model_path=str(out / "warning_lights.tflite"))
    interp.allocate_tensors()
    i_in, i_out = interp.get_input_details()[0], interp.get_output_details()[0]
    sample = test_x[:1].numpy().astype(np.float32)
    times = []
    tfl_agree = 0
    for k in range(min(len(test_y), 50)):
        interp.set_tensor(i_in["index"], test_x[k:k + 1].numpy().astype(np.float32))
        t = time.perf_counter()
        interp.invoke()
        times.append((time.perf_counter() - t) * 1000)
        tfl_agree += int(interp.get_tensor(i_out["index"]).argmax() == top[k])
    del sample

    meta = {"version": version, "classes": CLASSES, "input": [1, SIZE, SIZE, 3], "input_range": "0-255 RGB float32",
            "threshold": threshold, "eval_crop_of_photo": CACHE_CROP * EVAL_CROP}
    (out / "warning_lights.json").write_text(json.dumps(meta, indent=2))
    (out / "config.json").write_text(json.dumps({**vars(args), "data": str(args.data), "out": str(args.out),
                                                 "cars": splits, "class_weights": {CLASSES[k]: float(v) for k, v in weights.items()}, "seed": 0,
                                                 "epochs_run": [len(h1.history["loss"]), len(h2.history["loss"])]},
                                                indent=2, default=str))
    metrics = {"report": rep, "confusion_matrix": cm.tolist(), "behaviour": behaviour, "threshold_table": table,
               "threshold": threshold, "threshold_met_target": met, "model_mb": size_mb,
               "laptop_tflite_ms_median": float(np.median(times)), "tflite_matches_keras": f"{tfl_agree}/{len(times)}",
               "train_seconds": train_s}
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2))

    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(7, 6))
    ax.imshow(cm, cmap="Greys")
    ax.set_xticks(range(len(CLASSES)), CLASSES, rotation=60, ha="right")
    ax.set_yticks(range(len(CLASSES)), CLASSES)
    ax.set_xlabel("predicted")
    ax.set_ylabel("true")
    for (r, c), v in np.ndenumerate(cm):
        if v:
            ax.text(c, r, v, ha="center", va="center", color="red" if r != c else "grey")
    ax.set_title(f"Test confusion matrix ({version})")
    fig.tight_layout()
    fig.savefig(out / "confusion_matrix.png", dpi=120)

    lines = [f"# Warning-light model {version}", "",
             "Experimental prototype trained only on our own permitted photos, split by car.", "",
             f"- Cars: { {s: sorted(c for c, v in splits.items() if v == s) for s in ('train', 'val', 'test')} }",
             f"- Photos: train {len(ytr)}, val {len(val_y)}, test {len(test_y)}",
             f"- Test top-1 accuracy (no threshold): **{behaviour['top1_accuracy']:.1%}**",
             f"- Threshold {threshold} chosen on validation (target precision {TARGET_PRECISION:.0%}, met: {met})",
             f"- With threshold: unable to recognise {behaviour['unable_to_recognise_rate']:.1%}; "
             f"precision of accepted answers {behaviour['accepted_precision']}",
             f"- Lights named as the wrong light: {behaviour['lights_named_wrongly']} of {behaviour['lights']}; "
             f"missed as other: {behaviour['lights_missed_as_other']}; unable: {behaviour['lights_unable']}",
             f"- Non-lights named as a light (false positives): {behaviour['non_lights_named_as_light']} of {behaviour['non_lights']}",
             f"- Model size {size_mb:.2f} MB; TFLite on the laptop CPU: median {np.median(times):.1f} ms "
             f"(phone timing still to be measured); TFLite agrees with Keras on {tfl_agree}/{len(times)}",
             "", "| class | precision | recall | test photos |", "|---|---|---|---|"]
    for c in CLASSES:
        r = rep[c]
        lines.append(f"| {c} | {r['precision']:.2f} | {r['recall']:.2f} | {int(r['support'])} |")
    lines += ["", "![confusion matrix](confusion_matrix.png)", "",
              "Limitations: few cars, so every figure has wide uncertainty; classes not in the prototype (tyre pressure, "
              "coolant temperature, low fuel and all other symbols) can only be answered as 'other' or 'unable to recognise'; "
              "the model names a symbol, never the fault behind it."]
    (out / "report.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    print("\nSaved to", out)


if __name__ == "__main__":
    main()
