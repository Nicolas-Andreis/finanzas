'use strict';
// Ajustes ("Más" en el celu), categorías, tarjetas y cuenta.

/* ---------- categorías y ajustes ---------- */
function vCats() {
  const tab = S.f.catTab || 'gasto', mes = mesActual();
  const lista = cats(tab), arch = cats(tab, true).filter((c) => c.archivada);
  const grupoTxt = { fijo: 'Fijo', variable: 'Variable', cuota: 'Cuota', meta: 'Meta' }, A = avanzado();
  return `<div class="page"><header class="row" style="gap:12px"><button class="iconbtn" data-act="go" data-v="mas" aria-label="Volver">${svg('back', 20, 'currentColor', 2)}</button><h1 class="h1">Categorías</h1>
    <button class="btn pri" style="margin-left:auto;width:auto;height:40px;padding:0 14px;font-size:14px;border-radius:12px" data-act="editCat" data-id="">${svg('plus', 16, 'currentColor', 2.6)}Nueva</button></header>
  <span style="font-size:14px;color:var(--mut);line-height:1.45;margin-top:-4px">${A ? 'Tus categorías y cuánto planificás por mes.' : 'Tus categorías.'} Tocá una para cambiarla.</span>
  <div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['ahorro', 'Ahorros']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="catTab" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="between" style="padding:0 2px"><span class="lbl">${lista.length} ${lista.length === 1 ? 'categoría' : 'categorías'}</span>${A ? `<span class="lbl">Presupuestado en ${MESES[+mes.slice(5) - 1]}</span>` : ''}</div>
  <div class="card list" style="padding:2px 14px">${lista.map((c) => `<button class="item" data-act="editCat" data-id="${c.id}">${catIcon(c, 32)}<span class="row" style="flex:1;gap:8px;min-width:0"><span style="font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.nombre)}</span>${A ? `<span style="font-size:12px;font-weight:600;color:var(--mut);background:var(--raised);border-radius:6px;padding:2px 6px">${grupoTxt[c.grupo] || c.grupo}</span>` : ''}</span>${A ? `<span class="num" style="font-size:14px;font-weight:600;color:var(--tx2)">${plan(mes, c.id) ? fmt(plan(mes, c.id)) : '—'}</span>` : ''}${svg('edit', 16, 'var(--mut2)', 2)}</button>`).join('') || '<span class="item" style="color:var(--mut);font-size:14px">No hay categorías.</span>'}</div>
  ${arch.length ? `<div class="col" style="gap:8px"><span class="lbl">Archivadas</span>${arch.map((c) => `<div class="row" style="background:var(--sunk);border:1px dashed var(--line3);border-radius:14px;padding:10px 14px">${svg('archive', 18, 'var(--mut)')}<span style="flex:1;font-size:14px;color:var(--tx2)">${esc(c.nombre)}</span><button data-act="borrarCat" data-id="${c.id}" class="link" style="color:var(--over);margin-right:6px">Borrar</button><button data-act="restaurarCat" data-id="${c.id}" class="link">Restaurar</button></div>`).join('')}</div>` : ''}
</div>`;
}
// Pestaña "Más": todo lo que no entra en la barra de abajo, a la vista y con una línea que explica qué es.
function filaMas(act, v, ic, titulo, sub, extra) {
  return `<button class="item" data-act="${act}" data-v="${v}"><span class="ico" style="background:var(--raised);color:var(--tx2)">${svg(ic, 18)}</span><span class="col" style="flex:1;gap:1px;text-align:left;min-width:0"><span style="font-size:14px;font-weight:600">${titulo}</span><span style="font-size:12px;color:var(--mut)">${sub}</span></span>${extra || ''}${svg('next', 16, 'var(--mut2)', 2)}</button>`;
}
function vMas() {
  const c = badgeColor(), A = avanzado();
  return `<div class="page"><h1 class="h1">${esAncho() ? 'Ajustes' : 'Más'}</h1>
    ${A ? `<div class="col mobonly" style="gap:8px"><span class="lbl">Herramientas</span><div class="card list" style="padding:2px 14px">
      ${filaMas('go', 'analisis', 'pie', 'Análisis', 'En qué se va la plata, comparaciones y reportes')}
      ${filaMas('go', 'cuotas', 'card', 'Cuotas', 'Cuotas y créditos, y cuándo terminan')}</div></div>` : ''}
    <div class="col" style="gap:8px"><span class="lbl">Configuración</span><div class="card list" style="padding:2px 14px">
      ${A ? filaMas('go', 'cats', 'sliders', 'Categorías y presupuesto', 'Tus categorías y cuánto planificás por mes') : filaMas('go', 'cats', 'sliders', 'Categorías', 'Para ordenar tus gastos, ingresos y ahorros')}
      ${A && f2() ? filaMas('go', 'tarjetas', 'card', 'Tarjetas de crédito', 'Día de cierre y vencimiento de cada tarjeta') : ''}
      ${filaMas('go', 'cuenta', 'lock', 'Cuenta y sincronización', esc(estadoTexto()[0].toUpperCase() + estadoTexto().slice(1)), c ? `<i style="width:8px;height:8px;border-radius:4px;background:${c};margin-right:4px"></i>` : '')}
      ${!instalada() ? filaMas('instalarApp', '', 'down', 'Instalar la app', 'Para tenerla con su ícono en el inicio') : ''}</div></div>
    <button class="card between" style="padding:14px 16px;gap:12px;text-align:left;width:100%" data-act="modo" role="switch" aria-checked="${A}"><span class="col" style="gap:2px;min-width:0"><span style="font-size:14px;font-weight:600">Modo avanzado</span><span style="font-size:12px;color:var(--mut);line-height:1.4">${A ? 'Proyección, cuotas, tarjetas, metas de ahorro y dólares.' : 'Suma proyección, cuotas, tarjetas, metas de ahorro y dólares. Tus datos no cambian.'}</span></span><span style="width:46px;height:28px;border-radius:14px;background:${A ? 'var(--switch)' : 'var(--line3)'};position:relative;display:block;flex:none"><i style="position:absolute;top:3px;left:${A ? 21 : 3}px;width:22px;height:22px;border-radius:11px;background:var(--tx)"></i></span></button>
    <section class="card col" style="padding:16px;gap:10px"><span style="font-size:14px;font-weight:600">Apariencia</span>
      <div class="seg" style="grid-template-columns:repeat(3,1fr)" role="radiogroup" aria-label="Tema">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, l]) => `<button role="radio" aria-checked="${S.tema === k}" class="${S.tema === k ? 'on' : ''}" data-act="tema" data-v="${k}">${l}</button>`).join('')}</div>
      <span style="font-size:12px;color:var(--mut);line-height:1.4">${S.tema === 'auto' ? 'Sigue el modo claro u oscuro de tu celular o compu.' : 'Si la barra de la hora no cambia de color, cerrá y volvé a abrir la app.'}</span></section>
    ${esDemo() ? `<button class="link" style="align-self:center;color:var(--mut)" data-act="desconectar">Estás en modo demo · Salir</button>` : ''}</div>`;
}
function vTarjetas() {
  return `<div class="page"><header class="row" style="gap:12px"><button class="iconbtn" data-act="go" data-v="mas" aria-label="Volver">${svg('back', 20, 'currentColor', 2)}</button><h1 class="h1">Tarjetas</h1></header>${seccionTarjetas()}</div>`;
}
function vCuenta() {
  const demo = esDemo();
  return `<div class="page"><header class="row" style="gap:12px"><button class="iconbtn" data-act="go" data-v="mas" aria-label="Volver">${svg('back', 20, 'currentColor', 2)}</button><h1 class="h1">Cuenta</h1></header>
  <section class="card col" style="padding:16px;gap:12px">${demo ? '' : `<span style="font-size:14px;color:var(--tx2)">${esc(S.cfg.email)}</span>`}
    <label class="fld"><span class="lbl">Tu nombre (aparece en los reportes)</span><input data-in="nombre" value="${esc(S.nombre || '')}" placeholder="${S.cfg && S.cfg.email ? 'Si lo dejás vacío, va tu mail' : 'Ej. Nicolás'}" maxlength="60" autocomplete="name"></label>
    <div class="between">${statusDot()}<span class="lbl">${S.lastSync ? 'Última: ' + new Date(S.lastSync).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span></div>
    <div class="row" style="gap:8px"><button class="btn sec" style="height:42px;font-size:14px" data-act="sync">${svg('sync', 16, 'currentColor', 2)}Sincronizar</button>${demo ? '' : `<button class="btn sec" style="height:42px;font-size:14px" data-act="cambiarPass">${svg('lock', 16, 'currentColor', 2)}Contraseña</button>`}</div>
    <button style="font-size:12px;color:var(--mut);text-align:left" data-act="${demo ? 'desconectar' : 'cerrarSesion'}">${demo ? 'Salir de la demo' : 'Cerrar sesión'}</button></section>
    ${!instalada() ? `<button class="btn sec" style="height:44px;font-size:14px" data-act="instalarApp">${svg('down', 16, 'currentColor', 2)}Instalar la app</button>` : ''}</div>`;
}
