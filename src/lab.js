// The lab: analyze a handful of tracks, show the top tags per group, let the
// tester mark each tag ✓/✗, and export everything for review.

import { decodeToMono, pickWindows, isNearlySilent, SAMPLE_RATE } from './audio.js';
import { GROUPS, TAGS } from './dictionary.js';
import { MODEL_ID, loadModel, embedAudio, embedTags, embedTexts, cosine } from './model.js';

const TOP_PER_GROUP = 3;
// Cosine similarities from CLAP are bunched together (roughly 0.0–0.4), so
// they are spread with a softmax inside each group. The model's own learned
// logit scale is not part of the ONNX export; this value only affects how the
// percentages look, never the ranking. Exports keep the raw cosine.
const SOFTMAX_SCALE = 30;
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|wma)$/i;

const $ = (id) => document.getElementById(id);

/** @type {{file: File, url: string, scores?: Record<string, number>, marks: Record<string, 'ok'|'bad'>, added: string[], silent?: boolean, durationSec?: number, error?: string}[]} */
let tracks = [];
let tagVectors = null; // Map<tagId, Float32Array>
const audioVectors = new Map(); // track → vector, kept in memory only (for the playground)

// ── model ──

const downloads = new Map(); // file → {loaded, total}

function onModelProgress(e) {
  if (e.status !== 'progress' || !e.total) return;
  downloads.set(e.file, { loaded: e.loaded, total: e.total });
  let loaded = 0;
  let total = 0;
  for (const d of downloads.values()) {
    loaded += d.loaded;
    total += d.total;
  }
  $('model-progress').value = (100 * loaded) / total;
  $('model-status').textContent = `מוריד… ${Math.round(loaded / 1e6)} מתוך ${Math.round(total / 1e6)} MB`;
}

async function ensureModel() {
  if (tagVectors) return;
  setStatus('model-status', 'טוען את המודל…');
  $('model-progress').hidden = false;
  $('load-model').disabled = true;
  try {
    await loadModel(onModelProgress);
    setStatus('model-status', 'מכין את תגיות המילון…');
    tagVectors = await embedTags(TAGS);
    setStatus('model-status', `המודל מוכן (${MODEL_ID}).`);
    $('model-progress').hidden = true;
    $('playground-text').disabled = false;
    $('playground-run').disabled = false;
  } catch (err) {
    console.error(err);
    setStatus('model-status', `שגיאה בטעינת המודל: ${err.message}`, true);
    $('load-model').disabled = false;
    throw err;
  }
}

$('load-model').addEventListener('click', () => ensureModel().catch(() => {}));

// ── picking files ──

function onPick(e) {
  const files = [...e.target.files].filter((f) => AUDIO_EXT.test(f.name));
  for (const t of tracks) URL.revokeObjectURL(t.url);
  audioVectors.clear();
  tracks = files
    .sort((a, b) => a.name.localeCompare(b.name, 'he'))
    .map((file) => ({ file, url: URL.createObjectURL(file), marks: {}, added: [] }));
  $('analyze').disabled = tracks.length === 0;
  setStatus('analyze-status', tracks.length ? `נבחרו ${tracks.length} קבצי שמע.` : 'לא נמצאו קבצי שמע.');
  render();
  e.target.value = '';
}

$('pick-folder').addEventListener('change', onPick);
$('pick-files').addEventListener('change', onPick);

// ── analysis ──

const nextFrame = () => new Promise((r) => setTimeout(r, 0)); // let the page repaint between tracks

$('analyze').addEventListener('click', async () => {
  $('analyze').disabled = true;
  try {
    await ensureModel();
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      setStatus('analyze-status', `מנתח ${i + 1} מתוך ${tracks.length}: ${t.file.name}`);
      await nextFrame();
      await analyzeTrack(t);
      render();
    }
    setStatus('analyze-status', 'הניתוח הסתיים.');
  } catch (err) {
    setStatus('analyze-status', `שגיאה: ${err.message}`, true);
  } finally {
    $('analyze').disabled = false;
  }
});

async function analyzeTrack(t) {
  Object.assign(t, { error: undefined, silent: false, scores: undefined });
  try {
    const samples = await decodeToMono(await t.file.arrayBuffer());
    t.durationSec = samples.length / SAMPLE_RATE;
    const windows = pickWindows(samples).filter((w) => !isNearlySilent(w));
    if (windows.length === 0) {
      t.silent = true;
      return;
    }
    const vector = await embedAudio(windows);
    audioVectors.set(t, vector);
    t.scores = Object.fromEntries(TAGS.map((tag) => [tag.id, cosine(vector, tagVectors.get(tag.id))]));
  } catch (err) {
    console.error(t.file.name, err);
    t.error = err.message || String(err);
  }
}

