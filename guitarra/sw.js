// Funcionamiento sin conexión: guarda la app en el teléfono.
// Al instalar una versión nueva se piden los archivos al servidor (cache: 'reload'), no a la caché HTTP.
const CACHE = 'guitarra-v22';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/theory.js', './js/audio.js', './js/pitch.js', './js/fretboard.js',
  './js/metronome.js', './js/content.js', './js/exercises.js', './js/store.js', './js/ui.js', './js/pedal.js', './js/monitor.js', './js/solos.js', './js/solo3d.js', './js/chordzone.js', './js/content_bajo.js', './js/plan.js', './js/challenge.js', './js/unlock.js', './js/jam.js', './js/impros.js', './js/sharevideo.js', './js/acordes.js', './js/mapas.js', './js/stage.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    const copy = res.clone();
    if (res.ok && new URL(e.request.url).origin === location.origin) caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  })));
});
