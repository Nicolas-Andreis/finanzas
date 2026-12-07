'use strict';
// Cálculos del mes: índice de movimientos y presupuesto, resumen (balance, para gastar), cuotas y tarjetas.
// Sin HTML: se prueban con tests/calculos.test.js.

/* ---------- cálculos ---------- */
const idx = { dirty: true };
function reindex() {
  if (!idx.dirty) return;
  const d = S.data;
  idx.cat = Object.fromEntries(d.categorias.map((c) => [c.id, c]));
  idx.plan = {}; idx.real = {}; idx.months = new Set(); idx.movMes = {}; idx.tarj = {};
  // En avanzado, lo pagado con tarjeta cuenta en el mes en que vence el resumen. En básico, el día de la compra.
  const TJ = idx.tj = avanzado() ? Object.fromEntries((d.tarjetas || []).map((t) => [t.id, t])) : {};
  idx.pnota = {};
  d.presupuesto.forEach((p) => { const k = p.mes + '|' + p.categoria; idx.plan[k] = (idx.plan[k] || 0) + (+p.monto || 0); idx.months.add(p.mes); if (p.nota) idx.pnota[k] = p.nota; });
  d.movimientos.forEach((m) => {
    const mes = m.fecha.slice(0, 7); const k = mes + '|' + m.categoria;
    (idx.movMes[mes] = idx.movMes[mes] || []).push(m);
    const t = m.tipo === 'gasto' && m.tarjeta ? TJ[m.tarjeta] : null;
    if (t) { // con tarjeta: cuenta en el mes en que vence el resumen, repartido en cuotas
      const n = Math.max(1, +m.cuotas || 1), v0 = venceResumen(t, m.fecha);
      for (let i = 0; i < n; i++) { const mm = mesSum(v0, i), monto = montoCuota(m.monto, n, i), kk = mm + '|' + m.categoria; idx.real[kk] = (idx.real[kk] || 0) + monto; (idx.tarj[mm] = idx.tarj[mm] || []).push({ m, t, i: i + 1, n, monto }); }
      return;
    }
    idx.real[k] = (idx.real[k] || 0) + (m.tipo === 'retiro' ? -m.monto : +m.monto);
  });
  idx.dirty = false;
}
// Lo que comprás hasta el día de cierre entra en ese resumen; después, en el siguiente. Si vence antes del día de cierre, vence el mes siguiente.
function venceResumen(t, fecha) {
  const dia = +fecha.slice(8, 10), mes = fecha.slice(0, 7);
  const cierra = dia > +t.cierre ? mesSum(mes, 1) : mes;
  return +t.vence > +t.cierre ? cierra : mesSum(cierra, 1);
}
const montoCuota = (total, n, i) => { const c = Math.round(total / n); return i < n - 1 ? c : total - c * (n - 1); };
const tarjetas = (conArch) => (S.data.tarjetas || []).filter((t) => conArch || !t.archivada);
// ¿Este gasto se cuenta por el resumen de la tarjeta (y no por el día de la compra)?
const porResumen = (m) => { reindex(); return !!(m.tipo === 'gasto' && m.tarjeta && idx.tj[m.tarjeta]); };
// Lo juntado en una categoría de ahorro, desde siempre (en dólares si la cuenta es en dólares).
function juntado(c) {
  const usd = c.moneda === 'USD';
  return S.data.movimientos.filter((m) => m.categoria === c.id).reduce((a, m) => a + (m.tipo === 'retiro' ? -1 : 1) * (usd ? +m.monto_usd || 0 : m.monto), 0);
}
const notaPlan = (mes, id) => { reindex(); return idx.pnota[mes + '|' + id] || ''; };
const cats = (tipo, conArch) => { reindex(); return S.data.categorias.filter((c) => (!tipo || c.tipo === tipo) && (conArch || !c.archivada)).sort((a, b) => (a.orden || 0) - (b.orden || 0)); };
const plan = (mes, id) => { reindex(); return idx.plan[mes + '|' + id] || 0; };
const real = (mes, id) => { reindex(); return idx.real[mes + '|' + id] || 0; };
const movsMes = (mes) => { reindex(); return idx.movMes[mes] || []; };
const catOf = (id) => { reindex(); return idx.cat[id] || { id, nombre: 'Sin categoría', tipo: 'gasto', grupo: 'variable', color: '#A3A9B4', icono: 'dot' }; };
const esFijo = (c) => c.grupo === 'fijo' || c.grupo === 'cuota';
const difMeses = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
// Si la cuota tiene cargado "cuota N de T en el mes X", calcula en qué cuota vas en cualquier mes y cuándo termina.
function cuotaInfo(c, mes) {
  const n0 = +c.cuota_n, t = +c.cuota_total, m0 = String(c.cuota_mes || '').slice(0, 7);
  if (c.grupo !== 'cuota' || !n0 || !t || !/^\d{4}-\d{2}$/.test(m0)) return null;
  const n = n0 + difMeses(m0, mes || mesActual());
  return { n, t, fin: mesSum(m0, t - n0), activa: n >= 1 && n <= t };
}

