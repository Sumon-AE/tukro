// Our own fabric recogniser. It runs inside the phone's browser, so it costs nothing per photo,
// works on a weak connection once loaded, and the photo never has to leave the phone for this step.
//
// Two small models (MobileNetV3 + EfficientNet-B0), fine-tuned on the team's jhut photos from Mirpur
// shops (training code and results in /ml). Each one looks at 5 views of the photo (the middle plus 4
// zoomed parts, because the weave is what tells fabrics apart), and the answers are averaged.
// On 247 held-out shop photos: 89% right on the first guess, 99.3% right when at least 70% sure.
import * as ort from "onnxruntime-web/wasm";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
ort.env.wasm.numThreads = 1; // threads need special server headers; one thread is fast enough here

export const MODEL_CLASSES = ["cotton", "poplin", "jersey", "georgette", "voile", "gabardine", "denim", "check", "silk", "linen", "fleece", "net"];
const MODELS = [
  { url: "/models/mobilenetv3_large_100.onnx", size: 224 },
  { url: "/models/efficientnet_b0.onnx", size: 256 }
];

let loading = null, ready = false;
export const modelReady = () => ready;
export function loadFabricModel() { // safe to call many times; starts the download once (about 8 MB each, half-size fp16 weights, then cached)
  if (!loading) loading = Promise.all(MODELS.map(async m => ({ ...m, session: await ort.InferenceSession.create(m.url) })))
    .then(r => { ready = true; return r; })
    .catch(e => { loading = null; throw e; });
  return loading;
}

async function bitmapOf(dataUrl) {
  const img = new Image(); img.src = dataUrl; await img.decode(); return img;
}

// 5 square views: the whole middle square, then four 65% zooms (top-left, top-right, bottom-left, bottom-right)
function views(img) {
  const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), x0 = (w - s) / 2, y0 = (h - s) / 2, z = s * 0.65;
  return [[x0, y0, s], [x0, y0, z], [x0 + s - z, y0, z], [x0, y0 + s - z, z], [x0 + s - z, y0 + s - z, z]];
}

function pixels(img, boxes, size) { // -> Float32 [n, size, size, 3], raw 0..255 (the model normalises itself)
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high";
  const out = new Float32Array(boxes.length * size * size * 3);
  boxes.forEach(([x, y, s], i) => {
    g.drawImage(img, x, y, s, s, 0, 0, size, size);
    const d = g.getImageData(0, 0, size, size).data;
    for (let p = 0, o = i * size * size * 3; p < d.length; p += 4, o += 3) { out[o] = d[p]; out[o + 1] = d[p + 1]; out[o + 2] = d[p + 2]; }
  });
  return new ort.Tensor("float32", out, [boxes.length, size, size, 3]);
}

// Returns [{ id, p }] for all 12 fabrics, best first. p values add up to 1.
export async function recogniseFabric(dataUrl) {
  const [models, img] = await Promise.all([loadFabricModel(), bitmapOf(dataUrl)]);
  const boxes = views(img), avg = new Array(MODEL_CLASSES.length).fill(0);
  for (const m of models) {
    const { probs } = await m.session.run({ pixels: pixels(img, boxes, m.size) });
    for (let v = 0; v < boxes.length; v++)
      for (let k = 0; k < MODEL_CLASSES.length; k++) avg[k] += probs.data[v * MODEL_CLASSES.length + k] / (boxes.length * models.length);
  }
  return MODEL_CLASSES.map((id, k) => ({ id, p: avg[k] })).sort((a, b) => b.p - a.p);
}
