# Debian (glibc), not Alpine: onnxruntime-node's prebuilt binaries need glibc,
# and tools/verify-model.mjs runs the model under Node.
FROM node:22-slim

WORKDIR /app
