/* Keeps the app usable without internet. Always tries the newest version first. */
const CACHE = 'haccp-shell-v2', SDK = 'https://www.gstatic.com/firebasejs/9.23.0/'
const SHELL = ['./', 'index.html', 'app.js', 'store.js', 'forms.js', 'team.js', 'setup.js', 'pdf.js', 'pdfmap.json', 'i18n.js', 'qr.js', 'data.json', 'icon.svg', 'manifest.webmanifest']
const FILES = [...SHELL, ...['firebase-app.js', 'firebase-database.js', 'firebase-auth.js'].map(f => SDK + f)]
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(Promise.all([self.clients.claim(), caches.delete('haccp-shell-v1')])))
const shell = new Set(SHELL.map(f => new URL(f, self.registration.scope).pathname))
async function newest(req, key) {
  const c = await caches.open(CACHE)
  const net = fetch(req.mode === 'navigate' ? key : req, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(key, r.clone()); return r })
  const old = await c.match(key)
  if (!old) return net
  net.catch(() => {})
  return Promise.race([net.then(r => r.ok ? r : old), new Promise(r => setTimeout(() => r(old), 4000))]).catch(() => old)
}
async function stored(req) {
  const c = await caches.open(CACHE), old = await c.match(req)
  if (old) return old
  const r = await fetch(req)
  if (r.ok) c.put(req, r.clone())
  return r
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return
  const u = new URL(e.request.url)
  if (u.href.startsWith(SDK)) return e.respondWith(stored(e.request))
  if (u.origin !== location.origin) return
  if (shell.has(u.pathname)) return e.respondWith(newest(e.request, u.origin + u.pathname))
  if (['thumb/', 'vendor/'].some(d => u.pathname.startsWith(new URL(d, self.registration.scope).pathname))) e.respondWith(stored(e.request))
})
