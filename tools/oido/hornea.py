"""Hornea clips de entrenamiento: rasgos uint8 y lista de ataques. uso: hornea.py DATOS VOZ SALIDA N [semilla0]"""
import sys, json, numpy as np
from concurrent.futures import ProcessPoolExecutor
from fabrica import Fabrica; from rasgos import rasgos, HOP, SR
D, V, O, N = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]); S0 = int(sys.argv[5]) if len(sys.argv) > 5 else 0; T = 375; C = 410; F = None
def uno(i):
    global F
    if F is None: F = Fabrica(D, 'train', V)
    y, a, r = F.clip(S0 + i); X, _ = rasgos(y, r); return i, X, [(i, t * SR / HOP, p, v) for t, p, v in a]
if __name__ == '__main__':
    X = np.lib.format.open_memmap(O + '.npy', 'w+', np.uint8, (N, T, C)); A = []
    with ProcessPoolExecutor(4) as ex:
        for i, x, a in ex.map(uno, range(N), chunksize=32): X[i] = x; A += a
    X.flush(); np.save(O + '_a.npy', np.array(A, np.float32)); print(N, len(A))
