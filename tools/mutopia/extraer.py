"""Convierte todas las partituras de guitarra de Mutopia a eventos (y.vol) con LilyPond.
uso: extraer.py REPO_MUTOPIA CARPETA_SALIDA [texto que debe llevar la ruta]   (no repite las que ya están; borra su y.vol para rehacer una)"""
import sys, os, re, shutil, subprocess, glob
from concurrent.futures import ThreadPoolExecutor
repo, out = map(os.path.abspath, sys.argv[1:3]); filtro = sys.argv[3] if len(sys.argv) > 3 else ''
inc = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'volcar.ly')
fs = []
for r, _, ff in os.walk(os.path.join(repo, 'ftp')):
    for f in ff:
        if f.endswith(('.ly', '.ily', '.lyi')):
            p = os.path.join(r, f)
            if filtro in p and re.search(r'mutopiainstrument\s*=\s*"[^"]*[Gg]uitar', open(p, encoding='utf8', errors='replace').read()): fs.append(p)
def arregla(f):
    """partituras con errores que LilyPond perdona pero que descuadran el ritmo"""
    t = open(f, encoding='utf8', errors='replace').read()
    # claro-de-luna.ly: su función \capo pierde el número y rompe los tresillos
    n = re.sub(r'^capo\s*=\s*#\(define-music-function.*?^[ \t]*#\}\)[ \t]*$', 'capo = #(define-music-function (str music) (number? ly:music?) music)', t, count=1, flags=re.S | re.M) if 'claro-de-luna' in f else t
    if n != t: open(f, 'w', encoding='utf8').write(n)
def uno(p):
    rel = os.path.relpath(p, os.path.join(repo, 'ftp')); d = os.path.join(out, re.sub(r'[^\w.-]+', '_', rel[:-3]))
    if os.path.exists(d + '/y.vol'): return rel, 'ya'
    shutil.rmtree(d, ignore_errors=True); shutil.copytree(os.path.dirname(p), d)
    b = os.path.basename(p)
    for f in glob.glob(d + '/**/*.*ly*', recursive=True): subprocess.run(['convert-ly', '-e', f], capture_output=True, cwd=os.path.dirname(f)); arregla(f)
    try: r = subprocess.run(['lilypond', '-dinclude-settings=' + inc, '-o', 'y', b], capture_output=True, cwd=d, timeout=100)
    except subprocess.TimeoutExpired: return rel, 'tiempo'
    e = r.stderr.decode('utf8', 'replace'); open(d + '/log.txt', 'w').write(e)
    n = sum(l.startswith('(N') for v in glob.glob(d + '/*.vol') for l in open(v, errors='replace'))
    return rel, f'{n} notas' + (' ERR' if r.returncode else '')
with ThreadPoolExecutor(int(os.environ.get('CPUS', 2))) as ex:
    for rel, r in ex.map(uno, sorted(fs)): print(rel, r, flush=True)
