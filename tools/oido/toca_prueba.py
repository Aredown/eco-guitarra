"""Una guitarra que NO está en el entrenamiento toca el guion de pruebas/oido-guion.mjs. Deja audio crudo a 48 kHz: micrófono y salida de la app.
uso: toca_prueba.py DATOS VOZ GUION.json CARPETA [parte/partes]
Con bocinas, el eco llega sin cancelar: retrasado, con cuarto, bocina chica y saturación; así también se prueba eco.js."""
import sys, json, os, random, numpy as np
from scipy.signal import resample_poly, fftconvolve, butter, lfilter
from fabrica import Fabrica, cuarto, eq, telefono, SR
D, V, G, O = sys.argv[1:5]; k, K = map(int, (sys.argv[5] if len(sys.argv) > 5 else '0/1').split('/')); F = Fabrica(D, 'test', V); os.makedirs(O, exist_ok=True); L = json.load(open(G)); TODAS = Fabrica(D, 'train')
buenas = [g for g in F.gs if len(F.b.g[g]) > 24]
for i, q in enumerate(L):
    if i % K != k: continue
    rnd = random.Random(q['sem']); rs = np.random.default_rng(q['sem']); n = int(q['dur'] * SR); app = rnd.choice(['espanola', 'shiny-acoustic', 'emily']); g = rnd.choice([x for x in F.re if x != app] if rnd.random() < .6 else [x for x in buenas if x.startswith('ns-')]); ev = []; vel = rnd.uniform(1.8, 3.6)
    for p in q['pasos']:
        t = p['T'] + max(-.06, min(.06, rnd.gauss(0, .018))); ns = p.get('mal') or p['n']; sp = rnd.uniform(.004, .022) if p['ac'] else rnd.uniform(0, .008); r = []; ns = sorted(ns, key=lambda z: z['s'], reverse=p['dir'] < 0)
        for j, z in enumerate(ns):
            if p['ac'] and len(ns) > 3 and rnd.random() < .06: continue            # una cuerda que no sonó
            e = [t + j * sp, z['s'], z['p'], max(1, vel + rnd.gauss(0, .5)), max(.09, z.get('d', p['d']) * rnd.uniform(.9, 1.3))]; ev.append(e); r.append([round(e[0], 4), z['p']])
        p['real'] = r
    y = np.zeros(n, np.float32)
    m = q.get('dem') or {}; cu = [rnd.choice([-1, 1]) * rnd.uniform(.5, 1) * m['cu'] for _ in range(6)] if 'cu' in m else None; af = rnd.choice([-1, 1]) * rnd.uniform(*m['cents']) if 'cents' in m else None; ma = {'todo': ['apagada', 'zumbido', 'flojo', 'flojo', 'roce', None]}.get(m.get('mano'), [m['mano']]) if 'mano' in m else None; q['afin'] = af; q['cu'] = cu
    if q['boc'] < 2:
        y, _ = F.toca(ev, g, rnd, n, afin=af, cu=cu, manos=ma)
        if g.startswith('ns-guitar_elec') and rnd.random() < .4: d = rnd.uniform(1, 5); y = np.tanh(y * d) / np.tanh(d)
        y = fftconvolve(y, cuarto(rs, rnd.uniform(.2, .6), rnd.uniform(.08, .45)))[:n]; y = fftconvolve(y, eq(n, rs, rnd.uniform(2, 7)))[32:n + 32]; y = np.pad(y, (0, n - len(y))); b, a = butter(1, rnd.uniform(60, 160) / 8000, 'high'); y = lfilter(b, a, y); y = y / (np.abs(y).max() + 1e-6)
    ref = np.zeros(n, np.float32)
    if q['app']:
        z, _ = (TODAS if app == 'emily' else F).toca([[t, s, p, 3, d] for t, s, p, d in q['app']], app, rnd, n, afin=0, simpatia=False); ref = (z / (np.abs(z).max() + 1e-6) * .5).astype(np.float32)
        ret = rnd.uniform(*m.get('ret', (.05, .28))); q['retraso'] = ret; mr = int(ret * SR); b, a = butter(2, rnd.uniform(180, 420) / 8000, 'high'); e = lfilter(b, a, ref); e = fftconvolve(e, eq(n, rs, 7))[32:n + 32]; e = np.pad(e, (0, n - len(e))); s = rnd.uniform(0, 1.5); e = np.tanh(e * s) / s if s > .05 else e
        e = fftconvolve(e, cuarto(rs, rnd.uniform(.15, .5), rnd.uniform(.08, .4)))[:n]; e = e / (np.abs(e).max() + 1e-6) * 10 ** (m.get('eco', rnd.uniform(-16, 0)) / 20); y = y.copy(); y[mr:] += e[:n - mr]; eco = np.zeros(n, np.float32); eco[mr:] = e[:n - mr]
    if m.get('sat'): y = np.clip(y * rnd.uniform(3, 6), -1, 1)
    if 'tel' in m: y = telefono(y + rs.standard_normal(n) * 10 ** (-45 / 20), rnd, m['tel'])
    if q['ruido']: # ruido de cuarto a 14-26 dB por debajo, voces, golpes, rechinidos
        F2 = F.ruidos(n, rnd, rs); r = F2 / (np.sqrt((F2 ** 2).mean()) + 1e-9); y = y + F2 + r * np.sqrt((y ** 2).mean()) * 10 ** (-rnd.uniform(14, 26) / 20)
    else: y = y + rs.standard_normal(n) * 10 ** (-(rnd.uniform(34, 48) if m else 62) / 20)      # cuarto normal: 34-48 dB debajo de la guitarra
    g0 = 10 ** (m.get('niv', rnd.uniform(-26, -4)) / 20) / max(np.abs(y).max(), .05) if q['boc'] < 2 or m else .3; y = y * g0 + rs.standard_normal(n) * 10 ** (-92 / 20)
    for s, x in (('m', y), ('r', ref)): resample_poly(x, *((441, 160) if m.get('sr') else (3, 1))).astype(np.float32).tofile(f'{O}/{i}{s}.f32')
    if q['app']: resample_poly(eco * g0, 3, 1).astype(np.float32).tofile(f'{O}/{i}e.f32')      # solo el eco, para medir cuánto se quita
    q['guitarra'] = g; q['suena_app'] = app if q['app'] else None; q['sr'] = m.get('sr', 48000); json.dump(q, open(f'{O}/{i}.json', 'w'))
