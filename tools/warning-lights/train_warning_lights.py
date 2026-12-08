# %% [markdown]
# # RevCheck: train the warning-light classifier
#
# Trains a small on-device image classifier for dashboard warning lights and exports
# `warning_lights.tflite` for the RevCheck app (react-native-fast-tflite).
#
# **Runtime:** Colab → Runtime → Change runtime type → T4 GPU (CPU works, slower).
#
# ## Dataset
# Upload a zip named `dataset.zip` with one folder per class. Folder names must match
# exactly (the app depends on this alphabetical order):
#
# ```
# dataset/
#   abs/  airbag/  battery/  brake_system/  check_engine/  coolant_temperature/
#   low_fuel/  oil_pressure/  other/  seatbelt/  tyre_pressure/
# ```
#
# * Aim for **150+ photos per class**, taken of real dashboards: different cars, angles,
#   distances, lighting, glare. A single lit symbol should fill most of the frame
#   (the app crops the centre of the photo).
# * `other/` = negatives: unlit dashboards, gauges, the speedometer, other symbols, random
#   car interior photos. It lets the app say "not a warning light" instead of guessing.
# * Only use images you have the right to use (your own photos, or datasets whose licence
#   allows it). Record sources and licences in `SOURCES.md`.

# %%
import os, json, zipfile, pathlib
import numpy as np
import tensorflow as tf
print('TensorFlow', tf.__version__)

# The app's class order (src/lib/warningLights/classes.ts). Do not reorder.
APP_CLASSES = ['abs', 'airbag', 'battery', 'brake_system', 'check_engine', 'coolant_temperature',
               'low_fuel', 'oil_pressure', 'other', 'seatbelt', 'tyre_pressure']
IMG = 224
SEED = 42

# %% [markdown]
# ## 1. Upload and unpack `dataset.zip`

# %%
from google.colab import files  # noqa: E402
if not os.path.exists('dataset.zip'):
    files.upload()
with zipfile.ZipFile('dataset.zip') as z:
    z.extractall('.')
root = pathlib.Path('dataset')
found = sorted(p.name for p in root.iterdir() if p.is_dir())
assert found == APP_CLASSES, f'Folders must be exactly {APP_CLASSES}\nGot {found}'
for c in found:
    print(f'{c:22s}', len(list((root / c).glob('*'))))

# %% [markdown]
# ## 2. Train / validation / test split (70 / 15 / 15)

# %%
def load(subset, split):
    return tf.keras.utils.image_dataset_from_directory(
        root, labels='inferred', label_mode='int', class_names=APP_CLASSES,
        image_size=(IMG, IMG), batch_size=32, shuffle=True, seed=SEED,
        validation_split=split, subset=subset)

train_ds = load('training', 0.3)
holdout = load('validation', 0.3)
n = holdout.cardinality().numpy()
val_ds, test_ds = holdout.take(n // 2), holdout.skip(n // 2)
assert train_ds.class_names == APP_CLASSES

AUTOTUNE = tf.data.AUTOTUNE
train_ds, val_ds, test_ds = (d.prefetch(AUTOTUNE) for d in (train_ds, val_ds, test_ds))

# Class weights for imbalanced folders.
counts = np.array([len(list((root / c).glob('*'))) for c in APP_CLASSES], dtype=float)
class_weight = {i: counts.sum() / (len(counts) * c) for i, c in enumerate(counts)}

# %% [markdown]
# ## 3. Model: MobileNetV3-Small, transfer learning
# Input is raw RGB 0–255 (the app sends exactly that); MobileNetV3 includes its own
# rescaling, so no preprocessing is needed in the app.

# %%
augment = tf.keras.Sequential([
    tf.keras.layers.RandomRotation(0.06),
    tf.keras.layers.RandomZoom((-0.15, 0.2)),
    tf.keras.layers.RandomTranslation(0.08, 0.08),
    tf.keras.layers.RandomContrast(0.3),
    tf.keras.layers.RandomBrightness(0.3, value_range=(0, 255)),
], name='augment')
# No horizontal flips: some symbols are not symmetric.

base = tf.keras.applications.MobileNetV3Small(
    input_shape=(IMG, IMG, 3), include_top=False, weights='imagenet', include_preprocessing=True)
base.trainable = False

inputs = tf.keras.Input((IMG, IMG, 3), name='image')
x = augment(inputs)
x = base(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.3)(x)
outputs = tf.keras.layers.Dense(len(APP_CLASSES), activation='softmax', name='probabilities')(x)
model = tf.keras.Model(inputs, outputs)

model.compile(tf.keras.optimizers.Adam(1e-3), 'sparse_categorical_crossentropy', ['accuracy'])
stop = tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True)
model.fit(train_ds, validation_data=val_ds, epochs=25, class_weight=class_weight, callbacks=[stop])

