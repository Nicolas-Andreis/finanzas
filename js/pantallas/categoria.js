'use strict';
// Crear, editar, archivar y borrar una categoría.

// Borrar del todo una categoría archivada: solo si no tiene movimientos (para no perder historia).
function borrarCat(id) {
  const c = catOf(id), n = S.data.movimientos.filter((m) => m.categoria === id).length;
  if (n) { toast(`${c.nombre} tiene ${n} ${n === 1 ? 'movimiento' : 'movimientos'}: no se puede borrar`); return; }
  S.sheet = () => `<span class="grab"></span><h2 class="h2" style="font-size:16px">¿Borrar ${esc(c.nombre)}?</h2>
    <span style="font-size:14px;color:var(--tx2);line-height:1.45">Se borra para siempre, junto con lo que tenía planificado en cada mes. No se puede deshacer.</span>
    <div class="row" style="gap:8px"><button class="btn sec" data-act="closeSheet">Cancelar</button><button class="btn" style="background:var(--over);color:#fff" data-act="borrarCatOk" data-id="${esc(id)}">Borrar</button></div>`;
  renderLayer();
}
function borrarCatOk(id) {
  const c = catOf(id), ms = mesesPlan().filter((m) => plan(m, id) !== 0), ops = [];
  if (ms.length) ops.push({ a: 'fijarPresupuesto', categoria: id, monto: 0, desde: ms[0], hasta: ms[ms.length - 1] });
  ops.push({ a: 'borrarCat', id });
  S.sheet = null; enqueue(...ops); toast(c.nombre + ' borrada');
}
function mesesGrilla() { const a = mesActual(); return mesesEntre(a, mesSum(a, 23)); }
function sheetCat(id, tipoNuevo) {
  const c = id ? { ...catOf(id) } : { id: '', nombre: '', tipo: tipoNuevo || S.f.catTab || 'gasto', grupo: 'variable', color: SWATCHES[4], icono: 'star', orden: 999, archivada: false };
  const mes = mesActual();
  const montoIni = id ? Math.abs(plan(mes, id) || (c.grupo === 'cuota' && mesesPlan().find((m) => m >= mes && plan(m, id) > 0) ? plan(mesesPlan().find((m) => m >= mes && plan(m, id) > 0), id) : 0)) : 0;
  S.f.ce = { c, monto: montoIni ? String(montoIni) : '', montoTocado: false, tocado: false, modo: c.grupo === 'fijo' ? 'adelante' : 'rango', desde: mes, hasta: mes,
    sel: id ? mesesGrilla().filter((m) => plan(m, id) !== 0) : [], cn: c.cuota_n ? String(cuotaInfo(c, mes) ? cuotaInfo(c, mes).n : c.cuota_n) : '', ct: c.cuota_total ? String(c.cuota_total) : '', cm: mes, paraCargar: !!tipoNuevo };
  S.sheet = () => {
    const E = S.f.ce, C = E.c, A = avanzado();
    const grupos = C.tipo === 'gasto' ? [['fijo', 'Fijo'], ['variable', 'Variable'], ['cuota', 'Cuota']] : C.tipo === 'ingreso' ? [['fijo', 'Fijo'], ['variable', 'Variable']] : [['meta', 'Meta']];
    const modos = [['rango', 'Rango'], ['adelante', 'En adelante'], ['meses', 'Elegir meses']];
    const ayuda = E.modo === 'rango' ? 'Pone ese monto en cada mes del rango. 0 = sin monto.' : E.modo === 'adelante' ? `Pone ese monto todos los meses desde ${esc(mesNombre(E.desde).toLowerCase())} en adelante.` : 'Tildá los meses que llevan este monto. Los que destildes quedan sin monto.';
    return `<span class="grab"></span><div class="between"><h2 class="h2" style="font-size:16px;font-weight:700">${C.id ? 'Editar categoría' : 'Nueva categoría'}</h2><button class="iconbtn" style="width:36px;height:36px;border-radius:12px;background:var(--raised);border:0" data-act="closeSheet" aria-label="Cerrar">${svg('x', 16, 'currentColor', 2.2)}</button></div>
    <label class="fld"><span class="lbl">Nombre</span><input data-ce="nombre" value="${esc(C.nombre)}" placeholder="Ej. Gimnasio" maxlength="60"></label>
    ${!A ? '' : `<div class="col" style="gap:8px"><span class="lbl">Tipo</span><div class="seg" style="grid-template-columns:repeat(${grupos.length},1fr);background:var(--sunk)">${grupos.map(([k, l]) => `<button class="${C.grupo === k ? 'on' : ''}" data-act="ceGrupo" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${C.grupo === 'cuota' && C.tipo === 'gasto' ? `<div class="col" style="gap:8px"><span class="lbl">Cuotas</span>
      <div style="display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:8px"><label class="fld"><span class="lbl">Voy por la</span><input data-ce="cn" inputmode="numeric" value="${esc(E.cn)}" placeholder="3" class="num"></label><label class="fld"><span class="lbl">De</span><input data-ce="ct" inputmode="numeric" value="${esc(E.ct)}" placeholder="6" class="num"></label><label class="fld"><span class="lbl">Valor de la cuota</span><input data-ce="monto" inputmode="numeric" value="${E.monto ? fmtN(+E.monto) : ''}" placeholder="$ 0" class="num"></label></div>
      <label class="fld"><span class="lbl">Mes de esa cuota</span><input type="month" data-ce="cm" value="${E.cm}"></label>
      <div id="cuotaRes" class="note" style="background:var(--info-bg);border:1px solid var(--info-bd)">${cuotaResumen()}</div></div>` : `<div class="col" style="gap:8px"><span class="lbl">Monto proyectado por mes${E.modo !== 'meses' ? ' en ' + esc(mesNombre(E.desde).toLowerCase()) : ''}</span>
      <label class="fld"><input data-ce="monto" inputmode="numeric" value="${E.monto ? fmtN(+E.monto) : ''}" placeholder="$ 0" class="num"></label>
      <div class="seg" style="grid-template-columns:repeat(3,1fr);background:var(--sunk)">${modos.map(([k, l]) => `<button class="${E.modo === k ? 'on' : ''}" data-act="ceModo" data-v="${k}">${l}</button>`).join('')}</div>
      ${E.modo === 'rango' ? `<div class="grid2"><label class="fld"><span class="lbl">Desde</span><input type="month" data-ce="desde" value="${E.desde}"></label><label class="fld"><span class="lbl">Hasta</span><input type="month" data-ce="hasta" value="${E.hasta}"></label></div>`
        : E.modo === 'adelante' ? `<label class="fld"><span class="lbl">Desde</span><input type="month" data-ce="desde" value="${E.desde}"></label>`
        : `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${mesesGrilla().map((m) => { const on = E.sel.includes(m), p = C.id ? plan(m, C.id) : 0; return `<button data-act="ceMes" data-v="${m}" aria-pressed="${on}" style="height:48px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:12px;font-weight:600;background:${on ? 'var(--ok-bg)' : 'var(--sunk)'};border:1px solid ${on ? 'var(--ok-bd)' : 'var(--line)'};color:${on ? 'var(--ok)' : 'var(--mut)'}">${esc(mesNombre(m, true))}<span class="num" style="font-size:11px;font-weight:500;color:var(--mut)">${p ? fmtK(p) : '—'}</span></button>`; }).join('')}</div>`}
      <span style="font-size:12px;color:var(--mut)">${ayuda}</span></div>`}`}
    ${A && C.tipo === 'ahorro' && f2() ? `<div class="col" style="gap:8px"><span class="lbl">Moneda</span><div class="seg" style="grid-template-columns:1fr 1fr;background:var(--sunk)">${[['ARS', 'Pesos'], ['USD', 'Dólares']].map(([k, l]) => `<button class="${(C.moneda || 'ARS') === k ? 'on' : ''}" data-act="ceMoneda" data-v="${k}">${l}</button>`).join('')}</div>
      ${C.moneda === 'USD' ? `<span style="font-size:12px;color:var(--mut);line-height:1.4">Al apartar vas a poner los pesos que salen del mes y los dólares que compraste.${C.id && S.data.movimientos.some((m) => m.categoria === C.id && !m.monto_usd) ? ' Lo que ya cargaste antes queda sin dólares: editalo si querés sumarlo.' : ''}</span>` : ''}
      <label class="fld"><span class="lbl">Meta de ahorro${C.moneda === 'USD' ? ' en dólares' : ''} (opcional)</span><input data-ce="objetivo" inputmode="numeric" class="num" value="${C.objetivo ? fmtN(+C.objetivo) : ''}" placeholder="${C.moneda === 'USD' ? 'US$ 0' : '$ 0'}"></label></div>` : ''}
    <div class="col" style="gap:8px"><span class="lbl">Color e ícono</span><div class="row" style="gap:8px;flex-wrap:wrap">${SWATCHES.map((h) => `<button data-act="ceColor" data-v="${h}" aria-label="Color ${h}" style="width:30px;height:30px;border-radius:10px;background:${col(h)};box-shadow:0 0 0 ${C.color === h ? 3 : 0}px var(--tx)"></button>`).join('')}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${ICON_NAMES.map((n) => `<button data-act="ceIcon" data-v="${n}" aria-label="Ícono ${n}" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${C.icono === n ? tint(C.color) : 'var(--sunk)'};border:1px solid ${C.icono === n ? C.color : 'transparent'};color:${C.icono === n ? C.color : 'var(--mut2)'}">${svg(n, 18)}</button>`).join('')}</div></div>
    <div class="row" style="gap:10px">${C.id ? `<button class="btn sec" style="width:auto;padding:0 16px" data-act="archivarCat" data-id="${C.id}">${svg('archive', 16, 'currentColor', 2)}Archivar</button>` : ''}<button class="btn pri" data-act="guardarCat">Guardar</button></div>
    ${C.id ? '<span style="font-size:12px;color:var(--mut);text-align:center">Archivar la oculta al cargar; tus meses pasados no cambian. Se puede restaurar.</span>' : ''}`;
  };
  renderLayer();
}
function cuotaDatos() {
  const E = S.f.ce, n = parseInt(E.cn, 10), t = parseInt(E.ct, 10), m = +E.monto || 0;
  if (!n || !t || n < 1 || t < n || t > 120 || !/^\d{4}-\d{2}$/.test(E.cm)) return null;
  return { n, t, m, mes: E.cm, fin: mesSum(E.cm, t - n), quedan: t - n + 1 };
}
function cuotaResumen() {
  const d = cuotaDatos();
  if (!d) return `${svg('info', 16, 'var(--info-tx)', 2)}<span>Poné en qué cuota vas y cuántas son. Ej.: 3 de 6.</span>`;
  return `${svg('cal', 16, 'var(--info-tx)', 2)}<span>Pagás la <b>última cuota en ${esc(mesNombre(d.fin).toLowerCase())}</b>. Quedan <b>${d.quedan}</b> ${d.quedan === 1 ? 'cuota' : 'cuotas'} contando esta${d.m ? ` · <b class="num">${fmt(d.m * d.quedan)}</b> en total` : ''}.</span>`;
}
// Si la categoría se creó desde Cargar, queda elegida en el movimiento.
function elegirEnCargar(E, C) { if (E.paraCargar && S.f.cargar) { S.f.cargar.cat = C.id; S.f.cargar.mas = false; } }
function guardarCat() {
  const E = S.f.ce, C = E.c;
  C.nombre = C.nombre.trim(); if (!C.nombre) { toast('Poné un nombre'); return; }
  const nuevo = !C.id;
  if (nuevo) { C.id = C.nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + uid().slice(-4); C.orden = S.data.categorias.length + 1; }
  if (C.tipo === 'ahorro') C.grupo = 'meta';
  const ops = [];
  if (C.grupo === 'cuota' && C.tipo === 'gasto' && (E.cn || E.ct)) {
    const d = cuotaDatos();
    if (!d) { toast('Revisá las cuotas: ej. 3 de 6'); return; }
    if (!d.m) { toast('Poné el valor de la cuota'); return; }
    C.cuota_n = d.n; C.cuota_total = d.t; C.cuota_mes = d.mes;
    ops.push({ a: 'guardarCat', cat: { ...C } }, { a: 'fijarPresupuesto', categoria: C.id, monto: d.m, desde: d.mes, hasta: d.fin });
    const ult = mesesPlan().filter((m) => plan(m, C.id) > 0).pop();
    if (ult && ult > d.fin) ops.push({ a: 'fijarPresupuesto', categoria: C.id, monto: 0, desde: mesSum(d.fin, 1), hasta: ult });
    S.sheet = null; S.f.ce = null; S.f.catTab = C.tipo; elegirEnCargar(E, C);
    enqueue(...ops); toast(`Guardado · última cuota en ${mesNombre(d.fin).toLowerCase()}`); return;
  }
  if (C.grupo !== 'cuota') { C.cuota_n = ''; C.cuota_total = ''; C.cuota_mes = ''; }
  ops.push({ a: 'guardarCat', cat: { ...C } });
  const monto = +E.monto || 0;
  if (E.tocado && E.modo === 'meses') {
    for (const m of mesesGrilla()) {
      const cur = nuevo ? 0 : plan(m, C.id), quiere = E.sel.includes(m);
      if (quiere && (E.montoTocado || cur === 0)) {
        if (!monto) { toast('Poné el monto para los meses tildados'); return; }
        if (cur !== monto) ops.push({ a: 'fijarPresupuesto', categoria: C.id, monto, desde: m, hasta: m });
      } else if (!quiere && cur !== 0) ops.push({ a: 'fijarPresupuesto', categoria: C.id, monto: 0, desde: m, hasta: m });
    }
  } else if (E.tocado) {
    const hasta = E.modo === 'adelante' ? mesSum(E.desde, 59) : E.hasta;
    if (!E.desde || !hasta || hasta < E.desde) { toast('Revisá el rango de meses'); return; }
    ops.push({ a: 'fijarPresupuesto', categoria: C.id, monto, desde: E.desde, hasta });
  }
  S.sheet = null; S.f.ce = null; S.f.catTab = C.tipo; elegirEnCargar(E, C);
  enqueue(...ops); toast(nuevo ? 'Categoría creada' : 'Cambios guardados');
}
