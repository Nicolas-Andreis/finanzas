'use strict';
// Plan de un mes: cuánto pensás cobrar, gastar y ahorrar (solo modo avanzado).

/* ---------- plan de un mes ---------- */
// Base para un mes sin plan: los fijos y las cuotas vigentes, con su último monto cargado.
function baseFijos(m) {
  const out = {}, prev = [...idx.months].filter((x) => x < m).sort();
  cats(null).filter((c) => c.grupo === 'fijo' || (c.grupo === 'cuota' && (finCuota(c) || '') >= m)).forEach((c) => {
    for (let i = prev.length - 1; i >= 0; i--) { const v = plan(prev[i], c.id); if (v) { out[c.id] = v; break; } }
  });
  return out;
}
function sheetMes(m) {
  reindex();
  const lista = cats(null, true).filter((c) => !c.archivada || plan(m, c.id) !== 0);
  const vals = {}, orig = {}, neg = {}, tipo = {}, vis = [];
  lista.forEach((c) => { vals[c.id] = orig[c.id] = plan(m, c.id); neg[c.id] = orig[c.id] < 0; tipo[c.id] = c.tipo; if (orig[c.id] !== 0) vis.push(c.id); });
  let base = false;
  if (!vis.length) { const b = baseFijos(m); Object.keys(b).forEach((id) => { if (id in vals) { vals[id] = b[id]; neg[id] = b[id] < 0; vis.push(id); } }); base = vis.length > 0; }
  S.f.pm = { m, lista, vals, orig, neg, tipo, vis, base, nuevas: [], agregar: false, nn: { nombre: '', tipo: 'gasto', monto: '' } };
  S.sheet = sheetMesHtml;
  renderLayer();
}
function sheetMesHtml() {
  const P = S.f.pm, m = P.m, todas = P.lista.concat(P.nuevas);
  const fila = (c) => { const v = P.vals[c.id], ci = cuotaInfo(c, m); return `<div class="item" style="padding:8px 0;gap:10px">${catIcon(c, 30)}<button class="col" data-act="pmAj" data-id="${c.id}" style="flex:1;min-width:0;gap:1px;text-align:left" aria-label="Sumar o restar a ${esc(c.nombre)}"><span style="font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${esc(c.nombre)}</span><span class="lbl">${ci && ci.activa ? `Cuota ${ci.n} de ${ci.t} · ` : ''}± sumar o restar</span></button>${c.tipo === 'ahorro' ? `<button data-act="pmSigno" data-id="${c.id}" class="chip" style="height:30px;padding:0 10px;font-size:12px;background:var(--sunk)">${P.neg[c.id] ? 'Saco' : 'Aparto'}</button>` : ''}<input data-pm="${c.id}" inputmode="numeric" class="num" value="${v ? fmtN(v) : ''}" placeholder="0" aria-label="Monto de ${esc(c.nombre)}" style="width:112px;text-align:right;background:var(--sunk);border:1px solid var(--line);border-radius:10px;padding:9px 10px;font-weight:600;outline:0"><button data-act="pmQuitar" data-id="${c.id}" aria-label="Quitar ${esc(c.nombre)} de este mes" style="width:30px;height:36px;display:flex;align-items:center;justify-content:center;color:var(--mut2)">${svg('x', 16, 'currentColor', 2)}</button></div>${P.aj === c.id ? `<div class="row" style="gap:6px;padding:2px 0 10px 36px"><input data-pmajv inputmode="numeric" class="num" value="${P.ajv ? fmtN(+P.ajv) : ''}" placeholder="Monto" aria-label="Monto a sumar o restar" style="flex:1;min-width:0;max-width:140px;text-align:right;background:var(--sunk);border:1px solid var(--line3);border-radius:10px;padding:9px 10px;font-weight:600;outline:0"><button class="chip" style="height:36px;padding:0 11px;background:var(--sunk);color:var(--gas)" data-act="pmAjOk" data-s="-1">− Restar</button><button class="chip" style="height:36px;padding:0 11px;background:var(--sunk);color:var(--ing)" data-act="pmAjOk" data-s="1">+ Sumar</button></div>` : ''}`; };
  const grupo = (tipo, titulo) => { const cs = todas.filter((c) => c.tipo === tipo && P.vis.includes(c.id)); return cs.length ? `<div class="col" style="gap:6px"><span class="lbl">${titulo}</span><div class="card list" style="padding:0 6px 0 12px;border-radius:16px">${cs.map(fila).join('')}</div></div>` : ''; };
  const libres = todas.filter((c) => !c.archivada && !P.vis.includes(c.id));
  const agregar = P.agregar ? `<div class="card col" style="padding:14px;gap:12px">
      <div class="between"><span style="font-size:14px;font-weight:600">Agregar a ${esc(MESES[+m.slice(5) - 1])}</span><button data-act="pmAgregar" aria-label="Cerrar" style="color:var(--mut)">${svg('x', 16, 'currentColor', 2)}</button></div>
      ${libres.length ? `<span class="lbl" style="margin-top:-6px">Tocá una categoría y después poné el monto arriba, en su fila.</span><div class="row" style="flex-wrap:wrap;gap:6px">${libres.map((c) => `<button class="chip" style="height:32px;font-size:13px;background:var(--sunk);border:1px solid var(--line)" data-act="pmAdd" data-id="${c.id}"><i style="width:8px;height:8px;border-radius:3px;background:${col(c.color)}"></i>${esc(c.nombre)}</button>`).join('')}</div><span class="lbl">O creá una nueva</span>` : ''}
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 130px;gap:8px"><label class="fld"><span class="lbl">Nombre</span><input data-pmn="nombre" value="${esc(P.nn.nombre)}" placeholder="Ej. Regalo cumple" maxlength="60"></label><label class="fld"><span class="lbl">Monto</span><input data-pmn="monto" inputmode="numeric" class="num" value="${P.nn.monto ? fmtN(+P.nn.monto) : ''}" placeholder="0"></label></div>
      <div class="seg" style="grid-template-columns:repeat(3,1fr);background:var(--sunk)">${[['ingreso', 'Ingreso'], ['gasto', 'Gasto'], ['ahorro', 'Ahorro']].map(([k, l]) => `<button class="${P.nn.tipo === k ? 'on' : ''}" data-act="pmnTipo" data-v="${k}">${l}</button>`).join('')}</div>
      <button class="btn sec" style="height:44px;font-size:14px;color:var(--tx)" data-act="pmCrear">${svg('plus', 16, 'currentColor', 2.4)}Crear y agregar</button></div>`
    : `<button class="btn sec" style="height:46px;font-size:14px;color:var(--tx);border:1px dashed var(--line3);background:transparent" data-act="pmAgregar">${svg('plus', 16, 'currentColor', 2.4)}Agregar partida</button>`;
  return `<span class="grab"></span><div class="between"><h2 class="h2" style="font-size:16px;font-weight:700">Plan de ${esc(mesNombre(m))}</h2><button class="iconbtn" style="width:36px;height:36px;border-radius:12px;background:var(--raised);border:0" data-act="closeSheet" aria-label="Cerrar">${svg('x', 16, 'currentColor', 2.2)}</button></div>
    <div id="pmTot" class="card" style="padding:14px 16px;background:var(--hero)">${pmTotales()}</div>
    ${P.base ? `<div class="note">${svg('info', 16, 'var(--mut)', 2)}<span>Este mes no tenía plan: arranqué con tus ingresos y gastos fijos. Revisalos y tocá Guardar.</span></div>` : ''}
    ${grupo('ingreso', 'Ingresos')}${grupo('gasto', 'Gastos')}${grupo('ahorro', 'Ahorro')}
    ${!P.vis.length ? '<span style="font-size:14px;color:var(--mut);text-align:center;padding:8px 0">Este mes no tiene partidas.</span>' : ''}
    ${agregar}
    <span style="font-size:12px;color:var(--mut)">Tocá el nombre de una partida para sumarle o restarle un monto. En la compu también podés escribir "+20000" o "-5000" en el monto. Los cambios son solo para ${esc(mesNombre(m).toLowerCase())}. Para cambiar varios meses a la vez, editá la categoría en Ajustes.</span>
    <div class="row savebar" style="gap:8px"><button class="btn sec" style="width:auto;padding:0 16px;font-size:14px;white-space:nowrap" data-act="irMes" data-v="${m}">Ver mes</button><button class="btn pri" data-act="guardarMes">Guardar</button></div>`;
}
function pmTotales() {
  const P = S.f.pm; let ing = 0, gas = 0, aho = 0;
  P.vis.forEach((id) => { const t = P.tipo[id], v = P.vals[id] || 0; if (t === 'ingreso') ing += v; else if (t === 'gasto') gas += v; else aho += v; });
  const disp = ing - gas - aho, c = (l, v, k) => `<div class="col" style="gap:2px;min-width:0"><span class="lbl">${l}</span><span class="num" style="font-size:14px;font-weight:600;color:${k}">${fmt(v)}</span></div>`;
  return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${c('Ingresos', ing, 'var(--ing)')}${c('Gastos', gas, 'var(--gas)')}${c('Ahorro', aho, 'var(--aho)')}</div>
    <div class="between" style="border-top:1px solid var(--line);margin-top:10px;padding-top:10px"><span class="lbl">Disponible</span><span class="num" style="font-size:20px;font-weight:700;color:${disp < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(disp)}</span></div>`;
}
// "770000+50000" o "+50000" / "-5000" en un monto del plan: suma o resta (lo que empieza con signo se aplica al valor que había).
function pmExpr(el) {
  const P = S.f.pm, id = el.dataset.pm, raw = el.value.replace(/\./g, '').replace(/\s/g, '');
  if (!/[+\-]/.test(raw)) return;
  const t = raw.match(/[+\-]?\d+/g) || [];
  let tot = /^[+\-]/.test(raw) ? Math.abs(P.vals[id] || 0) : 0;
  t.forEach((x) => { tot += +x; });
  pmFijar(id, tot);
}
function pmFijar(id, abs) {
  const P = S.f.pm, v = Math.max(0, Math.min(9999999999, Math.round(abs)));
  P.vals[id] = v * (P.neg[id] ? -1 : 1);
  const i = document.querySelector(`[data-pm="${id}"]`); if (i) i.value = v ? fmtN(v) : '';
  const t = document.getElementById('pmTot'); if (t) t.innerHTML = pmTotales();
}
function pmEnfocar(id) { setTimeout(() => { const i = document.querySelector(`[data-pm="${id}"]`); if (i) { i.focus(); i.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 60); }
function pmCrear() {
  const P = S.f.pm, nombre = P.nn.nombre.trim();
  if (!nombre) { toast('Poné un nombre'); return; }
  const id = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + uid().slice(-4);
  const n = S.data.categorias.length + P.nuevas.length;
  P.nuevas.push({ id, nombre, tipo: P.nn.tipo, grupo: P.nn.tipo === 'ahorro' ? 'meta' : 'variable', color: SWATCHES[n % SWATCHES.length], icono: P.nn.tipo === 'ingreso' ? 'wallet' : P.nn.tipo === 'ahorro' ? 'piggy' : 'star', orden: n + 1, archivada: false, cuota_n: '', cuota_total: '', cuota_mes: '' });
  P.tipo[id] = P.nn.tipo; P.vals[id] = +P.nn.monto || 0; P.orig[id] = 0; P.neg[id] = false; P.vis.push(id);
  P.agregar = false; P.nn = { nombre: '', tipo: P.nn.tipo, monto: '' };
  renderLayer(); pmEnfocar(id);
}
function guardarMes() {
  const P = S.f.pm, ops = [];
  P.nuevas.forEach((c) => { if (P.vals[c.id]) ops.push({ a: 'guardarCat', cat: { ...c } }); });
  Object.keys(P.vals).forEach((id) => { const v = P.vis.includes(id) ? P.vals[id] || 0 : 0; if (v !== (P.orig[id] || 0)) ops.push({ a: 'fijarPresupuesto', categoria: id, monto: v, desde: P.m, hasta: P.m }); });
  S.sheet = null; S.f.pm = null;
  if (!ops.length) { renderLayer(); toast('No hubo cambios'); return; }
  enqueue(...ops); toast('Plan de ' + mesNombre(P.m).toLowerCase() + ' guardado');
}
