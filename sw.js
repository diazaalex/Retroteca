// Guarda la app en el aparato para jugar sin internet. Si cambias un emulador, sube el número de CACHE.
const CACHE = 'retroteca-3';
const BASE = ['index.html', 'jugar.html', 'emulador.js', 'emulador.css', 'es.json', 'juegos.json', 'manifest.json', 'icono.png', 'viborita.nes', 'tres-golpes.gba', 'tres-golpes.png',
  'golpes3d.html', 'golpes3d.js', 'golpes3d-juego.js', 'golpes3d-modelos.js', 'golpes3d-audio.js', 'golpes3d-datos.json', 'golpes3d-suelo.png', 'golpes3d-retratos.png', 'golpes3d-escenas.png', 'golpes3d.png', 'three.module.min.js',
  ...['nes', 'snes', 'gb', 'gba', 'sega'].flatMap(s => [`nucleo-${s}.js`, `nucleo-${s}.wasm`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('retroteca-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const guardar = r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; };
  const cache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.respondWith(/nucleo-/.test(u.pathname)
    ? cache().then(r => r || fetch(e.request).then(guardar))
    : fetch(e.request).then(guardar).catch(() => cache().then(r => r || Response.error())));
});
