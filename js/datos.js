'use strict';
// Datos: cola de cambios, Supabase y sincronización. Nunca borra nada por su cuenta: solo manda lo que el usuario hizo.

// Aplica una operación sobre los datos locales (igual que el script), para que la app responda al instante.
function applyOp(d, op) {
  const M = d.movimientos;
  if (op.a === 'agregarMov') { if (!M.some((m) => m.id === op.mov.id)) M.push({ ...op.mov }); }
  else if (op.a === 'editarMov') { const i = M.findIndex((m) => m.id === op.mov.id); if (i >= 0) M[i] = { ...op.mov }; else M.push({ ...op.mov }); }
  else if (op.a === 'borrarMov') { d.movimientos = M.filter((m) => m.id !== op.id); }
  else if (op.a === 'guardarCat') { const i = d.categorias.findIndex((c) => c.id === op.cat.id); if (i >= 0) d.categorias[i] = { ...op.cat }; else d.categorias.push({ ...op.cat }); }
  else if (op.a === 'archivarCat') { const c = d.categorias.find((c) => c.id === op.id); if (c) c.archivada = op.archivada !== false; }
  else if (op.a === 'guardarTarjeta') { d.tarjetas = d.tarjetas || []; const i = d.tarjetas.findIndex((t) => t.id === op.t.id); if (i >= 0) d.tarjetas[i] = { ...op.t }; else d.tarjetas.push({ ...op.t }); }
  else if (op.a === 'borrarCat') { d.categorias = d.categorias.filter((c) => c.id !== op.id); d.presupuesto = d.presupuesto.filter((p) => p.categoria !== op.id); }
  else if (op.a === 'fijarPresupuesto') {
    const meses = []; let m = op.desde; while (m <= op.hasta && meses.length < 240) { meses.push(m); m = mesSum(m, 1); }
    d.presupuesto = d.presupuesto.filter((p) => !(p.categoria === op.categoria && meses.includes(p.mes)));
    if (+op.monto) meses.forEach((mes) => d.presupuesto.push({ mes, categoria: op.categoria, monto: +op.monto, nota: op.nota || '' }));
  }
}

// Cada cambio se aplica al instante en el celu y se manda a Supabase por detrás.
function enqueue(...ops) {
  const demo = esDemo();
  ops.forEach((op) => { op.qid = uid(); applyOp(S.data, op); if (!demo) S.queue.push(op); });
  idx.dirty = true; save(); flush(); render();
}

