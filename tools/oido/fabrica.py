"""Fabrica audios de guitarra: elige música, la toca con notas sueltas del banco (cuerda por cuerda) y le pone cuarto, micrófono, ruido y bocinas."""
import numpy as np, json, glob, os, random, soundfile as sf
from scipy.signal import fftconvolve, lfilter, butter
SR = 16000
EST = [40, 45, 50, 55, 59, 64]
FORMAS = [[-1,3,2,0,1,0],[-1,0,2,2,2,0],[3,2,0,0,0,3],[0,2,2,1,0,0],[-1,-1,0,2,3,2],[-1,0,2,2,1,0],[0,2,2,0,0,0],[-1,-1,0,2,3,1],[1,3,3,2,1,1],[2,4,4,2,2,2],[-1,2,4,4,3,2],[-1,2,1,2,0,2],
          [0,2,0,1,0,0],[-1,0,2,0,2,0],[-1,-1,0,2,1,2],[3,2,0,0,0,1],[-1,3,2,3,1,0],[-1,1,3,3,3,1],[0,2,2,-1,-1,-1],[-1,0,2,2,-1,-1],[3,5,5,-1,-1,-1],[-1,3,2,0,0,0],[-1,0,2,0,1,0],[-1,-1,0,2,2,2],[-1,0,2,2,0,0]]
class Banco:
    def __init__(s, d):
        s.x = np.memmap(d + '/banco.i16', np.int16, 'r'); s.g = {}; s.split = {}
        for g, sp, p, v, on, pos, n in json.load(open(d + '/banco.json')): s.g.setdefault(g, {}).setdefault(p, []).append((v, on, pos, n)); s.split[g] = sp
        s.g = {g: n for g, n in s.g.items() if len(n) > 10}
    def nota(s, g, p, vel, cents, rnd):
        """nota p (con cents de desafinación): busca la muestra más cercana y la estira"""
        n = s.g[g]; qs = sorted(n, key=lambda q: abs(q - p) + rnd.random() * 1.2)[:1]; q = qs[0]
        c = sorted(n[q], key=lambda t: abs(t[0] - vel) + rnd.random())[0]; v, on, pos, ln = c
        x = s.x[pos:pos + ln].astype(np.float32) / 32768; r = 2 ** ((p - q + cents / 100) / 12)
        if abs(r - 1) > 1e-4: x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32); on = int(on / r)
        return x, on
def cuerdas(ps, tun=EST):
    """reparte un acorde entre cuerdas, de grave a aguda"""
    out, usa = {}, set()
    for p in sorted(ps, reverse=True):
        c = [i for i in range(6) if i not in usa and 0 <= p - tun[i] <= 19]
        if c: i = max(c, key=lambda i: (p - tun[i] <= 5, i if p - tun[i] <= 5 else -(p - tun[i]))); out[p] = i; usa.add(i)
    return out
def m_pieza(rnd, piezas, dur):
    ev = rnd.choice(piezas); k = rnd.uniform(.35, 1.25) * .5; i = rnd.randrange(max(1, len(ev) - 30)); t0 = ev[i][0]; tr = rnd.choice([0, 0, 0, -2, -1, 1, 2, 3]); out = []; by = {}
    for t, d, p in ev[i:]:
        if (t - t0) * k > dur: break
        by.setdefault(t, []).append((d, p + tr))
    for t, l in by.items():
        c = cuerdas([p for _, p in l])
        for d, p in l:
            if p in c: out.append([(t - t0) * k + rnd.gauss(0, .008), c[p], p, rnd.uniform(1.5, 4), d * k * rnd.choice([1, 1, 1.5, .8])])
    return out
