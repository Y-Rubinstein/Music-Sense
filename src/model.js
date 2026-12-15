// CLAP on-device: audio → vector, text → vector, in the same space.
// Uses the quantized ONNX export (~35MB audio + ~125MB text): bundled in the
// extension when available, otherwise downloaded once and cached by the browser.

import {
  env,
  AutoProcessor,
  AutoTokenizer,
  ClapAudioModelWithProjection,
  ClapTextModelWithProjection,
} from '@huggingface/transformers';

export const MODEL_ID = 'Xenova/clap-htsat-unfused';

// MV3 forbids remotely hosted code, so onnxruntime's wasm must come from the
// extension itself (copied into dist/ by build.mjs), and must not be turned
// into a blob: URL (useWasmCache), which the extension CSP would block.
// (Guarded so tools/verify-model.mjs can import this file under Node.)
if (globalThis.chrome?.runtime?.getURL) {
  env.useWasmCache = false;
  env.backends.onnx.wasm.wasmPaths = {
    mjs: chrome.runtime.getURL('ort/ort-wasm-simd-threaded.asyncify.mjs'),
    wasm: chrome.runtime.getURL('ort/ort-wasm-simd-threaded.asyncify.wasm'),
  };
}

// Content filters (e.g. NetFree) block the model files on huggingface.co, so
// the model can ship inside the extension: build.mjs copies models/ into
// dist/ when the files are there and sets BUNDLED_MODEL. Otherwise download.
/* global BUNDLED_MODEL */
export const MODEL_SOURCE = typeof BUNDLED_MODEL !== 'undefined' && BUNDLED_MODEL ? 'bundled' : 'remote';
if (MODEL_SOURCE === 'bundled') {
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = chrome.runtime.getURL('models/');
} else {
  env.allowLocalModels = false;
}

/** For Node tools: load from a local folder (containing Xenova/clap-htsat-unfused/) instead of the network. */
export function useLocalModelFolder(path) {
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = path;
}

let loaded = null;

/** Loads processor, tokenizer and both encoders once. onProgress gets transformers.js progress events. */
export function loadModel(onProgress) {
  loaded ??= (async () => {
    const device = globalThis.chrome?.runtime ? 'wasm' : 'cpu';
    const opts = { dtype: 'q8', device, progress_callback: onProgress };
    const [processor, tokenizer, audioModel, textModel] = await Promise.all([
      AutoProcessor.from_pretrained(MODEL_ID, { progress_callback: onProgress }),
      AutoTokenizer.from_pretrained(MODEL_ID, { progress_callback: onProgress }),
      ClapAudioModelWithProjection.from_pretrained(MODEL_ID, opts),
      ClapTextModelWithProjection.from_pretrained(MODEL_ID, opts),
    ]);
    return { processor, tokenizer, audioModel, textModel };
  })();
  loaded.catch(() => (loaded = null)); // allow a retry after a network error
  return loaded;
}

/** The model returns e.g. { audio_embeds } / { text_embeds }; take it without guessing the exact key. */
function embedsOf(output) {
  const key = Object.keys(output).find((k) => k.endsWith('embeds'));
  if (!key) throw new Error(`Unexpected CLAP output: ${Object.keys(output).join(', ')}`);
  return output[key];
}

export function normalize(v) {
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm) || 1;
  return Float32Array.from(v, (x) => x / norm);
}

function average(vectors) {
  const sum = new Float32Array(vectors[0].length);
  for (const v of vectors) for (let i = 0; i < v.length; i++) sum[i] += v[i];
  return normalize(sum);
}

export function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

/**
 * One vector per track: each 10-second window is embedded separately (exactly
 * 10s, so CLAP's feature extractor does no random cropping), normalized, and
 * the windows are averaged.
 */
export async function embedAudio(windows) {
  const { processor, audioModel } = await loadModel();
  const vectors = [];
  for (const w of windows) {
    const inputs = await processor(w);
    const embeds = embedsOf(await audioModel(inputs));
    vectors.push(normalize(embeds.data));
  }
  return average(vectors);
}

/** One normalized vector per text. */
export async function embedTexts(texts) {
  const { tokenizer, textModel } = await loadModel();
  const inputs = tokenizer(texts, { padding: true, truncation: true });
  const embeds = embedsOf(await textModel(inputs));
  const [n, dim] = embeds.dims;
  return Array.from({ length: n }, (_, i) => normalize(embeds.data.subarray(i * dim, (i + 1) * dim)));
}

/** Tag id → vector, averaging each tag's English prompts. */
export async function embedTags(tags) {
  const prompts = tags.flatMap((t) => t.prompts);
  const vectors = await embedTexts(prompts);
  const result = new Map();
  let i = 0;
  for (const tag of tags) {
    result.set(tag.id, average(vectors.slice(i, i + tag.prompts.length)));
    i += tag.prompts.length;
  }
  return result;
}