/* ---------- Supabase ---------- */
const CONF = window.FINANZAS_CONFIG || null;
let sbc = null;
function sb() {
  if (!sbc) sbc = window.supabase.createClient(CONF.supabaseUrl, CONF.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fin.auth', detectSessionInUrl: false } });
  return sbc;
}
const esRed = (e) => !e || e.status === 0 || /fetch|network|Failed|Load failed|timeout/i.test(e.message || '') || navigator.onLine === false;
// Trae una tabla completa de a 1000 filas. El orden tiene que ser único (ej. mes + categoría):
// si no, entre una página y otra Supabase puede devolver filas salteadas o repetidas.
async function traerTodo(tabla, cols, orden) {
  const out = [];
  for (let desde = 0; ; desde += 1000) {
    let q = sb().from(tabla).select(cols).range(desde, desde + 999);
    orden.forEach((col) => { q = q.order(col); });
    const { data, error } = await q;
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
// Fase 2 (metas, dólares, tarjetas) necesita columnas nuevas en Supabase. Si todavía no están, la app sigue igual que antes.
const faltaColumna = (e) => /^(42703|42P01|PGRST20[045])$/.test(String(e && e.code || '')) || /does not exist|schema cache|Could not find/i.test(e && e.message || '');
const f2 = () => !!(S.cfg && (esDemo() || S.f2));
async function sbCargar() {
  const leer = (ext) => Promise.all([
    traerTodo('categorias', 'id,nombre,tipo,grupo,color,icono,orden,archivada,cuota_n,cuota_total,cuota_mes' + (ext ? ',objetivo,moneda' : ''), ['orden', 'id']),
    traerTodo('presupuesto', 'mes,categoria,monto,nota', ['mes', 'categoria']),
    traerTodo('movimientos', 'id,fecha,tipo,categoria,monto,nota' + (ext ? ',monto_usd,tarjeta,cuotas' : ''), ['fecha', 'id']),
    ext ? traerTodo('tarjetas', 'id,nombre,cierre,vence,color,archivada', ['id']) : Promise.resolve([])
  ]);
  let ext = true, res;
  try { res = await leer(true); } catch (e) { if (!faltaColumna(e)) throw e; ext = false; res = await leer(false); }
  S.f2 = ext; ls.set('f2', ext);
  const [cs, ps, ms, ts] = res;
  return {
    categorias: cs.map((c) => ({ ...c, cuota_n: c.cuota_n || '', cuota_total: c.cuota_total || '', cuota_mes: c.cuota_mes || '', objetivo: c.objetivo ? +c.objetivo : null, moneda: c.moneda || 'ARS' })),
    presupuesto: ps.map((p) => ({ ...p, monto: +p.monto })),
    movimientos: ms.map((m) => ({ ...m, monto: +m.monto, fecha: String(m.fecha).slice(0, 10), monto_usd: m.monto_usd ? +m.monto_usd : null, tarjeta: m.tarjeta || null, cuotas: m.cuotas || null })),
    tarjetas: ts.map((t) => ({ ...t, cierre: +t.cierre, vence: +t.vence }))
  };
}
async function sbOperar(op) {
  const uid = S.cfg.uid, t = sb();
  const mov = (m) => ({ id: m.id, user_id: uid, fecha: m.fecha, tipo: m.tipo, categoria: m.categoria, monto: m.monto, nota: m.nota || '', ...(S.f2 ? { monto_usd: +m.monto_usd || null, tarjeta: m.tarjeta || null, cuotas: +m.cuotas || null } : {}) });
  let r;
  if (op.a === 'agregarMov') r = await t.from('movimientos').upsert([mov(op.mov)], { onConflict: 'id', ignoreDuplicates: true });
  else if (op.a === 'editarMov') r = await t.from('movimientos').upsert([mov(op.mov)], { onConflict: 'id' });
  else if (op.a === 'borrarMov') r = await t.from('movimientos').delete().eq('id', op.id);
  else if (op.a === 'guardarCat') { const c = op.cat; r = await t.from('categorias').upsert([{ user_id: uid, id: c.id, nombre: c.nombre, tipo: c.tipo, grupo: c.grupo, color: c.color, icono: c.icono, orden: +c.orden || 999, archivada: !!c.archivada, cuota_n: +c.cuota_n || null, cuota_total: +c.cuota_total || null, cuota_mes: c.cuota_mes || null, ...(S.f2 ? { objetivo: +c.objetivo || null, moneda: c.moneda === 'USD' ? 'USD' : 'ARS' } : {}) }], { onConflict: 'user_id,id' }); }
  else if (op.a === 'guardarTarjeta') { const x = op.t; r = await t.from('tarjetas').upsert([{ user_id: uid, id: x.id, nombre: x.nombre, cierre: +x.cierre, vence: +x.vence, color: x.color, archivada: !!x.archivada }], { onConflict: 'user_id,id' }); }
  else if (op.a === 'archivarCat') r = await t.from('categorias').update({ archivada: op.archivada !== false }).eq('id', op.id);
  else if (op.a === 'borrarCat') r = await t.from('categorias').delete().eq('id', op.id);
  else if (op.a === 'fijarPresupuesto') r = await t.rpc('fijar_presupuesto', { p_categoria: op.categoria, p_monto: +op.monto || 0, p_desde: op.desde, p_hasta: op.hasta, p_nota: op.nota || '' });
  if (r && r.error) throw r.error;
}
async function enviar(ops) {
  let enviados = 0, rechazo = null;
  for (const op of ops) {
    try { const { qid, ...o } = op; await sbOperar(o); }
    catch (e) { if (esRed(e)) { const err = new Error('red'); err.parcial = enviados; throw err; } if (/JWT|token/i.test(e.message || '')) { const err = new Error('sesion'); err.code = 'sesion'; err.parcial = enviados; throw err; } rechazo = e.message || e.code; }
    enviados++;
  }
  return { enviados, rechazo };
}

// Manda lo que está en cola. Todo se vuelve a bajar de Supabase solo si hace falta: al abrir la app,
// al tocar "Sincronizar", si un cambio fue rechazado o si pasaron 2 minutos (por si cargaste desde otro dispositivo).
// Después de guardar un cambio no se baja todo de nuevo: ya está aplicado en el celu (así la app no se traba).
const RECARGA_MS = 2 * 60e3;
let flushing = null, ultimaCarga = 0;
async function flush(recargar) {
  if (!S.cfg || esDemo()) { S.queue = []; save(); return; }
  if (S.error === 'sesion') return;
  if (flushing) { if (recargar) S.recargarLuego = true; return flushing; }
  const antes = S.queue.length + '|' + S.error;
  let cambioDatos = false;
  flushing = (async () => {
    S.syncing = true; renderStatus();
    try {
      let rechazo = null;
      if (S.queue.length) {
        const ops = S.queue.slice(0, 40);
        let res;
        try { res = await enviar(ops); }
        catch (e) { if (e.parcial) { S.queue = S.queue.slice(e.parcial); save(); } throw e; }
        if (res.rechazo) rechazo = 'rechazo:' + res.rechazo;
        S.queue = S.queue.slice(res.enviados);
        save();
      }
      if (recargar || rechazo || Date.now() - ultimaCarga > RECARGA_MS) {
        const nuevo = await sbCargar();
        S.queue.forEach((op) => applyOp(nuevo, op));
        cambioDatos = JSON.stringify(nuevo) !== JSON.stringify(S.data);
        S.data = nuevo; ultimaCarga = Date.now(); idx.dirty = true;
      }
      S.lastSync = new Date().toISOString(); ls.set('lastSync', S.lastSync);
      S.error = rechazo; save();
      modoPendiente();
    } catch (e) {
      S.error = e.code === 'sesion' ? 'sesion' : (navigator.onLine === false ? 'offline' : 'red');
      if (!esRed(e)) { try { const { data } = await sb().auth.getSession(); if (!data.session) S.error = 'sesion'; } catch (x) {} }
    } finally {
      S.syncing = false; flushing = null;
      if (S.error === 'sesion') render();
      else if (cambioDatos || antes !== S.queue.length + '|' + S.error) refrescar();
      else renderStatus();
      if (S.recargarLuego) { S.recargarLuego = false; flush(true); }
      else if (S.queue.length && (!S.error || S.error.startsWith('rechazo'))) flush();
    }
  })();
  return flushing;
}
window.addEventListener('online', () => flush());
let mesBase = mesActual();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  // Si cambió el mes mientras la app estaba en segundo plano, paso al mes nuevo (si estabas mirando el mes en curso).
  const hoy = mesActual(); if (hoy !== mesBase) { if (S.mes === mesBase) S.mes = hoy; mesBase = hoy; render(); }
  flush();
});
