"""Rasgos del oído. src/oido/rasgos.js hace exactamente lo mismo; si cambias uno, cambia el otro (pruebas/rasgos lo revisa)."""
import numpy as np, scipy.fft as sfft
from scipy.sparse import csr_matrix
SR, HOP = 16000, 256
L1, N1, L2, N2 = 2048, 4096, 640, 1024
B0 = 34                      # nota MIDI más grave que se mira
NS = 82                      # semitonos
P0, NP = 36, 53              # notas que se reconocen: Do2 (36) a Mi6 (88)
def ventana(n, pico):
    a = int(n * pico); w = np.empty(n); w[:a] = .5 - .5 * np.cos(np.pi * (np.arange(a) + .5) / a); w[a:] = .5 + .5 * np.cos(np.pi * (np.arange(n - a) + .5) / (n - a)); return w
W1, W2 = ventana(L1, .8), ventana(L2, .6)
def banco(n, por, N):
    """filtros triangulares en escala de semitonos; en graves equivalen a interpolar"""
    r, c, v = [], [], []; fb = SR / N
    for k in range(n * por):
        m = B0 + (k - (por - 1) / 2) / por; f = 440 * 2 ** ((m - 69) / 12); h = max(fb, f * (2 ** (1 / 12 / por) - 1)); w = []
        for b in range(int((f - h) / fb), int((f + h) / fb) + 2):
            t = 1 - abs(b * fb - f) / h
            if t > 0 and b <= N // 2: w.append((b, t))
        s = max(1.0, sum(t for _, t in w) * .6)
        for b, t in w: r.append(k); c.append(b); v.append(t / s)
    return csr_matrix((v, (r, c)), (n * por, N // 2 + 1))
F1, F2, F1R = banco(NS, 3, N1), banco(NS, 1, N2), banco(NS, 1, N1)
def espectro(x, L, N, W, F):
    T = len(x) // HOP; y = np.concatenate([np.zeros(L - HOP, np.float32), x[:T * HOP]]).astype(np.float32)
    fr = np.lib.stride_tricks.sliding_window_view(y, L)[::HOP][:T]
    m = np.abs(sfft.rfft(fr * W.astype(np.float32), N, axis=1)) * (2 / W.sum())
    return (F @ m.T).T
PISO = 10 ** -3.7; DEC = np.exp(-HOP / SR / 2.5)
def rasgos(x, ref=None, norma=2):
    """x: micrófono (ya sin eco); ref: lo que se calcula que llega de las bocinas. Devuelve uint8 [T, 82*3 + 82 + 82]"""
    a, b = espectro(x, L1, N1, W1, F1), espectro(x, L2, N2, W2, F2); T = len(a)
    r = np.zeros((T, NS)) if ref is None else espectro(ref, L1, N1, W1, F1R)
    mx = a.max(1) if norma < 2 or ref is None else np.maximum(a.max(1), r.max(1)); l = np.empty(T); c = PISO
    for t in range(T): c = max(c * DEC, mx[t], PISO); l[t] = c
    n = lambda m: np.clip((np.log10(m + 1e-7) - np.log10(l)[:, None]) / 3 + 1, 0, 1.2) * 212.5
    return np.concatenate([n(a), n(b), n(r)], 1).round().astype(np.uint8), l
