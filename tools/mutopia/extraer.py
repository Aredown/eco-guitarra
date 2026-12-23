"""Convierte todas las partituras de guitarra de Mutopia a eventos (.vol) con LilyPond.
uso: extraer.py REPO_MUTOPIA CARPETA_SALIDA"""
import sys, os, re, shutil, subprocess, glob
from concurrent.futures import ThreadPoolExecutor
repo, out = map(os.path.abspath, sys.argv[1:3])
inc = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'volcar.ly')
fs = []
for r, _, ff in os.walk(os.path.join(repo, 'ftp')):
    for f in ff:
        if f.endswith(('.ly', '.ily', '.lyi')):
            p = os.path.join(r, f)
            if re.search(r'mutopiainstrument\s*=\s*"[^"]*[Gg]uitar', open(p, encoding='utf8', errors='replace').read()): fs.append(p)
def uno(p):
    rel = os.path.relpath(p, os.path.join(repo, 'ftp')); d = os.path.join(out, re.sub(r'[^\w.-]+', '_', rel[:-3]))
    if glob.glob(d + '/*.vol'): return rel, 'ya'
    shutil.rmtree(d, ignore_errors=True); shutil.copytree(os.path.dirname(p), d)
    b = os.path.basename(p)
    for f in glob.glob(d + '/**/*.*ly*', recursive=True): subprocess.run(['convert-ly', '-e', f], capture_output=True, cwd=os.path.dirname(f))
    try: r = subprocess.run(['lilypond', '-dinclude-settings=' + inc, '-o', 'x', b], capture_output=True, cwd=d, timeout=100)
    except subprocess.TimeoutExpired: return rel, 'tiempo'
    e = r.stderr.decode('utf8', 'replace'); open(d + '/log.txt', 'w').write(e)
    n = sum(l.startswith('(N') for v in glob.glob(d + '/*.vol') for l in open(v, errors='replace'))
    return rel, f'{n} notas' + (' ERR' if r.returncode else '')
with ThreadPoolExecutor(4) as ex:
    for rel, r in ex.map(uno, sorted(fs)): print(rel, r, flush=True)
