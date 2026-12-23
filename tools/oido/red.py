"""Red chiquita y causal que dice, cada 16 ms, qué notas de guitarra acaban de pulsarse. La misma cuenta la hace src/oido/red.js en el navegador."""
import torch, torch.nn as nn, torch.nn.functional as F
P0, NP, B0, NS = 36, 53, 34, 82
ARM = [0, 12, 19, 24, 28, 31, 34, 36, 38, 40, -12, -19]; ARM2 = [0, 12, 19, 24, 28, 31]; ARMR = [0, 12, 19, 24, -12]
SALTOS = [-24, -19, -16, -12, -7, -5, -4, 4, 5, 7, 12, 16, 19, 24]
class Red(nn.Module):
    def __init__(s, c=32, e=40, b=12):
        super().__init__(); s.c, s.b = c, b
        ix = []; Z = 410                       # columna 410 = siempre cero (fuera de rango)
        for p in range(P0, P0 + NP):
            l = []
            for o in ARM:
                for j in (0, 1, 2): k = 3 * (p + o - B0) + j; l.append(k if 0 <= k < 246 else Z)
            for o in ARM2: k = p + o - B0; l.append(246 + k if 0 <= k < NS else Z)
            for o in ARMR: k = p + o - B0; l.append(328 + k if 0 <= k < NS else Z)
            ix.append(l)
        s.register_buffer('ix', torch.tensor(ix)); s.n = s.ix.shape[1]
        g = [[p + o if 0 <= p + o < NP else NP for o in SALTOS] for p in range(NP)]; s.register_buffer('g', torch.tensor(g))
        s.register_buffer('pos', (torch.arange(NP) - 26) / 26.)
        s.a = nn.Conv2d(s.n + 1, e, 1); s.b1 = nn.Conv2d(e, c, 3); s.r1 = nn.Conv2d(c, b, 1); s.m1 = nn.Conv2d(c * 2 + b * len(SALTOS), c, 1)
        s.t = nn.ModuleList([nn.Conv2d(c, c, (3, 1), dilation=(d, 1)) for d in (1, 2, 4, 8)])
        s.r2 = nn.Conv2d(c, b, 1); s.m2 = nn.Conv2d(c + b * len(SALTOS), c, 1); s.o = nn.Conv2d(c, 1, 1); nn.init.constant_(s.o.bias, -4)
    def salta(s, r, x):
        y = F.pad(F.relu(r(x)), (24, 24)); return torch.stack([y[..., 24 + o:24 + o + NP] for o in SALTOS], 2).flatten(1, 2)
    def forward(s, X):
        """X: [B, T, 410] en 0..1.2 -> [B, T, NP] (logits)"""
        X = F.pad(X, (0, 1)); x = X[..., s.ix].permute(0, 3, 1, 2); x = torch.cat([x, s.pos.expand(x.shape[0], 1, x.shape[2], NP)], 1)
        x = F.relu(s.a(x)); x = F.relu(s.b1(F.pad(x, (1, 1, 2, 0)))); m = x.mean(3, keepdim=True).expand_as(x)
        x = F.relu(s.m1(torch.cat([x, m, s.salta(s.r1, x)], 1)))
        for c in s.t: x = x + F.relu(c(F.pad(x, (0, 0, 2 * c.dilation[0], 0))))
        x = x + F.relu(s.m2(torch.cat([x, s.salta(s.r2, x)], 1))); return s.o(x)[:, 0]
