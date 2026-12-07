'use strict';
// Inicio: básico (balance, cobrado, gastado, ahorrado) y avanzado (para gastar, presupuesto, tarjetas, metas).

/* ---------- pantalla: inicio ---------- */
function avisosSync() {
  let h = '';
  if (S.queue.length && !S.syncing) h += `<div class="banner" style="background:var(--warn-bg);border:1px solid var(--warn-bd);color:var(--warn-tx)">${svg('wifi', 18, 'var(--warn)', 2)}<span style="flex:1">${S.queue.length} ${S.queue.length === 1 ? 'cambio guardado' : 'cambios guardados'} en el celu. Se mandan cuando haya señal.</span><button data-act="sync" style="font-weight:700;color:var(--warn)">Reintentar</button></div>`;
  if (S.error && S.error.startsWith('rechazo')) h += `<div class="banner" style="background:var(--err-bg);border:1px solid var(--err-bd);color:var(--err-tx)">${svg('info', 18, 'var(--over)', 2)}<span>Un cambio no se pudo guardar (${esc(S.error.slice(8))}). El resto se guardó bien.</span></div>`;
  return h;
}
// Las categorías que se crean con "Crear categorías básicas".
const CATS_INICIALES = [
  ['alquiler', 'Alquiler', 'gasto', 'fijo', '#8DB8FF', 'home'], ['servicios', 'Servicios', 'gasto', 'fijo', '#A0AEC0', 'bolt'],
  ['comida', 'Comida y súper', 'gasto', 'variable', '#7CF2B5', 'food'], ['transporte', 'Transporte', 'gasto', 'variable', '#7FD8E0', 'fuel'],
  ['salud', 'Salud', 'gasto', 'fijo', '#9AE6B4', 'health'], ['salidas', 'Salidas', 'gasto', 'variable', '#F0ABFC', 'heart'],
  ['suscripciones', 'Suscripciones', 'gasto', 'fijo', '#FF8FA3', 'repeat'], ['otros', 'Otros gastos', 'gasto', 'variable', '#E6D27A', 'star'],
  ['sueldo', 'Sueldo', 'ingreso', 'fijo', '#7DD3FC', 'wallet'], ['otros-ing', 'Otros ingresos', 'ingreso', 'variable', '#C4B5FD', 'plus'],
  ['ahorro', 'Ahorro', 'ahorro', 'meta', '#C4B5FD', 'piggy'], ['dolares', 'Dólares', 'ahorro', 'meta', '#7CF2B5', 'wallet']
];
const bienvenida = () => `<div class="empty">${svg('star', 26, 'var(--mut)')}<b style="font-size:16px">¡Bienvenida/o!</b><span style="font-size:14px;color:var(--mut);line-height:1.45">Todavía no tenés categorías. Arrancá con unas básicas y después las cambiás como quieras.</span><button class="btn pri" style="width:auto;padding:0 20px;height:44px;font-size:14px" data-act="catsIniciales">Crear categorías básicas</button><button class="link" data-act="go" data-v="cats">Prefiero crearlas yo</button></div>`;
// Inicio en modo básico: el balance del mes y lo cobrado, gastado y ahorrado. Nada proyectado.
function vInicioBasico() {
  const mes = S.mes, r = resumen(mes), ms = movsMes(mes);
  let html = `<div class="page">${topbar(mesNav())}${avisosSync()}`;
  if (!S.data.categorias.length && !S.syncing) return html + bienvenida() + '</div>';
  const celda = (tipo, lbl, val, color) => `<button class="col" style="gap:4px;min-width:0;text-align:left" data-act="detalle" data-v="${tipo}" aria-label="Ver lo ${lbl.toLowerCase()} por categoría"><span class="lbl">${lbl} ›</span><span class="num" style="font-size:15px;font-weight:600;color:${color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fmt(val)}</span></button>`;
  html += `<section class="card col" data-col="1" style="padding:20px;gap:16px;background:var(--hero)">
    <div class="col" style="gap:4px"><button class="row lbl" style="gap:6px;text-align:left" data-act="balInfo" aria-expanded="${!!S.f.balInfo}">${mes === mesActual() ? 'Te queda este mes' : mes < mesActual() ? 'Te quedó en ' + esc(MESES[+mes.slice(5) - 1]) : 'Balance de ' + esc(MESES[+mes.slice(5) - 1])} ${svg('info', 14, 'currentColor', 2)}</button>
    <span class="num" style="font-size:44px;font-weight:600;letter-spacing:-.045em;line-height:1.05;color:${r.cierreReal < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(r.cierreReal)}</span>
    ${S.f.balInfo ? '<div class="note">Es la plata que te queda: lo que cobraste en el mes, menos lo que gastaste y lo que apartaste para ahorrar.</div>' : ''}</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;border-top:1px solid var(--line);padding-top:14px">${celda('ingreso', 'Cobrado', r.ingReal, 'var(--ing)')}${celda('gasto', 'Gastado', r.gasReal, 'var(--gas)')}${celda('ahorro', 'Ahorrado', r.ahoReal, 'var(--aho)')}</div></section>`;
  html += ms.length ? ultimosMovs(mes, true) : `<div class="empty" data-col="2">${svg('list', 26, 'var(--mut)')}<b style="font-size:16px">Todavía no cargaste nada en ${esc(MESES[+mes.slice(5) - 1])}</b><span style="font-size:14px;color:var(--mut)">Tocá + para cargar un gasto, un ingreso o un ahorro.</span><button class="chip on" data-act="nuevo">Cargar uno</button></div>`;
  if (esDemo()) html += `<button class="link" style="align-self:center;color:var(--mut)" data-act="desconectar">Estás en modo demo · Salir</button>`;
  return html + '</div>';
}
function vInicio() {
  if (!avanzado()) return vInicioBasico();
  const mes = S.mes, r = resumen(mes), hoy = mesActual();
  const esHoy = mes === hoy, futuro = mes > hoy;
  const diasRest = esHoy ? diasDelMes(mes) - new Date().getDate() + 1 : diasDelMes(mes);
  const sinPlan = !S.data.presupuesto.some((p) => p.mes === mes);
  let html = `<div class="page">${topbar(mesNav())}${avisosSync()}`;

  if (esHoy) html += avisosTarjetas(mes);
  if (!S.data.categorias.length && !S.syncing) return html + bienvenida() + '</div>';
  if (sinPlan && !movsMes(mes).length) {
    html += `<div class="empty">${svg('cal', 26, 'var(--mut)')}<b style="font-size:16px">${esc(mesNombre(mes))} no tiene plan</b><span style="font-size:14px;color:var(--mut)">Cargá cuánto pensás cobrar y gastar ese mes.</span><button class="chip on" data-act="editMes" data-v="${mes}">Cargar el plan del mes</button></div></div>`;
    return html;
  }
  if (sinPlan) {
    html += `<section class="card col" data-col="1" style="padding:20px;gap:12px;background:var(--hero)">
      <div class="grid2" style="gap:12px"><div class="col" style="gap:4px"><span class="lbl">Gastaste</span><span class="num" style="font-size:24px;font-weight:700;color:var(--gas)">${fmt(r.gasReal)}</span></div><div class="col" style="gap:4px"><span class="lbl">Cobraste</span><span class="num" style="font-size:24px;font-weight:700;color:var(--ing)">${fmt(r.ingReal)}</span></div></div>
      <div class="note">${svg('info', 16, 'var(--mut)', 2)}<span>Para ver cuánto te queda libre, cargá cuánto ganás y tus gastos fijos del mes.</span></div>
      <button class="btn pri" style="height:44px;font-size:14px" data-act="editMes" data-v="${mes}">Cargar mi plan del mes</button></section>`;
  } else {
  const libreLabel = futuro ? 'Te quedaría según el plan' : esHoy ? 'Para gastar hasta fin de mes' : 'Balance del mes';
  const libreVal = esHoy ? r.libreCobrado : futuro ? (() => { const q = proyMes(mes); return q.ing - q.gas - q.aho; })() : r.cierreReal; // futuro: igual que Proyección
  html += `<section class="card col" data-col="1" style="padding:20px;gap:14px;background:var(--hero)">${!futuro && !r.ingPlan && !r.ingReal ? `<div class="note" style="align-items:center">${svg('info', 16, 'var(--mut)', 2)}<span style="flex:1">Poné cuánto cobrás por mes para saber cuánto te queda.</span><button class="link" style="flex:none" data-act="editMes" data-v="${mes}">Poner sueldo</button></div>` : ''}
    ${esHoy ? `<div class="col" style="gap:4px"><button class="row lbl" style="gap:6px;text-align:left" data-act="balInfo" aria-expanded="${!!S.f.balInfo}">Balance real ${svg('info', 14, 'currentColor', 2)}</button>
    <span class="num" style="font-size:44px;font-weight:600;letter-spacing:-.045em;line-height:1.05;color:${r.cierreReal < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(r.cierreReal)}</span>
    ${S.f.balInfo ? '<div class="note">Cuenta solo lo que cargaste este mes: lo que cobraste, menos lo que gastaste y lo que apartaste. No mira lo proyectado.</div>' : ''}</div>
    <div class="col" style="gap:2px;border-top:1px solid var(--line);padding-top:14px"><span class="lbl">${libreLabel}</span>
    <span class="num" style="font-size:18px;font-weight:600;color:${libreVal < 0 ? 'var(--over)' : 'var(--tx)'}">${fmt(libreVal)}</span>
    ${libreVal > 0 ? `<span style="font-size:13px;color:var(--tx2)">≈ <b class="num">${fmt(Math.round(libreVal / diasRest))}</b> por día · ${diasRest === 1 ? 'queda 1 día' : 'quedan ' + diasRest + ' días'}</span>` : ''}</div>` : `<div class="col" style="gap:4px"><span class="lbl">${libreLabel}</span>
    <span class="num" style="font-size:44px;font-weight:600;letter-spacing:-.045em;line-height:1.05;color:${futuro ? 'var(--tx2)' : libreVal < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(libreVal)}</span>${futuro ? '<span style="font-size:12px;color:var(--mut)">Es lo que te sobraría si cobrás y gastás lo planificado. Todavía no es plata disponible.</span>' : ''}</div>`}
    ${esHoy && r.noCobrado > 0 ? `<button class="row" style="gap:6px;font-size:12px;color:var(--mut);text-align:left" data-act="heroInfo" aria-expanded="${!!S.f.heroInfo}">Cuando cobres los ${fmtK(r.noCobrado).replace('M', ' M').replace('k', ' mil')}: <b class="num" style="color:var(--tx2)">${fmt(r.libre)}</b> ${svg('info', 14, 'currentColor', 2)}</button>${S.f.heroInfo ? `<div class="note">"Para gastar" cuenta solo lo que ya cobraste, y ya descuenta tus gastos fijos, las cuotas y lo que planificaste ahorrar. Te faltan cobrar <b class="num">${fmt(r.noCobrado)}</b> este mes.</div>` : ''}` : esHoy ? `<span style="font-size:12px;color:var(--mut)">Ya descuenta tus fijos, cuotas y el ahorro del mes.</span>` : ''}
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
      <button class="col" style="gap:6px;text-align:left" data-act="detalle" data-v="ingreso" aria-label="Ver lo cobrado por categoría"><span class="lbl">Cobrado ›</span><span class="num" style="font-size:16px;font-weight:600">${fmt(r.ingReal)}</span>${bar(r.ingPlan ? r.ingReal / r.ingPlan * 100 : 0, 'var(--ing)')}<span style="font-size:12px;color:var(--mut)">de ${fmt(r.ingPlan)}</span></button>
      <button class="col" style="gap:6px;text-align:left" data-act="detalle" data-v="gasto" aria-label="Ver lo gastado por categoría"><span class="lbl">Gastado ›</span><span class="num" style="font-size:16px;font-weight:600">${fmt(r.gasReal)}</span>${bar(r.gasPlan ? r.gasReal / r.gasPlan * 100 : 0, 'var(--gas)')}<span style="font-size:12px;color:var(--mut)">de ${fmt(r.gasPlan)}</span></button>
    </div>${ahorroHero(mes)}</section>`;
  }

  // Sobrante del mes anterior
  const prev = mesSum(mes, -1), dKey = 'sob-' + mes;
  if (esHoy && movsMes(prev).length && !S.dismiss[dKey]) {
    const cierre = resumen(prev).cierreReal;
    const sobCat = cats('ingreso').find((c) => c.id === 'sobrante');
    const ya = movsMes(mes).some((m) => sobCat && m.categoria === sobCat.id);
    if (!ya && cierre !== 0) html += `<div class="banner" style="background:var(--info-bg);border:1px solid var(--info-bd);color:var(--tx2)">${svg('arrow', 18, 'var(--ing)', 2)}<span style="flex:1">${esc(mesNombre(prev).split(' ')[0])} cerró con <b class="num" style="color:${cierre >= 0 ? 'var(--ing)' : 'var(--over)'}">${cierre >= 0 ? '+ ' : ''}${fmt(cierre)}</b></span>${cierre > 0 && sobCat ? `<button data-act="sobrante" data-v="${cierre}" style="font-weight:700;color:var(--ing)">Sumar</button>` : ''}<button data-act="dismiss" data-k="${dKey}" aria-label="Ocultar" style="color:var(--mut)">${svg('x', 16)}</button></div>`;
  }

  // Fijos pendientes
  if (esHoy) {
    const pend = cats('gasto').filter((c) => esFijo(c) && plan(mes, c.id) > 0 && real(mes, c.id) === 0 && !S.dismiss['fijo-' + mes + '-' + c.id]);
    if (pend.length) {
      const c = pend[0];
      html += `<section class="card col" data-col="1" style="padding:16px;gap:12px">
        <div class="between"><div class="row" style="gap:12px">${catIcon(c)}<div class="col" style="gap:2px"><span style="font-size:14px;font-weight:600">¿Ya pagaste ${esc(c.nombre)}?</span><span class="lbl">${(() => { const ci = cuotaInfo(c, mes); return ci ? 'Cuota ' + ci.n + ' de ' + ci.t + (ci.n === ci.t ? ' · ¡la última!' : '') : 'Gasto fijo de ' + esc(MESES[+mes.slice(5) - 1]); })()}</span></div></div><span class="num" style="font-size:16px;font-weight:600">${fmt(plan(mes, c.id))}</span></div>
        <div class="row" style="gap:8px"><button class="btn pri" style="height:42px;font-size:14px" data-act="pagarFijo" data-id="${c.id}">Sí, registrar</button><button class="btn sec" style="height:42px;font-size:14px" data-act="dismiss" data-k="fijo-${mes}-${c.id}">Todavía no</button></div>
        ${pend.length > 1 ? `<span style="font-size:12px;color:var(--mut);border-top:1px solid var(--line);padding-top:10px">Faltan ${pend.length - 1} más: ${esc(pend.slice(1, 4).map((c) => c.nombre).join(', '))}${pend.length > 4 ? '…' : ''}</span>` : ''}
      </section>`;
    }
  }

  // Presupuesto: primero lo que se pasó o está cerca
  const rank = { over: 0, warn: 1, ok: 2, noplan: 2.5, paid: 3, none: 4 };
  const lista = cats('gasto').map((c) => ({ c, e: estadoCat(c, mes) })).filter((o) => o.e.st !== 'none').sort((a, b) => rank[a.e.st] - rank[b.e.st] || b.e.x - a.e.x || esFijo(a.c) - esFijo(b.c) || a.c.orden - b.c.orden);
  html += `<section class="col" data-col="2" style="gap:12px"><div class="between"><h2 class="h2">Presupuesto del mes</h2><div class="row" style="gap:14px"><button class="link" data-act="editMes" data-v="${mes}">${svg('edit', 14, 'currentColor', 2)} Editar</button><button class="link" data-act="go" data-v="analisis">Ver las ${lista.length} ${svg('next', 14, 'currentColor', 2)}</button></div></div>
    <div class="card list" style="padding:2px 16px">${lista.filter((o) => !(o.e.st === 'paid' || (o.e.st === 'over' && esFijo(o.c)))).slice(0, esAncho() ? 8 : 4).map(({ c, e }) => `<button class="item col" style="align-items:stretch;gap:8px" data-act="verCat" data-id="${c.id}">
      <div class="between"><div class="row">${catIcon(c)}<div class="col" style="gap:1px"><span style="font-size:14px;font-weight:600">${esc(c.nombre)}</span><span style="font-size:12px;color:${ST_TEXT[e.st]}">${esc(e.note)}</span></div></div>
      <div class="col" style="align-items:flex-end;gap:1px"><span class="num" style="font-size:14px;font-weight:600">${fmt(e.x)}</span>${e.p ? `<span class="num" style="font-size:12px;color:var(--mut)">de ${fmt(e.p)}</span>` : ''}</div></div>
      ${bar(e.pct, ST_COLOR[e.st])}</button>`).join('') || `<span class="item" style="color:var(--mut);font-size:14px">${lista.length ? 'Todo lo de este mes ya está pagado o completo.' : 'Sin gastos con presupuesto este mes.'}</span>`}</div>
    ${(() => { const pag = lista.filter((o) => o.e.st === 'paid' || (o.e.st === 'over' && esFijo(o.c))); return pag.length ? `<div class="row pagado" style="align-items:flex-start;gap:10px;background:var(--card);border-radius:16px;padding:12px 14px">${svg('check', 18, 'var(--ok)', 2.4)}<span style="font-size:14px;color:var(--tx2);line-height:1.45"><b style="color:var(--ok)">Pagado:</b> ${esc(pag.map((o) => o.c.nombre).join(' · '))} <span class="num" style="color:var(--mut)">(${fmt(pag.reduce((t, o) => t + o.e.x, 0))})</span></span></div>` : ''; })()}</section>`;

  // Cuotas
  const cu = cats('gasto').filter((c) => c.grupo === 'cuota' && mesesPlan().some((m) => m >= mes && plan(m, c.id) > 0));
  if (cu.length) {
    const libera = proximaLiberacion(mes);
    html += `<button class="card row" data-col="1" style="padding:16px;gap:12px;text-align:left;width:100%" data-act="go" data-v="cuotas">
      <span class="ico" style="background:var(--cuota-bg);color:var(--orange)">${svg('card', 18)}</span>
      <span class="col" style="flex:1;gap:2px"><span style="font-size:14px;font-weight:600">Cuotas y créditos · ${cu.length} activos</span><span style="font-size:12px;color:var(--mut)">${libera ? `En ${esc(mesNombre(libera.mes).toLowerCase())} terminás ${esc(libera.c.nombre)}: <span style="color:var(--ok)">+${fmt(libera.monto)}/mes</span>` : 'Ver cuándo terminás cada una'}</span></span>${svg('next', 16, 'var(--mut2)', 2)}</button>`;
  }
  html += tarjetasInicio(mes) + metasInicio();
  html += ultimosMovs(mes);
  if (esDemo()) html += `<button class="link" style="align-self:center;color:var(--mut)" data-act="desconectar">Estás en modo demo · Salir</button>`;
  return html + '</div>';
}
// En la lista de movimientos: con qué tarjeta y en cuántas cuotas, o cuántos dólares.
function movExtra(m) {
  if (!avanzado()) return '';
  if (m.monto_usd) return ' · ' + fmtU(m.monto_usd);
  const t = m.tarjeta && tarjetas(true).find((x) => x.id === m.tarjeta);
  if (!t) return '';
  const v = venceResumen(t, m.fecha);
  return ' · ' + esc(t.nombre) + (m.cuotas > 1 ? ' en ' + m.cuotas + ' cuotas' : '') + ' · desde ' + esc(mesNombre(v, true).toLowerCase());
}
// Fila de Ahorrado en el resumen de Inicio: en pesos y, si tenés cuenta en dólares, en dólares.
function ahorroHero(mes) {
  const cs = cats('ahorro', true), usd = f2() ? cs.filter((c) => c.moneda === 'USD') : [], ars = cs.filter((c) => !usd.includes(c));
  const sum = (l, f) => l.reduce((a, c) => a + f(c), 0);
  const pX = sum(ars, (c) => real(mes, c.id)), pP = sum(ars, (c) => plan(mes, c.id));
  const uX = sum(usd, (c) => movsMes(mes).filter((m) => m.categoria === c.id).reduce((a, m) => a + (m.tipo === 'retiro' ? -1 : 1) * (+m.monto_usd || 0), 0)), uPesos = sum(usd, (c) => real(mes, c.id));
  if (!pX && !pP && !usd.length && !f2()) return '';
  const usdTot = sum(usd, (c) => juntado(c));
  const celda = (lbl, val, sub, pct, act) => `<button class="col" style="gap:6px;min-width:0;text-align:left" data-act="${act}" data-v="ahorro"><span style="font-size:12px;color:var(--mut)">${lbl}</span><span class="num" style="font-size:16px;font-weight:600;color:var(--aho)">${val}</span>${pct === null ? '' : bar(pct, 'var(--aho)')}<span style="font-size:12px;color:var(--mut)">${sub}</span></button>`;
  return `<div class="col" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><span class="lbl" style="color:var(--aho)">Ahorrado ›</span>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${celda('En pesos', fmt(pX), pP ? 'de ' + fmt(pP) : 'sin plan este mes', pP ? pX / pP * 100 : 0, 'detalle')}${usd.length ? celda('En dólares', fmtU(uX), uPesos ? 'pagaste ' + fmt(uPesos) : 'nada este mes', null, 'detalle') : f2() ? celda('En dólares', fmtU(0), '+ Crear cuenta en dólares', null, 'crearUsd') : ''}</div>
    ${usdTot > 0 ? `<span style="font-size:12px;color:var(--mut)">En total tenés <b class="num" style="color:var(--tx2)">${fmtU(usdTot)}</b> ahorrados.</span>` : ''}</div>`;
}
// Al tocar Cobrado / Gastado / Ahorrado: cuánto lleva cada categoría en el mes. Tocando una, sus movimientos.
function sheetDetalle(tipo) {
  S.f.det = { tipo, mes: S.mes, ab: null };
  S.sheet = () => {
    const D = S.f.det, mes = D.mes, tit = { ingreso: 'Cobrado', gasto: 'Gastado', ahorro: 'Ahorrado' }[D.tipo];
    const color = { ingreso: 'var(--ing)', gasto: 'var(--gas)', ahorro: 'var(--aho)' }[D.tipo];
    const filas = cats(D.tipo, true).map((c) => ({ c, x: real(mes, c.id), p: avanzado() ? plan(mes, c.id) : 0 })).filter((o) => o.x || (o.p && !o.c.archivada)).sort((a, b) => b.x - a.x || b.p - a.p);
    const tx = filas.reduce((a, o) => a + o.x, 0), tp = filas.reduce((a, o) => a + o.p, 0);
    const movs = (c) => { reindex(); const ms = (movsMes(mes).filter((m) => m.categoria === c.id && !porResumen(m))).map((m) => ({ m, monto: m.tipo === 'retiro' ? -m.monto : m.monto, extra: movExtra(m) }));
      (idx.tarj[mes] || []).filter((o) => o.m.categoria === c.id).forEach((o) => ms.push({ m: o.m, monto: o.monto, extra: ' · ' + esc(o.t.nombre) + (o.n > 1 ? ' cuota ' + o.i + '/' + o.n : '') }));
      ms.sort((a, b) => (a.m.fecha < b.m.fecha ? 1 : -1));
      return ms.map(({ m, monto, extra }) => { const d = new Date(m.fecha + 'T12:00'); return `<button class="between" style="width:100%;padding:8px 0 8px 44px;font-size:13px;text-align:left" data-act="editMov" data-id="${m.id}"><span class="col" style="gap:1px;min-width:0"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx2)">${esc(m.nota || c.nombre)}</span><span style="font-size:11px;color:var(--mut)">${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${extra}</span></span><span class="num" style="color:var(--tx2);white-space:nowrap">${fmt(monto)}</span></button>`; }).join('') || '<span style="display:block;padding:6px 0 10px 44px;font-size:12px;color:var(--mut)">Sin movimientos este mes.</span>'; };
    return `<span class="grab"></span><div class="between"><div class="col" style="gap:2px"><h2 class="h2" style="font-size:16px;font-weight:700">${tit} en ${esc(MESES[+mes.slice(5) - 1])}</h2><span class="num" style="font-size:14px;color:var(--mut)"><b style="color:${color}">${fmt(tx)}</b>${tp ? ' de ' + fmt(tp) : ''}</span></div><button class="iconbtn" style="width:36px;height:36px;border-radius:12px;background:var(--raised);border:0" data-act="closeSheet" aria-label="Cerrar">${svg('x', 16, 'currentColor', 2.2)}</button></div>
      <div class="list">${filas.map(({ c, x, p }) => `<div><button class="item col" style="align-items:stretch;gap:7px;width:100%" data-act="detAb" data-id="${c.id}" aria-expanded="${D.ab === c.id}">
        <div class="between"><div class="row" style="gap:10px;min-width:0">${catIcon(c)}<span class="col" style="gap:1px;min-width:0"><span style="font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.nombre)}</span>${D.tipo === 'ahorro' && c.moneda === 'USD' && f2() && avanzado() ? `<span class="num" style="font-size:12px;color:var(--aho)">${fmtU(movsMes(mes).filter((m) => m.categoria === c.id).reduce((a, m) => a + (m.tipo === 'retiro' ? -1 : 1) * (+m.monto_usd || 0), 0))} este mes</span>` : ''}</span></div><div class="col" style="align-items:flex-end;gap:1px"><span class="num" style="font-size:14px;font-weight:600">${fmt(x)}</span>${p ? `<span class="num" style="font-size:12px;color:var(--mut)">de ${fmt(p)}</span>` : ''}</div></div>
        ${p ? bar(x / p * 100, D.tipo === 'gasto' && x > p * 1.02 ? 'var(--over)' : color) : ''}</button>${D.ab === c.id ? `<div style="border-bottom:1px solid var(--line2)">${movs(c)}</div>` : ''}</div>`).join('') || '<span class="item" style="color:var(--mut);font-size:14px">Nada por acá este mes.</span>'}</div>
      <span style="font-size:12px;color:var(--mut);text-align:center">Tocá una categoría para ver sus movimientos.</span>`;
  };
  renderLayer();
}
// Cuánto vence de cada tarjeta este mes y cuánto viene el próximo.
function tarjetasInicio(mes) {
  if (!f2()) return '';
  reindex();
  const suma = (m, t) => (idx.tarj[m] || []).filter((o) => o.t.id === t.id).reduce((a, o) => a + o.monto, 0);
  const filas = tarjetas(true).map((t) => ({ t, ahora: suma(mes, t), prox: suma(mesSum(mes, 1), t) })).filter((o) => o.ahora || o.prox);
  if (!filas.length) return '';
  return `<section class="card col" data-col="1" style="padding:16px;gap:4px"><div class="between" style="padding-bottom:4px"><span style="font-size:16px;font-weight:600">Tarjetas</span><span class="lbl">Resumen de ${esc(MESES[+mes.slice(5) - 1])}</span></div>
    <div class="list">${filas.map(({ t, ahora, prox }) => `<div class="item" style="padding:10px 0"><span class="ico" style="background:${tint(t.color)};color:${col(t.color)}">${svg('card', 18)}</span><span class="col" style="flex:1;gap:1px"><span style="font-size:14px;font-weight:600">${esc(t.nombre)}</span><span style="font-size:12px;color:var(--mut)">${ahora ? 'Vence el ' + t.vence : 'Este mes no vence nada'}${prox ? ' · el próximo: ' + fmt(prox) : ''}</span></span><span class="num" style="font-size:16px;font-weight:700;color:${ahora ? 'var(--gas)' : 'var(--mut)'}">${fmt(ahora)}</span></div>`).join('')}</div></section>`;
}
// Aviso arriba de Inicio: tarjetas que vencen en los próximos 5 días (se puede cerrar).
function avisosTarjetas(mes) {
  if (!f2()) return '';
  reindex();
  const dia = new Date().getDate();
  return tarjetas().map((t) => {
    const vd = Math.min(+t.vence, diasDelMes(mes)), falta = vd - dia, k = 'vto-' + mes + '-' + t.id;
    const monto = (idx.tarj[mes] || []).filter((o) => o.t.id === t.id).reduce((a, o) => a + o.monto, 0);
    if (falta < 0 || falta > 5 || !monto || S.dismiss[k]) return '';
    const cuando = falta === 0 ? 'vence hoy' : falta === 1 ? 'vence mañana' : `vence en ${falta} días (el ${vd})`;
    return `<div class="banner" style="background:var(--warn-bg);border:1px solid var(--warn-bd);color:var(--warn-tx)">${svg('card', 18, 'var(--warn)', 2)}<span style="flex:1">La <b>${esc(t.nombre)}</b> ${cuando}: <b class="num">${fmt(monto)}</b></span><button data-act="dismiss" data-k="${k}" aria-label="Cerrar aviso" style="color:var(--warn);display:flex">${svg('x', 16, 'currentColor', 2.2)}</button></div>`;
  }).join('');
}
// Metas de ahorro: barra del color de la categoría con lo juntado y el porcentaje.
function metasInicio() {
  if (!f2()) return '';
  const ms = cats('ahorro').filter((c) => +c.objetivo > 0);
  if (!ms.length) return '';
  return `<section class="card col" data-col="2" style="padding:16px;gap:14px"><span style="font-size:16px;font-weight:600">Metas de ahorro</span>${ms.map((c) => {
    const j = juntado(c), pct = Math.max(0, j / c.objetivo * 100), ok = pct >= 100;
    return `<div class="col" style="gap:8px"><div class="between"><div class="row" style="gap:10px">${catIcon(c)}<div class="col" style="gap:1px"><span style="font-size:14px;font-weight:600">${esc(c.nombre)}</span><span style="font-size:12px;color:var(--mut)"><span class="num" style="color:var(--tx2)">${fmtMon(c, j)}</span> de ${fmtMon(c, +c.objetivo)}</span></div></div>
      <span class="num" style="font-size:16px;font-weight:700;color:${ok ? 'var(--ok)' : col(c.color)}">${ok ? '✓ ' : ''}${Math.floor(pct)}%</span></div>${bar(pct, col(c.color), 8)}
      ${ok ? '<span style="font-size:12px;color:var(--ok)">¡Llegaste a la meta!</span>' : `<span style="font-size:12px;color:var(--mut)">Te faltan ${fmtMon(c, c.objetivo - j)}</span>`}</div>`;
  }).join('')}</section>`;
}
// Últimos movimientos del mes. En avanzado van solo en la compu, al costado del presupuesto.
function ultimosMovs(mes, siempre) {
  const ms = movsMes(mes).slice().sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0)).slice(0, siempre && !esAncho() ? 6 : 10);
  const fila = (m) => { const c = catOf(m.categoria), s = m.tipo === 'ingreso' || m.tipo === 'retiro' ? '+' : '−', d = new Date(m.fecha + 'T12:00'); return `<button class="item" style="padding:10px 0" data-act="editMov" data-id="${m.id}">${catIcon(c, 32)}<span class="col" style="flex:1;gap:2px;min-width:0"><span style="font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.nota || c.nombre)}</span><span class="lbl">${DIAS[d.getDay()]} ${d.getDate()}${m.nota ? ' · ' + esc(c.nombre) : ''}</span></span><span class="num" style="font-size:14px;font-weight:600;white-space:nowrap;color:${m.tipo === 'ingreso' ? 'var(--ing)' : m.tipo === 'gasto' ? 'var(--tx)' : 'var(--aho)'}">${s} ${fmt(m.monto)}</span></button>`; };
  return `<section class="col${siempre ? '' : ' dk'}" data-col="${siempre ? 2 : 3}" style="gap:12px"><div class="between"><h2 class="h2">Últimos movimientos</h2>${ms.length ? `<button class="link" data-act="go" data-v="movs">Ver todos ${svg('next', 14, 'currentColor', 2)}</button>` : ''}</div>
    <div class="card list" style="padding:2px 16px">${ms.map(fila).join('') || '<span class="item" style="color:var(--mut);font-size:14px">Todavía no cargaste movimientos este mes.</span>'}</div>${siempre && movsMes(mes).length > ms.length ? `<button class="link" style="align-self:center" data-act="go" data-v="movs">Ver los ${movsMes(mes).length} movimientos</button>` : ''}</section>`;
}
function finCuota(c) { const ci = cuotaInfo(c); if (ci) return ci.fin; const ms = mesesPlan().filter((m) => plan(m, c.id) > 0); return ms[ms.length - 1]; }
function proximaLiberacion(mes) {
  const cand = cats('gasto').filter((c) => c.grupo === 'cuota' && mesesPlan().filter((m) => plan(m, c.id) > 0).length > 1).map((c) => { const f = finCuota(c); return f && f >= mes ? { c, mes: mesSum(f, 1), monto: plan(f, c.id) } : null; }).filter(Boolean).filter((o) => o.mes > mesSum(mes, 0));
  cand.sort((a, b) => (a.mes < b.mes ? -1 : 1) || b.monto - a.monto);
  return cand.find((o) => o.monto >= 50000) || cand[0];
}
