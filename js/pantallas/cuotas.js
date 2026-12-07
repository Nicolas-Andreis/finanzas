'use strict';
// Cuotas y créditos (solo modo avanzado).

/* ---------- cuotas ---------- */
function vCuotas() {
  const hoy = mesActual();
  const cu = cats('gasto').filter((c) => c.grupo === 'cuota').map((c) => {
    const ms = mesesPlan().filter((m) => m >= hoy && plan(m, c.id) > 0);
    const resta = ms.reduce((s, m) => s + plan(m, c.id), 0) - Math.min(real(hoy, c.id), plan(hoy, c.id));
    return { c, ms, resta, fin: finCuota(c), cuota: plan(hoy, c.id) || (ms[0] ? plan(ms[0], c.id) : 0) };
  }).filter((o) => o.ms.length).sort((a, b) => b.cuota - a.cuota);
  const meses = mesesPlan().filter((m) => m >= hoy);
  const carga = meses.map((m) => cats('gasto').filter((c) => c.grupo === 'cuota').reduce((s, c) => s + plan(m, c.id), 0));
  carga.push(0);
  const maxC = Math.max(...carga, 1), n = carga.length, step = 322 / n;
  const total = cu.reduce((s, o) => s + o.resta, 0), estMes = carga[0] || 0;
  const lib = proximaLiberacion(hoy);
  const sinCuotas = meses.find((m, i) => carga[i] === 0) || mesSum(meses[meses.length - 1] || hoy, 1);
  return `<div class="page"><header class="row" style="gap:12px"><button class="iconbtn" data-act="go" data-v="${esAncho() ? 'inicio' : 'mas'}" aria-label="Volver">${svg('back', 20, 'currentColor', 2)}</button><h1 class="h1">Cuotas y créditos</h1></header>
  ${!cu.length ? `<div class="empty">${svg('card', 26, 'var(--mut)')}<b>No tenés cuotas activas</b><span style="font-size:14px;color:var(--mut);line-height:1.45">Acá van los préstamos y créditos que pagás en cuotas fijas: creá una categoría de tipo "Cuota" con el monto y los meses.${f2() ? ' Las compras con tarjeta en cuotas se ven en Inicio, en Tarjetas.' : ''}</span><button class="chip on" data-act="go" data-v="cats">Ir a Categorías</button></div></div>` : `
  <section class="card col" style="padding:20px;gap:14px;background:var(--hero2)">
    <div class="grid2" style="gap:12px"><div class="col" style="gap:4px"><span class="lbl">Pagás este mes</span><span class="num" style="font-size:24px;font-weight:700;color:var(--orange)">${fmt(estMes)}</span></div><div class="col" style="gap:4px"><span class="lbl">Te falta en total</span><span class="num" style="font-size:24px;font-weight:700">${fmt(total)}</span></div></div>
    <svg width="100%" viewBox="0 0 330 110" role="img" aria-label="Cuánto pagás de cuotas cada mes"><line x1="0" y1="86" x2="330" y2="86" style="stroke:var(--line3)"/>
      ${carga.map((v, i) => { const h = v ? Math.max(v / maxC * 76, 3) : 2; return `<rect x="${(4 + i * step).toFixed(1)}" y="${(86 - h).toFixed(1)}" width="${Math.max(3, step - 5).toFixed(1)}" height="${h.toFixed(1)}" rx="2" style="fill:${i === 0 ? 'var(--orange)' : v === 0 ? 'var(--line3)' : v < estMes * 0.5 ? 'var(--ok)' : 'var(--cuota-mid)'}"/>`; }).join('')}
      <text x="0" y="106" class="ax">${mesNombre(hoy, true)}</text><text x="330" y="106" class="ax" text-anchor="end">${mesNombre(mesSum(meses[meses.length - 1] || hoy, 1), true)}</text></svg>
    ${lib ? `<span style="font-size:12px;color:var(--tx2);line-height:1.4">En <b>${esc(mesNombre(lib.mes).toLowerCase())}</b> terminás ${esc(lib.c.nombre)} y te liberás <b class="num" style="color:var(--ok)">${fmt(lib.monto)}/mes</b>. Sin cuotas desde ${esc(mesNombre(sinCuotas).toLowerCase())}.</span>` : ''}</section>
  ${cu.map((o) => { const ci = cuotaInfo(o.c, hoy), pagoHoy = real(hoy, o.c.id) > 0;
    let sub, pct, finTxt, finCol = 'var(--tx2)';
    if (ci) {
      const quedan = Math.max(0, ci.t - ci.n + (pagoHoy ? 0 : 1));
      sub = `Cuota ${Math.min(ci.n, ci.t)} de ${ci.t} · ${quedan === 0 ? 'terminada' : quedan === 1 ? 'queda 1' : 'quedan ' + quedan}`;
      pct = (ci.n - 1 + (pagoHoy ? 1 : 0)) / ci.t * 100;
      if (ci.fin === hoy) { finTxt = pagoHoy ? '¡Pagaste la última cuota!' : 'Este mes pagás la última cuota'; finCol = 'var(--ok)'; }
      else finTxt = 'Última cuota en ' + mesNombre(ci.fin).toLowerCase();
    } else {
      const totalMeses = mesesPlan().filter((m) => plan(m, o.c.id) > 0).length, hechos = totalMeses - o.ms.length;
      sub = o.ms.length === 1 ? 'Última cuota' : o.ms.length + ' cuotas restantes';
      pct = totalMeses ? (hechos + (pagoHoy ? 1 : 0)) / totalMeses * 100 : 0;
      finTxt = o.fin === hoy ? 'Termina este mes' : 'Termina en ' + mesNombre(o.fin).toLowerCase(); if (o.fin === hoy) finCol = 'var(--ok)';
    }
    return `<button class="card col" style="padding:16px;gap:10px;text-align:left;width:100%" data-act="editCat" data-id="${o.c.id}">
    <div class="between" style="align-items:flex-start;width:100%"><div class="row">${catIcon(o.c)}<div class="col" style="gap:2px"><span style="font-size:16px;font-weight:600">${esc(o.c.nombre)}</span><span class="lbl">${sub}</span></div></div>
    <div class="col" style="align-items:flex-end;gap:2px;flex-shrink:0"><span class="num" style="font-size:16px;font-weight:600;white-space:nowrap">${fmt(o.cuota)}</span><span style="font-size:12px;color:var(--mut)">por mes</span></div></div>
    <div style="width:100%">${bar(pct, col(o.c.color))}</div>
    <div class="between" style="font-size:12px;width:100%"><span style="color:${finCol};font-weight:500">${finTxt}</span><span class="num" style="color:var(--tx2)">Resta ${fmt(o.resta)}</span></div>
    ${ci ? '' : '<span style="font-size:12px;color:var(--mut)">Tocá para cargar en qué cuota vas</span>'}</button>`; }).join('')}
  <span style="font-size:12px;color:var(--mut2);text-align:center;line-height:1.4">Tocá una cuota para cargar o corregir en cuál vas.</span></div>`}`;
}
