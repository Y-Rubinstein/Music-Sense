// Synthetic WAV files for checking the pipeline end to end (decode → windows →
// model → tags). They test plumbing, not tagging quality — that needs real tracks.
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 48000;
const dir = 'test-audio';
mkdirSync(dir, { recursive: true });

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** A melody of {midi, beats} notes with a plucked envelope and a few harmonics. */
function melody(notes, bpm, seconds, { decay = 6, drum = false } = {}) {
  const out = new Float32Array(RATE * seconds);
  const beat = 60 / bpm;
  let t = 0;
  for (let i = 0; t < seconds; i++) {
    const { midi, beats } = notes[i % notes.length];
    const start = Math.floor(t * RATE);
    const len = Math.floor(beats * beat * RATE);
    const f = midiToHz(midi);
    for (let j = 0; j < len && start + j < out.length; j++) {
      const x = j / RATE;
      const env = Math.exp(-decay * x) * Math.min(1, j / 200);
      out[start + j] +=
        0.3 * env * (Math.sin(2 * Math.PI * f * x) + 0.4 * Math.sin(4 * Math.PI * f * x) + 0.2 * Math.sin(6 * Math.PI * f * x));
    }
    t += beats * beat;
  }
  if (drum) {
    for (let b = 0; b * beat < seconds; b++) {
      const start = Math.floor(b * beat * RATE);
      for (let j = 0; j < RATE * 0.12 && start + j < out.length; j++) {
        const x = j / RATE;
        out[start + j] += 0.5 * Math.exp(-30 * x) * Math.sin(2 * Math.PI * (60 + 80 * Math.exp(-40 * x)) * x);
      }
    }
  }
  return out;
}

const n = (midi, beats) => ({ midi, beats });

const files = {
  // Fast, major, with a kick drum on every beat.
  'happy-fast-major.wav': melody(
    [60, 64, 67, 72, 67, 64, 65, 69, 72, 69, 67, 64].map((m) => n(m, 0.5)),
    150,
    45,
    { drum: true },
  ),
  // Slow, minor, long notes.
  'slow-minor.wav': melody(
    [n(57, 2), n(60, 1), n(64, 1), n(62, 2), n(60, 1), n(59, 1), n(57, 4)],
    60,
    45,
    { decay: 0.8 },
  ),
  // One steady tone (short: tests the "shorter than 10 seconds" path).
  'steady-tone.wav': Float32Array.from({ length: RATE * 6 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE)),
  // Silence: should be reported as silent, not crash.
  'silence.wav': new Float32Array(RATE * 20),
};

for (const [name, samples] of Object.entries(files)) {
  writeFileSync(`${dir}/${name}`, wav(samples));
  console.log(`${dir}/${name}  ${(samples.length / RATE).toFixed(0)}s`);
}
