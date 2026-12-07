'use strict';
// Estado de la app (lo que se ve y lo guardado en el celu) y el modo básico / avanzado.

/* ---------- estado ---------- */
const S = {
  cfg: ls.get('cfg', null),
  data: ls.get('data', { categorias: [], presupuesto: [], movimientos: [] }),
  queue: ls.get('queue', []),
  favs: ls.get('favs', []),
  dismiss: ls.get('dismiss', {}),
  view: 'inicio', sub: 'resumen', mes: mesActual(),
  syncing: false, lastSync: ls.get('lastSync', null), error: null,
  toast: null, sheet: null, f: {}, tema: ls.get('tema', 'auto'), f2: ls.get('f2', false), nombre: ls.get('nombre', ''), horizonte: ls.get('horizonte', 12),
  modo: ls.get('modo', 'basico') // 'basico' (por defecto) o 'avanzado'
};
const save = () => { ls.set('data', S.data); ls.set('queue', S.queue); };
const esDemo = () => !!(S.cfg && S.cfg.url === 'demo');

/* ---------- modo básico / avanzado ---------- */
// Básico (por defecto): Balance, Cobrado, Gastado, Ahorrado, movimientos y análisis.
// Avanzado: suma proyección y plan del mes, cuotas, tarjetas, metas de ahorro y cuenta en dólares.
// Se guarda en tu usuario de Supabase (no en las tablas), así es el mismo en el celu y en la compu.
const avanzado = () => S.modo === 'avanzado';
function fijarModo(m, local) {
  if (m !== 'avanzado') m = 'basico';
  if (m === S.modo) return;
  S.modo = m; ls.set('modo', m); idx.dirty = true;
  if (!local && !esDemo()) { ls.set('modoPend', 1); modoPendiente(); }
  render();
}
function modoPendiente() {
  if (!ls.get('modoPend', 0) || esDemo() || !S.cfg) return;
  sb().auth.updateUser({ data: { modo: S.modo } }).then(({ error }) => { if (!error) ls.set('modoPend', 0); }).catch(() => {});
}
// Al abrir: trae el modo guardado en tu usuario (si no hay un cambio tuyo sin mandar).
function leerModo(user) { if (user && !ls.get('modoPend', 0)) fijarModo((user.user_metadata || {}).modo, true); }
