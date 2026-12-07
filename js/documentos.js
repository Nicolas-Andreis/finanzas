'use strict';
// Reportes en PDF e imagen (se dibujan en un canvas, sin librerías).

/* ---------- PDF e imagen (sin librerías) ---------- */
/* ---------- reportes en PDF / imagen (estilo contable, A4) ---------- */
// PDF e imagen salen del mismo dibujo, así que son idénticos.
const fmtC = (n) => { const a = Math.round(Math.abs(n) * 100); return (n < 0 && a ? '(' : '') + fmtN(Math.floor(a / 100)) + ',' + pad(a % 100) + (n < 0 && a ? ')' : ''); }; // contable: negativos entre paréntesis
const pctTxt = (v, dec) => (isFinite(v) ? (dec ? (Math.round(v * 1000) / 10).toFixed(1).replace('.', ',') : Math.round(v * 100)) : 0) + ' %';
const fechaTxt = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
const titularDoc = () => S.nombre || (S.cfg && S.cfg.email) || '';
// Totales reales entre dos fechas (inclusive), por tipo de categoría.
function totalesRango(desde, hasta) {
  const t = { ing: 0, gas: 0, aho: 0 };
  S.data.movimientos.forEach((m) => {
    if (m.fecha < desde || m.fecha > hasta) return;
    const c = catOf(m.categoria), v = m.tipo === 'retiro' ? -m.monto : +m.monto;
    if (c.tipo === 'ingreso') t.ing += v; else if (c.tipo === 'gasto') t.gas += v; else t.aho += v;
  });
  t.bal = t.ing - t.gas - t.aho;
  return t;
}
// Lienzo A4 (1240 x 1754) con las herramientas de dibujo comunes.
function lienzoA4() {
  const W = 1240, H = 1754, M = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const K = { W, H, M, cv, g, TX: '#111111', MUT: '#666666', MUT2: '#777777', MUT3: '#999999', LINE: '#EDEDED', POS: '#0E5C3A', NEG: '#8B1E1E' };
  K.F = (w, s) => `${w} ${s}px "Segoe UI", Inter, -apple-system, Roboto, Arial, sans-serif`;
  K.txt = (s, x, y, font, color, align, esp) => { g.font = font; g.fillStyle = color; g.textAlign = align || 'left'; if ('letterSpacing' in g) g.letterSpacing = (esp || 0) + 'px'; g.fillText(s, x, y); g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '0px'; };
  K.ancho = (s, font) => { g.font = font; return g.measureText(s).width; };
  K.corta = (s, font, max) => { g.font = font; if (g.measureText(s).width <= max) return s; while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
  K.linea = (x1, x2, y, color, grosor) => { g.fillStyle = color; g.fillRect(x1, Math.round(y), x2 - x1, grosor || 2); };
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H);
  return K;
}
// Encabezado común: título, subtítulo, titular y período.
function encabezadoDoc(K, titulo, sub, derecha2) {
  const { W, M, F, txt, linea } = K;
  txt(titulo.toUpperCase(), M, 124, F(700, 36), K.TX, 'left', 2);
  txt(K.corta(sub, F(400, 22), W / 2), M, 166, F(400, 22), '#555555');
  const tit = titularDoc();
  if (tit) { const v = K.corta(tit, F(600, 20), 360); txt(v, W - M, 132, F(600, 20), K.TX, 'right'); txt('Titular: ', W - M - K.ancho(v, F(600, 20)), 132, F(400, 20), '#555555', 'right'); }
  if (derecha2) txt(derecha2, W - M, 166, F(400, 20), '#555555', 'right');
  linea(M, W - M, 188, K.TX, 3);
}
// Bloque de número grande centrado entre dos líneas finas.
function heroDoc(K, label, valor, sub, neutro) {
  const { W, M, F, txt, linea } = K;
  linea(M, W - M, 240, '#CFCFCF', 2);
  txt(label.toUpperCase(), W / 2, 300, F(400, 19), K.MUT, 'center', 4);
  const s = (valor < 0 ? '($ ' : '$ ') + fmtN(valor) + ',00' + (valor < 0 ? ')' : '');
  txt(s, W / 2, 392, F(700, 84), neutro ? K.TX : valor < 0 ? K.NEG : K.POS, 'center');
  if (sub) txt(K.corta(sub, F(400, 21), W - 2 * M), W / 2, 442, F(400, 21), K.MUT, 'center');
  linea(M, W - M, 480, '#CFCFCF', 2);
  return 540;
}
function pieDoc(K, izq) {
  const { W, H, M, F, txt, linea } = K, hoy = hoyISO();
  linea(M, W - M, H - 96, '#DDDDDD', 2);
  const der = 'Generado con Finanzas · ' + fechaTxt(hoy) + ' · Hoja 1 de 1';
  txt(K.corta(izq, F(400, 17), W - 2 * M - K.ancho(der, F(400, 17)) - 30), M, H - 64, F(400, 17), K.MUT2);
  txt(der, W - M, H - 64, F(400, 17), K.MUT2, 'right');
}
// Dibuja una columna de bloques. Tipos de fila: h (encabezado), g (grupo), r (partida), s (subtotal), t (total), f (total final con doble línea), sp (espacio).
function columnaDoc(K, x, w, y, filas, rh) {
  const { F, txt, linea } = K, fs = Math.round(Math.min(22, rh * 0.44)), fsS = Math.round(fs * 0.86);
  filas.forEach((f) => {
    if (f.k === 'sp') { y += 44; return; }
    if (f.k === 'h') {
      txt(f.n.toUpperCase(), x, y + 20, F(700, 20), K.TX, 'left', 2.4);
      if (f.nota) txt(f.nota, x + K.ancho(f.n.toUpperCase(), F(700, 20)) + f.n.length * 2.4 + 12, y + 20, F(400, 17), K.MUT3);
      y += 34; linea(x, x + w, y - 2, K.TX, 2); return;
    }
    if (f.k === 'g') { txt(f.n, x, y + rh * 0.62, F(600, fsS), K.MUT2); y += rh * 0.8; return; }
    if (f.k === 's') { txt(f.n, x, y + rh * 0.5, F(400, fsS), K.MUT2); txt(fmtC(f.v), x + w, y + rh * 0.5, F(400, fsS), K.MUT2, 'right'); y += rh * 0.72; return; }
    if (f.k === 't' || f.k === 'f') {
      const big = f.k === 'f', fz = big ? fs + 4 : fs; y += 8; linea(x, x + w, y, K.TX, 2);
      txt(f.n, x, y + rh * 0.66, F(700, fz), K.TX); txt(fmtC(f.v), x + w, y + rh * 0.66, F(700, fz), big ? (f.v < 0 ? K.NEG : K.POS) : K.TX, 'right');
      y += rh * (big ? 1.05 : 0.95); if (big) { linea(x, x + w, y, K.TX, 2); linea(x, x + w, y + 6, K.TX, 2); y += 8; } return;
    }
    const vw = K.ancho(fmtC(f.v), F(400, fs)), pw = f.p ? 80 : 0;
    txt(K.corta(f.n, F(400, fs), w - Math.max(vw, 150) - pw - 16), x, y + rh * 0.62, F(400, fs), K.TX);
    if (f.p) txt(f.p, x + w - Math.max(vw, 150) - 14, y + rh * 0.62, F(400, Math.round(fs * 0.8)), K.MUT3, 'right');
    txt(fmtC(f.v), x + w, y + rh * 0.62, F(400, fs), K.TX, 'right');
    y += rh; linea(x, x + w, y - 2, K.LINE, 2);
  });
  return y;
}
// Alto que ocupa una columna para un alto de fila dado (mismo cálculo que columnaDoc).
const altoColumna = (filas, rh) => filas.reduce((a, f) => a + ({ sp: 44, h: 34, g: rh * 0.8, s: rh * 0.72, t: rh * 0.95 + 8, f: rh * 1.05 + 16 }[f.k] ?? rh), 0);
// Junta las partidas más chicas en "Otras" cuando no entran.
function recortar(lista, max) {
  if (lista.length <= max) return lista;
  const resto = lista.slice(max - 1);
  return lista.slice(0, max - 1).concat([{ n: 'Otras (' + resto.length + ')', v: resto.reduce((a, f) => a + f.v, 0), p: '' }]);
}

