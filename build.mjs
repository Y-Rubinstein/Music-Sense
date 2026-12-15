// Builds the unpacked extension into dist/ (load it from chrome://extensions).
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { MODEL_FILES, MODEL_ID } from './tools/model-files.mjs';

const out = 'dist';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/ort`, { recursive: true });

// Ship the model inside the extension if all its files are in models/
// (huggingface.co downloads are blocked by content filters such as NetFree).
const missing = MODEL_FILES.filter((f) => !existsSync(`models/${MODEL_ID}/${f}`));
const bundled = missing.length === 0;
if (bundled) {
  for (const f of MODEL_FILES) cpSync(`models/${MODEL_ID}/${f}`, `${out}/models/${MODEL_ID}/${f}`);
  console.log(`Model bundled from models/${MODEL_ID}/`);
} else {
  console.warn(`Model NOT bundled (missing in models/${MODEL_ID}/: ${missing.join(', ')}); the extension will download it.`);
}

await build({
  entryPoints: ['src/lab.js', 'src/background.js'],
  bundle: true,
  format: 'esm',
  target: 'chrome120',
  outdir: out,
  minify: false,
  sourcemap: true,
  logLevel: 'info',
  define: { BUNDLED_MODEL: String(bundled) },
});

for (const f of ['manifest.json', 'lab.html', 'lab.css']) cpSync(`src/${f}`, `${out}/${f}`);

// onnxruntime's wasm must ship inside the extension (MV3: no remote code).
// transformers.js uses the "asyncify" build; model.js points wasmPaths here.
const ort = 'node_modules/onnxruntime-web/dist';
for (const f of ['ort-wasm-simd-threaded.asyncify.wasm', 'ort-wasm-simd-threaded.asyncify.mjs']) {
  cpSync(`${ort}/${f}`, `${out}/ort/${f}`);
}

console.log(`Built ${out}/`);