def m_rasgueo(rnd, dur):
    cj = rnd.choice([0, 0, 0, 1, 2, 3, 5]); bpm = rnd.uniform(50, 150); q = 60 / bpm; seq = [rnd.choice(FORMAS) for _ in range(rnd.randint(1, 4))]; pat = rnd.choice(['D---', 'D-D-', 'D-DU', 'DUDU', 'D-DU-UDU', 'D--UDU', 'P-P-', 'p12321']); out = []; t = rnd.uniform(.1, .5); j = 0; per = rnd.choice([4, 8])
    while t < dur:
        f = seq[(j // per) % len(seq)]; c = pat[j % len(pat)]; v = rnd.uniform(1.5, 4); ss = [i for i in range(6) if f[i] >= 0]
        if c in 'DUP':
            if c == 'U': ss = ss[::-1][:rnd.randint(2, 5)]
            elif rnd.random() < .3: ss = ss[:rnd.randint(3, 6)]
            g = 0 if c == 'P' else rnd.uniform(.003, .035); mut = rnd.random() < .06
            for n, i in enumerate(ss):
                if rnd.random() < .07: continue
                out.append([t + n * g + rnd.gauss(0, .002), i, EST[i] + f[i] + cj, max(.8, v + rnd.gauss(0, .7)), .04 if mut else q * 4])
        elif c in 'p123':
            i = ss[0] if c == 'p' else ss[-int(c)] if int(c) <= len(ss) else ss[-1]
            out.append([t, i, EST[i] + f[i] + cj, v, q * 4])
        t += q / 2 * (1 + rnd.gauss(0, .03)); j += 1
    return out
def m_melodia(rnd, dur):
    esc = rnd.choice([[0,2,4,5,7,9,11],[0,2,3,5,7,8,10],[0,3,5,7,10],[0,3,5,6,7,10],list(range(12))]); r = rnd.randrange(12); ns = [p for p in range(38, 85) if (p - r) % 12 in esc]; i = rnd.randrange(len(ns)); t = rnd.uniform(.05, .5); base = rnd.choice([.09, .12, .17, .25, .35, .5, .8]) * rnd.uniform(.85, 1.2); out = []; modo = rnd.choice(['paso', 'paso', 'salto', 'repite', 'tremolo'])
    while t < dur:
        p = ns[i]; c = [k for k in range(6) if 0 <= p - EST[k] <= 14] or [0]; k = rnd.choice(c); d = base * rnd.choice([1, 1, 1, 2, .5] if base > .15 else [1, 1, 1, 2])
        out.append([t, k, p, rnd.uniform(1.3, 4), d * rnd.choice([1, 1, 1.3, .6, 3])])
        if rnd.random() < .15 and p > 52: out.append([t, 0 if k else 1, rnd.choice([40, 43, 45, 47, 48, 50]), rnd.uniform(1.5, 4), d * 3])
        t += d; i += {'paso': rnd.choice([-1, 1, 1, -1, 2, -2, 0]), 'salto': rnd.randint(-7, 7), 'repite': rnd.choice([0, 0, 0, 1, -1]), 'tremolo': 0 if rnd.random() < .85 else rnd.choice([-1, 1, 2])}[modo]; i = max(0, min(len(ns) - 1, i))
    return out
def ruido_color(n, rs, a):
    w = rs.standard_normal(n // 2 + 1) + 1j * rs.standard_normal(n // 2 + 1); f = np.arange(n // 2 + 1) + 1.0; y = np.fft.irfft(w / (f + 20 * n / SR) ** a, n); return (y / (np.abs(y).max() + 1e-9)).astype(np.float32)
def eq(n, rs, db):
    """filtro suave al azar (respuesta de micrófono, caja o bocina), fase mínima aproximada con fir corto"""
    f = np.linspace(0, 8000, 129); k = np.log2(np.maximum(f, 40) / 40); pts = rs.uniform(-db, db, 9); g = 10 ** (np.interp(k, np.arange(9), pts) / 20); h = np.fft.irfft(g, 256); h = np.roll(h, 32)[:160] * np.hanning(200)[20:180]; return h.astype(np.float32)
def cuarto(rs, rt, directo):
    n = int(SR * min(.5, rt)); t = np.arange(n) / SR; h = rs.standard_normal(n) * np.exp(-6.9 * t / rt); h *= np.minimum(1, t / .004); h = h / np.sqrt((h ** 2).sum()) * directo; h[0] = 1; 
    for _ in range(4): h[rs.integers(20, 300)] += rs.uniform(-.4, .4)
    return h.astype(np.float32)
def pasa(x, fc, tipo='low'): b, a = butter(1, min(.95, fc / 8000), tipo); return lfilter(b, a, x).astype(np.float32)
def mano(x, on, p, rnd, que):
    """cómo suena una nota de alguien que empieza: apagada (dedo flojo en el traste), con zumbido, o pulsada con la yema"""
    n = len(x); t = np.maximum(0, np.arange(n) - on) / SR; f0 = 440 * 2 ** ((p - 69) / 12)
    if que == 'apagada': k = rnd.uniform(5, 28); y = x * np.exp(-t * k); return (y * .5 + pasa(y, f0 * rnd.uniform(2, 5)) * .8).astype(np.float32)
    if que == 'zumbido':
        g = rnd.uniform(4, 14) / (np.abs(x).max() + 1e-6); z = pasa(np.tanh(x * g), rnd.uniform(900, 2200), 'high') * np.maximum(0, np.sin(2 * np.pi * f0 * t + rnd.random() * 6)) ** 3; return (x * np.exp(-t * rnd.uniform(0, 5)) + z * np.abs(x).max() * rnd.uniform(.1, .5) * np.exp(-t * rnd.uniform(2, 9))).astype(np.float32)
    if que == 'flojo':
        m = rnd.uniform(.006, .03); y = pasa(x, max(500, f0 * rnd.uniform(1.5, 4))); y = y * np.clip((np.arange(n) - on + 30) / (m * SR), 0, 1) ** .8; return (y / (np.abs(y).max() + 1e-6) * np.abs(x).max()).astype(np.float32)
    return x
def otro_reloj(e, ppm):
    """las bocinas y el micrófono son aparatos distintos: uno va ppm partes por millón más rápido"""
    return e if not ppm else np.interp(np.arange(len(e)) * (1 + ppm * 1e-6), np.arange(len(e)), e).astype(np.float32)
def telefono(y, rnd, que):
    """lo que hace el sistema cuando no deja el micrófono en paz: filtro de llamada con reducción de ruido, o Bluetooth angosto"""
    if que == 'bt': b, a = butter(4, 3400 / 8000); y = lfilter(b, a, y); b, a = butter(2, 150 / 8000, 'high'); return lfilter(b, a, y).astype(np.float32)
    b, a = butter(2, rnd.uniform(120, 260) / 8000, 'high'); y = lfilter(b, a, y); N = 512; H = 128; w = np.hanning(N); L = 1 + max(0, len(y) - N) // H; F = np.stack([np.fft.rfft(y[i * H:i * H + N] * w) for i in range(L)]); M = np.abs(F); pi = np.quantile(M, .2, axis=0) + np.abs(M).max() * 1e-4
    G = np.clip(1 - rnd.uniform(1.5, 3) * pi / (M + 1e-9), rnd.uniform(.02, .15), 1); G[1:] = .6 * G[1:] + .4 * G[:-1]; o = np.zeros(len(y) + N)
    for i in range(L): o[i * H:i * H + N] += np.fft.irfft(F[i] * G[i]) * w
    return (o[:len(y)] / 1.5).astype(np.float32)
def supresion(y, rnd):
    """reducción de ruido de llamada: aprende el "ruido" sobre la marcha, así que a una cuerda que se queda sonando también la va apagando"""
    N = 512; H = 128; w = np.sqrt(np.hanning(N)); y = np.pad(y, (N, N)); L = 1 + (len(y) - N) // H; F = np.fft.rfft(np.stack([y[i * H:i * H + N] * w for i in range(L)])); M = np.abs(F); n = M[:4].mean(0) + 1e-6; sube = 10 ** (rnd.uniform(1, 14) * H / SR / 20); k = rnd.uniform(1.2, 2.6); piso = 10 ** (-rnd.uniform(8, 26) / 20); g = np.ones(M.shape[1]); o = np.zeros(len(y) + N)
    for i in range(L): n = np.minimum(n * sube, .7 * n + .3 * M[i]) if i else n; z = np.clip(1 - k * n / (M[i] + 1e-9), piso, 1); g = np.where(z > g, .3 * g + .7 * z, .7 * g + .3 * z); o[i * H:i * H + N] += np.fft.irfft(F[i] * g) * w
    return (o[N:len(y) - N] / 2).astype(np.float32)
def automatico(y, rnd):
    """volumen automático: sube lo quedito y baja lo fuerte"""
    e = np.sqrt(lfilter([.0006], [1, -.9994], y ** 2) + (np.abs(y).max() * 10 ** (-rnd.uniform(28, 45) / 20)) ** 2); z = y / e ** rnd.uniform(.3, .85); return (z / (np.abs(z).max() + 1e-6)).astype(np.float32)
def compu(y, rnd, rs, que):
    """la guitarra como llega a una computadora: micrófono de laptop a un metro, o el de unos audífonos (muchas veces Bluetooth de llamada)"""
    n = len(y)
    if que == 'laptop':
        y = fftconvolve(y, cuarto(rs, rnd.uniform(.2, .7), rnd.uniform(.4, 1.3)))[:n]; y = np.pad(fftconvolve(y, eq(n, rs, rnd.uniform(4, 10)))[32:n + 32], (0, 0))[:n]; b, a = butter(2, rnd.uniform(90, 260) / 8000, 'high'); y = lfilter(b, a, y); y = y / (np.abs(y).max() + 1e-6) + ruido_color(n, rs, rnd.uniform(.3, 1)) * 10 ** (-rnd.uniform(18, 40) / 20)
        if rnd.random() < .4: y = supresion(y, rnd)
        if rnd.random() < .4: y = automatico(y, rnd)
    else:
        y = fftconvolve(y, cuarto(rs, rnd.uniform(.15, .5), rnd.uniform(.1, .7)))[:n]; y = np.pad(fftconvolve(y, eq(n, rs, rnd.uniform(3, 9)))[32:n + 32], (0, 0))[:n]; ang = rnd.random() < .45; b, a = butter(3, [rnd.uniform(180, 320) / 8000, rnd.uniform(3300, 3700) / 8000] if ang else [rnd.uniform(60, 160) / 8000, .86], 'band'); y = lfilter(b, a, y); y = y / (np.abs(y).max() + 1e-6) + ruido_color(n, rs, rnd.uniform(.2, .8)) * 10 ** (-rnd.uniform(28, 48) / 20)
        if rnd.random() < .75: y = supresion(y, rnd)
        if rnd.random() < .7: y = automatico(y, rnd)
        if rnd.random() < .7: m = np.sqrt(lfilter([.02], [1, -.98], y ** 2)); y = y + rs.standard_normal(n) * m * 10 ** (-rnd.uniform(16, 32) / 20)      # ruido del códec, sigue al sonido
        if ang: b, a = butter(6, 3800 / 8000); y = lfilter(b, a, y)
    return np.asarray(y, np.float32)
class Fabrica:
    def __init__(s, d, split='train', voz=None):
        s.b = Banco(d); s.gs = [g for g in s.b.g if (s.b.split[g] == split)]; s.ns = [g for g in s.gs if g.startswith('ns-')]; s.re = [g for g in s.gs if not g.startswith('ns-')]
        s.piezas = [p for i, p in enumerate(json.load(open(d + '/piezas.json'))) if (i % 10 == 0) == (split == 'test')]; s.voz = sorted(glob.glob(voz + '/*/*.wav')) if voz else []; s.casa = False      # casa: micrófonos de computadora (compu)
    def guitarra(s, rnd): return rnd.choice(s.re) if rnd.random() < .45 and s.re else rnd.choice(s.ns)
    def toca(s, ev, g, rnd, n, afin=None, simpatia=True, cu=None, manos=None):
        """cuerda por cuerda: una nota nueva corta la anterior de esa cuerda. Devuelve audio y ataques reales [(t, nota, vel)]"""
        y = np.zeros(n + 6 * SR, np.float32); ata = []; af = rnd.gauss(0, 8) if afin is None else afin; cu = cu or [rnd.gauss(0, 3) for _ in range(6)]; por = {}
        for e in sorted(ev): por.setdefault(e[1], []).append(e)
        for k, l in por.items():
            for j, (t, _, p, v, d) in enumerate(l):
                if t < 0 or t * SR >= n: continue
                x, on = s.b.nota(g, p, v, af + cu[k], rnd); que = rnd.choice(manos) if manos else None; amp = 10 ** ((v - 4) * 5 / 20) * rnd.uniform(.8, 1.1)
                if que: x = mano(x, on, p, rnd, que)
                if que == 'roce':      # el dedo roza la cuerda de junto
                    k2 = k + rnd.choice([-1, 1])
                    if 0 <= k2 < 6: z, o2 = s.b.nota(g, EST[k2], 1, af + cu[k2], rnd); z = z[:int(rnd.uniform(.1, 1.5) * SR)] * amp * 10 ** (-rnd.uniform(6, 16) / 20); a = int((t + rnd.uniform(-.03, .03)) * SR) - o2; o = max(0, -a); z = z[o:]; y[a + o:a + o + len(z)] += z * np.linspace(1, 0, len(z)); ata.append((t, EST[k2], -20)) if len(z) else None
                fin = min(d + rnd.uniform(0, .05), l[j + 1][0] - t if j + 1 < len(l) else 9); m = int(fin * SR) + on; r = int(rnd.uniform(.008, .06) * SR)
                if m < len(x): x = x[:m + r].copy(); q = len(x) - m; x[m:] *= np.linspace(1, 0, q) ** 2
                a = int(t * SR) - on; o = max(0, -a); y[a + o:a + len(x)] += x[o:] * amp; ata.append((t, p, 20 * np.log10(amp)))
                if rnd.random() < .06 and fin < 2:       # al soltar el dedo suena bajito la cuerda al aire
                    z, _ = s.b.nota(g, EST[k], 1, af + cu[k], rnd); a = int((t + fin) * SR); z = z[:SR] * np.exp(-np.arange(min(SR, len(z))) / SR * 4); y[a:a + len(z)] += z * amp * rnd.uniform(.03, .14)
        if simpatia and rnd.random() < .5:                # resonancia de cuerdas al aire: entra despacio, sin ataque
            for t, p, a in ata:
                if rnd.random() < .25:
                    c = [q for q in EST if (p - q) % 12 in (0, 7)]
                    if c: z, _ = s.b.nota(g, rnd.choice(c), 1, af, rnd); z = z[SR // 8:]; z = z * np.minimum(1, np.arange(len(z)) / SR / .06); i = int(t * SR); z = z[:len(y) - i]; y[i:i + len(z)] += z * 10 ** (a / 20) * rnd.uniform(.02, .1)
        return y[:n], ata
    def ruidos(s, n, rnd, rs, duro=1.0):
        y = np.zeros(n, np.float32)
        if rnd.random() < .8: y += ruido_color(n, rs, rnd.uniform(.2, 1.1)) * 10 ** (rnd.uniform(-60, -30) / 20)
        if rnd.random() < .25: f = rnd.choice([50, 60]); t = np.arange(n) / SR; y += sum(np.sin(2 * np.pi * f * h * t + h) * rnd.random() / h for h in range(1, 8)).astype(np.float32) * 10 ** (rnd.uniform(-60, -36) / 20)
        if s.voz and rnd.random() < .2:
            for _ in range(rnd.randint(1, 6)):
                v, _ = sf.read(rnd.choice(s.voz), dtype='float32'); a = rnd.randrange(n); v = v[:n - a]; y[a:a + len(v)] += v / (np.abs(v).max() + 1e-6) * 10 ** (rnd.uniform(-34, -14) / 20)
        if rnd.random() < .12:                          # ventilador de la compu
            y += (ruido_color(n, rs, rnd.uniform(.4, 1)) * 10 ** (rnd.uniform(-44, -22) / 20) + np.sin(2 * np.pi * rnd.uniform(90, 420) * np.arange(n) / SR) * 10 ** (rnd.uniform(-60, -36) / 20)).astype(np.float32)
        if rnd.random() < .12:                          # teclas y clics de ratón
            t = rnd.uniform(0, 1.5)
            while t < n / SR - .1:
                for u in (0, rnd.uniform(.05, .11)):
                    a = int((t + u) * SR); L = int(rnd.uniform(.006, .03) * SR); z = pasa(rs.standard_normal(L), rnd.uniform(800, 3000), 'high') * np.exp(-np.arange(L) / L * 5) * 10 ** (rnd.uniform(-34, -14) / 20); y[a:a + L] += z[:max(0, n - a)]
                t += rnd.uniform(.08, .5)
        for _ in range(rnd.choice([0, 0, 1, 3, 8])):    # rechinido de dedos, golpes en la caja, clics
            a = rnd.randrange(n); q = rnd.random(); g = 10 ** (rnd.uniform(-38, -14) / 20)
            if q < .45: L = int(rnd.uniform(.04, .25) * SR); t = np.arange(L) / L; f = rnd.uniform(500, 2500) * (1 + rnd.uniform(-.4, .6) * t); z = (np.sin(2 * np.pi * np.cumsum(f) / SR) * rnd.uniform(0, .7) + rs.standard_normal(L) * .4) * np.sin(np.pi * t)
            elif q < .75: L = int(.12 * SR); t = np.arange(L) / SR; z = np.sin(2 * np.pi * rnd.uniform(70, 220) * t) * np.exp(-t * rnd.uniform(25, 70)) + rs.standard_normal(L) * np.exp(-t * 200) * .3
            else: L = int(.01 * SR); z = rs.standard_normal(L) * np.exp(-np.arange(L) / 30)
            z = z[:n - a]; y[a:a + len(z)] += (z * g).astype(np.float32)
        return y * duro
    def musica(s, rnd, dur):
        q = rnd.random(); return m_pieza(rnd, s.piezas, dur) if q < .4 else m_rasgueo(rnd, dur) if q < .68 else m_melodia(rnd, dur)
    def reales(s, d, de='train'):
        """grabaciones reales (reales.py --junta): solo las de entrenar"""
        s.rx = np.memmap(d + '/real.i16', np.int16, 'r'); s.rl = [r for r in json.load(open(d + '/real.json')) if r['de'] == de]
    def trozo_real(s, rnd, n):
        """un pedazo de grabación real, a otra velocidad (y por eso un poco desafinado o en otro tono)"""
        r = rnd.choice(s.rl); st = rnd.choice([0, 0, 0, 0, -1, 1, -2, 2, 3]); k = 2 ** ((st + max(-.5, min(.5, rnd.gauss(0, .15)))) / 12); m = int(n * k) + 2; a = rnd.randrange(max(1, r['n'] - m)); x = s.rx[r['a'] + a:r['a'] + a + m].astype(np.float32) / 32768
        y = np.interp(np.arange(n) * k, np.arange(len(x)), x, right=0).astype(np.float32); pk = np.abs(y).max() + 1e-6; ata = []
        for t, p, d in r['ata']:
            u = (t * SR - a) / k / SR
            if 0 <= u < n / SR: i = int(u * SR); ata.append((u, p + st, max(-24, 20 * np.log10(np.abs(y[i:i + 1200]).max() / pk + 1e-4)) if d > .05 else -25))
        return y / pk, ata
    def clip_mano(s, seed, dur=6.0, real=False):
        """lo que pasa en casa: toque de principiante o grabación real, guitarra desafinada, cualquier micrófono, cualquier nivel"""
        rnd = random.Random(seed); rs = np.random.default_rng(seed); n = int(dur * SR)
        if real: y, ata = s.trozo_real(rnd, n)
        else:
            ev = m_melodia(rnd, dur) if rnd.random() < .55 else s.musica(rnd, dur); g = s.guitarra(rnd); cu = [rnd.gauss(0, rnd.choice([4, 10, 22])) for _ in range(6)]
            y, ata = s.toca(ev, g, rnd, n, afin=max(-50, min(50, rnd.gauss(0, rnd.choice([5, 15, 25])))), cu=cu, manos=rnd.choice([None, ['flojo'], ['flojo', None], ['apagada', 'zumbido', 'flojo', 'flojo', 'roce', None, None]])); y = y / (np.abs(y).max() + 1e-6)
        if s.casa and rnd.random() < .8:
            y = compu(y, rnd, rs, rnd.choice(['laptop', 'diadema'])); y = y / (np.abs(y).max() + 1e-6) + s.ruidos(n, rnd, rs, rnd.choice([.1, .3, .6])); return (y * 10 ** (rnd.uniform(-50, -3) / 20) + rs.standard_normal(n) * 10 ** (rnd.uniform(-100, -84) / 20)).astype(np.float32), ata, None
        if rnd.random() < .06: d = rnd.uniform(1, 6); y = np.tanh(y * d) / np.tanh(d)
        if rnd.random() < .7: y = fftconvolve(y, cuarto(rs, rnd.uniform(.12, .7), rnd.uniform(.05, .6)))[:n]
        if rnd.random() < .9: y = fftconvolve(y, eq(n, rs, rnd.uniform(2, 10)))[32:n + 32]; y = np.pad(y, (0, n - len(y)))
        if rnd.random() < .6: b, a = butter(rnd.choice([1, 2]), rnd.uniform(60, 260) / 8000, 'high'); y = lfilter(b, a, y)
        if rnd.random() < .12: y = telefono(y + rs.standard_normal(n) * 10 ** (-rnd.uniform(40, 55) / 20), rnd, rnd.choice(['ns', 'ns', 'bt']))
        y = y / (np.abs(y).max() + 1e-6) + s.ruidos(n, rnd, rs, rnd.choice([.3, .6, 1])); y = y + rs.standard_normal(n) * 10 ** (-rnd.uniform(36, 70) / 20)
        if rnd.random() < .08: y = np.clip(y * rnd.uniform(1.5, 5), -1, 1)
        niv = 10 ** (rnd.uniform(-58, -3) / 20); y = y * niv + rs.standard_normal(n) * 10 ** (rnd.uniform(-100, -84) / 20); return y.astype(np.float32), ata, None
    def clip_nada(s, seed, dur=6.0):
        """nadie toca: silencio, ruido, gente hablando, o las cuerdas que siguen sonando de antes. No debe salir ninguna nota"""
        rnd = random.Random(seed); rs = np.random.default_rng(seed); n = int(dur * SR); y = np.zeros(n, np.float32)
        for _ in range(rnd.choice([0, 1, 1, 2, 3])): y = y + s.ruidos(n, rnd, rs)
        if s.voz and rnd.random() < .5:
            for _ in range(rnd.randint(1, 8)): v, _ = sf.read(rnd.choice(s.voz), dtype='float32'); a = rnd.randrange(n); v = v[:n - a]; y[a:a + len(v)] += v / (np.abs(v).max() + 1e-6) * 10 ** (rnd.uniform(-30, 0) / 20)
        if rnd.random() < .3:                               # lo último que se tocó, todavía sonando
            m = int(1.5 * SR); z, _ = s.toca([[rnd.uniform(.1, .9), *e[1:]] for e in s.musica(rnd, 1.5)[:6]], s.guitarra(rnd), rnd, n + m); z = z[m:] / (np.abs(z).max() + 1e-6); y = y + z * np.minimum(1, np.arange(n) / 800) * 10 ** (rnd.uniform(-20, 0) / 20)
        if rnd.random() < .7: y = fftconvolve(y, cuarto(rs, rnd.uniform(.12, .7), rnd.uniform(.05, .8)))[:n]
        y = y + ruido_color(n, rs, rnd.uniform(0, 1)) * 10 ** (rnd.uniform(-75, -45) / 20)
        if rnd.random() < .35: y = supresion(np.asarray(y, np.float32), rnd)
        if rnd.random() < .35: y = automatico(y, rnd) * rnd.uniform(.03, .5)
        y = y * 10 ** (rnd.uniform(-35, 5) / 20) + rs.standard_normal(n) * 10 ** (rnd.uniform(-100, -62) / 20); return np.clip(y, -1, 1).astype(np.float32), [], None
    def clip(s, seed, dur=6.0):
        rnd = random.Random(seed); rs = np.random.default_rng(seed); n = int(dur * SR); g = s.guitarra(rnd)
        ev = [] if rnd.random() < .04 else s.musica(rnd, dur); y, ata = s.toca(ev, g, rnd, n)
        if rnd.random() < (.35 if 'elec' in g or g in ('emily', 'black-ord', 'green-ord') else .04): d = rnd.uniform(1, 12); y = np.tanh(y * d) / np.tanh(d) 
        if rnd.random() < .8: y = fftconvolve(y, cuarto(rs, rnd.uniform(.12, .7), rnd.uniform(.05, .7)))[:n]
        if rnd.random() < .9: y = fftconvolve(y, eq(n, rs, rnd.uniform(2, 9)))[32:n + 32]; y = np.pad(y, (0, n - len(y)))
        if rnd.random() < .5: b, a = butter(rnd.choice([1, 2]), rnd.uniform(60, 220) / 8000, 'high'); y = lfilter(b, a, y)
        pk = np.abs(y).max() + 1e-6; y = y / pk if ev else y; ruido = s.ruidos(n, rnd, rs); ref = None; y = y + ruido
        if rnd.random() < .45:                              # la app sonando en las bocinas, ya con la cancelación aplicada
            e2 = [[t + rnd.gauss(0, .03) + .02, *r] for t, *r in ev if rnd.random() > .1] if ev and rnd.random() < .6 else s.musica(rnd, dur)
            z, _ = s.toca(e2, s.guitarra(rnd), rnd, n, simpatia=False); b, a = butter(2, rnd.uniform(150, 500) / 8000, 'high'); z = lfilter(b, a, fftconvolve(z, eq(n, rs, 8))[32:n + 32]); z = np.pad(z, (0, n - len(z))); z = fftconvolve(z, cuarto(rs, rnd.uniform(.1, .5), rnd.uniform(.05, .5)))[:n]
            z = z / (np.abs(z).max() + 1e-6) * 10 ** (rnd.uniform(-22, 6) / 20); q = 10 ** (rnd.choice([rnd.uniform(-30, -12), rnd.uniform(-14, 0)]) / 20); sat = (np.tanh(z * 2) / 2 - z) * rnd.choice([0, .1, .3])
            res = fftconvolve(z, eq(n, rs, 6))[32:n + 32] * q; y[:len(res)] += res; y = y + sat; ref = z * 10 ** (rnd.uniform(-4, 4) / 20)
        niv = 10 ** (rnd.uniform(-42, -3) / 20); y = y * niv
        if rnd.random() < .06: y = np.clip(y * 3, -niv, niv)
        if rnd.random() < .5: y = y + rs.standard_normal(n) * 10 ** (rnd.uniform(-95, -66) / 20)
        return y.astype(np.float32), ata, None if ref is None else (ref * niv).astype(np.float32)
    def clip_eco(s, seed, dur=6.0):
        """con la app sonando en las bocinas y el eco SIN quitar: devuelve micrófono, ataques, salida de la app y cuánto dura el calentamiento del filtro"""
        rnd = random.Random(seed); rs = np.random.default_rng(seed); pre = rnd.choice([0, 256 * 125, 256 * 250, 256 * 375, 256 * 375]); n = int(dur * SR); m = n + pre; T = m / SR; tp = pre / SR; q = rnd.random(); g, ga = s.guitarra(rnd), rnd.choice(s.re) if rnd.random() < .7 else s.guitarra(rnd)
        real = hasattr(s, 'rl') and rnd.random() < .5; app = s.musica(rnd, T); app = [e for e in app if e[0] < T]
        if q < .36: ev = []
        elif q < .76: ev = [[t + rnd.gauss(0, .035) + rnd.choice([0, 0, 0, .06]), k, p, rnd.uniform(1.5, 4), d] for t, k, p, _, d in app if t > tp and rnd.random() > .15]
        else: ev = [[e[0] + tp, *e[1:]] for e in s.musica(rnd, dur)]
        if q > .6 and rnd.random() < .5: app = [e for e in app if e[0] < tp or rnd.random() < .6]
        if real and q >= .76: y, ata = s.trozo_real(rnd, m); y[:pre] *= 0; ata = [z for z in ata if z[0] > tp]
        else: y, ata = s.toca(ev, g, rnd, m)
        y = fftconvolve(y, cuarto(rs, rnd.uniform(.12, .6), rnd.uniform(.05, .6)))[:m]; y = fftconvolve(y, eq(m, rs, rnd.uniform(2, 8)))[32:m + 32]; y = np.pad(y, (0, m - len(y))); y = y / (np.abs(y).max() + 1e-6) if ev else y
        r, _ = s.toca(app, ga, rnd, m, afin=0, simpatia=False); r = r / (np.abs(r).max() + 1e-6) * 10 ** (rnd.uniform(-14, -2) / 20)
        ret = int(rnd.uniform(.03, .38) * SR); b, a = butter(2, rnd.uniform(120, 500) / 8000, 'high'); e = lfilter(b, a, r); e = fftconvolve(e, eq(m, rs, 8))[32:m + 32]; e = np.pad(e, (0, m - len(e))); k = rnd.uniform(0, 2) if rnd.random() < .7 else 0; e = np.tanh(e * k) / k if k > .05 else e
        e = fftconvolve(e, cuarto(rs, rnd.uniform(.1, .5), rnd.uniform(.05, .45)))[:m]; e = e / (np.abs(e).max() + 1e-6) * 10 ** (rnd.uniform(-22, rnd.choice([4, 14, 22])) / 20); e = otro_reloj(e, rnd.choice([0, rnd.gauss(0, 50), rnd.uniform(-200, 200)])); x = y + s.ruidos(m, rnd, rs, rnd.choice([.1, .3, 1])); x[ret:] += e[:m - ret]      # en una laptop las bocinas quedan más cerca del micrófono que la guitarra
        if rnd.random() < .15: x = telefono(x, rnd, 'ns')      # reducción de ruido de Windows o macOS que el navegador no puede apagar
        if rnd.random() < .15: g = np.sqrt(lfilter([.0002], [1, -.9998], x ** 2) + 1e-7); x = x / g ** rnd.uniform(.3, .7)      # volumen automático
        x = x / (np.abs(x).max() + 1e-6) * 10 ** (rnd.uniform(-34, -2) / 20); x = x + rs.standard_normal(m) * 10 ** (rnd.uniform(-95, -70) / 20)
        return x.astype(np.float32), [(t - tp, p, v) for t, p, v in ata if t >= tp], r.astype(np.float32), pre
