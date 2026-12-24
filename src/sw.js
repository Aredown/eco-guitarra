// Guarda la app para que abra sin internet. OJO: Eco Piano vive en el mismo dominio y borra las cachés que empiezan con "eco-", así que ésta usa otro prefijo, y nunca toca las que no son suyas.
const P = 'guitarra-', V = P + '__V__', B = new URL('./', location).pathname, F = "__F__";
oninstall = e => e.waitUntil((async () => { const c = await caches.open(V), prev = (await caches.keys()).filter(k => k.startsWith(P) && k !== V); let i = 0; const uno = async () => { while (i < F.length) { const f = F[i++]; const r = await fetch(new Request(f, { cache: 'no-cache' })); if (!r.ok) throw Error(f + ' ' + r.status); await c.put(f, r); } }; await Promise.all([uno(), uno(), uno(), uno(), uno(), uno()]); await skipWaiting(); })());
onactivate = e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(P) && x !== V).map(x => caches.delete(x)))).then(() => clients.claim()));
onfetch = e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(B)) return; const p = e.request.mode === 'navigate' && !/\/legal\.html$/.test(u.pathname) ? (u.pathname.startsWith(B + 'en/') ? 'en/' : './') : null;
  e.respondWith((async () => { const c = await caches.open(V), r = await c.match(p ? new URL(p, location).href : e.request, { ignoreSearch: true }); if (r && !e.request.headers.has('range')) return r; return fetch(e.request); })());
};
