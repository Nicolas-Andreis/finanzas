'use strict';
// Proyección (solo modo avanzado).

/* ---------- proyección ---------- */
// Proyección a N meses desde el mes actual. Los meses sin plan cargado se estiman:
// cada categoría usa el promedio de sus últimos 3 meses planificados; las cuotas terminan donde terminan; no se asume ahorro.
function proyMes(m) {
  const conPlan = idx.months.has(m);
  if (conPlan) { const r = resumen(m); const actual = m === mesActual(); return { m, est: false, ing: actual ? Math.max(r.ingPlan, r.ingReal) : r.ingPlan, gas: actual ? r.fijEff + Math.max(r.varPlan, r.varReal) : r.gasPlan, aho: actual ? r.ahoEff : r.ahoPlan }; }
  const planeados = [...idx.months].filter((x) => x < m).sort().slice(-3);
  let ing = 0, gas = 0, aho = 0;
  if (planeados.length) S.data.categorias.forEach((c) => {
    if (c.archivada) return;
    if (c.grupo === 'cuota') { const f = finCuota(c); if (!f || f < m) return; }
    const v = planeados.reduce((s, x) => s + plan(x, c.id), 0) / planeados.length;
    if (c.tipo === 'ingreso') ing += v; else if (c.tipo === 'ahorro') aho += v; else gas += v;
  });
  return { m, est: true, ing: Math.round(ing), gas: Math.round(gas), aho: Math.round(aho) };
}
function vProy() {
  reindex();
  if (!idx.months.size) return `<div class="page">${topbar('<h1 class="h1">Proyección</h1>')}<div class="empty">${svg('trend', 26, 'var(--mut)')}<b>Todavía no hay meses proyectados</b><span style="font-size:14px;color:var(--mut)">Cargá cuánto pensás cobrar y gastar.</span><button class="chip on" data-act="editMes" data-v="${mesActual()}">Cargar el plan de este mes</button></div></div>`;
  return `<div class="page">${topbar('<h1 class="h1">Proyección</h1>')}${sliderHoriz()}<div id="proyBody" class="col${S.anim ? ' anim' : ''}" style="gap:16px">${proyBody()}</div></div>`;
}
const hzTxt = (N) => (N === 1 ? 'Este mes' : 'Próximos ' + N + ' meses');
const hzRango = (N) => { const d = mesActual(); return N === 1 ? mesNombre(d) : mesNombre(d, true) + ' → ' + mesNombre(mesSum(d, N - 1), true); };
function sliderHoriz() {
  const N = S.horizonte || 12;
  return `<section class="card col" style="padding:16px 18px 10px;gap:10px">
    <div class="between"><span id="hzTxt" style="font-size:16px;font-weight:700">${hzTxt(N)}</span><span id="hzRango" class="lbl">${hzRango(N)}</span></div>
    <input type="range" class="hz" min="1" max="24" step="1" value="${N}" data-in="horiz" style="--p:${((N - 1) / 23 * 100).toFixed(2)}%" aria-label="Meses a proyectar" aria-valuetext="${hzTxt(N)}">
    <div class="hzticks">${[1, 3, 6, 12, 24].map((k) => `<button data-act="horizonte" data-v="${k}" style="left:${((k - 1) / 23 * 100).toFixed(2)}%" class="${N === k ? 'on' : ''}">${k}</button>`).join('')}</div></section>`;
}
function proyFilas() {
  const N = S.horizonte || 12, desde = mesActual();
  // Ahorro acumulado al cierre de cada mes: lo ya apartado en meses anteriores (real) + lo de cada mes proyectado.
  let acAho = S.data.movimientos.filter((m) => m.fecha.slice(0, 7) < desde && (m.tipo === 'ahorro' || m.tipo === 'retiro')).reduce((s, m) => s + (m.tipo === 'retiro' ? -m.monto : m.monto), 0);
  return mesesEntre(desde, mesSum(desde, N - 1)).map(proyMes).map((o) => { acAho += o.aho; return { ...o, disp: o.ing - o.gas - o.aho, acAho }; });
}
const niceMax = (v) => { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => k * p >= v * 1.04) || 10) * p; };
const mK = (t) => { const a = Math.abs(t); const s = a >= 1e6 ? (a / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : String(Math.round(a)); return (t < 0 ? '−' : '') + s; };
// Curva suave que no se pasa de los puntos (monótona).
function curva(P) {
  if (P.length < 2) return P.length ? `M${P[0][0]},${P[0][1]}` : '';
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  let s = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const dx = (P[i + 1][0] - P[i][0]) / 3; s += ` C${(P[i][0] + dx).toFixed(1)},${(P[i][1] + m[i] * dx).toFixed(1)} ${(P[i + 1][0] - dx).toFixed(1)},${(P[i + 1][1] - m[i + 1] * dx).toFixed(1)} ${P[i + 1][0].toFixed(1)},${P[i + 1][1].toFixed(1)}`; }
  return s;
}
function tipHtml(R, i, filas, W, x) {
  if (i == null || !R[i]) return '';
  const left = Math.max(12, Math.min(88, x / W * 100));
  return `<div class="tip" style="left:${left}%"><b>${esc(mesNombre(R[i].m))}${R[i].est ? ' · estimado' : ''}</b>${filas.map(([l, v, c]) => `<span class="between" style="gap:14px"><span class="row" style="gap:6px">${c ? `<i style="width:8px;height:8px;border-radius:2px;background:${c}"></i>` : ''}${l}</span><span class="num" style="font-weight:600">${fmt(v)}</span></span>`).join('')}</div>`;
}
// En escritorio los gráficos van a media pantalla: se dibujan más anchos para que el texto no se agrande.
const anchoChart = () => (matchMedia('(min-width:1000px)').matches ? 480 : 340);
function chartBarras(R) {
  const W = anchoChart(), H = 190, L = 40, T = 14, B = 24, n = R.length, band = (W - L) / n, bw = Math.max(3, Math.min(14, band * 0.34)), r = Math.min(4, bw / 2);
  const hi = niceMax(Math.max(...R.map((o) => Math.max(o.ing, o.gas)), 1)), Y = (v) => T + (H - T - B) * (1 - Math.max(0, v) / hi);
  const barra = (x, v, color, cls) => { const y = Y(v), h = H - B - y; if (h <= 0.5) return ''; const rr = Math.min(r, h); return `<path class="bar ${cls}" d="M${x.toFixed(1)},${(H - B).toFixed(1)}V${(y + rr).toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${(x + rr).toFixed(1)},${y.toFixed(1)}H${(x + bw - rr).toFixed(1)}Q${(x + bw).toFixed(1)},${y.toFixed(1)} ${(x + bw).toFixed(1)},${(y + rr).toFixed(1)}V${(H - B).toFixed(1)}Z" style="fill:${color}"/>`; };
  const sel = S.f.tip && S.f.tip.c === 'b' ? S.f.tip.i : null, cx = (i) => L + band * i + band / 2;
  const labs = [...new Set([0, Math.round((n - 1) / 2), n - 1])];
  return `<section class="card col" style="padding:18px 14px 12px;gap:10px"><div class="between"><span style="font-size:16px;font-weight:600">Ingresos y gastos</span><span class="lbl">por mes</span></div>
    <div class="row" style="gap:14px;font-size:12px;color:var(--tx2)"><span class="row" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:var(--ing)"></i>Ingresos</span><span class="row" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:var(--gas)"></i>Gastos</span></div>
    <div style="position:relative">${tipHtml(R, sel, [['Ingresos', sel != null ? R[sel].ing : 0, 'var(--ing)'], ['Gastos', sel != null ? R[sel].gas : 0, 'var(--gas)'], ['Disponible', sel != null ? R[sel].disp : 0]], W, sel != null ? cx(sel) : 0)}
    <svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ingresos y gastos por mes">
      ${[hi, hi / 2, 0].map((t) => `<line x1="${L}" y1="${Y(t).toFixed(1)}" x2="${W}" y2="${Y(t).toFixed(1)}" style="stroke:var(--line2)"/><text x="${L - 8}" y="${(Y(t) + 4).toFixed(1)}" class="ax" text-anchor="end">${mK(t)}</text>`).join('')}
      ${R.map((o, i) => `<g style="opacity:${sel == null || sel === i ? 1 : 0.35};transition:opacity .15s">${barra(cx(i) - bw - 1, o.ing, 'var(--ing)', '')}${barra(cx(i) + 1, o.gas, 'var(--gas)', '')}</g>`).join('')}
      ${labs.map((i) => `<text x="${(i === 0 && n > 1 ? L + band * 0.1 : i === n - 1 && n > 1 ? W - 2 : cx(i)).toFixed(1)}" y="${H - 6}" class="ax" text-anchor="${i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}">${mesNombre(R[i].m, true)}</text>`).join('')}
      ${R.map((o, i) => `<rect data-act="tip" data-c="b" data-i="${i}" x="${(L + band * i).toFixed(1)}" y="0" width="${band.toFixed(1)}" height="${H}" fill="transparent" style="cursor:pointer"/>`).join('')}
    </svg></div></section>`;
}
function chartAcum(R) {
  const W = anchoChart(), H = 180, L = 40, T = 14, B = 24, n = R.length;
  let a = 0; const acc = R.map((o) => (a += o.disp));
  const hi = niceMax(Math.max(...acc, 0)), lo = Math.min(0, ...acc) < 0 ? -niceMax(-Math.min(...acc)) : 0;
  const X = (i) => L + 8 + (W - L - 16) * (n === 1 ? 0.5 : i / (n - 1)), Y = (v) => T + (H - T - B) * (hi - v) / (hi - lo || 1);
  const P = acc.map((v, i) => [X(i), Y(v)]), path = curva(P), base = Y(0);
  const sel = S.f.tip && S.f.tip.c === 'a' ? S.f.tip.i : null, ok = acc[n - 1] >= 0, color = ok ? 'var(--ok)' : 'var(--over)';
  const labs = [...new Set([0, Math.round((n - 1) / 2), n - 1])], step = (W - L) / n;
  return `<section class="card col" style="padding:18px 14px 12px;gap:10px"><div class="between"><span style="font-size:16px;font-weight:600">Disponible acumulado</span><span class="num" style="font-size:14px;font-weight:700;color:${color}">${fmt(acc[n - 1])}</span></div>
    <div style="position:relative">${tipHtml(R, sel, [['En el mes', sel != null ? R[sel].disp : 0], ['Acumulado', sel != null ? acc[sel] : 0, color]], W, sel != null ? X(sel) : 0)}
    <svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Disponible acumulado mes a mes">
      <defs><linearGradient id="gAcum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.32"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></linearGradient></defs>
      ${[hi, lo].filter((t, i, s) => s.indexOf(t) === i).concat(lo < 0 ? [] : []).map((t) => `<line x1="${L}" y1="${Y(t).toFixed(1)}" x2="${W}" y2="${Y(t).toFixed(1)}" style="stroke:var(--line2)"/><text x="${L - 8}" y="${(Y(t) + 4).toFixed(1)}" class="ax" text-anchor="end">${mK(t)}</text>`).join('')}
      ${lo < 0 ? `<line x1="${L}" y1="${base.toFixed(1)}" x2="${W}" y2="${base.toFixed(1)}" style="stroke:var(--line3)" stroke-dasharray="3 4"/><text x="${L - 8}" y="${(base + 4).toFixed(1)}" class="ax" text-anchor="end">0</text>` : ''}
      <path class="ar" d="${path} L${P[n - 1][0].toFixed(1)},${base.toFixed(1)} L${P[0][0].toFixed(1)},${base.toFixed(1)}Z" fill="url(#gAcum)"/>
      <path class="ln" pathLength="1" d="${path}" fill="none" style="stroke:${color}" stroke-width="2.5" stroke-linecap="round"/>
      ${sel != null ? `<line x1="${X(sel).toFixed(1)}" y1="${T}" x2="${X(sel).toFixed(1)}" y2="${H - B}" style="stroke:var(--line3)"/><circle cx="${X(sel).toFixed(1)}" cy="${Y(acc[sel]).toFixed(1)}" r="5.5" style="fill:${color};stroke:var(--card)" stroke-width="2.5"/>` : `<circle cx="${P[n - 1][0].toFixed(1)}" cy="${P[n - 1][1].toFixed(1)}" r="5" style="fill:${color};stroke:var(--card)" stroke-width="2.5"/>`}
      ${labs.map((i) => `<text x="${X(i).toFixed(1)}" y="${H - 6}" class="ax" text-anchor="${n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}">${mesNombre(R[i].m, true)}</text>`).join('')}
      ${R.map((o, i) => `<rect data-act="tip" data-c="a" data-i="${i}" x="${(L + step * i).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}" fill="transparent" style="cursor:pointer"/>`).join('')}
    </svg></div></section>`;
}
function proyBody() {
  const R = proyFilas(), n = R.length, desde = R[0].m, sum = (k) => R.reduce((s, o) => s + o[k], 0);
  const I = sum('ing'), G = sum('gas'), A = sum('aho'), D = I - G - A, estimados = R.filter((o) => o.est).length;
  const hitos = [];
  cats('gasto').filter((c) => c.grupo === 'cuota' && mesesPlan().filter((m) => plan(m, c.id) > 0).length > 1).forEach((c) => { const f = finCuota(c); const m = f && mesSum(f, 1); if (m && m > desde && m <= R[n - 1].m) hitos.push({ m, t: `Terminás ${c.nombre}: +${fmt(plan(f, c.id))}/mes` }); });
  cats('gasto').filter((c) => c.grupo === 'fijo').forEach((c) => { for (let i = 1; i < n; i++) { if (R[i].est) break; const a = plan(R[i - 1].m, c.id), b = plan(R[i].m, c.id), sig = R[i + 1] && !R[i + 1].est ? plan(R[i + 1].m, c.id) : b; if (a > 0 && b > 0 && Math.abs(b - a) / a >= 0.2 && Math.abs(b - a) >= 50000 && Math.abs(sig - b) <= b * 0.1) hitos.push({ m: R[i].m, t: `${c.nombre} pasa a ${fmt(b)}` }); } });
  hitos.sort((a, b) => (a.m < b.m ? -1 : 1));
  const alertas = alertasDatos().filter((a) => a.mes >= desde && a.mes <= R[n - 1].m);
  const fila = (l, v, c) => `<div class="between"><span class="row" style="gap:8px;font-size:14px;color:var(--tx2)"><i style="width:8px;height:8px;border-radius:2px;background:${c}"></i>${l}</span><span class="num" style="font-size:15px;font-weight:600">${fmt(v)}</span></div>`;
  return `<section class="card col" style="padding:20px;gap:14px;background:var(--hero)">
    <div class="col" style="gap:4px"><button class="row lbl" style="gap:6px;text-align:left" data-act="proyInfo" aria-expanded="${!!S.f.proyInfo}">${n === 1 ? 'Disponible este mes' : 'Disponible en ' + n + ' meses'} ${svg('info', 14, 'currentColor', 2)}</button>
    <span class="num" style="font-size:44px;font-weight:600;letter-spacing:-.045em;line-height:1.05;color:${D < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(D)}</span>
    ${n > 1 ? `<span style="font-size:14px;color:var(--tx2)">≈ <b class="num">${fmt(Math.round(D / n))}</b> por mes</span>` : ''}</div>
    ${S.f.proyInfo ? '<div class="note">Disponible es lo que te queda después de tus gastos y de lo que separás para ahorro. Sale de tu plan; en el mes actual, si ya cobraste o gastaste más de lo previsto, se usa lo real.</div>' : ''}
    <div class="col" style="gap:8px;border-top:1px solid var(--line);padding-top:12px">${fila('Ingresos', I, 'var(--ing)')}${fila('Gastos', G, 'var(--gas)')}${fila(A < 0 ? 'Sacás de ahorro' : 'Ahorro', Math.abs(A), 'var(--aho)')}</div>
    ${estimados ? `<div class="note">${svg('info', 16, 'var(--mut)', 2)}<span>${estimados === 1 ? '1 mes no tiene' : estimados + ' meses no tienen'} plan: los estimé con el promedio de tus últimos 3 meses. Tocalo abajo para cargarlo.</span></div>` : ''}
  </section>
  ${n > 1 ? chartBarras(R) + chartAcum(R) : ''}
  ${hitos.length || alertas.length ? `<div class="col" style="gap:8px">${hitos.slice(0, 5).map((h) => `<div class="row" style="background:var(--card);border-radius:16px;padding:10px 12px"><span class="num" style="font-size:12px;font-weight:600;color:var(--info-tx);width:56px;flex-shrink:0">${mesNombre(h.m, true)}</span><span style="font-size:12px;color:var(--tx2)">${esc(h.t)}</span></div>`).join('')}
    ${alertas.map((a) => `<div class="row" style="align-items:flex-start;background:var(--card);border-radius:16px;padding:10px 12px">${svg('warn', 16, 'var(--warn)', 2)}<span style="font-size:12px;color:var(--tx2);line-height:1.4">¿Error de tipeo? ${esc(a.c.nombre)} en ${esc(mesNombre(a.mes, true))} figura <b class="num">${fmt(a.v)}</b>; lo normal es ${fmt(a.med)}.</span></div>`).join('')}</div>` : ''}
  <section class="col" style="gap:10px"><div class="between"><h2 class="h2">Mes a mes</h2><span class="lbl">Tocá un mes para editarlo</span></div>
    ${R.map((o) => { const h = o.m === mesActual() ? hoyCard() : null; return `<button class="card col" style="padding:14px 16px;gap:10px;text-align:left;width:100%" data-act="editMes" data-v="${o.m}">
      <div class="between"><span class="row" style="gap:8px"><b style="font-size:15px">${esc(mesNombre(o.m))}</b>${o.m === desde ? '<span class="tag" style="background:var(--ok-bg);color:var(--ok)">Este mes</span>' : ''}${o.est ? '<span class="tag">Estimado</span>' : ''}</span>${svg('edit', 16, 'var(--mut2)', 2)}</div>
      <div class="col" style="gap:5px">${(h ? h.filas : [['Ingresos', o.ing, 'var(--ing)'], ['Gastos', o.gas, 'var(--gas)']].concat(o.aho ? [[o.aho < 0 ? 'Sacás de ahorro' : 'Ahorro', Math.abs(o.aho), 'var(--aho)']] : [])).map(([l, v, c]) => `<div class="between" style="font-size:13px"><span class="row" style="gap:7px;color:var(--tx2)"><i style="width:7px;height:7px;border-radius:2px;background:${c}"></i>${l}</span><span class="num" style="color:var(--tx2)">${fmt(v)}</span></div>`).join('')}</div>
      <div class="between" style="border-top:1px solid var(--line2);padding-top:9px"><span class="lbl">${h ? 'Disponible hoy' : 'Disponible'}</span><span class="num" style="font-size:17px;font-weight:700;color:${(h ? h.disp : o.disp) < 0 ? 'var(--over)' : 'var(--ok)'}">${fmt(h ? h.disp : o.disp)}</span></div>
      <div class="between" style="margin-top:-4px"><span class="lbl">Ahorro acumulado</span><span class="num" style="font-size:14px;font-weight:600;color:var(--aho)">${fmt(o.acAho)}</span></div></button>`; }).join('')}</section>`;
}
// Mes en curso en "Mes a mes": lo real (cobrado, gastado, lo que falta pagar de fijos) en vez de lo proyectado.
// Da lo mismo que "Para gastar hasta fin de mes" de Inicio.
function hoyCard() {
  const r = resumen(mesActual()), porPagar = r.fijEff - r.fijReal;
  const filas = [['Cobrado', r.ingReal, 'var(--ing)'], ['Gastado', r.gasReal, 'var(--gas)']];
  if (porPagar > 0) filas.push(['Fijos y cuotas por pagar', porPagar, 'var(--gas)']);
  if (r.ahoEff) filas.push([r.ahoEff < 0 ? 'Sacás de ahorro' : 'Ahorro', Math.abs(r.ahoEff), 'var(--aho)']);
  return { filas, disp: r.libreCobrado };
}