/* Balance mensual: ingresos y ahorro a la izquierda, gastos a la derecha, resumen y comparación con el mes anterior. */
function dibujarBalance(m) {
  const K = lienzoA4(), { W, H, M, F, txt, linea } = K;
  const hoy = hoyISO(), enCurso = m === mesActual(), dia = enCurso ? +hoy.slice(8, 10) : diasDelMes(m);
  const filasDe = (tipo, filtro) => cats(tipo, true).filter(filtro || (() => true)).map((c) => ({ c, v: real(m, c.id) })).filter((o) => o.v !== 0).sort((a, b) => b.v - a.v);
  const ing = filasDe('ingreso'), aho = filasDe('ahorro');
  const nombreCat = (c) => { const ci = cuotaInfo(c, m); return c.nombre + (ci && ci.activa ? ' · cuota ' + ci.n + ' de ' + ci.t : ''); };
  const grupos = [['Fijos', (c) => c.grupo === 'fijo'], ['Variables', (c) => c.grupo !== 'fijo' && c.grupo !== 'cuota'], ['Cuotas', (c) => c.grupo === 'cuota']].map(([n, f]) => ({ n, l: filasDe('gasto', f) })).filter((gr) => gr.l.length);
  const tIng = ing.reduce((a, o) => a + o.v, 0), tAho = aho.reduce((a, o) => a + o.v, 0), tGas = grupos.reduce((a, gr) => a + gr.l.reduce((b, o) => b + o.v, 0), 0), bal = tIng - tGas - tAho;

  encabezadoDoc(K, 'Balance mensual', mesNombre(m) + ' · Importes en pesos argentinos', 'Del 01/' + m.slice(5, 7) + '/' + m.slice(0, 4) + ' al ' + pad(dia) + '/' + m.slice(5, 7) + '/' + m.slice(0, 4) + (enCurso ? ' · parcial' : ''));
  const sub = !tIng ? (tGas || tAho ? 'Todavía no registraste ingresos este mes' : 'Todavía no hay movimientos en este mes')
    : 'Te quedó el ' + pctTxt(bal / tIng) + ' de lo que cobraste · ' + (tAho >= 0 ? 'ahorraste el ' + pctTxt(tAho / tIng) : 'sacaste ' + fmt(-tAho) + ' del ahorro');
  let y = heroDoc(K, 'Balance del período', bal, sub);

  // Comparación con el mes anterior (mismos días si el mes está en curso).
  const ant = mesSum(m, -1), diaAnt = Math.min(dia, diasDelMes(ant));
  const A = totalesRango(ant + '-01', ant + '-' + pad(diaAnt)), B = totalesRango(m + '-01', m + '-' + pad(dia));
  const hayAnt = A.ing || A.gas || A.aho;
  const altoCmp = hayAnt ? 56 + 40 + 4 * 48 + 40 : 0;

  // Armo las columnas y ajusto el alto de fila para que todo entre en la hoja.
  const armar = (max) => {
    const izq = [], der = [];
    if (ing.length) { izq.push({ k: 'h', n: 'Ingresos' }); recortar(ing.map((o) => ({ n: o.c.nombre, v: o.v, p: tIng > 0 ? pctTxt(o.v / tIng) : '' })), max).forEach((f) => izq.push(f)); izq.push({ k: 't', n: 'Total ingresos', v: tIng }, { k: 'sp' }); }
    if (aho.length) { izq.push({ k: 'h', n: 'Ahorro', nota: tIng > 0 ? '· % de lo cobrado' : '' }); recortar(aho.map((o) => ({ n: o.c.nombre, v: o.v, p: tIng > 0 ? pctTxt(o.v / tIng, true) : '' })), max).forEach((f) => izq.push(f)); izq.push({ k: 't', n: 'Total ahorro' + (tIng > 0 ? ' · ' + pctTxt(tAho / tIng, true) : ''), v: tAho }, { k: 'sp' }); }
    izq.push({ k: 'h', n: 'Resumen' }, { n: 'Total ingresos', v: tIng }, { n: 'Total gastos', v: -tGas }, { n: tAho >= 0 ? 'Ahorro del mes' : 'Retiro de ahorro', v: -tAho }, { k: 'f', n: 'Balance del período', v: bal });
    der.push({ k: 'h', n: 'Gastos', nota: tGas > 0 ? '· % del total gastado' : '' });
    grupos.forEach((gr) => { der.push({ k: 'g', n: gr.n }); recortar(gr.l.map((o) => ({ n: nombreCat(o.c), v: o.v, p: tGas > 0 ? pctTxt(o.v / tGas) : '' })), max).forEach((f) => der.push(f)); if (grupos.length > 1) der.push({ k: 's', n: 'Subtotal ' + gr.n.toLowerCase(), v: gr.l.reduce((a, o) => a + o.v, 0) }); });
    if (!grupos.length) der.push({ n: 'Sin gastos registrados', v: 0 });
    der.push({ k: 't', n: 'Total gastos', v: tGas });
    return { izq, der };
  };
  const disp = H - 96 - 40 - y - altoCmp - (hayAnt ? 30 : 0);
  let cols, rh = 50;
  for (let max = 99; max >= 3; max--) {
    cols = armar(max);
    rh = 50; while (rh > 34 && Math.max(altoColumna(cols.izq, rh), altoColumna(cols.der, rh)) > disp) rh -= 1;
    if (Math.max(altoColumna(cols.izq, rh), altoColumna(cols.der, rh)) <= disp) break;
    if (max > 12) max = 13;
  }
  const cw = (W - 2 * M - 72) / 2;
  const fin = Math.max(columnaDoc(K, M, cw, y, cols.izq, rh), columnaDoc(K, M + cw + 72, cw, y, cols.der, rh));

  if (hayAnt) {
    y = Math.max(fin + 56, H - 96 - 40 - altoCmp);
    txt((enCurso ? 'Comparado con el mes anterior · del 1 al ' + dia : 'Comparado con el mes anterior').toUpperCase(), M, y + 20, F(700, 20), K.TX, 'left', 2.4);
    y += 56;
    const xs = [M, M + 560, M + 800, W - M], heads = ['Concepto', mesNombre(ant), mesNombre(m), 'Diferencia'];
    heads.forEach((h, i) => txt(h.toUpperCase(), xs[i] + (i ? 0 : 0), y, F(600, 17), K.MUT2, i ? 'right' : 'left', 2));
    y += 12; linea(M, W - M, y, K.TX, 2); y += 4;
    [['Ingresos', 'ing', 1], ['Gastos', 'gas', -1], ['Ahorro', 'aho', 1], ['Balance', 'bal', 1]].forEach(([n, k, mejor], i) => {
      const ult = i === 3, w = ult ? 700 : 400, d = B[k] - A[k], by = y + 32;
      txt(n, M, by, F(w, 21), K.TX); txt(fmtC(A[k]), xs[1], by, F(w, 21), K.TX, 'right'); txt(fmtC(B[k]), xs[2], by, F(w, 21), K.TX, 'right');
      txt(d ? (d > 0 ? '▲ ' : '▼ ') + fmtN(d) + ',00' : '0,00', xs[3], by, F(w, 21), !d ? K.TX : d * mejor > 0 ? K.POS : K.NEG, 'right');
      y += 48; if (!ult) linea(M, W - M, y - 2, K.LINE, 2);
    });
  }
  pieDoc(K, 'Importes reales. Negativos entre paréntesis.' + (hayAnt ? ' Verde: mejor que el mes anterior.' : ''));
  return K.cv;
}

