"""Grabaciones reales (GuitarSet, micrófono, CC BY 4.0) convertidas en tomas para pruebas/oido.mjs: lo que se tocó es lo que la app espera.
uso: reales.py CARPETA_GUITARSET SALIDA CUÁNTAS solo|comp [semilla] [val|test] [dB|laptop|diadema]   |   reales.py CARPETA_GUITARSET DATOS --junta (deja real.i16 y real.json a 16 kHz)      uso con pruebas: guitarrista 04 (val) para decidir y 05 (test) solo para la medida final; 00-03 para entrenar."""
import sys, json, os, random, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly
SR = 16000
def notas(j):
    """[(ataque, nota con decimales, duración, cuerda 0 = 6.ª)]"""
    o = []; k = 0
    for a in j['annotations']:
        if a['namespace'] != 'note_midi': continue
        o += [(d['time'], d['value'], d['duration'], k) for d in a['data']]; k += 1
    return sorted(o)
def abre(D):
    return {os.path.basename(n)[:-8]: n for n in glob.glob(D + '/mic/**/*_mic.wav', recursive=True)}, {os.path.basename(f)[:-5]: f for f in glob.glob(D + '/ann/**/*.jams', recursive=True)}
def audio(n): return sf.read(n, dtype='float32')
def bocinas(F, q, rnd, rs, n, x, db):
    """la app toca lo que espera, por unas bocinas a db de la guitarra, y se cuela al micrófono. A 16 kHz"""
    from fabrica import cuarto, eq, otro_reloj; from scipy.signal import butter, lfilter, fftconvolve
    app = [[.5 + v * 2.2 + i * .17, 5 - i % 6, p, 3, .5] for v in range(2) for i, p in enumerate((40, 52, 59, 64, 67, 71, 76))] + [[p['T'], z['s'], z['p'], 3, min(3, z['d'])] for p in q['pasos'] for z in p['n']]
    r, _ = F.toca(app, rnd.choice(['espanola', 'shiny-acoustic']), rnd, n, afin=0, simpatia=False); r = r / (np.abs(r).max() + 1e-6) * .5; ret = rnd.uniform(.06, .35); m = int(ret * SR); b, a = butter(2, rnd.uniform(180, 420) / 8000, 'high'); e = lfilter(b, a, r); e = fftconvolve(e, eq(n, rs, 7))[32:n + 32]; e = np.pad(e, (0, n - len(e))); k = rnd.uniform(.05, 1.5); e = np.tanh(e * k) / k
    e = fftconvolve(e, cuarto(rs, rnd.uniform(.15, .5), rnd.uniform(.08, .4)))[:n]; e = e / (np.abs(e).max() + 1e-6) * 10 ** (db / 20) * np.abs(x).max(); e = otro_reloj(e, rnd.choice([0, 40, -60, 90, -120])); y = x.copy(); y[m:] += e[:n - m]; y += rs.standard_normal(n) * np.abs(x).max() * 10 ** (-45 / 20); return y / np.abs(y).max() * .3, r, [[t, k, p, d] for t, k, p, _, d in app], ret
