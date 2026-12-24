// Revisa dist/ antes de publicar: que no falte ningún archivo, que los manifiestos estén bien y que la app no le pida nada a otros sitios.
// uso: node tools/construye.mjs && node pruebas/publica.mjs   (DIST=carpeta si se armó en otro lado). Sale con error si algo está mal.
import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(process.env.DIST || path.resolve(import.meta.dirname, '../dist')), SITIO = 'https://aredown.github.io/eco-guitarra/', mal = []; let n = 0;
const ok = (si, t) => { n++; if (!si) mal.push(t); return si; }, lee = f => fs.readFileSync(path.join(D, f), 'utf8'), esta = f => { const p = path.join(D, f); return p.startsWith(D) && fs.existsSync(p) && (!fs.statSync(p).isDirectory() || fs.existsSync(p + '/index.html')); };
if (!fs.existsSync(D + '/index.html')) { console.error(`No hay nada en ${D}. Primero: node tools/construye.mjs`); process.exit(1); }
const todos = fs.readdirSync(D, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => fs.statSync(path.join(D, f)).isFile());
/** dirección relativa a una página o completa de este sitio -> archivo dentro de dist; null si es de otro sitio */
const local = (u, base = '') => { const x = new URL(u, SITIO + base); return x.href.startsWith(SITIO) ? decodeURIComponent(x.pathname.slice(new URL(SITIO).pathname.length)) || './' : null; };
const png = f => { const b = fs.readFileSync(path.join(D, f)); return b.toString('latin1', 1, 4) === 'PNG' ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alfa: b[25] === 4 || b[25] === 6 } : null; };

// ---------- lo que se guarda para usarla sin internet
const sw = lee('sw.js'), lista = /F = (\[.*?\])/s.exec(sw); ok(!/__[VF]__/.test(sw), 'sw.js: quedó sin llenar la versión o la lista');
if (ok(lista, 'sw.js: no encuentro la lista de archivos')) { const F = JSON.parse(lista[1]); for (const f of F) ok(esta(f), `sw.js pide ${f} y no existe`); ok(new Set(F).size === F.length, 'sw.js: hay archivos repetidos'); for (const f of ['./', 'en/', 'app.js', 'obrero.js', 'toma.js', 'oido.bin', 'canciones.json']) ok(F.includes(f), `sw.js no guarda ${f}`); }