/* Reporte personalizado (Reportes): misma estética, una tabla con lo real y, si se pide, lo proyectado. */
function dibujarReporte(R) {
  const K = lienzoA4(), { W, H, M, F, txt, linea } = K, D = repDatos(R), comp = !!R.comp && !D.sinPlan;
  const filas = D.filas.filter((f) => f.x || (comp && f.p)), total = filas.reduce((a, f) => a + f.x, 0), totalP = filas.reduce((a, f) => a + (f.p || 0), 0);
  encabezadoDoc(K, 'Reporte', repNombre(R), D.meses.length ? 'Del 01/' + D.meses[0].slice(5, 7) + '/' + D.meses[0].slice(0, 4) + ' al ' + pad(D.meses[D.meses.length - 1] === mesActual() ? +hoyISO().slice(8, 10) : diasDelMes(D.meses[D.meses.length - 1])) + '/' + D.meses[D.meses.length - 1].slice(5, 7) + '/' + D.meses[D.meses.length - 1].slice(0, 4) : '');
  let y = heroDoc(K, 'Total del período', total, comp && totalP ? 'Proyectado ' + fmt(totalP) + ' · ' + pctTxt(total / totalP) + ' ejecutado' : filas.length + (filas.length === 1 ? ' partida' : ' partidas'), true);
  const lim = Math.floor((H - 96 - 60 - y - 120) / 46), vis = filas.length > lim ? filas.slice(0, lim - 1).concat([{ name: 'Otras (' + (filas.length - lim + 1) + ')', x: filas.slice(lim - 1).reduce((a, f) => a + f.x, 0), p: filas.slice(lim - 1).reduce((a, f) => a + (f.p || 0), 0) }]) : filas;
  const xs = comp ? [M, W - M - 420, W - M - 180, W - M] : [M, W - M - 180, W - M], heads = comp ? [R.grupo, 'Proyectado', 'Real', '%'] : [R.grupo, 'Real', '% del total'];
  heads.forEach((h, i) => txt(h.toUpperCase(), xs[i], y + 20, F(700, 18), K.TX, i ? 'right' : 'left', 2));
  y += 34; linea(M, W - M, y - 2, K.TX, 2);
  if (!vis.length) { txt('Sin movimientos en este período.', M, y + 40, F(400, 22), K.MUT); y += 60; }
  vis.forEach((f) => {
    const by = y + 30;
    txt(K.corta(f.name, F(400, 21), xs[1] - M - 200), M, by, F(400, 21), K.TX);
    if (comp) { txt(fmtC(f.p || 0), xs[1], by, F(400, 21), K.MUT, 'right'); txt(fmtC(f.x), xs[2], by, F(400, 21), f.p && f.x > f.p ? K.NEG : K.TX, 'right'); txt(f.p ? pctTxt(f.x / f.p) : '–', xs[3], by, F(400, 18), K.MUT3, 'right'); }
    else { txt(fmtC(f.x), xs[1], by, F(400, 21), K.TX, 'right'); txt(total ? pctTxt(f.x / total) : '–', xs[2], by, F(400, 18), K.MUT3, 'right'); }
    y += 46; linea(M, W - M, y - 2, K.LINE, 2);
  });
  y += 8; linea(M, W - M, y, K.TX, 2);
  txt('Total', M, y + 34, F(700, 24), K.TX);
  if (comp) { txt(fmtC(totalP), xs[1], y + 34, F(700, 24), K.TX, 'right'); txt(fmtC(total), xs[2], y + 34, F(700, 24), K.TX, 'right'); txt(totalP ? pctTxt(total / totalP) : '–', xs[3], y + 34, F(700, 20), K.TX, 'right'); }
  else { txt(fmtC(total), xs[1], y + 34, F(700, 24), K.TX, 'right'); txt('100 %', xs[2], y + 34, F(700, 20), K.TX, 'right'); }
  y += 50; linea(M, W - M, y, K.TX, 2); linea(M, W - M, y + 6, K.TX, 2);
  pieDoc(K, 'Importes reales del período.' + (comp ? ' En rojo, lo que superó lo proyectado.' : ''));
  return K.cv;
}
const bytesDe = (bin) => { const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) & 255; return u; };
function pdfDesdeCanvas(cv) {
  const jpg = atob(cv.toDataURL('image/jpeg', 0.9).split(',')[1]), W = 595.28, H = 841.89, offs = [];
  let s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const obj = (n, body) => { offs[n] = s.length; s += n + ' 0 obj\n' + body + '\nendobj\n'; };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n${jpg}\nendstream`);
  const cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  const xref = s.length;
  s += 'xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map((n) => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([bytesDe(s)], { type: 'application/pdf' });
}
const pngDesdeCanvas = (cv) => new Blob([bytesDe(atob(cv.toDataURL('image/png').split(',')[1]))], { type: 'image/png' });
function entregar(blob, nombre) {
  const file = new File([blob], nombre, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: nombre }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  toast('Descargado: ' + nombre);
}
function mesesHistorial() { const hoy = mesActual(), movs = S.data.movimientos.map((m) => m.fecha.slice(0, 7)).filter((m) => m <= hoy).sort(); return mesesEntre(movs[0] || hoy, hoy).reverse(); }
