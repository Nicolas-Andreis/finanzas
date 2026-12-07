'use strict';
// Dibujo de pantallas: render, barra de navegación, columnas en la compu y piezas comunes.

/* ---------- render ---------- */
function render() { renderPagina(); renderLayer(); }
// Después de sincronizar: redibuja la pantalla, salvo que estés escribiendo en un campo (no te cierra el teclado).
function refrescar() {
  const ae = document.activeElement;
  if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && $('#app').contains(ae)) renderStatus(); else renderPagina();
}
function vistaActual() {
  const basicas = { inicio: vInicio, movs: vMovs, analisis: vAnalisis, cats: vCats, mas: vMas, cuenta: vCuenta };
  const avanzadas = { proy: vProy, cuotas: vCuotas, tarjetas: vTarjetas };
  if (!basicas[S.view] && !(avanzado() && avanzadas[S.view])) S.view = 'inicio';
  return basicas[S.view] || avanzadas[S.view];
}
function renderPagina() {
  reindex();
  const app = $('#app');
  if (!S.cfg || S.error === 'sesion') { app.innerHTML = vLogin(); return; }
  const V = vistaActual();
  const y = window.scrollY;
  app.innerHTML = V() + tabbar(); // en Ajustes y Cuotas el menú solo se ve en pantallas anchas
  app.dataset.v = S.view === 'analisis' && S.sub === 'reportes' ? 'analisis-rep' : S.view; // para el diseño de escritorio
  colsKey = claveCols(); columnasEscritorio();
  if (S.anim) { const pg = app.querySelector('.page'); if (pg) pg.classList.add('enter'); S.anim = false; }
  window.scrollTo(0, S.keepScroll ? y : 0); S.keepScroll = true;
}
function renderLayer() {
  let h = '';
  if (S.f.cargar) h += vCargar();
  const prevSheet = document.querySelector('#layer .sheet'), st = prevSheet && S.sheetAnim === S.sheet ? prevSheet.scrollTop : 0;
  if (S.sheet) { h += `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet${S.sheetAnim !== S.sheet ? ' enter' : ''}" role="dialog" aria-modal="true">${S.sheet()}</div>`; S.sheetAnim = S.sheet; }
  $('#layer').innerHTML = h;
  if (st) { const ns = document.querySelector('#layer .sheet'); if (ns) ns.scrollTop = st; }
}
function renderStatus() { const el = $('#syncdot'); if (el) el.outerHTML = statusDot(); const b = $('#syncbadge'); if (b) b.outerHTML = dotBadge(); document.querySelectorAll('.nbadge').forEach((e) => { e.outerHTML = navBadge(); }); }
function go(view, sub) { S.view = view; if (sub) S.sub = sub; S.keepScroll = false; S.anim = true; render(); }
function renderToast() {
  const T = S.toast;
  $('#toast').innerHTML = T ? `<div class="toast" role="status" style="${S.f.cargar || S.sheet ? 'top:calc(14px + var(--safe-t));bottom:auto;z-index:60' : ''}"><span style="flex:1">${esc(T.text)}</span>${T.undo ? '<button data-act="undo">Deshacer</button>' : ''}</div>` : '';
}
function toast(text, undo) { clearTimeout(S.toastT); S.toast = { text, undo }; renderToast(); S.toastT = setTimeout(() => { S.toast = null; renderToast(); }, 5000); }

