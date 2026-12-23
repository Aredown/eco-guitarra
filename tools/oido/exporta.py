"""Pasa los pesos a un archivo chico (float16) para el navegador y guarda un caso de prueba. uso: exporta.py RED.pt SALIDA.bin [PRUEBA.json CARPETA_DE_DATOS] [norma=2]
norma: cómo se midió el volumen en los rasgos con que se entrenó (2 = incluye el eco calculado). Tiene que ser la misma, si no el navegador le da otros números a la red"""
import sys, json, struct, numpy as np, torch
from red import Red
NORMA = int(next((a[6:] for a in sys.argv if a.startswith('norma=')), 2)); sys.argv = [a for a in sys.argv if not a.startswith('norma=')]
n = Red(); n.load_state_dict(torch.load(sys.argv[1])); P = [(k, v.detach().numpy().astype(np.float16)) for k, v in n.named_parameters()]
h = json.dumps({'norma': NORMA, 'capas': [[k, int(v.size)] for k, v in P]}).encode(); h += b' ' * (-(len(h)) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<I', len(h)) + h + b''.join(v.tobytes() for _, v in P))
if len(sys.argv) > 3:
    from fabrica import Fabrica; from rasgos import rasgos
    y, a, r = Fabrica(sys.argv[4], 'test').clip(5, 3.0); X, _ = rasgos(y, r, NORMA); m = Red()
    m.load_state_dict({k: torch.from_numpy(v.astype(np.float32)) for k, v in P}, strict=False); m.eval()
    with torch.no_grad(): p = torch.sigmoid(m(torch.from_numpy(X.astype(np.float32) / 212.5)[None]))[0].numpy()
    y.astype(np.float32).tofile(sys.argv[3] + '.f32'); (np.zeros_like(y) if r is None else r).astype(np.float32).tofile(sys.argv[3] + '_ref.f32'); json.dump({'X': X.tolist(), 'p': np.round(p, 4).tolist(), 'ref': r is not None}, open(sys.argv[3], 'w'))
