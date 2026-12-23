"""uso: entrena.py CARPETA MEZCLA SALIDA.pt PASOS [inicio.pt|-] [lr]      MEZCLA: "ent=.2,eco*=.25,mano*=.15,real*=.4"
Mezcla clips de fábrica (ent), con la app sonando (eco), con mano de principiante (mano) y grabaciones reales (real); se van sumando conforme hornea.py los termina.
Lo que se vigila es val-real: un guitarrista que no está en el entrenamiento."""
import sys, os, glob, time, numpy as np, torch, torch.nn.functional as F
from red import Red, NP, P0
torch.manual_seed(0); torch.set_num_threads(int(os.environ.get('HILOS', 4))); D0, out, N = sys.argv[1], sys.argv[3], int(sys.argv[4]); MZ = [(k, float(v)) for k, v in (x.split('=') for x in sys.argv[2].split(','))]; NS4 = 328
class Datos:
    def __init__(s, p, sinref=False):
        s.X = np.load(p + '.npy', mmap_mode='r'); a = np.load(p + '_a.npy'); n = len(s.X); a[:, 1] -= 1 if os.path.basename(p)[:4] in ('real', 'val-', 'casa') and 'casam' not in p else 0   # en las reales la marca llega ~16 ms tarde
        a = a[np.argsort(a[:, 0], kind='stable')]; c = np.searchsorted(a[:, 0], np.arange(n + 1)); s.a = [a[c[i]:c[i + 1]] for i in range(n)]; ok = np.arange(n)
        if sinref:   # los que traían un eco simulado ya no sirven: ahora el eco sale del código de la app
            g = p + '_sinref.npy'
            if not os.path.exists(g): np.save(g, np.array([i for i in range(n) if not s.X[i, 20::60, NS4:].any()]))
            ok = np.load(g)
        k = max(40, len(ok) // 60); s.ent, s.val = ok[:-k], ok[-k:]
DS = {k: {} for k, _ in MZ}
def busca():
    for k, _ in MZ:
        for f in sorted(glob.glob(f'{D0}/{k}_a.npy')):
            p = f[:-6]
            if p not in DS[k] and time.time() - os.path.getmtime(f) > 2: DS[k][p] = Datos(p, k == 'ent'); print('datos', p, flush=True)
busca()
def blanco(a, T):
    y = np.zeros((T + 12, NP), np.float32); w = np.ones((T + 12, NP), np.float32)
    for _, t, p, v in a:
        q = int(p) - P0; f = int(t)
        if 0 <= q < NP and f < T: w[f:f + 7, q] = 0
    for _, t, p, v in a:
        q = int(p) - P0; f = int(t)
        if 0 <= q < NP and f < T and v > -19: y[f + 2:f + 5, q] = 1; w[f + 2:f + 5, q] = 1
    return y[:T], w[:T]
rs = np.random.default_rng(int(time.time()))
def lote(B, val=False, L=250, cual=None):
    X, Y, W = [], [], []
    for _ in range(B):
        ks = [z for z in MZ if DS[z[0]]] if cual is None else [(cual, 1)]; w = np.array([z[1] for z in ks]); k = ks[rs.choice(len(ks), p=w / w.sum())][0]; d = DS[k][rs.choice(list(DS[k]))]; i = rs.choice(d.val if val else d.ent); T = d.X.shape[1]; s = rs.integers(0, T - L + 1)
        x = np.asarray(d.X[i, s:s + L], np.float32) / 212.5; y, w = blanco(d.a[i], T); X.append(x); Y.append(y[s:s + L]); W.append(w[s:s + L])
    return [torch.from_numpy(np.stack(z)) for z in (X, Y, W)]
net = Red(); print(sum(p.numel() for p in net.parameters()), 'pesos')
if len(sys.argv) > 5 and sys.argv[5] != '-': net.load_state_dict(torch.load(sys.argv[5]))
lr = float(sys.argv[6]) if len(sys.argv) > 6 else 2e-3
opt = torch.optim.AdamW(net.parameters(), lr, weight_decay=1e-3); sch = torch.optim.lr_scheduler.OneCycleLR(opt, lr, N, pct_start=.05)
def perdida(X, Y, W):
    with torch.autocast("cpu", torch.bfloat16): z = net(X)
    z = z.float(); l = F.binary_cross_entropy_with_logits(z, Y, reduction='none', pos_weight=torch.tensor(2.)); p = torch.sigmoid(z.detach()); foc = (Y * (1 - p) + (1 - Y) * p + .08); W = W.clone(); W[:, :40] = 0
    return (l * foc * W).sum() / (Y * W).sum().clamp(min=1)
t0 = time.time(); m = 0; prom = Red(); prom.load_state_dict(net.state_dict())      # prom: promedio de los últimos pasos, oye mejor que la del momento
V = {}
for f in sorted(glob.glob(D0 + '/val-*_a.npy')): k = os.path.basename(f)[:-6]; DS[k] = {'v': Datos(f[:-6])}; V[k] = [lote(24, False, cual=k) for _ in range(6)]
for it in range(1, N + 1):
    l = perdida(*lote(12)); opt.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m += l.item()
    with torch.no_grad():
        k = min(.997, it / (it + 20))
        for a, b in zip(prom.parameters(), net.parameters()): a.lerp_(b, 1 - k)
    if it % 50 == 0: busca()
    if it % 250 == 0 or it == N:
        viva, net = net, prom
        with torch.no_grad(): v = ' '.join(f'{k} {np.mean([perdida(*b).item() for b in q]):.4f}' for k, q in V.items())
        print(it, f'{m / 250:.4f} | {v} | {time.time() - t0:.0f}s', flush=True); m = 0; torch.save(net.state_dict(), out); torch.save(net.state_dict(), f'{out[:-3]}-{it}.pt'); net = viva