/** Tags of one group, best first, each with its raw cosine and softmax share. */
function rankGroup(scores, group) {
  const tags = TAGS.filter((tag) => tag.group === group);
  const max = Math.max(...tags.map((tag) => scores[tag.id]));
  const exp = tags.map((tag) => Math.exp(SOFTMAX_SCALE * (scores[tag.id] - max)));
  const sum = exp.reduce((a, b) => a + b, 0);
  return tags
    .map((tag, i) => ({ tag, cosine: scores[tag.id], share: exp[i] / sum }))
    .sort((a, b) => b.cosine - a.cosine)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

// ── rendering ──

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

function render() {
  const root = $('results');
  root.replaceChildren(...tracks.map(renderTrack));
  const anyScored = tracks.some((t) => t.scores);
  $('export-json').disabled = !anyScored;
  $('export-csv').disabled = !anyScored;
}

function renderTrack(t) {
  let note = null;
  if (t.error) note = el('span', { class: 'track-note error' }, `לא נותח: ${t.error}`);
  else if (t.silent) note = el('span', { class: 'track-note' }, 'שקט כמעט לגמרי, לא נותח.');
  else if (!t.scores) note = el('span', { class: 'track-note' }, 'ממתין לניתוח');
  else if (t.durationSec) note = el('span', { class: 'track-note' }, formatDuration(t.durationSec));

  const head = el(
    'div',
    { class: 'track-head' },
    el('span', { class: 'track-name' }, t.file.name),
    el('audio', { src: t.url, controls: '', preload: 'none' }),
    note,
  );
  if (!t.scores) return el('div', { class: 'track' }, head);

  const groups = Object.entries(GROUPS).map(([group, label]) => {
    const ranked = rankGroup(t.scores, group);
    const shown = ranked.filter((r) => r.rank <= TOP_PER_GROUP || t.added.includes(r.tag.id));
    const hidden = ranked.filter((r) => !shown.includes(r));
    return el(
      'div',
      { class: 'group' },
      el('h3', {}, label),
      ...shown.map((r) => renderTag(t, r)),
      hidden.length
        ? el(
            'select',
            {
              class: 'add-tag',
              onchange: (e) => {
                t.added.push(e.target.value);
                t.marks[e.target.value] = 'ok';
                render();
              },
            },
            el('option', { value: '' }, '+ חסרה תגית…'),
            ...hidden.map((r) => el('option', { value: r.tag.id }, r.tag.he)),
          )
        : null,
    );
  });
  return el('div', { class: 'track' }, head, el('div', { class: 'groups' }, ...groups));
}

function renderTag(t, r) {
  const id = r.tag.id;
  const toggle = (value) => () => {
    if (t.marks[id] === value) delete t.marks[id];
    else t.marks[id] = value;
    render();
  };
  return el(
    'div',
    { class: `tag${t.added.includes(id) ? ' added' : ''}` },
    el('span', { class: 'tag-label' }, r.tag.he),
    el('span', { class: 'tag-score', title: `cosine ${r.cosine.toFixed(3)}` }, `${Math.round(r.share * 100)}%`),
    el('button', { class: `mark ok${t.marks[id] === 'ok' ? ' on' : ''}`, title: 'נכון', onclick: toggle('ok') }, '✓'),
    el('button', { class: `mark bad${t.marks[id] === 'bad' ? ' on' : ''}`, title: 'לא נכון', onclick: toggle('bad') }, '✗'),
  );
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  return `${m}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
}

function setStatus(id, text, isError = false) {
  $(id).textContent = text;
  $(id).classList.toggle('error', isError);
}

// ── playground ──

$('playground').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('playground-text').value.trim();
  const list = $('playground-results');
  if (!text) return;
  if (audioVectors.size === 0) {
    list.replaceChildren(el('li', {}, 'קודם צריך לנתח ניגונים.'));
    return;
  }
  const [vector] = await embedTexts([text]);
  const ranked = [...audioVectors]
    .map(([t, v]) => ({ name: t.file.name, score: cosine(v, vector) }))
    .sort((a, b) => b.score - a.score);
  list.replaceChildren(
    ...ranked.map((r) => el('li', {}, `${r.name} `, el('span', {}, `(${r.score.toFixed(3)})`))),
  );
});

// ── export ──

function exportRows() {
  return tracks
    .filter((t) => t.scores)
    .map((t) => ({
      file: t.file.name, // name only, never the full path
      durationSec: Math.round(t.durationSec),
      tags: Object.keys(GROUPS).flatMap((group) =>
        rankGroup(t.scores, group).map((r) => ({
          id: r.tag.id,
          he: r.tag.he,
          group,
          cosine: +r.cosine.toFixed(4),
          rank: r.rank,
          shown: r.rank <= TOP_PER_GROUP,
          added: t.added.includes(r.tag.id),
          mark: t.marks[r.tag.id] ?? null,
        })),
      ),
    }));
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

$('export-json').addEventListener('click', () => {
  const data = {
    exportedAt: new Date().toISOString(),
    model: MODEL_ID,
    // The full dictionary as it was during this run, so results can be
    // compared after the descriptions change.
    dictionary: TAGS.map(({ id, group, he, prompts }) => ({ id, group, he, prompts })),
    tracks: exportRows(),
  };
  download(`niggun-lab-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
});

$('export-csv').addEventListener('click', () => {
  const header = ['קובץ', 'קבוצה', 'תגית', 'דירוג בקבוצה', 'cosine', 'הוצגה', 'נוספה', 'סימון'];
  const lines = [header];
  for (const t of exportRows()) {
    for (const r of t.tags) {
      const mark = r.mark === 'ok' ? '✓' : r.mark === 'bad' ? '✗' : '';
      lines.push([t.file, GROUPS[r.group], r.he, r.rank, r.cosine, r.shown ? 'כן' : '', r.added ? 'כן' : '', mark]);
    }
  }
  const csv = lines.map((row) => row.map(csvCell).join(',')).join('\r\n');
  // BOM so Excel opens the Hebrew as UTF-8.
  download(`niggun-lab-${stamp()}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
});

function csvCell(value) {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
