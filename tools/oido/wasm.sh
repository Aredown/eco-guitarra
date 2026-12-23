#!/bin/sh
# Compila capa.c a WebAssembly y lo mete como texto en src/oido/capa.js. Necesita clang con wasm-ld.
cd "$(dirname "$0")" && clang --target=wasm32 -O3 -ffast-math -msimd128 -nostdlib -Wl,--no-entry -Wl,--export=capa -Wl,--import-memory -Wl,--strip-all -Wl,--global-base=1024 -o /tmp/capa.wasm capa.c && { printf '// Generado por tools/oido/wasm.sh a partir de capa.c. No editar a mano.\nexport const CAPA = "'; base64 -w0 /tmp/capa.wasm; printf '";\n'; } > ../../src/oido/capa.js && ls -l /tmp/capa.wasm
