#!/bin/sh
# ImageNet-pretrained starting points (open source, from the timm project's GitHub releases)
mkdir -p w && cd w
for f in mobilenetv3_large_100_ra-f55367f5.pth efficientnet_b0_ra-3dd342df.pth tf_efficientnet_b2_ns-00306e48.pth tf_efficientnet_b3_ns-9d44bf68.pth; do
  curl -L -o $f https://github.com/huggingface/pytorch-image-models/releases/download/v0.1-weights/$f
done
