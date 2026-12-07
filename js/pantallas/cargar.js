'use strict';
// Cargar y editar un movimiento.

/* ---------- cargar / editar ---------- */
function abrirCargar(mov) {
  S.f.cargarAnim = true;
  clearTimeout(S.toastT); S.toast = null; renderToast();
  const m = mov || {};
  const tipo = m.tipo || S.f.ultimoTipo || 'gasto';
  S.f.cargar = { id: m.id || null, tipo, amt: m.monto ? amtDe(+m.monto) : '0', cat: m.categoria || null, fecha: m.fecha || hoyISO(), nota: m.nota || '', mas: false, tarjeta: m.tarjeta || null, cuotas: +m.cuotas || 1, usd: m.monto_usd ? String(m.monto_usd).replace('.', ',') : '' };
  if (!S.f.cargar.cat) S.f.cargar.cat = defaultCat(tipo);
  renderLayer();
}
function defaultCat(tipo) {
  const t = tipo === 'retiro' ? 'ahorro' : tipo; const f = frecuencias();
  const cs = cats(t).sort((a, b) => (t === 'gasto' ? esFijo(a) - esFijo(b) : 0) || (f[b.id] || 0) - (f[a.id] || 0) || a.orden - b.orden);
  return cs[0] ? cs[0].id : null;
}
function vCargar() {
  const F = S.f.cargar, amt = amtNum(F.amt);
  const acc = { gasto: 'var(--gas)', ingreso: 'var(--ing)', ahorro: 'var(--aho)', retiro: 'var(--aho)' }[F.tipo];
  const accBtn = { gasto: 'var(--gas-btn)', ingreso: 'var(--ing-btn)', ahorro: 'var(--aho-btn)', retiro: 'var(--aho-btn)' }[F.tipo];
  const tipoCat = F.tipo === 'retiro' ? 'ahorro' : F.tipo;
  const f = frecuencias();
  const todas = cats(tipoCat).sort((a, b) => (tipoCat === 'gasto' ? esFijo(a) - esFijo(b) : 0) || (f[b.id] || 0) - (f[a.id] || 0) || (a.orden - b.orden));
  let vis = todas.slice(0, todas.length > 8 ? 7 : 8);
  if (F.cat && !vis.some((c) => c.id === F.cat) && todas.length > 8) vis = [catOf(F.cat), ...vis.slice(0, 6)];
  const mesF = F.fecha.slice(0, 7);
  let hintA = '', hintB = '', hc = 'var(--tx)';
  const c = F.cat ? catOf(F.cat) : null;
  const A = avanzado();
  const tjF = A && F.tipo === 'gasto' && F.tarjeta && f2() ? tarjetas(true).find((t) => t.id === F.tarjeta) : null;
  const usdCat = A && c && (F.tipo === 'ahorro' || F.tipo === 'retiro') && c.moneda === 'USD' && f2();
  if (c && tjF) {
    const v = venceResumen(tjF, F.fecha), n = F.cuotas || 1;
    hintA = `${tjF.nombre}: va al resumen que vence el ${tjF.vence} de ${MESES[+v.slice(5) - 1]}`;
    hintB = amt && n > 1 ? `${n} × ${fmt(montoCuota(amt, n, 0))}` : ''; hc = 'var(--tx2)';
  } else if (c && F.tipo === 'gasto' && !A) {
    const x = real(mesF, c.id) - (F.id ? (S.data.movimientos.find((m) => m.id === F.id) || {}).monto || 0 : 0);
    hintA = `${c.nombre} en ${MESES[+mesF.slice(5) - 1]}`; hintB = amt ? 'Va a quedar en ' + fmt(x + amt) : 'Llevás ' + fmt(x); hc = 'var(--tx2)';
  } else if (c && F.tipo === 'gasto') {
    const p = plan(mesF, c.id), x = real(mesF, c.id) - (F.id ? (S.data.movimientos.find((m) => m.id === F.id) || {}).monto || 0 : 0);
    const left = p - x, after = left - amt;
    hintA = p ? (left >= 0 ? `${c.nombre}: te quedan ${fmt(left)}` : `${c.nombre}: ya te pasaste ${fmt(-left)}`) : `${c.nombre}: sin presupuesto este mes`;
    hintB = p && amt ? (after >= 0 ? 'Después: ' + fmt(after) : 'Te pasás ' + fmt(-after)) : '';
    hc = after >= 0 ? 'var(--ok)' : 'var(--over)';
  } else if (c && F.tipo === 'ingreso') { hintA = 'Se suma a lo cobrado en ' + MESES[+mesF.slice(5) - 1]; hintB = A && plan(mesF, c.id) ? 'Proyectado: ' + fmt(plan(mesF, c.id)) : ''; hc = 'var(--ing)'; }
  else if (c && usdCat) { const acum = juntado(c) - (F.id ? (S.data.movimientos.find((m) => m.id === F.id) || {}).monto_usd * ((S.data.movimientos.find((m) => m.id === F.id) || {}).tipo === 'retiro' ? -1 : 1) || 0 : 0), u = parseFloat(String(F.usd).replace(',', '.')) || 0; hintA = u && amt ? 'Cotización: ' + fmt(Math.round(amt / u)) + ' por dólar' : (F.tipo === 'retiro' ? 'Sale de ' + c.nombre + ' y vuelve al mes' : 'Se aparta del mes y va a ' + c.nombre); hintB = 'Tenés: ' + fmtU(F.tipo === 'retiro' ? acum - u : acum + u); hc = 'var(--aho)'; }
  else if (c) { const acum = S.data.movimientos.filter((m) => m.categoria === c.id).reduce((a, m) => a + (m.tipo === 'retiro' ? -m.monto : m.monto), 0); hintA = F.tipo === 'retiro' ? 'Sale de ' + c.nombre + ' y vuelve al mes' : 'Se aparta del mes y va a ' + c.nombre; hintB = 'Registrado: ' + fmt(F.tipo === 'retiro' ? acum - amt : acum + amt); hc = 'var(--aho)'; }
  const tipos = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['ahorro', 'Ahorro']];
  const isAho = F.tipo === 'ahorro' || F.tipo === 'retiro';
  const empty = amt === 0;
  const fechaLbl = F.fecha === hoyISO() ? 'Hoy' : (() => { const d = new Date(F.fecha + 'T12:00'); return DIAS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); })();
  const anim = S.f.cargarAnim ? ' enter' : ''; S.f.cargarAnim = false;
  return `<div class="full${anim}" role="dialog" aria-modal="true" aria-label="Cargar movimiento"><div class="page" style="padding-bottom:0;gap:8px;padding-top:calc(12px + var(--safe-t));min-height:100dvh">
    <div class="row" style="gap:12px"><button class="iconbtn" data-act="cerrarCargar" aria-label="Cerrar">${svg('x', 20, 'currentColor', 2)}</button>
      <div class="seg" style="flex:1;grid-template-columns:repeat(3,1fr)">${tipos.map(([id, l]) => `<button class="${(id === F.tipo || (id === 'ahorro' && isAho)) ? 'on' : ''}" style="${(id === F.tipo || (id === 'ahorro' && isAho)) ? 'color:' + acc : ''}" data-act="tipo" data-v="${id}">${l}</button>`).join('')}</div></div>
    ${F.id ? '<span class="lbl" style="text-align:center">Editando movimiento</span>' : ''}
    <div class="col" style="align-items:center;gap:2px;padding-top:4px"><span class="lbl">${F.tipo === 'gasto' ? '¿Cuánto gastaste?' : F.tipo === 'ingreso' ? '¿Cuánto cobraste?' : F.tipo === 'retiro' ? '¿Cuánto retirás?' : '¿Cuánto apartás?'}</span>
      <span class="num" style="font-size:40px;line-height:1.1;font-weight:700;color:${empty && !String(F.amt).includes(',') ? 'var(--dis)' : acc}">$ ${amtTxt(F.amt)}</span>
      <button class="chip" style="height:28px;font-size:12px;padding:0 12px;margin-top:4px;background:var(--sunk);color:var(--tx2)" data-act="pegarMonto" aria-label="Pegar un monto copiado">${svg('paste', 13, 'currentColor', 2)}Pegar monto copiado</button></div>
    ${isAho ? `<div class="seg" style="grid-template-columns:1fr 1fr"><button class="${F.tipo === 'ahorro' ? 'on' : ''}" data-act="tipo" data-v="ahorro">Apartar</button><button class="${F.tipo === 'retiro' ? 'on' : ''}" data-act="tipo" data-v="retiro">Retirar</button></div>` : ''}
    <div class="row" style="gap:8px">
      <label class="chip" style="position:relative;height:38px;border-radius:10px">${svg('cal', 14, 'currentColor', 2)}${fechaLbl}<input type="date" data-in="fecha" value="${F.fecha}" max="${hoyISO()}" style="position:absolute;inset:0;opacity:0" aria-label="Fecha"></label>
      <label style="flex:1;display:flex;align-items:center;background:var(--card);border-radius:10px;padding:0 12px;height:38px"><input data-in="nota" value="${esc(F.nota)}" placeholder="Nota (opcional)" maxlength="200" aria-label="Nota" style="background:none;border:0;outline:0;width:100%;font-size:16px"></label>
    </div>
    ${F.mas ? `<div class="card list" style="padding:2px 14px;max-height:300px;overflow:auto">${todas.map((x) => `<button class="item" data-act="cat" data-id="${x.id}">${catIcon(x, 30)}<span style="flex:1;font-size:14px;font-weight:${x.id === F.cat ? 700 : 500}">${esc(x.nombre)}</span>${x.id === F.cat ? svg('check', 18, 'var(--ok)', 2.4) : ''}</button>`).join('')}<button class="item" data-act="nuevaCatCargar" data-v="${tipoCat}" style="color:var(--tx2)"><span style="width:30px;height:30px;border-radius:10px;border:1px dashed var(--line3);display:flex;align-items:center;justify-content:center;flex:none">${svg('plus', 16, 'currentColor', 2.2)}</span><span style="flex:1;font-size:14px;font-weight:500">Crear otra categoría</span></button></div>`
    : `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${vis.map((x) => `<button class="cat ${x.id === F.cat ? 'on' : ''}" style="${x.id === F.cat ? 'border-color:' + acc : ''}" data-act="cat" data-id="${x.id}">${svg(x.icono, 18, x.id === F.cat ? col(x.color) : 'var(--mut2)')}<span>${esc(x.nombre)}</span></button>`).join('')}${todas.length > 8 ? `<button class="cat" data-act="mas">${svg('more', 18, 'var(--mut2)', 2.4)}<span>Más</span></button>` : todas.length ? `<button class="cat" data-act="nuevaCatCargar" data-v="${tipoCat}" style="border-style:dashed">${svg('plus', 18, 'var(--mut2)', 2.4)}<span>Nueva</span></button>` : ''}</div>`}
    ${!todas.length ? `<div class="note">${svg('info', 16)}<span>No tenés categorías de este tipo.</span></div><button class="btn sec" style="height:44px;font-size:14px;color:var(--tx)" data-act="nuevaCatCargar" data-v="${tipoCat}">${svg('plus', 16, 'currentColor', 2.4)}Crear categoría</button>` : ''}
    ${A && F.tipo === 'gasto' && f2() && tarjetas().length ? `<div class="col" style="gap:6px"><div class="row" style="gap:6px;overflow-x:auto;scrollbar-width:none">${[{ id: '', nombre: 'Efectivo o débito' }, ...tarjetas()].map((t) => `<button class="chip ${(F.tarjeta || '') === t.id ? 'on' : ''}" style="height:32px;padding:0 11px;font-size:13px;flex:none" data-act="pagoCon" data-v="${t.id}">${t.id ? `<i style="width:8px;height:8px;border-radius:50%;background:${col(t.color)}"></i>` : ''}${esc(t.nombre)}</button>`).join('')}</div>
      ${F.tarjeta ? `<div class="row" style="gap:6px;overflow-x:auto;scrollbar-width:none"><span class="lbl" style="flex:none">Cuotas</span>${[1, 3, 6, 9, 12, 18].map((n) => `<button class="chip ${F.cuotas === n ? 'on' : ''}" style="height:30px;padding:0 11px;font-size:13px;flex:none" data-act="cuotasCon" data-v="${n}">${n === 1 ? '1 pago' : n}</button>`).join('')}</div>` : ''}</div>` : ''}
    ${usdCat ? `<label style="display:flex;align-items:center;gap:8px;background:var(--card);border-radius:10px;padding:0 12px;height:40px"><span class="lbl" style="flex:none">${F.tipo === 'retiro' ? 'Dólares que vendés' : 'Dólares que comprás'}</span><input data-in="usd" inputmode="decimal" class="num" value="${esc(F.usd)}" placeholder="US$ 0" aria-label="Dólares" style="background:none;border:0;outline:0;flex:1;min-width:0;text-align:right;font-size:16px;font-weight:600"></label>` : ''}
    ${hintA ? `<div class="between" style="background:var(--sunk);border:1px solid var(--line);border-radius:14px;padding:10px 14px;min-height:44px"><span style="font-size:12px;color:var(--mut)">${esc(hintA)}</span><span class="num" style="font-size:14px;font-weight:600;color:${hc};white-space:nowrap">${esc(hintB)}</span></div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:auto">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => `<button class="key" data-act="key" data-k="${k}" aria-label="${k}">${k}</button>`).join('')}
      <div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${[',', '0', '000', '⌫'].map((k) => `<button class="key" data-act="key" data-k="${k}" aria-label="${k === '⌫' ? 'Borrar' : k === ',' ? 'Coma para centavos' : k}">${k}</button>`).join('')}</div></div>
    <div class="savebar row" style="gap:8px">${F.id ? `<button class="btn sec" style="width:auto;padding:0 18px;color:var(--over)" data-act="borrarDesdeCargar">Borrar</button>` : ''}
    <button class="btn ${empty || !F.cat ? 'dis' : ''}" style="${empty || !F.cat ? '' : 'background:' + accBtn + ';color:var(--on-acc)'}" data-act="guardarMov">${empty ? 'Ingresá un monto' : !F.cat ? 'Elegí una categoría' : (F.id ? 'Guardar cambios' : 'Guardar ' + (F.tipo === 'retiro' ? 'retiro' : F.tipo))}</button></div>
  </div></div>`;
}
function guardarMov() {
  const F = S.f.cargar, amt = amtNum(F.amt);
  if (!amt || !F.cat) return;
  const mov = { id: F.id || uid(), fecha: F.fecha, tipo: F.tipo, categoria: F.cat, monto: amt, nota: F.nota.trim() };
  const c = catOf(F.cat);
  if (f2()) {
    if (F.tipo === 'gasto' && F.tarjeta) { mov.tarjeta = F.tarjeta; mov.cuotas = F.cuotas > 1 ? F.cuotas : null; }
    const u = parseFloat(String(F.usd).replace(',', '.'));
    // En básico no se piden los dólares; si el movimiento ya los tenía, se conservan.
    if ((F.tipo === 'ahorro' || F.tipo === 'retiro') && c.moneda === 'USD') { if (!(u > 0) && avanzado()) { toast('Poné cuántos dólares'); return; } if (u > 0) mov.monto_usd = Math.round(u * 100) / 100; }
  }
  const sign = F.tipo === 'gasto' || F.tipo === 'retiro' ? '−' : '+';
  const prev = F.id ? { ...S.data.movimientos.find((m) => m.id === F.id) } : null;
  S.f.ultimoTipo = F.tipo === 'retiro' ? 'ahorro' : F.tipo;
  S.f.cargar = null;
  try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
  if (prev) { enqueue({ a: 'editarMov', mov }); toast('Cambios guardados', () => enqueue({ a: 'editarMov', mov: prev })); }
  else { enqueue({ a: 'agregarMov', mov }); toast(`Guardado · ${c.nombre} ${sign} ${fmt(amt)}${mov.tarjeta ? ' · ' + (tarjetas(true).find((t) => t.id === mov.tarjeta) || {}).nombre + (mov.cuotas ? ' en ' + mov.cuotas + ' cuotas' : '') : ''}${mov.monto_usd ? ' · ' + fmtU(mov.monto_usd) : ''}`, () => enqueue({ a: 'borrarMov', id: mov.id })); }
  if (avanzado()) preguntarFijo(mov, prev);
}
// Gasto fijo pagado con un monto distinto al planificado: preguntar si cambió el monto, para que el plan quede al día.
function preguntarFijo(mov, prev) {
  const c = catOf(mov.categoria), mes = mov.fecha.slice(0, 7);
  if (mov.tipo !== 'gasto' || c.grupo !== 'fijo' || mov.tarjeta) return;
  const p = plan(mes, c.id), x = real(mes, c.id);
  if (!(p > 0) || !(x > 0) || Math.abs(x - p) < 1) return;
  if (prev && prev.categoria === mov.categoria && prev.monto === mov.monto && prev.fecha.slice(0, 7) === mes) return;
  S.f.fijo = { id: c.id, mes, p, x };
  S.sheet = () => {
    const F = S.f.fijo, n = esc(catOf(F.id).nombre), menos = F.x < F.p;
    const op = (act, tit, sub, pri) => `<button class="col" style="gap:2px;padding:12px 14px;border-radius:14px;text-align:left;background:${pri ? 'var(--info-bg)' : 'var(--sunk)'};border:1px solid ${pri ? 'var(--info-tx)' : 'var(--line)'}" data-act="${act}"><span style="font-size:14px;font-weight:600">${tit}</span><span style="font-size:12px;color:var(--mut);line-height:1.4">${sub}</span></button>`;
    return `<span class="grab"></span><h2 class="h2" style="font-size:17px;font-weight:700">¿Cambió el monto de ${n}?</h2>
      <span style="font-size:14px;color:var(--tx2);line-height:1.45">Planificaste <b class="num">${fmt(F.p)}</b> y pagaste <b class="num">${fmt(F.x)}</b> en ${esc(mesNombre(F.mes).toLowerCase())}.</span>
      <div class="col" style="gap:8px">
        ${op('fijoAdelante', `Sí, ahora es ${fmt(F.x)}`, 'Actualizo lo planificado de este mes en adelante.', true)}
        ${op('fijoMes', 'Solo este mes', 'Los meses que vienen quedan como estaban.')}
        ${menos ? op('closeSheet', 'Es un pago parcial, falta el resto', `Sigo guardando los ${fmt(F.p - F.x)} que faltan.`) : op('closeSheet', 'Dejarlo así', 'No cambio nada del plan.')}
      </div>`;
  };
  renderLayer();
}
function aplicarFijo(adelante) {
  const F = S.f.fijo; if (!F) return;
  const meses = adelante ? mesesPlan().filter((m) => m >= F.mes && plan(m, F.id) > 0) : [F.mes];
  const ops = [], vuelta = [];
  meses.forEach((m) => {
    const v = plan(m, F.id), n = m === F.mes ? F.x : Math.round(v * F.x / F.p), t = ops[ops.length - 1];
    vuelta.push({ a: 'fijarPresupuesto', categoria: F.id, monto: v, desde: m, hasta: m, nota: notaPlan(m, F.id) });
    if (t && t.monto === n && mesSum(t.hasta, 1) === m) t.hasta = m; else ops.push({ a: 'fijarPresupuesto', categoria: F.id, monto: n, desde: m, hasta: m });
  });
  S.sheet = null; S.f.fijo = null;
  enqueue(...ops);
  toast(adelante ? `Listo: ${catOf(F.id).nombre} ahora es ${fmt(F.x)}` : 'Listo: actualicé solo este mes', () => enqueue(...vuelta));
}
function borrarMov(id) {
  const m = S.data.movimientos.find((x) => x.id === id); if (!m) return;
  const copia = { ...m };
  enqueue({ a: 'borrarMov', id });
  toast(`Borraste "${m.nota || catOf(m.categoria).nombre}"`, () => enqueue({ a: 'agregarMov', mov: copia }));
}
