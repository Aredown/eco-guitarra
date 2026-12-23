"""Hornea clips de entrenamiento: rasgos uint8 y lista de ataques. uso: hornea.py DATOS VOZ SALIDA N semilla0 [eco|mano|real|nada] [casa] [val] [procesos]
Con "eco", la app suena en las bocinas y el eco se quita con el mismo código del navegador (eco.mjs)."""
import sys, os, json, struct, subprocess, numpy as np
from concurrent.futures import ProcessPoolExecutor
from fabrica import Fabrica; from rasgos import rasgos, HOP, SR
D, V, O, N, S0 = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); ECO = 'eco' in sys.argv[6:]; MANO = 'mano' in sys.argv[6:]; REAL = 'real' in sys.argv[6:]; NADA = 'nada' in sys.argv[6:]; NP = int(sys.argv[-1]) if sys.argv[-1].isdigit() and len(sys.argv) > 6 else 3; T = 375; C = 410; F = None; E = None
def quita(x, r):
    global E
    if E is None: E = subprocess.Popen(['node', os.path.dirname(os.path.abspath(__file__)) + '/eco.mjs'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    E.stdin.write(struct.pack('<I', len(x)) + x.tobytes() + r.tobytes()); E.stdin.flush(); o = np.frombuffer(E.stdout.read(len(x) * 8), np.float32); return o[:len(x)], o[len(x):]
def uno(i):
    global F
    if F is None:
        F = Fabrica(D, 'train', V)
        F.casa = 'casa' in sys.argv[6:]
        if os.path.exists(D + '/real.json'): F.reales(D, 'val' if 'val' in sys.argv[6:] else 'train')
    if ECO:
        x, a, r, pre = F.clip_eco(S0 + i); e, y = quita(x, r); w = 40 * HOP if pre else 0; X, _ = rasgos(e[pre - w:], y[pre - w:]); X = X[w // HOP:]
    else: y, a, r = F.clip_nada(S0 + i) if NADA else F.clip_mano(S0 + i, real=REAL) if MANO or REAL else F.clip(S0 + i); X, _ = rasgos(y, r)
    return i, X[:T], [(i, t * SR / HOP, p, v) for t, p, v in a]
if __name__ == '__main__':
    X = np.lib.format.open_memmap(O + '.npy', 'w+', np.uint8, (N, T, C)); A = []
    with ProcessPoolExecutor(NP) as ex:
        for i, x, a in ex.map(uno, range(N), chunksize=8): X[i] = x; A += a
    X.flush(); np.save(O + '_a.npy', np.array(A, np.float32).reshape(-1, 4)); print(N, len(A))
