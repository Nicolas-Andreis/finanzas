'use strict';
// Lista de movimientos del mes.

/* ---------- movimientos ---------- */
function vMovs() {
  const q = (S.f.q || '').toLowerCase(), filtro = S.f.filtro || 'Todos';
  const tipoDe = { Gastos: ['gasto'], Ingresos: ['ingreso'], Ahorros: ['ahorro', 'retiro'] };
  let ms = movsMes(S.mes).slice();
  if (filtro !== 'Todos') ms = ms.filter((m) => tipoDe[filtro].includes(m.tipo));
  if (q) ms = ms.filter((m) => (m.nota + ' ' + catOf(m.categoria).nombre).toLowerCase().includes(q));
  ms.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
  const ent = movsMes(S.mes).filter((m) => m.tipo === 'ingreso').reduce((a, m) => a + m.monto, 0);
  const sal = movsMes(S.mes).filter((m) => m.tipo === 'gasto').reduce((a, m) => a + m.monto, 0);
  const dias = {}; ms.forEach((m) => { (dias[m.fecha] = dias[m.fecha] || []).push(m); });
  const hoy = hoyISO(), ayer = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); })();
  const signo = (m) => (m.tipo === 'ingreso' || m.tipo === 'retiro' ? 1 : -1);
  let html = `<div class="page">${topbar(mesNav())}
    <label class="row" style="background:var(--card);border:1px solid var(--line);border-radius:14px;padding:0 14px;height:46px;color:var(--mut2)">${svg('search', 18, 'currentColor', 2)}<input data-in="q" value="${esc(S.f.q || '')}" placeholder="Buscar: súper, nafta, farmacia…" aria-label="Buscar" style="background:none;border:0;outline:0;flex:1"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap">${['Todos', 'Gastos', 'Ingresos', 'Ahorros'].map((l) => `<button class="chip ${filtro === l ? 'on' : ''}" data-act="filtro" data-v="${l}">${l}</button>`).join('')}</div>
    <div class="grid2"><div class="card col" style="padding:12px 14px;gap:4px;border-radius:14px"><span class="lbl">Entró</span><span class="num" style="font-size:16px;font-weight:600;color:var(--ing)">+ ${fmt(ent)}</span></div><div class="card col" style="padding:12px 14px;gap:4px;border-radius:14px"><span class="lbl">Salió</span><span class="num" style="font-size:16px;font-weight:600;color:var(--gas)">− ${fmt(sal)}</span></div></div>`;
  const keys = Object.keys(dias);
  if (!keys.length) {
    html += `<div class="empty">${svg(filtro === 'Ahorros' ? 'piggy' : 'list', 26, 'var(--mut)')}<b style="font-size:16px">${q ? 'No encontré nada con "' + esc(S.f.q) + '"' : filtro === 'Ahorros' ? 'No apartaste nada este mes' : 'Todavía no hay movimientos'}</b><button class="chip on" data-act="nuevo">Cargar uno</button></div>`;
  }
  keys.forEach((f) => {
    const d = new Date(f + 'T12:00');
    const tit = f === hoy ? 'Hoy · ' + DIAS[d.getDay()] + ' ' + d.getDate() : f === ayer ? 'Ayer · ' + DIAS[d.getDay()] + ' ' + d.getDate() : DIAS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
    const tot = dias[f].reduce((a, m) => a + signo(m) * m.monto, 0);
    html += `<section class="col" style="gap:6px"><div class="between" style="padding:0 2px"><span class="lbl" style="text-transform:uppercase;letter-spacing:.06em;font-size:12px">${tit}</span><span class="num" style="font-size:12px;color:var(--mut)">${tot >= 0 ? '+ ' : ''}${fmt(tot)}</span></div>
      <div class="card list" style="padding:0 14px;border-radius:18px">${dias[f].map((m) => { const c = catOf(m.categoria); const s = signo(m); return `<button class="item" style="height:62px;padding:0" data-act="editMov" data-id="${m.id}">${catIcon(c, 36)}<span class="col" style="flex:1;gap:2px;min-width:0"><span style="font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.nota || c.nombre)}</span><span class="lbl">${esc(c.nombre)}${m.tipo === 'retiro' ? ' · retiro' : m.tipo === 'ahorro' ? ' · ahorro' : ''}${movExtra(m)}</span></span><span class="num" style="font-size:14px;font-weight:600;color:${m.tipo === 'ingreso' ? 'var(--ing)' : m.tipo === 'gasto' ? 'var(--tx)' : 'var(--aho)'}">${s > 0 ? '+' : '−'} ${fmt(m.monto)}</span></button>`; }).join('')}</div></section>`;
  });
  if (keys.length) html += `<span style="font-size:12px;color:var(--mut2);text-align:center">Tocá un movimiento para editarlo o borrarlo</span>`;
  return html + '</div>';
}
