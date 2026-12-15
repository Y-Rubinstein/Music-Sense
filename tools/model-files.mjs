// The files transformers.js needs for CLAP with dtype "q8".
export const MODEL_ID = 'Xenova/clap-htsat-unfused';
export const MODEL_FILES = [
  'config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'onnx/audio_model_quantized.onnx',
  'onnx/text_model_quantized.onnx',
];
