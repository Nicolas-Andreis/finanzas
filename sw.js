// Guarda la app en el celu para que abra al instante y funcione sin señal.
// Los datos NO pasan por acá: van directo a Supabase.
// Al publicar una versión nueva: subir CACHE y el ?v= (acá y en index.html), así nadie queda con archivos mezclados.
const CACHE = 'finanzas-v17';
const V = '?v=17'; // misma versión que en index.html
const SHELL = ['./', './index.html', './config.js', './vendor/supabase.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './css/app.css' + V,
  './js/util.js' + V,
  './js/estado.js' + V,
  './js/datos.js' + V,
  './js/calculos.js' + V,
  './js/ui.js' + V,
  './js/pantallas/login.js' + V,
  './js/pantallas/inicio.js' + V,
  './js/pantallas/cargar.js' + V,
  './js/pantallas/movimientos.js' + V,
  './js/pantallas/proyeccion.js' + V,
  './js/pantallas/analisis.js' + V,
  './js/pantallas/cuotas.js' + V,
  './js/pantallas/ajustes.js' + V,
  './js/pantallas/categoria.js' + V,
  './js/pantallas/tarjetas.js' + V,
  './js/pantallas/plan-mes.js' + V,
  './js/pantallas/instalar.js' + V,
  './js/documentos.js' + V,
  './js/eventos.js' + V,
  './js/main.js' + V];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase y Google van siempre por red
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  // Lo guardado responde al instante y se actualiza por detrás para la próxima vez.
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((hit) => {
    const red = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || red;
  })));
});
