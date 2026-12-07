'use strict';
// Análisis y reportes.

/* ---------- análisis ---------- */
function rangoPeriodo(p, base) {
  if (p === '3 meses') return [mesSum(base, -2), base];
  if (p === 'Año') return [base.slice(0, 4) + '-01', base];
  if (p === 'Mes pasado') return [mesSum(base, -1), mesSum(base, -1)];
  return [base, base];
}
function totalesCat(ids, meses) { return ids.map((id) => ({ c: catOf(id), x: meses.reduce((a, m) => a + real(m, id), 0), p: meses.reduce((a, m) => a + plan(m, id), 0) })); }
// Dona "¿A dónde se va la plata?": 5 categorías más grandes + "Otras". Colores fijos por posición.
function dona(T, total) {
  const con = T.filter((o) => o.x > 0);
  if (!con.length || !total) return '';
  const top = con.slice(0, con.length > 6 ? 5 : 6), resto = con.slice(top.length);
  const P = top.map((o, i) => ({ n: o.c.nombre, x: o.x, k: 'var(--d' + (i + 1) + ')' }));
  if (resto.length) P.push({ n: 'Otras (' + resto.length + ')', x: resto.reduce((a, o) => a + o.x, 0), k: 'var(--d6)' });
  if (P.length === 6 && !resto.length) P[5].k = 'var(--d6)';
  const sel = S.f.dona != null && S.f.dona < P.length ? S.f.dona : null, R = 70, C = 2 * Math.PI * R, gap = P.length > 1 ? 3 : 0;
  let acc = 0;
  const arcos = P.map((p, i) => { const l = p.x / total * C, d = Math.max(l - gap, 0.5); const el = `<circle data-act="dona" data-i="${i}" cx="90" cy="90" r="${R}" fill="none" stroke="${p.k}" stroke-width="${sel === i ? 26 : 22}" stroke-dasharray="${d.toFixed(2)} ${(C - d).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" style="opacity:${sel == null || sel === i ? 1 : .3};transition:opacity .2s,stroke-width .2s;cursor:pointer" transform="rotate(-90 90 90)"><title>${esc(p.n)}: ${fmt(p.x)}</title></circle>`; acc += l; return el; }).join('');
  const c = sel == null ? { a: 'Total gastado', b: fmt(total), d: P.length + (resto.length ? ' grupos' : ' categorías') } : { a: P[sel].n, b: fmt(P[sel].x), d: Math.round(P[sel].x / total * 100) + '% del total' };
  return `<section class="card col" style="padding:18px;gap:14px"><span style="font-size:16px;font-weight:600">¿A dónde se va la plata?</span>
    <div style="position:relative;width:180px;height:180px;align-self:center"><svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="Distribución del gasto">${arcos}</svg>
      <div style="position:absolute;inset:34px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;gap:2px"><span style="font-size:11px;color:var(--mut);max-width:100px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.a)}</span><span class="num" style="font-size:17px;font-weight:700">${c.b}</span><span style="font-size:11px;color:var(--mut)">${c.d}</span></div></div>
    <div class="col" style="gap:0">${P.map((p, i) => `<button data-act="dona" data-i="${i}" class="between" style="padding:8px 2px;border-bottom:${i < P.length - 1 ? '1px solid var(--line2)' : '0'};opacity:${sel == null || sel === i ? 1 : .45}"><span class="row" style="gap:10px;min-width:0"><i style="width:10px;height:10px;border-radius:3px;background:${p.k};flex:none"></i><span style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.n)}</span></span><span class="row" style="gap:12px"><span class="num" style="font-size:12px;color:var(--mut)">${Math.round(p.x / total * 100)}%</span><span class="num" style="font-size:14px;font-weight:600;min-width:92px;text-align:right">${fmt(p.x)}</span></span></button>`).join('')}</div></section>`;
}
function vAnalisis() {
  const seg = `<div class="seg noprint" style="grid-template-columns:1fr 1fr"><button class="${S.sub !== 'reportes' ? 'on' : ''}" data-act="sub" data-v="resumen">Resumen</button><button class="${S.sub === 'reportes' ? 'on' : ''}" data-act="sub" data-v="reportes">Reportes</button></div>`;
  if (S.sub === 'reportes') return `<div class="page"><div class="noprint">${topbar('<h1 class="h1">Análisis</h1>')}</div>${seg}${vReportes()}</div>`;
  const per = S.f.per || 'Este mes', [a, b] = rangoPeriodo(per, S.mes), meses = mesesEntre(a, b);
  const T = totalesCat(cats('gasto', true).map((c) => c.id), meses).filter((o) => o.x || (avanzado() && o.p)).sort((x, y) => y.x - x.x || y.p - x.p);
  const total = T.reduce((s, o) => s + o.x, 0), max = Math.max(...T.map((o) => Math.max(o.x, o.p)), 1);
  const fij = T.filter((o) => esFijo(o.c)), vari = T.filter((o) => !esFijo(o.c));
  const sum = (arr, k) => arr.reduce((s, o) => s + o[k], 0);
  const fx = sum(fij, 'x'), vx = sum(vari, 'x'), fpct = total ? fx / total * 100 : 0, A = avanzado(), conPlan = A && T.some((o) => o.p);
  let html = `<div class="page">${topbar('<h1 class="h1">Análisis</h1>')}${seg}
    <div class="row" style="gap:6px;flex-wrap:wrap">${['Este mes', '3 meses', 'Año'].map((l) => `<button class="chip ${per === l ? 'on' : ''}" data-act="per" data-v="${l}">${l}</button>`).join('')}<span class="lbl" style="margin-left:auto">${meses.length > 1 ? mesNombre(a, true) + ' → ' + mesNombre(b, true) : mesNombre(a)}</span></div>
    ${dona(T, total)}${!A && !total ? `<div class="empty">${svg('pie', 26, 'var(--mut)')}<b style="font-size:16px">Sin gastos en este período</b><span style="font-size:14px;color:var(--mut)">Cuando cargues gastos, acá vas a ver en qué se va la plata.</span></div>` : ''}
    ${A || T.filter((o) => o.x > 0).length > 6 ? `<section class="card col" style="padding:18px;gap:12px"><div class="between"><span style="font-size:16px;font-weight:600">¿En qué gasto?</span><span class="num" style="font-size:16px;font-weight:700">${fmt(total)}</span></div>
    ${conPlan ? '<div class="row" style="gap:14px;font-size:12px;color:var(--mut)"><span>Barra: lo gastado</span><span class="row" style="gap:5px"><i style="width:2px;height:10px;background:var(--tx)"></i>lo proyectado</span></div>' : ''}
    ${T.map((o) => { const open = S.f.selCat === o.c.id; return `<button class="col" style="gap:6px;padding:4px 0;text-align:left;opacity:${o.x ? 1 : .55}" data-act="selCat" data-id="${o.c.id}">
      <div class="row">${svg(o.c.icono, 16, col(o.c.color))}<span style="flex:1;font-size:14px;font-weight:500">${esc(o.c.nombre)}</span><span class="num" style="font-size:12px;color:var(--mut)">${o.x && total ? Math.round(o.x / total * 100) + '%' : ''}</span><span class="num" style="font-size:14px;font-weight:600;min-width:92px;text-align:right">${o.x ? fmt(o.x) : 'Sin gastos aún'}</span></div>
      <div style="position:relative;height:8px;border-radius:4px;background:var(--raised)"><i style="position:absolute;left:0;top:0;bottom:0;width:${(o.x / max * 100).toFixed(1)}%;border-radius:4px;background:${col(o.c.color)}"></i>${conPlan && o.p ? `<i style="position:absolute;top:-3px;bottom:-3px;left:${Math.min(o.p / max * 100, 99.5).toFixed(1)}%;width:2px;background:var(--tx);border-radius:1px"></i>` : ''}</div>
      ${open && conPlan ? `<span style="font-size:12px;color:var(--tx2)">Proyectado ${fmt(o.p)} · ${o.x > o.p ? 'te pasaste ' + fmt(o.x - o.p) : 'te quedan ' + fmt(o.p - o.x)}</span>` : ''}</button>`; }).join('') || '<span style="color:var(--mut);font-size:14px">Sin datos en este período.</span>'}</section>` : ''}
    ${A ? `<section class="card col" style="padding:18px;gap:14px"><span style="font-size:16px;font-weight:600">Fijos vs. variables</span>
      <div class="row" style="height:12px;border-radius:6px;overflow:hidden;gap:3px"><i style="height:100%;width:${fpct.toFixed(1)}%;background:var(--blue)"></i><i style="height:100%;flex:1;background:var(--orange)"></i></div>
      <div class="grid2" style="gap:12px"><div class="col" style="gap:3px"><span class="lbl" style="color:var(--blue)">Fijos · ${Math.round(fpct)}%</span><span class="num" style="font-size:16px;font-weight:600">${fmt(fx)}</span><span style="font-size:12px;color:var(--mut)">de ${fmt(sum(fij, 'p'))} proyectado</span></div>
      <div class="col" style="gap:3px"><span class="lbl" style="color:var(--orange)">Variables · ${total ? 100 - Math.round(fpct) : 0}%</span><span class="num" style="font-size:16px;font-weight:600">${fmt(vx)}</span><span style="font-size:12px;color:var(--mut)">de ${fmt(sum(vari, 'p'))} proyectado</span></div></div></section>` : ''}`;
  if (A && per === 'Este mes' && S.mes === mesActual() && vx > 0) {
    reindex(); const tarjV = (idx.tarj[S.mes] || []).filter((o) => !esFijo(catOf(o.m.categoria)) && o.m.tipo === 'gasto').reduce((a, o) => a + o.monto, 0);
    const dia = new Date().getDate(), est = Math.max(0, vx - tarjV) / dia * diasDelMes(S.mes) + tarjV, vp = sum(vari, 'p');
    html += `<section class="card col" style="padding:18px;gap:10px"><span style="font-size:16px;font-weight:600">Si seguís a este ritmo…</span>
      <span style="font-size:14px;color:var(--tx2);line-height:1.45">En variables cerrarías el mes en <b class="num" style="color:${est > vp ? 'var(--orange)' : 'var(--ok)'}">${fmt(Math.round(est))}</b> contra <b class="num">${fmt(vp)}</b> planificados.${tarjV ? ` Ya incluye <b class="num">${fmt(tarjV)}</b> de tarjeta que vence este mes.` : ''}</span>
      ${dia < 10 ? `<div class="note">${svg('info', 16, 'var(--mut)', 2)}<span>Van ${dia} ${dia === 1 ? 'día' : 'días'}: la estimación es poco confiable hasta el día 10.</span></div>` : ''}</section>`;
  }
  const desv = !A ? [] : T.filter((o) => o.p > 0 && o.x > 0).map((o) => ({ ...o, r: o.x / o.p })).sort((x, y) => y.r - x.r).slice(0, 4);
  if (desv.length) html += `<section class="card col" style="padding:14px 18px;gap:2px"><span style="font-size:16px;font-weight:600;padding-bottom:6px">Dónde te desviás del plan</span>${desv.map((o) => `<div class="between" style="padding:9px 0;border-bottom:1px solid var(--line2)"><span style="font-size:14px">${esc(o.c.nombre)}</span>${(() => { const fijo = esFijo(o.c); if (fijo && o.r >= 0.95 && o.r <= 1.02) return '<span class="num" style="font-size:14px;font-weight:600;color:var(--ok)">✓ Pagado</span>'; const over = o.r > (fijo ? 1.02 : 1); return `<span class="num" style="font-size:14px;font-weight:600;color:${over ? 'var(--over)' : !fijo && o.r >= .8 ? 'var(--warn)' : 'var(--ok)'}">${over ? (fijo ? '+ ' + fmt(o.x - o.p) + ' sobre lo previsto' : '⚠ + ' + fmt(o.x - o.p) + ' (+' + Math.max(1, Math.round((o.r - 1) * 100)) + '%)') : fijo ? 'Pagaste ' + Math.round(o.r * 100) + '%' : Math.round(o.r * 100) + '% usado'}</span>`; })()}</div>`).join('')}</section>`;
  return html + '</div>';
}

