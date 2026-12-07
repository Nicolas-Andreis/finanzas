'use strict';
/* =========================================================
   Finanzas — app del celular
   Datos: Supabase (cada usuario ve solo lo suyo).
   Todo lo que no se pudo mandar queda en cola (localStorage).
   ========================================================= */

// Modo demo (solo para probar: no toca Supabase).
function iniciarDemo() {
  const D = JSON.parse(JSON.stringify(window.DEMO));
  const hoy = new Date(), dia = (n) => { const d = new Date(hoy); d.setDate(Math.max(1, hoy.getDate() - n)); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const has = (id) => D.categorias.some((c) => c.id === id);
  D.movimientos = (window.DEMO_MOVS || []).filter((m) => has(m[2])).map((m, i) => ({ id: 'demo' + i, fecha: dia(m[0]), tipo: m[1], categoria: m[2], monto: m[3], nota: m[4] }));
  S.cfg = { url: 'demo', key: '' }; ls.set('cfg', S.cfg);
  S.data = D; S.queue = []; idx.dirty = true; save(); S.f = {}; go('inicio');
}

/* ---------- arranque ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
aplicarTema();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (S.tema === 'auto') { aplicarTema(); render(); } });
if (!S.cfg && window.DEMO_AUTO) iniciarDemo();
else if (S.cfg && !esDemo()) {
  render();
  sb().auth.getSession().then(({ data }) => {
    if (!data.session) { S.error = 'sesion'; render(); return; }
    flush(true);
    sb().auth.getUser().then(({ data: u }) => leerModo(u && u.user)).catch(() => {});
  }).catch(() => flush(true));
} else render();
setTimeout(() => ofrecerInstalar(), 4000);
