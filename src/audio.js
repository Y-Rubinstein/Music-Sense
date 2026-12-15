// Turning an audio file into the samples CLAP expects: mono, 48 kHz.

export const SAMPLE_RATE = 48000;
export const WINDOW_SECONDS = 10; // CLAP looks at 10 seconds at a time

/**
 * Decodes any format the browser can play (mp3, wav, m4a, ogg, flac...) into
 * mono Float32 samples at 48 kHz. decodeAudioData resamples to the context's rate.
 */
export async function decodeToMono(arrayBuffer) {
  const ctx = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const buffer = await ctx.decodeAudioData(arrayBuffer);
  const channels = buffer.numberOfChannels;
  if (channels === 1) return buffer.getChannelData(0);

  const mono = new Float32Array(buffer.length);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) mono[i] += data[i] / channels;
  }
  return mono;
}

/**
 * Fixed 10-second windows from the start, middle and end of the track.
 * CLAP's own preprocessing would take a *random* crop of a long track, so the
 * same song could get different tags on each run; fixed windows keep it stable
 * and cover more of the song than a single crop.
 */
export function pickWindows(samples, positions = [0.2, 0.5, 0.8]) {
  const size = SAMPLE_RATE * WINDOW_SECONDS;
  if (samples.length <= size) return [samples];

  const maxStart = samples.length - size;
  const starts = [...new Set(positions.map((p) => Math.round(maxStart * p)))];
  return starts.map((start) => samples.subarray(start, start + size));
}

/** Rough loudness check, so silent windows (intros, gaps) can be skipped. */
export function isNearlySilent(samples, threshold = 0.005) {
  let sum = 0;
  for (let i = 0; i < samples.length; i += 16) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.ceil(samples.length / 16)) < threshold;
}
