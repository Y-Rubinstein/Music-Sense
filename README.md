# Music Sense

Chrome extension that finds the right niggun by feeling, occasion and style.
The AI model (CLAP) runs on the user's computer: no server, and the audio never leaves the machine.

**Current stage: the lab.** A test page that analyzes a folder of tracks, shows the top tags in each
group (mood, occasion, style), lets the tester mark each tag ✓/✗, and exports the results (JSON / CSV).

## Build

Everything runs in Docker; no Node install needed on the host.

```sh
docker compose build
docker compose run --rm app npm ci
docker compose run --rm app npm run build        # → dist/
docker compose run --rm app npm run test-audio   # optional: synthetic WAVs in test-audio/
```

## Install in Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. **Load unpacked** → choose the `dist/` folder.
3. Click the extension icon to open the lab.

## The model and content filters

Content filters (such as NetFree) block the model files on huggingface.co.
To ship the model inside the extension, put these files in `models/Xenova/clap-htsat-unfused/`
(the list is in `tools/model-files.mjs`) and rebuild:

```
config.json  preprocessor_config.json  tokenizer.json  tokenizer_config.json
onnx/audio_model_quantized.onnx  onnx/text_model_quantized.onnx
```

To get them without downloading from huggingface.co, run the `fetch-model` GitHub Actions workflow,
download `clap-htsat-unfused.zip` from the `model-clap-htsat-unfused` release, and extract it into `models/`.

If they are missing, the build prints a warning and the extension downloads the model on first use (~160MB).

Check the model without a browser:

```sh
docker compose run --rm app node tools/verify-model.mjs
```

## Layout

| Path | Contents |
|---|---|
| `src/dictionary.js` | Hebrew tags and the English descriptions behind them. **Draft — to be corrected by people from the field.** |
| `src/audio.js` | Decoding to 48kHz mono, fixed 10-second windows, silence check |
| `src/model.js` | Loading CLAP, audio and text vectors |
| `src/lab.*` | The lab page |
| `build.mjs` | Builds `dist/` |
| `tools/` | Test audio, model check |