DE = {'04': 'val', '05': 'test'}      # 00-03 para entrenar
if __name__ == '__main__' and sys.argv[-1] == '--junta':
    D, O = sys.argv[1:3]; W, J = abre(D); L = []; pos = 0
    with open(O + '/real.i16', 'wb') as f:
        for k in sorted(W):
            x, sr = audio(W[k]); g = np.gcd(SR, sr); x = resample_poly(x, SR // g, sr // g); x = x / (np.abs(x).max() + 1e-6) * .95; (x * 32767).astype(np.int16).tofile(f); L.append({'k': k, 'de': DE.get(k[:2], 'train'), 'a': pos, 'n': len(x), 'ata': [(round(t, 4), round(p), round(d, 3)) for t, p, d, s in notas(json.load(open(J[k])))]}); pos += len(x)
    json.dump(L, open(O + '/real.json', 'w')); print(len(L), 'grabaciones', round(pos / SR / 60), 'minutos')
elif __name__ == '__main__':
    D, O, N, Q = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; S = int(sys.argv[5]) if len(sys.argv) > 5 else 1; rnd = random.Random(S); os.makedirs(O, exist_ok=True); CU = sys.argv[6] if len(sys.argv) > 6 else 'val'; DB = sys.argv[7] if len(sys.argv) > 7 else None; W, J = abre(D); L = sorted(k for k in W if DE.get(k[:2]) == CU and k.endswith(Q)); rnd.shuffle(L); DUR = 13      # las marcas llegan ~20 ms después del ataque: se corrigen
    from fabrica import compu, Fabrica
    MICRO = DB if DB in ('laptop', 'diadema') else None; DB = None if MICRO else DB
    if DB: from fabrica import Fabrica; F = Fabrica(os.path.dirname(D) + '/oido', 'test')
    for i in range(N):
        k = L[i % len(L)]; j = json.load(open(J[k])); x, sr = audio(W[k]); ns = notas(j); a = rnd.uniform(0, max(0, len(x) / sr - DUR)); x = x[int(a * sr):int((a + DUR) * sr)]; ns = [(t - a - .02, p, d, s) for t, p, d, s in ns if 1 < t - a < DUR - .6 and d > .04]; pasos = []
        for t, p, d, s in ns:
            q = round(p)
            if pasos and t - pasos[-1]['T'] < (.05 if Q == 'solo' else .07):
                if q not in [n['p'] for n in pasos[-1]['n']]: pasos[-1]['n'].append({'p': q, 's': s, 'd': d}); pasos[-1]['real'].append([round(t, 4), q])
            else: pasos.append({'T': round(t, 4), 'd': d, 'ac': None, 'dir': 0, 'n': [{'p': q, 's': s, 'd': d}], 'real': [[round(t, 4), q]]})
        for m, p in enumerate(pasos):
            if len(p['n']) > 2: p['ac'] = 'X'
            if m and len(p['n']) == 1 and rnd.random() < .12 and not pasos[m - 1].get('mal'):   # la app esperaba otra nota: la persona "se equivocó"
                cerca = {n['p'] for y in pasos[max(0, m - 2):m + 3] for n in y['n']}; v = [c for c in (-5, -3, -2, -1, 1, 2, 3, 5) if p['n'][0]['p'] + c not in cerca]
                if v: p['mal'] = 1; p['n'] = [{**p['n'][0], 'p': p['n'][0]['p'] + rnd.choice(v)}]
        if len(pasos) < 4: continue
        q = {'cond': f'real, {Q}', 'boc': 0, 'ruido': 0, 'cancion': k, 'pasos': pasos, 'app': [], 'guitarra': k[:2], 'pico': float(np.abs(x).max())}; r = None
        if DB:
            g = np.gcd(SR, sr); x = resample_poly(x, SR // g, sr // g); T0 = 5; x = np.concatenate([np.zeros(T0 * SR), x]).astype(np.float32); sr = SR; mudo = DB.startswith('nadie'); db = float(DB.replace('nadie', '')); rs = np.random.default_rng(i)
            for p in pasos: p['T'] += T0; p['real'] = [[t + T0, z] for t, z in p['real']]
            pk = np.abs(x).max(); y, r, q['app'], q['retraso'] = bocinas(F, q, rnd, rs, len(x), x, db)
            if mudo: x[:] = 0; x[0] = pk; rs = np.random.default_rng(i); y, r, q['app'], q['retraso'] = bocinas(F, q, rnd, rs, len(x), x, db)
            x = y.astype(np.float32); q['boc'] = 2 if mudo else 1; q['cond'] += f', la app {"sola " if mudo else ""}a {db:+.0f} dB'
        if MICRO: g = np.gcd(SR, sr); x = resample_poly(x, SR // g, sr // g); sr = SR; x = compu(x / (np.abs(x).max() + 1e-6), random.Random(1000 + i), np.random.default_rng(i), MICRO); x = x / (np.abs(x).max() + 1e-6) * 10 ** (-random.Random(i).uniform(8, 38) / 20); q['cond'] += ', ' + {'laptop': 'micrófono de laptop', 'diadema': 'micrófono de audífonos'}[MICRO]
        q['dur'] = len(x) / sr; g = np.gcd(48000, sr); f = lambda x: resample_poly(x, 48000 // g, sr // g).astype(np.float32); x = f(x); x.tofile(f'{O}/{i}m.f32'); (np.zeros_like(x) if r is None else f(r)).tofile(f'{O}/{i}r.f32'); json.dump(q, open(f'{O}/{i}.json', 'w'))
