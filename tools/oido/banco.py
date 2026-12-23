"""Junta notas sueltas de guitarra (16 kHz, mono) en un solo banco para fabricar audios de entrenamiento y de prueba.
uso: banco.py CARPETA_MUESTRAS CARPETA_NSYNTH SALIDA"""
import sys, os, re, glob, json, random
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from fractions import Fraction
from concurrent.futures import ProcessPoolExecutor
S, N, O = sys.argv[1:4]; SR = 16000; MAXS = 3.5
NOTE = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(n):
    m = re.match(r'([A-Ga-g])([#bs]?)(-?\d)$', n); return NOTE[m[1].lower()] + {'#': 1, 's': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)
def items():
    out = []
    def add(g, split, p, v, f): out.append((g, split, p, v, f))
    k = S + '/karoryfer.'
    for f in glob.glob(k + 'emilyguitar/notes/*.wav'):
        a = os.path.basename(f)[:-4].split('_'); add('emily', 'train', midi(a[0]), {'p': 1, 'mp': 2, 'mf': 3, 'f': 4}.get(a[1], 3), f)
    # Black And Green Guitars no se usa: sus wav en GitHub vienen dañados
    for ch in ('acoustic', 'electric'):
        for f in glob.glob(k + f'shinyguitar/Samples/{ch}/*_vl*_*.wav'):
            a = os.path.basename(f)[:-4].split('_')
            if re.match(r'[a-g]b?\d$', a[0]): add('shiny-' + ch, 'test' if ch == 'acoustic' else 'train', midi(a[0]), int(a[1][2:]), f)
    for f in glob.glob(S + '/spanish-classical-guitar/samples/*.flac'): add('espanola', 'test', midi(os.path.basename(f)[:-5]), 3, f)
    for f in glob.glob(S + '/Discord-SFZ-GM-Bank/Discord GM/Melodic/026-Acoustic Guitar (steel)/*.wav'):
        m = re.search(r'_([A-G]b?\d)_1', f)
        if m: add('martin', 'train', midi(m[1]), 3, f)
    for g in ('nylon', 'acoustic'):
        for f in glob.glob(S + f'/tonejs-instruments/samples/guitar-{g}/*.wav'): add('tone-' + g, 'train', midi(os.path.basename(f)[:-4]), 3, f)
    by = {}
    for f in glob.glob(N + '/*/audio/guitar_*.wav'):
        a = os.path.basename(f)[:-4].split('-'); p = int(a[1])
        if 36 <= p <= 90 and a[0] != 'guitar_acoustic_019': by.setdefault((('test' if 'train' not in f else 'train'), a[0], p), []).append((int(a[2]), f))
    rnd = random.Random(1)
    for (sp, g, p), l in by.items():
        for v, f in rnd.sample(l, min(2, len(l))): add('ns-' + g, sp, p, 1 + v // 32, f)
    return out
def f0(x, p):
    """nota real por autocorrelación, para cachar octavas mal rotuladas"""
    y = x[1600:1600 + 4096].astype(np.float64)
    if len(y) < 4096: return p
    F = np.abs(np.fft.rfft(y * np.hanning(4096), 16384)); best = (0, p)
    for q in range(max(28, p - 14), min(96, p + 15)):
        f = 440 * 2 ** ((q - 69) / 12); s = 0
        for h in range(1, 9):
            b = f * h / SR * 16384
            if b < 8000: s += F[int(b * .985):int(b * 1.015) + 2].max() ** .5 / h ** .3
        b = f * .5 / SR * 16384; 
        if s > best[0]: best = (s, q)
    return best[1]
def load(it):
    g, sp, p, v, f = it
    try: x, sr = sf.read(f, always_2d=True, frames=int(6 * 48000))
    except Exception: return None
    x = x.mean(1)
    if sr != SR: r = Fraction(SR, sr); x = resample_poly(x, r.numerator, r.denominator)
    n = 32; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-16)
    if e.max() < 1e-3: return None
    on = int(np.argmax(e > .12 * e[:SR // 2 // n * 3].max())) * n
    x = x[max(0, on - 80):][:int(MAXS * SR)]; on = min(on, 80)
    if len(x) < SR // 4: return None
    k = min(800, len(x)); x[-k:] *= np.linspace(1, 0, k)
    pk = np.abs(x).max(); return g, sp, p, v, on, (x / pk * 32000).astype(np.int16), f0(x, p)
if __name__ == '__main__':
    its = items(); print(len(its), 'archivos')
    with ProcessPoolExecutor(4) as ex: r = [y for y in ex.map(load, its, chunksize=64) if y]
    dif = {}
    for y in r: dif.setdefault(y[0], []).append(y[6] - y[2])
    ok = {}
    for g, d in dif.items():
        u, c = np.unique(d, return_counts=True); m = int(u[c.argmax()])
        ok[g] = m if m in (-12, 12) else 0
        if not g.startswith('ns-') or m: print(g, 'n', len(d), 'desfase', m, f'{c.max() / len(d):.2f}')
    idx, pos, tot = [], 0, sum(len(y[5]) for y in r); mm = np.memmap(O + '/banco.i16', np.int16, 'w+', shape=(tot,))
    for g, sp, p, v, on, x, q in r:
        mm[pos:pos + len(x)] = x; idx.append((g, sp, p + ok[g], v, on, pos, len(x))); pos += len(x)
    mm.flush(); json.dump(idx, open(O + '/banco.json', 'w')); print(len(idx), 'notas', tot / SR / 3600, 'h')
