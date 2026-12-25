// Guarda la app en el aparato para jugar sin internet. Si cambias un emulador, sube el número de CACHE.
const CACHE = 'retroteca-5';
const BASE = ['index.html', 'jugar.html', 'sala.html', 'sala.js', 'duelo.nes', 'emulador.js', 'emulador.css', 'es.json', 'juegos.json', 'manifest.json', 'icono.png', 'viborita.nes', 'tres-golpes.gba', 'tres-golpes.png',
  ...['nes', 'snes', 'gb', 'gba', 'sega'].flatMap(s => [`nucleo-${s}.js`, `nucleo-${s}.wasm`])];
// Tres Golpes 3D: si alguno falta, lo demás se guarda igual
const G3 = ['.html', '.js', '.jpg', '-juego.js', '-planos.js', '-luz.js', '-motor.js', '-ciudad.js', '-interiores.js', '-gente.js', '-autos.js', '-efectos.js', '-audio.js', '-datos.json', '-gente.json', '-gente.bin', '-anim.json', '-anim.bin', '-autos.json', '-autos.bin', '-tex.jpg', '-texn.jpg', '-hojas.jpg', '-hojasa.png', '-lineas.png', '-suelo.png', '-retratos.jpg', '-escenas.jpg', '-fotos.bin'].map(x => 'golpes3d' + x).concat('three.module.min.js');
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE).then(() => Promise.allSettled(G3.map(x => c.add(x))))).then(() => self.skipWaiting())));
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
