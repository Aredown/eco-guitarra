"""uso: entrena.py DATOS(prefijo) SALIDA.pt PASOS [inicio.pt] [lr]"""
import sys, time, numpy as np, torch, torch.nn.functional as F
from red import Red, NP, P0
torch.manual_seed(0); torch.set_num_threads(4); pre, out, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
Xs, As = [], []; base = 0
for p in pre.split(','): x = np.load(p + '.npy', mmap_mode='r'); a = np.load(p + '_a.npy'); Xs.append(x); As.append(a)
lens = [len(x) for x in Xs]
por = []
for a, n in zip(As, lens):
    o = np.argsort(a[:, 0], kind='stable'); a = a[o]; c = np.searchsorted(a[:, 0], np.arange(n + 1)); por.append([a[c[i]:c[i + 1]] for i in range(n)])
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
def lote(B, val=False, L=250):
    X, Y, W = [], [], []
    for _ in range(B):
        k = rs.choice(len(Xs), p=np.array(lens) / sum(lens)); n = lens[k]; i = rs.integers(n - 500, n) if val else rs.integers(0, n - 500); T = Xs[k].shape[1]; s = rs.integers(0, T - L + 1)
        x = np.asarray(Xs[k][i, s:s + L], np.float32) / 212.5; y, w = blanco(por[k][i], T); X.append(x); Y.append(y[s:s + L]); W.append(w[s:s + L])
    return [torch.from_numpy(np.stack(z)) for z in (X, Y, W)]
net = Red(); print(sum(p.numel() for p in net.parameters()), 'pesos')
if len(sys.argv) > 4 and sys.argv[4] != '-': net.load_state_dict(torch.load(sys.argv[4]))
lr = float(sys.argv[5]) if len(sys.argv) > 5 else 2e-3
opt = torch.optim.AdamW(net.parameters(), lr, weight_decay=1e-3); sch = torch.optim.lr_scheduler.OneCycleLR(opt, lr, N, pct_start=.08)
def perdida(X, Y, W):
    with torch.autocast("cpu", torch.bfloat16): z = net(X)
    z = z.float(); l = F.binary_cross_entropy_with_logits(z, Y, reduction='none', pos_weight=torch.tensor(2.)); p = torch.sigmoid(z.detach()); foc = (Y * (1 - p) + (1 - Y) * p + .08); W = W.clone(); W[:, :40] = 0
    return (l * foc * W).sum() / (Y * W).sum().clamp(min=1)
t0 = time.time(); m = 0; V = [lote(24, True) for _ in range(6)]
for it in range(1, N + 1):
    l = perdida(*lote(12)); opt.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step(); sch.step(); m += l.item()
    if it % 250 == 0 or it == N:
        with torch.no_grad(): v = np.mean([perdida(*b).item() for b in V])
        print(it, f'{m / 250:.4f} val {v:.4f} {time.time() - t0:.0f}s', flush=True); m = 0; torch.save(net.state_dict(), out)