# %% [markdown]
# ## 4. Fine-tune the top of the backbone

# %%
base.trainable = True
for layer in base.layers[:-40]:
    layer.trainable = False
model.compile(tf.keras.optimizers.Adam(1e-5), 'sparse_categorical_crossentropy', ['accuracy'])
model.fit(train_ds, validation_data=val_ds, epochs=20, class_weight=class_weight, callbacks=[stop])

# %% [markdown]
# ## 5. Honest evaluation on the untouched test split

# %%
y_true, y_pred, conf = [], [], []
for images, labels in test_ds:
    p = model.predict(images, verbose=0)
    y_true += list(labels.numpy()); y_pred += list(p.argmax(1)); conf += list(p.max(1))
y_true, y_pred, conf = map(np.array, (y_true, y_pred, conf))
print(f'Test accuracy: {(y_true == y_pred).mean():.3f} on {len(y_true)} images')

from sklearn.metrics import classification_report, confusion_matrix  # noqa: E402
print(classification_report(y_true, y_pred, labels=range(len(APP_CLASSES)), target_names=APP_CLASSES, zero_division=0))
print(confusion_matrix(y_true, y_pred, labels=range(len(APP_CLASSES))))

# The app only names a light when confidence >= 0.6 (MIN_CONFIDENCE in classes.ts).
keep = conf >= 0.6
print(f'At 0.6 threshold: answers {keep.mean():.0%} of photos, accuracy on those {(y_true[keep] == y_pred[keep]).mean():.3f}')

# %% [markdown]
# ## 6. Export `warning_lights.tflite` (float32 input 0–255, softmax output)

# %%
converter = tf.lite.TFLiteConverter.from_keras_model(model)
converter.optimizations = [tf.lite.Optimize.DEFAULT]  # dynamic-range weights: ~4x smaller, float I/O
tflite = converter.convert()
open('warning_lights.tflite', 'wb').write(tflite)
print(f'{len(tflite) / 1e6:.2f} MB')

# Check the exported model agrees with Keras.
interp = tf.lite.Interpreter(model_content=tflite)
interp.allocate_tensors()
inp, out = interp.get_input_details()[0], interp.get_output_details()[0]
print('input', inp['shape'], inp['dtype'], ' output', out['shape'], out['dtype'])
assert out['shape'][-1] == len(APP_CLASSES)
images, _ = next(iter(test_ds))
interp.set_tensor(inp['index'], images[:1].numpy().astype(np.float32))
interp.invoke()
print('max diff vs Keras:', np.abs(interp.get_tensor(out['index']) - model.predict(images[:1], verbose=0)).max())

json.dump({'classes': APP_CLASSES, 'input': [IMG, IMG, 3], 'test_accuracy': float((y_true == y_pred).mean())},
          open('warning_lights.json', 'w'), indent=2)
files.download('warning_lights.tflite')
files.download('warning_lights.json')

# %% [markdown]
# ## 7. Install in the app
# 1. Copy `warning_lights.tflite` to `assets/models/` in the RevCheck project.
# 2. In `src/lib/warningLights/modelAsset.ts` replace `null` with
#    `require('@/assets/models/warning_lights.tflite')`.
# 3. Rebuild the development build (the model and native TFLite runtime are not in Expo Go).
