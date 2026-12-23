"""Recorta y comprime las muestras de guitarra (todas CC0) para la app. uso: muestras.py CARPETA_SAMPLES SALIDA"""
import sys, os, re, json, subprocess, glob, numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
S, O = sys.argv[1:3]; NOTA = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(n, oct0): m = re.match(r'([a-gA-G])([#b]?)(\d)', n); return NOTA[m[1].lower()] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + oct0)
def tono(x, sr, p):
    """cuántos centésimos se sale de su nota"""
    a = int(.15 * sr); y = x[a:a + int(.6 * sr)] * np.hanning(len(x[a:a + int(.6 * sr)])); F = np.abs(np.fft.rfft(y, 1 << 19)); fr = np.arange(len(F)) * sr / (1 << 19)

    q = p; f = 440 * 2 ** ((q - 69) / 12); c = []
    for h in (1, 2, 3): k = (fr > f * h * .97) & (fr < f * h * 1.03); i = np.argmax(F * k); c.append((F[i], 1200 * np.log2(fr[i] / (f * h))))
    return q, sum(a * b for a, b in c) / sum(a for a, _ in c)
G = {'clasica': (glob.glob(S + '/spanish-classical-guitar/samples/*.flac'), 1), 'acustica': (glob.glob(S + '/karoryfer.shinyguitar/Samples/acoustic/*_vl3_rr1_1.wav'), 1), 'electrica': (glob.glob(S + '/karoryfer.emilyguitar/notes/*_mf_rr1.wav'), 1)}
idx = {}
for g, (fs, oc) in G.items():
    todo = []
    for f in fs:
        x, sr = sf.read(f, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x; m = np.abs(x).max(); on = int(np.argmax(np.abs(x) > m * .06)); x = x[max(0, on - int(.004 * sr)):]; q, c = tono(x, sr, midi(os.path.basename(f), oc)); todo.append((q, c, f, x, sr))
    todo.sort(key=lambda t: t[0]); print(g, [(t[0], round(t[1])) for t in todo])
    eleg, ult = [], -9
    for t in todo:
        if t[0] < 37 or t[0] > 88: continue
        if t[0] - ult >= 3: eleg.append(t); ult = t[0]
    os.makedirs(f'{O}/{g}', exist_ok=True); idx[g] = []
    def saca(t):
        q, c, f, x, sr = t; L = int((3.6 if q < 60 else 2.6) * sr); y = x[:L].copy(); n = len(y); k = int(.35 * sr); y[-k:] *= np.linspace(1, 0, k) ** 2; r = np.sqrt((y[:int(.5 * sr)] ** 2).mean()); y *= .11 / r; y = np.tanh(y * .9) / .9 if np.abs(y).max() > .95 else y
        w = f'/tmp/{g}{q}.wav'; sf.write(w, y, sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '56k', f'{O}/{g}/{q}.mp3'], check=True); os.remove(w); return [q, round(float(c), 1)]
    with ThreadPoolExecutor(3) as ex: idx[g] = list(ex.map(saca, eleg))
json.dump(idx, open(f'{O}/indice.json', 'w')); print(idx)
