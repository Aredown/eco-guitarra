// La única cuenta pesada de la red (y = relu(W x + b) para las 53 notas), para WebAssembly con SIMD. Se arma con tools/oido/wasm.sh
#define NP 53
void capa(const float *restrict W, const float *restrict b, int ne, int ns, const float *restrict x, float *restrict y, int suma) {
  for (int p = 0; p < NP; p++, x += ne, y += ns)
    for (int j = 0; j < ns; j++) { const float *w = W + j * ne; float s = b[j]; for (int i = 0; i < ne; i++) s += w[i] * x[i]; s = s > 0 ? s : 0; y[j] = suma ? y[j] + s : s; }
}