// ---------- las dos páginas
for (const [dir, lang] of [['', 'es'], ['en/', 'en']]) {
  const f = dir + 'index.html', h = lee(f), et = [...h.matchAll(/<(link|script|img|meta|a|source|audio|video|iframe)\b[^>]*>/gi)].map(m => ({ e: m[1].toLowerCase(), a: Object.fromEntries([...m[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map(x => [x[1].toLowerCase(), x[2]])) }));
  ok(!/\{\{/.test(h), `${f}: quedó un {{texto}} sin llenar`); ok(h.includes(`<html lang="${lang}"`), `${f}: el idioma no es ${lang}`);
  for (const { e, a } of et) {
    const u = a.src ?? a.href; if (u && !/^(data:|#|blob:)/.test(u)) { const l = local(u, dir); if (l === null) ok(e === 'a', `${f}: <${e}> carga algo de otro sitio: ${u}`); else ok(esta(l), `${f}: falta ${u}`); }
    if (e === 'a' && a.target === '_blank') ok(/noopener/.test(a.rel || ''), `${f}: enlace sin rel=noopener: ${u}`);
    if (a.property === 'og:image') { const l = local(a.content); if (ok(l && esta(l), `${f}: falta la imagen para compartir ${a.content}`)) { const p = png(l); ok(p?.w === 1200 && p.h === 630, `${l}: debe medir 1200x630`); } }
    if (a.rel === 'canonical' || a.property === 'og:url') ok((a.href || a.content) === SITIO + dir, `${f}: dirección equivocada en ${a.rel || a.property}`);
    if (a.rel === 'apple-touch-icon') { const p = png(local(a.href, dir)); ok(p?.w === 180 && p.h === 180 && !p.alfa, `${f}: el icono de iPhone debe ser de 180x180 y sin transparencia`); }
  }
  for (const r of ['canonical', 'manifest', 'icon', 'apple-touch-icon']) ok(et.some(x => x.a.rel === r), `${f}: falta <link rel="${r}">`);
  // manifiesto
  const m = dir + 'app.webmanifest'; let j; try { j = JSON.parse(lee(m)); } catch (e) { ok(false, `${m}: ${e.message}`); continue; }
  for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'background_color', 'theme_color', 'description', 'lang']) ok(j[k], `${m}: falta ${k}`); ok(j.lang === lang, `${m}: el idioma no es ${lang}`); ok(!JSON.stringify(j).includes('{{'), `${m}: quedó un {{texto}} sin llenar`);
  const ini = new URL(j.start_url, SITIO + dir).href, sc = new URL(j.scope, SITIO + dir).href; ok(ini === SITIO + dir, `${m}: start_url lleva a ${ini}`); ok(ini.startsWith(sc) && sc.startsWith(SITIO), `${m}: scope equivocado`);
  for (const i of j.icons || []) { const l = local(i.src, dir); if (ok(l && esta(l), `${m}: falta ${i.src}`)) { const p = png(l); ok(p && `${p.w}x${p.h}` === i.sizes, `${m}: ${i.src} no mide ${i.sizes}`); } } ok(j.icons?.some(i => i.sizes === '192x192') && j.icons.some(i => i.sizes === '512x512') && j.icons.some(i => i.purpose === 'maskable'), `${m}: faltan tamaños de icono`);
}
// ---------- términos y privacidad
for (const [dir, lang] of [['', 'es'], ['en/', 'en']]) {
  const f = dir + 'legal.html'; if (!ok(esta(f), `falta ${f}`)) continue; const h = lee(f), ids = [...h.matchAll(/id="([^"]+)"/g)].map(m => m[1]); ok(h.includes(`<html lang="${lang}"`), `${f}: idioma`); ok(!/undefined|\{\{/.test(h), `${f}: texto sin llenar`); ok(!/[\w.]+@[\w-]+\.\w+/.test(h), `${f}: trae un correo`); ok(JSON.parse(lista[1]).includes(f), `sw.js no guarda ${f}`);
  for (const [x, u] of h.matchAll(/<a href="([^"]+)"[^>]*>/g)) { if (u.startsWith('#')) ok(ids.includes(u.slice(1)), `${f}: no existe ${u}`); else { const l = local(u.replace(/&amp;/g, '&'), dir); if (l === null) ok(/noopener/.test(x), `${f}: enlace sin noopener: ${u}`); else ok(esta(l), `${f}: falta ${u}`); } }
  for (const [, u] of [lee(dir + 'index.html'), ...todos.filter(t => /^(app|js\/.*)\.js$/.test(t)).map(lee)].join('').matchAll(/legal\.html#(\w+)/g)) ok(ids.includes(u) || lee((dir ? '' : 'en/') + 'legal.html').includes(`id="${u}"`), `${f}: la app enlaza a #${u} y no existe`);
}
const mapa = lee('sitemap.xml'); for (const [, u] of mapa.matchAll(/(?:<loc>|href=")([^<"]+)/g)) { const l = local(u); ok(l && esta(l), `sitemap.xml: ${u} no existe`); } for (const d of ['', 'en/']) ok(mapa.includes(`<loc>${SITIO + d}</loc>`), `sitemap.xml: falta ${SITIO + d}`);

// ---------- nada se pide a otros sitios (los enlaces normales sí se valen)
const FUERA = [/\b(?:fetch|import|importScripts|Request|Worker|SharedWorker|WebSocket|EventSource|sendBeacon|addModule|Image|Audio)\s*\(\s*["'`](?:https?:|wss?:)?\/\/[^"'`]*/g, /\.open\(\s*["'`][A-Z]+["'`]\s*,\s*["'`](?:https?:)?\/\/[^"'`]*/g, /\.src\s*=\s*["'`](?:https?:)?\/\/[^"'`]*/g, /\b(?:from|import)\s*["'](?:https?:)?\/\/[^"']*/g, /@import[^;]*\/\/[^;]*/g, /url\(\s*["']?(?:https?:)?\/\/[^)]*/g];
for (const f of todos.filter(f => /\.(m?js|css|html|svg)$/.test(f))) {
  const t = lee(f); for (const r of FUERA) for (const [x] of t.matchAll(r)) ok(false, `${f}: pide algo a otro sitio: ${x.slice(0, 120)}`); n++;
  if (/\.m?js$/.test(f)) for (const [, u] of t.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) ok(esta(path.posix.join(path.posix.dirname(f), u)), `${f}: falta ${u}`);
}
// alphaTab (MPL-2.0) debe seguir diciendo de quién es y dónde está su código
for (const f of todos.filter(f => /\.m?js$/.test(f))) { const t = lee(f); if (t.includes('FICHIER GUITAR PRO')) ok(/MPL-2\.0|Mozilla Public License/.test(t) && t.includes('github.com/CoderLine/alphaTab'), `${f}: trae alphaTab y perdió su aviso de licencia`); }
const can = JSON.parse(lee('canciones.json')); ok(can.length > 0 && can.every(c => c.id && c.es && c.en) && new Set(can.map(c => c.id)).size === can.length, 'canciones.json: hay canciones sin nombre o repetidas'); for (const c of can.filter(c => c.lv && !c.gr)) ok(c.cr?.[0] && c.cr[1], `canciones.json: ${c.id} no dice quién la transcribió o su licencia`);

if (mal.length) { console.error(`${mal.length} problemas:\n` + mal.map(x => '  - ' + x).join('\n')); process.exit(1); } console.log(`Lista para publicar: ${n} revisiones bien, ${todos.length} archivos, ${can.length} canciones.`);