/* ---------- reportes ---------- */
function repCfg() {
  if (!S.f.rep) S.f.rep = { per: 'Este mes', desde: mesSum(mesActual(), -2), hasta: mesActual(), tipos: { gasto: true, ingreso: false, ahorro: false }, sel: null, grupo: 'Categoría', comp: true };
  if (!avanzado()) S.f.rep.comp = false;
  return S.f.rep;
}
function repRango(R) { return R.per === 'Elegir meses' ? [R.desde, R.hasta] : rangoPeriodo(R.per, mesActual()); }
function repNombre(R) { const t = Object.keys(R.tipos).filter((k) => R.tipos[k]).map((k) => ({ gasto: 'Gastos', ingreso: 'Ingresos', ahorro: 'Ahorros' }[k])).join(' + ') || 'Nada'; return t + ' · ' + (R.per === 'Elegir meses' ? mesNombre(R.desde, true) + ' → ' + mesNombre(R.hasta, true) : R.per.toLowerCase()); }
function repDatos(R) {
  const [a, b] = repRango(R), meses = mesesEntre(a, b);
  const ids = cats(null, true).filter((c) => R.tipos[c.tipo] && (!R.sel || R.sel.includes(c.id))).map((c) => c.id);
  if (R.grupo === 'Categoría') return { filas: totalesCat(ids, meses).filter((o) => o.x || o.p).sort((x, y) => y.x - x.x).map((o) => ({ name: o.c.nombre, color: o.c.color, x: o.x, p: o.p })), meses };
  if (R.grupo === 'Mes') return { filas: meses.map((m) => ({ name: mesNombre(m, true), color: '#8DB8FF', x: ids.reduce((s, id) => s + real(m, id), 0), p: ids.reduce((s, id) => s + plan(m, id), 0) })), meses };
  const sem = {}, lunes = (iso) => { const d = new Date(iso + 'T12:00'), l = new Date(d); l.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return l.getFullYear() + '-' + pad(l.getMonth() + 1) + '-' + pad(l.getDate()); };
  S.data.movimientos.filter((m) => ids.includes(m.categoria) && !porResumen(m) && m.fecha.slice(0, 7) >= a && m.fecha.slice(0, 7) <= b).forEach((m) => { const k = lunes(m.fecha); sem[k] = (sem[k] || 0) + (m.tipo === 'retiro' ? -m.monto : m.monto); });
  meses.forEach((mm) => (idx.tarj[mm] || []).filter((o) => ids.includes(o.m.categoria)).forEach((o) => { const k = lunes(mm + '-' + pad(Math.min(+o.t.vence, diasDelMes(mm)))); sem[k] = (sem[k] || 0) + o.monto; }));
  return { filas: Object.keys(sem).sort().map((k) => ({ name: 'Sem. ' + +k.slice(8) + '/' + +k.slice(5, 7), color: '#7FD8E0', x: sem[k], p: 0 })), meses, sinPlan: true };
}
function vReportes() {
  const R = repCfg(), D = repDatos(R), total = D.filas.reduce((s, f) => s + f.x, 0), max = Math.max(...D.filas.map((f) => Math.max(f.x, R.comp ? f.p : 0)), 1);
  const allCats = cats(null).filter((c) => R.tipos[c.tipo]);
  const isSel = (id) => !R.sel || R.sel.includes(id);
  const esFav = S.favs.some((f) => JSON.stringify(f.cfg) === JSON.stringify(R));
  const hist = mesesHistorial();
  return `<section class="col" style="gap:10px"><div class="between"><h2 class="h2" style="font-size:16px">Resumen de cada mes</h2><span class="lbl">PDF de una hoja</span></div>
    <div class="card list" style="padding:2px 14px">${hist.map((m) => { const r = resumen(m); return `<div class="item" style="gap:10px"><span class="col" style="flex:1;gap:2px"><span style="font-size:14px;font-weight:600">${esc(mesNombre(m))}</span><span class="lbl">Balance <b class="num" style="color:${r.cierreReal < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(r.cierreReal)}</b></span></span><button class="chip" style="height:34px;background:var(--raised)" data-act="histPdf" data-v="${m}">${svg('down', 15, 'currentColor', 2)}PDF</button><button class="chip" style="height:34px;background:var(--raised)" data-act="histImg" data-v="${m}">${svg('share', 15, 'currentColor', 2)}Imagen</button></div>`; }).join('')}</div></section>
  <section class="col noprint" style="gap:10px"><h2 class="h2" style="font-size:16px">Mis reportes guardados</h2>
    ${S.favs.length ? `<div class="card list" style="padding:2px 14px">${S.favs.map((f, i) => `<div class="item"><button class="row" style="flex:1;gap:12px;text-align:left" data-act="abrirFav" data-i="${i}"><span class="ico" style="background:var(--info-bg)">${svg('star', 18, 'var(--info-tx)')}</span><span class="col" style="gap:2px"><span style="font-size:14px;font-weight:600">${esc(f.nombre)}</span><span class="lbl">Se actualiza solo</span></span></button><button data-act="borrarFav" data-i="${i}" aria-label="Quitar de guardados" style="color:var(--mut);padding:8px">${svg('x', 16)}</button></div>`).join('')}</div>` : `<div class="note">${svg('star', 16, 'var(--mut)')}<span>Armá un reporte abajo y tocá "Guardar" para tenerlo acá.</span></div>`}</section>
  <section class="card col noprint" style="padding:18px;gap:16px"><h2 class="h2" style="font-size:16px">Armar un reporte</h2>
    <div class="col" style="gap:8px"><span class="lbl">Período</span><div class="row" style="flex-wrap:wrap;gap:6px">${['Este mes', 'Mes pasado', '3 meses', 'Año', 'Elegir meses'].map((l) => `<button class="chip ${R.per === l ? 'on' : ''}" style="${R.per === l ? '' : 'background:var(--sunk)'}" data-act="rep" data-k="per" data-v="${l}">${l}</button>`).join('')}</div>
    ${R.per === 'Elegir meses' ? `<div class="grid2"><label class="fld"><span class="lbl">Desde</span><input type="month" data-in="repDesde" value="${R.desde}"></label><label class="fld"><span class="lbl">Hasta</span><input type="month" data-in="repHasta" value="${R.hasta}"></label></div>` : ''}</div>
    <div class="col" style="gap:8px"><span class="lbl">Qué incluir</span><div class="row" style="flex-wrap:wrap;gap:6px">${[['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['ahorro', 'Ahorros']].map(([k, l]) => `<button class="chip" style="background:${R.tipos[k] ? 'var(--ok-bg)' : 'var(--sunk)'};color:${R.tipos[k] ? 'var(--ok)' : 'var(--mut)'};border:1px solid ${R.tipos[k] ? 'var(--ok-bd)' : 'var(--sunk)'}" data-act="repTipo" data-v="${k}">${R.tipos[k] ? '✓ ' : ''}${l}</button>`).join('')}</div></div>
    <div class="col" style="gap:8px"><div class="between"><span class="lbl">Categorías</span><button class="link" data-act="repTodas">${!R.sel ? 'Elegir algunas' : 'Todas'}</button></div>
      <div class="row" style="flex-wrap:wrap;gap:6px">${allCats.map((c) => `<button class="chip" style="height:30px;font-size:12px;background:${isSel(c.id) ? 'var(--raised)' : 'var(--sunk)'};color:${isSel(c.id) ? 'var(--tx)' : 'var(--mut2)'};border:1px solid ${isSel(c.id) ? 'var(--line3)' : 'var(--sunk)'}" data-act="repCat" data-id="${c.id}"><i style="width:8px;height:8px;border-radius:3px;background:${col(c.color)}"></i>${esc(c.nombre)}</button>`).join('')}</div></div>
    <div class="col" style="gap:8px"><span class="lbl">Agrupar por</span><div class="seg" style="grid-template-columns:repeat(3,1fr);background:var(--sunk)">${['Categoría', 'Mes', 'Semana'].map((g) => `<button class="${R.grupo === g ? 'on' : ''}" data-act="rep" data-k="grupo" data-v="${g}">${g}</button>`).join('')}</div></div>
    ${avanzado() ? `<button class="between" data-act="repComp" role="switch" aria-checked="${R.comp}"><span style="font-size:14px;font-weight:500">Comparar con lo proyectado</span><span style="width:46px;height:28px;border-radius:14px;background:${R.comp ? 'var(--switch)' : 'var(--line3)'};position:relative;display:block"><i style="position:absolute;top:3px;left:${R.comp ? 21 : 3}px;width:22px;height:22px;border-radius:11px;background:var(--tx)"></i></span></button>` : ''}</section>
  <section id="report" class="card col" style="padding:18px;gap:12px;border-color:var(--ok-bd)">
    <div class="between" style="align-items:flex-start"><div class="col" style="gap:2px"><span class="lbl">Reporte</span><span style="font-size:16px;font-weight:700">${esc(repNombre(R))}</span></div><span class="num" style="font-size:16px;font-weight:700">${fmt(total)}</span></div>
    ${D.filas.map((f) => `<div class="col" style="gap:5px"><div class="between" style="font-size:12px"><span style="font-weight:500">${esc(f.name)}</span><span class="num" style="color:var(--mut)">${fmt(f.x)}${R.comp && f.p ? ' / ' + fmtK(f.p) : ''}</span></div>
      <div style="position:relative;height:8px;border-radius:4px;background:var(--raised)"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.max(0, f.x / max * 100).toFixed(1)}%;border-radius:4px;background:${col(f.color)}"></i>${R.comp && f.p ? `<i style="position:absolute;top:-3px;bottom:-3px;left:${Math.min(f.p / max * 100, 99.5).toFixed(1)}%;width:2px;background:var(--tx)"></i>` : ''}</div></div>`).join('') || '<span style="font-size:14px;color:var(--mut);text-align:center;padding:10px 0">No hay datos para este reporte.</span>'}
    ${R.comp && !D.sinPlan && D.filas.length ? '<span style="font-size:12px;color:var(--mut)">La rayita blanca marca lo proyectado.</span>' : ''}
    <div class="row noprint" style="gap:8px"><button class="btn" style="height:44px;font-size:12px;${esFav ? 'background:var(--info-bg);color:var(--info-tx)' : 'background:var(--acc);color:var(--on-acc)'}" data-act="favRep">${svg('star', 16)}${esFav ? 'Guardado' : 'Guardar'}</button>
    <button class="btn sec" style="height:44px;font-size:12px;color:var(--tx)" data-act="pdf">${svg('down', 16)}PDF</button>
    <button class="btn sec" style="height:44px;font-size:12px;color:var(--tx)" data-act="compartir">${svg('share', 16)}Imagen</button></div></section>`;
}