// Celu: Inicio · Movimientos · + · Análisis (o Proyección en avanzado) · Más. Compu: menú a la izquierda.
const VISTAS_AJ = ['mas', 'cats', 'tarjetas', 'cuenta'];
function tabbar() {
  const A = avanzado(), enMas = VISTAS_AJ.concat(A ? ['analisis', 'cuotas'] : []);
  const t = (v, label, icon, cls) => `<button class="t ${cls || ''} ${S.view === v ? 'on' : ''}" data-act="go" data-v="${v}">${svg(icon, 22)}${label}</button>`;
  return `<nav class="tabs noprint"><div class="in"><span class="brand"><i>${svg('wallet', 16, 'currentColor', 2.2)}</i>Finanzas</span>${saludo()}${t('inicio', 'Inicio', 'home')}${t('movs', 'Movimientos', 'list')}${A ? t('cuotas', 'Cuotas', 'card', 'dkonly') : ''}<button class="plus" data-act="nuevo" aria-label="Cargar movimiento">${svg('plus', 26, 'currentColor', 2.4)}</button>${A ? t('proy', 'Proyección', 'trend') : ''}${t('analisis', 'Análisis', 'pie', A ? 'dkonly' : '')}<button class="t mobonly ${enMas.includes(S.view) ? 'on' : ''}" style="position:relative" data-act="go" data-v="mas" aria-label="Más · ${esc(estadoTexto())}">${svg('more', 22)}${dotBadge()}Más</button><button class="t dk ${VISTAS_AJ.includes(S.view) ? 'on' : ''}" data-act="go" data-v="mas" aria-label="Ajustes · ${esc(estadoTexto())}">${svg('sliders', 22)}<span class="col" style="gap:2px;align-items:flex-start">Ajustes${navBadge()}</span></button></div></nav>`;
}
// Escritorio: reparte las tarjetas de Inicio y Análisis en columnas sin huecos.
// Cada tarjeta va a la columna más corta; las que traen data-col van a esa columna fija.
function columnasEscritorio() {
  const app = $('#app'), v = app.dataset.v, pg = app.querySelector(':scope > .page');
  if (!pg || !matchMedia('(min-width:1000px)').matches) return;
  if (v === 'movs') {
    const kids = [...pg.children].slice(1); if (kids.length < 4) return;
    const box = document.createElement('div'), side = document.createElement('aside'), main = document.createElement('div');
    box.className = 'dkmov'; side.className = 'dkside'; main.className = 'dkmain'; box.append(side, main); kids[0].before(box);
    kids.forEach((e, i) => (i < 3 ? side : main).appendChild(e));
    return;
  }
  if (v !== 'inicio' && v !== 'analisis') return;
  const items = [...pg.children].filter((e) => e.tagName === 'SECTION' || e.dataset.col);
  if (items.length < 2) return;
  const n = v === 'inicio' && matchMedia('(min-width:1440px)').matches ? 3 : 2;
  const wrap = document.createElement('div'); wrap.className = 'dkcols';
  const cols = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'dkcol'; wrap.appendChild(c); return c; });
  items[0].before(wrap);
  items.forEach((el) => {
    const fija = +el.dataset.col;
    const c = fija ? cols[Math.min(fija, n) - 1] : cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
    c.appendChild(el);
  });
  pg.querySelectorAll(':scope > .banner').forEach((b) => wrap.before(b)); // los avisos quedan arriba de las columnas
  const pag = wrap.querySelector('.pagado'); if (pag) cols[0].appendChild(pag); // "Pagado" va abajo de la primera columna
}
const esAncho = () => matchMedia('(min-width:1000px)').matches; // en escritorio Inicio muestra más ítems
let colsKey = '';
const claveCols = () => (matchMedia('(min-width:1440px)').matches ? 3 : matchMedia('(min-width:1000px)').matches ? 2 : 1);
window.addEventListener('resize', () => { clearTimeout(S.resizeT); S.resizeT = setTimeout(() => { const k = claveCols(); if (k !== colsKey) { colsKey = k; if (S.cfg) render(); } }, 150); });
function statusDot() {
  if (S.cfg && S.cfg.url === 'demo') return `<button id="syncdot" class="row" data-act="desconectar" style="font-size:12px;color:var(--aho);gap:6px"><span style="width:8px;height:8px;border-radius:4px;background:var(--aho)"></span>Modo demo · salir</button>`;
  let c = 'var(--ok)', t = 'Sincronizado';
  if (S.syncing) { c = 'var(--ing)'; t = 'Sincronizando…'; }
  else if (S.queue.length) { c = 'var(--warn)'; t = S.queue.length + ' sin enviar'; }
  else if (S.error) { c = 'var(--over)'; t = S.error === 'sesion' ? 'Sesión vencida' : S.error.startsWith('rechazo') ? 'Un cambio fue rechazado' : 'Sin conexión'; }
  return `<button id="syncdot" class="row" data-act="sync" style="font-size:12px;color:var(--mut);gap:6px" aria-label="${t}"><span style="width:8px;height:8px;border-radius:4px;background:${c}"></span>${t}</button>`;
}
function mesNav() {
  return `<div class="row" style="gap:2px;min-width:0">
    <button class="navbtn" data-act="mes" data-k="-1" aria-label="Mes anterior">${svg('back', 20, 'currentColor', 2)}</button>
    <h1 class="h1" style="white-space:nowrap">${mesNombre(S.mes)}</h1>
    <button class="navbtn" data-act="mes" data-k="1" aria-label="Mes siguiente">${svg('next', 20, 'currentColor', 2)}</button></div>`;
}
// Encabezado único: título a la izquierda, ajustes (con puntito de estado) a la derecha.
// Solo en escritorio: saludo con tu nombre en el menú lateral.
function saludo() { const n = (S.nombre || '').split(' ')[0]; return `<span class="saludo dk"><span class="mano" aria-hidden="true">👋</span>Hola${n ? ', ' + esc(n) : ''}</span>`; }
function topbar(left, cls) {
  return `<header class="topbar${cls ? ' ' + cls : ''}">${left}</header>`;
}
function estadoTexto() {
  if (S.cfg && S.cfg.url === 'demo') return 'modo demo';
  if (S.syncing) return 'sincronizando'; if (S.queue.length) return S.queue.length + ' sin enviar'; if (S.error) return 'sin conexión'; return 'sincronizado';
}
const badgeColor = () => (S.cfg && S.cfg.url === 'demo' ? 'var(--aho)' : S.syncing ? 'var(--ing)' : S.queue.length ? 'var(--warn)' : S.error ? 'var(--over)' : null);
function navBadge() { const c = badgeColor() || 'var(--ok)', t = estadoTexto(); return `<span class="nbadge" style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:500;color:var(--mut)"><i style="width:7px;height:7px;border-radius:4px;background:${c}"></i>${esc(t[0].toUpperCase() + t.slice(1))}</span>`; }
function dotBadge() {
  const c = badgeColor();
  return c ?`<span id="syncbadge" style="position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:5px;background:${c};box-shadow:0 0 0 2px var(--card)"></span>` : '<span id="syncbadge"></span>';
}
function catIcon(c, size = 34) { return `<span class="ico" style="width:${size}px;height:${size}px;background:var(--raised);color:var(--tx2);position:relative">${svg(c.icono, size > 30 ? 18 : 16)}<i style="position:absolute;right:-2px;bottom:-2px;width:10px;height:10px;border-radius:50%;background:${col(c.color)};border:2.5px solid var(--card)"></i></span>`; }
function bar(pct, color, h = 4) { return `<div class="track" style="height:${h}px"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%;background:${color}"></i></div>`; }
