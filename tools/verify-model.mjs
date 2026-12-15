// Runs the real model.js + audio.js windowing on test-audio/*.wav under Node,
// so the CLAP plumbing can be checked without a browser.
// Usage: node tools/verify-model.mjs [folder]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pickWindows, isNearlySilent, SAMPLE_RATE } from '../src/audio.js';
import { TAGS, GROUPS } from '../src/dictionary.js';
import { embedAudio, embedTags, cosine, loadModel, useLocalModelFolder } from '../src/model.js';
import { MODEL_FILES, MODEL_ID } from './model-files.mjs';

const dir = process.argv[2] ?? 'test-audio';

/** Minimal reader for 16-bit PCM mono WAV at 48 kHz (what make-test-audio writes). */
function readWav(path) {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(24) !== SAMPLE_RATE || buf.readUInt16LE(22) !== 1) throw new Error(`${path}: need mono 48kHz`);
  const n = buf.readUInt32LE(40) / 2;
  return Float32Array.from({ length: n }, (_, i) => buf.readInt16LE(44 + i * 2) / 32768);
}

if (MODEL_FILES.every((f) => existsSync(`models/${MODEL_ID}/${f}`))) {
  useLocalModelFolder('models/');
  console.log('using models/ (local copy)');
}
await loadModel();
const tagVectors = await embedTags(TAGS);
console.log(`tag vectors: ${tagVectors.size} × ${tagVectors.get(TAGS[0].id).length}`);

for (const name of readdirSync(dir).filter((f) => f.endsWith('.wav')).sort()) {
  const samples = readWav(`${dir}/${name}`);
  const windows = pickWindows(samples).filter((w) => !isNearlySilent(w));
  if (!windows.length) {
    console.log(`\n${name}: silent`);
    continue;
  }
  const v = await embedAudio(windows);
  const again = await embedAudio(windows);
  const stable = cosine(v, again).toFixed(6);
  console.log(`\n${name}: ${windows.length} window(s), same result twice: ${stable}`);
  for (const group of Object.keys(GROUPS)) {
    const ranked = TAGS.filter((t) => t.group === group)
      .map((t) => [t.id, cosine(v, tagVectors.get(t.id))])
      .sort((a, b) => b[1] - a[1]);
    console.log(`  ${group.padEnd(9)} ${ranked.map(([id, s]) => `${id} ${s.toFixed(3)}`).join(' | ')}`);
  }
}