function resumen(mes) {
  const r = { ingPlan: 0, ingReal: 0, ingEff: 0, gasPlan: 0, gasReal: 0, fijPlan: 0, fijReal: 0, fijEff: 0, varPlan: 0, varReal: 0, ahoPlan: 0, ahoReal: 0, dep: 0, ret: 0 };
  S.data.categorias.forEach((c) => {
    const p = plan(mes, c.id), x = real(mes, c.id);
    if (c.tipo === 'ingreso') { r.ingPlan += p; r.ingReal += x; r.ingEff += Math.max(p, x); }
    else if (c.tipo === 'gasto') {
      r.gasPlan += p; r.gasReal += x;
      if (esFijo(c)) { r.fijPlan += p; r.fijReal += x; r.fijEff += Math.max(p, x); } else { r.varPlan += p; r.varReal += x; }
    } else { r.ahoPlan += p; r.ahoReal += x; if (p > 0) r.dep += p; else r.ret -= p; }
  });
  const hayAho = movsMes(mes).some((m) => m.tipo === 'ahorro' || m.tipo === 'retiro');
  r.ahoEff = hayAho ? r.ahoReal : r.ahoPlan;
  r.libre = r.ingEff - r.fijEff - r.ahoEff - r.varReal; // contando lo que falta cobrar
  r.libreCobrado = r.ingReal - r.fijEff - r.ahoEff - r.varReal; // solo con lo ya cobrado
  r.noCobrado = Math.max(0, r.ingEff - r.ingReal);
  r.resultadoPlan = r.ingPlan - r.gasPlan - r.ahoPlan;
  r.cierreReal = r.ingReal - r.gasReal - r.ahoReal;
  return r;
}
function estadoCat(c, mes) {
  const p = plan(mes, c.id), x = real(mes, c.id);
  if (!p && !x) return { st: 'none', p, x, pct: 0 };
  if (!p) return { st: 'noplan', p, x, pct: 0, note: 'Sin presupuesto cargado' };
  const pct = x / p * 100;
  if (esFijo(c) && x > 0) {
    if (x > p * 1.02) return { st: 'over', p, x, pct: 100, note: '✓ Pagado · ' + fmt(x - p) + ' más de lo previsto' };
    if (x >= p * 0.95) return { st: 'paid', p, x, pct: 100, note: '✓ Pagado' };
    return { st: 'ok', p, x, pct, note: 'Pagaste una parte · faltan ' + fmt(p - x) };
  }
  if (x > p * 1.02) return { st: 'over', p, x, pct: 100, note: '⚠ Te pasaste ' + fmt(x - p) };
  if (x >= p * 0.98) return { st: 'paid', p, x, pct: 100, note: '✓ Completo' }; // llegó al tope: va con los pagados
  if (pct >= 80) return { st: 'warn', p, x, pct, note: 'Cerca del límite · quedan ' + fmt(p - x) };
  return { st: 'ok', p, x, pct, note: 'Te quedan ' + fmt(p - x) };
}
const ST_COLOR = { noplan: 'var(--line3)', ok: 'var(--tx2)', paid: 'var(--ok)', warn: 'var(--warn)', over: 'var(--over-bar)', none: 'var(--line3)' };
const ST_TEXT = { noplan: 'var(--mut)', ok: 'var(--mut)', paid: 'var(--ok)', warn: 'var(--warn)', over: 'var(--over)', none: 'var(--mut)' };
function mesesPlan() { reindex(); const a = [...idx.months]; a.push(mesActual()); return [...new Set(a)].sort(); }
function alertasDatos() {
  const out = [];
  cats('gasto').filter((c) => c.id !== 'extras').forEach((c) => {
    const vals = mesesPlan().map((m) => [m, plan(m, c.id)]).filter(([, v]) => v > 0);
    if (vals.length < 4) return;
    const s = vals.map(([, v]) => v).sort((a, b) => a - b); const med = s[Math.floor(s.length / 2)];
    vals.forEach(([m, v]) => { if (v > med * 3) out.push({ mes: m, c, v, med }); });
  });
  return out;
}
function frecuencias() {
  const f = {}; const desde = mesSum(mesActual(), -2);
  S.data.movimientos.forEach((m) => { if (m.fecha.slice(0, 7) >= desde && !esFijo(catOf(m.categoria))) f[m.categoria] = (f[m.categoria] || 0) + 1; });
  return f;
}
