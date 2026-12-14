# Fabric recognition model

The app recognises the fabric in a seller's photo with its own model. The model runs in the phone's browser using ONNX Runtime Web, so recognising a photo costs nothing on a server.

## Data
| Source | Photos | Use |
| :--- | :--- | :--- |
| Our own photos from Mirpur jhut and fabric shops (Dec 2026) | 984 | Training and **all** testing |
| Fabric product photos collected from the public web (Pinterest-style catalogue images) | 761 | Training only, never testing |

The data covers 12 fabrics: cotton, poplin, jersey, georgette, voile, gabardine, denim, check, silk, linen, fleece/terry and net.

The photos themselves are **not** in this repository. The web photos belong to their owners, so only the trained weights are published. Before training, near-duplicate photos are grouped, so the same picture can never appear in both training and testing. Five photos that appeared under two different fabric names were removed.

## Method
1. Two ImageNet-pretrained backbones from the open-source [timm](https://github.com/huggingface/pytorch-image-models) project: MobileNetV3-Large and EfficientNet-B0.
2. **Model search** (`bench.py`, `evalemb.py`): we compared 4 backbones with frozen features and a logistic-regression head, using 5-fold cross-validation on all 984 shop photos.
3. **Fine-tuning** (`ft_torch.py`): the two best backbones were then fully fine-tuned for 12 epochs.
   - Augmentation: random zoom down to 20% of the photo, flips, 90° rotations, colour jitter and random erasing.
   - Training settings: class-balanced loss with label smoothing, AdamW and a one-cycle learning-rate schedule.
4. Export (`export_ft.py`, `to_fp16.py`): each model becomes one ONNX file that takes raw RGB pixels and returns 12 probabilities. Weights are stored as 16-bit floats to halve the download to 16 MB in total; this gives the same answer on 99.5% or more of photos.
5. In the app (`src/lib/fabricModel.js`), each photo is cut into 5 views: the middle square plus four 65% zooms, because the weave is what tells fabrics apart. The probabilities of both models across all views are averaged.
6. Decision rule (`src/lib/ai.js`):
   - If the model is at least 70% sure, the fabric is filled in.
   - If the model is less sure but Gemini names the same fabric, it is filled in.
   - Otherwise the seller taps one of the top choices.

## Results
### Model search (frozen features, 5-fold CV on 984 shop photos, browser views)
| Backbone | Correct on first guess |
| :--- | :--- |
| MobileNetV2 (first try, single split) | 80% |
| MobileNetV3-Large | 88.8% |
| EfficientNet-B0 | 88.4% |
| EfficientNet-B2 | 86.3% |
| EfficientNet-B3 | 88.6% |
| MobileNetV3 + EfficientNet-B0 | 89.0% |
| MobileNetV3 + B0 + B3 | 91.9% (too heavy for phones: +45 MB) |

### Frozen vs fine-tuned (same 247 held-out shop photos, never seen in training)
| Model | First guess | ≥70% sure: share / correct | ≥80% sure: share / correct |
| :--- | :--- | :--- | :--- |
| Frozen MobileNetV3 + B0 | 86.6% | — | 57% / 97.9% |
| Fine-tuned MobileNetV3 | 85.4% | — | 42% / 100% |
| Fine-tuned EfficientNet-B0 | 88.3% | 60% / 98.0% | 46% / 100% |
| **Fine-tuned MobileNetV3 + B0 (used in the app)** | **89.1%** | **59% / 99.3%** | 39% / 100% |

With the app's rule (fill in at ≥70%):
- About 6 in 10 photos are filled in automatically, and 99.3% of those are right.
- The rest go to a Gemini check or a one-tap choice by the seller.

For the final app model, both networks were fine-tuned again on all 1,745 photos (the same recipe), so the shipped model has seen more data than the tested one.

Per fabric, fine-tuned pair, first guess on the 247 test photos:

| Fabric | Correct |
| :--- | :--- |
| cotton, check, silk, net | 100% |
| denim | 93% |
| linen | 91% |
| gabardine | 88% |
| georgette | 84% |
| poplin | 83% |
| fleece | 83% |
| jersey | 75% |
| voile | 75% |

Some classes have only 12–16 test photos, so treat their numbers as rough.

**Honest limits:**
- About 1,000 shop photos is a small dataset.
- Removing the web photos drops accuracy from 89% to 80%, so more real shop photos are the fastest way to improve.
- Every correction a seller makes is saved with the listing (`ai.finalId`). This can become new training data.

## Reproduce
```bash
pip install -r requirements.txt
sh download_weights.sh                          # pretrained backbones from timm's GitHub releases
# photos go in photos/shop/<fabric>/ and photos/web/<fabric>/
python prep.py                                  # duplicate grouping + split
python bench.py mobilenetv3_large_100 mobilenetv3_large_100_ra-f55367f5.pth 224
python bench.py efficientnet_b0 efficientnet_b0_ra-3dd342df.pth 256
python evalemb.py mobilenetv3_large_100 efficientnet_b0          # model search
python ft_torch.py mobilenetv3_large_100 mobilenetv3_large_100_ra-f55367f5.pth 224 eval 12   # held-out test
python ft_torch.py efficientnet_b0 efficientnet_b0_ra-3dd342df.pth 256 eval 12
python ft_torch.py mobilenetv3_large_100 mobilenetv3_large_100_ra-f55367f5.pth 224 full 12   # final, all photos
python ft_torch.py efficientnet_b0 efficientnet_b0_ra-3dd342df.pth 256 full 12
python export_ft.py mobilenetv3_large_100 224 && python export_ft.py efficientnet_b0 256
python to_fp16.py mobilenetv3_large_100.onnx efficientnet_b0.onnx   # 16 MB instead of 33 -> public/models
```
