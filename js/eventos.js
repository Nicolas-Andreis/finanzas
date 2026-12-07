'use strict';
// Botones, teclado y campos: todo pasa por acá (data-act="…" → actions).

/* ---------- eventos ---------- */
const actions = {
  catsIniciales: () => { enqueue(...CATS_INICIALES.filter(([id]) => id !== 'dolares' || f2()).map(([id, nombre, tipo, grupo, color, icono], i) => ({ a: 'guardarCat', cat: { id, nombre, tipo, grupo, color, icono, orden: i + 1, archivada: false, moneda: id === 'dolares' ? 'USD' : 'ARS' } }))); toast('Listo. Cargá cuánto ganás y gastás por mes en Ajustes'); },
  cerrarSesion: () => { S.sheet = () => `<span class="grab"></span><h2 class="h2">¿Cerrar sesión?</h2><p style="margin:0;font-size:14px;color:var(--tx2);line-height:1.5">Tus datos quedan guardados en la nube.${S.queue.length ? ' <b style="color:var(--warn)">Ojo: hay ' + S.queue.length + ' cambios sin enviar que se van a perder.</b>' : ''}</p><div class="row" style="gap:8px"><button class="btn sec" data-act="closeSheet">Cancelar</button><button class="btn" style="background:var(--err-bg);color:var(--over);border:1px solid var(--err-bd)" data-act="confirmCerrarSesion">Cerrar sesión</button></div>`; renderLayer(); },
  confirmCerrarSesion: async () => { try { await sb().auth.signOut(); } catch (e) {} ['cfg', 'data', 'queue', 'lastSync', 'nombre', 'favs', 'dismiss', 'modo', 'modoPend'].forEach((k) => localStorage.removeItem('fin.' + k)); location.reload(); },
  cambiarPass: () => { S.sheet = () => `<span class="grab"></span><h2 class="h2">Cambiar contraseña</h2><label class="fld"><span class="lbl">Contraseña nueva (mínimo 8)</span><input type="password" autocomplete="new-password" data-in="nuevaPass"></label><button class="btn pri" data-act="guardarPass">Guardar</button>`; renderLayer(); },
  guardarPass: async () => { const p = S.f.nuevaPass || ''; if (p.length < 8) { toast('Usá al menos 8 caracteres'); return; } const { error } = await sb().auth.updateUser({ password: p }); if (error) { toast('No se pudo: ' + error.message); return; } S.sheet = null; S.f.nuevaPass = ''; toast('Contraseña actualizada'); },
  heroInfo: () => { S.f.heroInfo = !S.f.heroInfo; render(); },
  balInfo: () => { S.f.balInfo = !S.f.balInfo; render(); },
  proyInfo: () => { S.f.proyInfo = !S.f.proyInfo; render(); },
  editMes: (el) => sheetMes(el.dataset.v),
  guardarMes: () => guardarMes(),
  pmSigno: (el) => { const P = S.f.pm, id = el.dataset.id; P.neg[id] = !P.neg[id]; P.vals[id] = Math.abs(P.vals[id] || 0) * (P.neg[id] ? -1 : 1); renderLayer(); },
  ceModo: (el) => { const E = S.f.ce; E.modo = el.dataset.v; E.tocado = true; renderLayer(); },
  ceMes: (el) => { const E = S.f.ce, m = el.dataset.v; E.sel = E.sel.includes(m) ? E.sel.filter((x) => x !== m) : [...E.sel, m]; E.tocado = true; renderLayer(); },
  histPdf: (el) => entregar(pdfDesdeCanvas(dibujarBalance(el.dataset.v)), 'resumen-' + el.dataset.v + '.pdf'),
  histImg: (el) => entregar(pngDesdeCanvas(dibujarBalance(el.dataset.v)), 'resumen-' + el.dataset.v + '.png'),
  horizonte: (el) => { S.horizonte = +el.dataset.v; ls.set('horizonte', S.horizonte); S.f.tip = null; render(); },
  tip: (el) => { const t = { c: el.dataset.c, i: +el.dataset.i }; S.f.tip = S.f.tip && S.f.tip.c === t.c && S.f.tip.i === t.i ? null : t; const b = $('#proyBody'); if (b) { b.classList.remove('anim'); b.innerHTML = proyBody(); } },
  pmQuitar: (el) => { const P = S.f.pm, id = el.dataset.id; P.vals[id] = 0; P.vis = P.vis.filter((x) => x !== id); renderLayer(); },
  pmAgregar: () => { S.f.pm.agregar = !S.f.pm.agregar; renderLayer(); },
  pmAj: (el) => { const P = S.f.pm; P.aj = P.aj === el.dataset.id ? null : el.dataset.id; P.ajv = ''; renderLayer(); if (P.aj) setTimeout(() => { const i = document.querySelector('[data-pmajv]'); if (i) i.focus(); }, 40); },
  pmAjOk: (el) => { const P = S.f.pm, v = +P.ajv || 0, id = P.aj; if (!v) { toast('Poné el monto'); return; } const antes = Math.abs(P.vals[id] || 0); pmFijar(id, antes + v * +el.dataset.s); P.aj = null; P.ajv = ''; renderLayer(); },
  pmAdd: (el) => { const P = S.f.pm, id = el.dataset.id; if (!P.vis.includes(id)) P.vis.push(id); P.agregar = false; renderLayer(); pmEnfocar(id); },
  pmnTipo: (el) => { S.f.pm.nn.tipo = el.dataset.v; renderLayer(); },
  pmCrear: () => pmCrear(),
  modo: () => { fijarModo(avanzado() ? 'basico' : 'avanzado'); toast(avanzado() ? 'Modo avanzado activado' : 'Volviste al modo básico'); },
  tema: (el) => { S.tema = el.dataset.v; ls.set('tema', S.tema); aplicarTema(); render(); },
  demo: () => iniciarDemo(),
  go: (el) => { S.f.cargar = null; go(el.dataset.v); },
  sub: (el) => { S.sub = el.dataset.v; render(); },
  mes: (el) => { S.mes = mesSum(S.mes, +el.dataset.k); S.keepScroll = false; render(); },
  irMes: (el) => { S.sheet = null; S.mes = el.dataset.v; go('inicio'); },
  sync: () => { S.error = null; flush(true); },
  nuevo: () => abrirCargar(),
  editMov: (el) => { S.sheet = null; abrirCargar(S.data.movimientos.find((m) => m.id === el.dataset.id)); },
  cerrarCargar: () => { S.f.cargar = null; renderLayer(); },
  tipo: (el) => { const F = S.f.cargar, v = el.dataset.v; const was = F.tipo === 'retiro' ? 'ahorro' : F.tipo; F.tipo = v; const now = v === 'retiro' ? 'ahorro' : v; if (was !== now) F.cat = defaultCat(v); F.mas = false; renderLayer(); },
  cat: (el) => { S.f.cargar.cat = el.dataset.id; S.f.cargar.mas = false; renderLayer(); },
  mas: () => { S.f.cargar.mas = true; renderLayer(); },
  nuevaCatCargar: (el) => sheetCat(null, el.dataset.v),
  key: (el) => {
    const F = S.f.cargar, k = el.dataset.k; let a = String(F.amt || '0');
    if (k === '⌫') a = a.slice(0, -1) || '0';
    else if (k === ',') { if (!a.includes(',')) a += ','; }
    else { const [e, d] = a.split(','); a = d !== undefined ? e + ',' + (d + k).slice(0, 2) : ((e === '0' ? '' : e) + k).replace(/^0+/, '').slice(0, 10) || '0'; }
    F.amt = a; renderLayer();
  },
  pegarMonto: async () => {
    try { if (!navigator.clipboard || !navigator.clipboard.readText) throw 0; pegarMontoTxt(await navigator.clipboard.readText()); }
    catch (e) { toast(esCelu() ? 'No pude leer lo copiado: probá de nuevo y tocá "Pegar" cuando te lo pregunte' : 'No pude leer lo copiado: probá con Ctrl+V'); }
  },
  guardarMov: () => guardarMov(),
  borrarDesdeCargar: () => { const id = S.f.cargar.id; S.f.cargar = null; borrarMov(id); },
  undo: () => { const u = S.toast && S.toast.undo; S.toast = null; renderToast(); if (u) u(); },
  filtro: (el) => { S.f.filtro = el.dataset.v; render(); },
  dismiss: (el) => { S.dismiss[el.dataset.k] = 1; ls.set('dismiss', S.dismiss); render(); },
  pagarFijo: (el) => { const c = catOf(el.dataset.id), m = plan(S.mes, c.id); const ci = cuotaInfo(c, S.mes); const mov = { id: uid(), fecha: hoyISO(), tipo: 'gasto', categoria: c.id, monto: m, nota: c.nombre + (ci ? ' · cuota ' + ci.n + '/' + ci.t : '') }; enqueue({ a: 'agregarMov', mov }); toast(`✓ Pagado: ${c.nombre} · ${fmt(m)}`, () => enqueue({ a: 'borrarMov', id: mov.id })); },
  sobrante: (el) => { const sc = cats('ingreso').find((c) => c.id === 'sobrante'); const v = Math.round(+el.dataset.v); const mov = { id: uid(), fecha: S.mes + '-01', tipo: 'ingreso', categoria: sc.id, monto: v, nota: 'Sobrante ' + MESES[+mesSum(S.mes, -1).slice(5) - 1] }; enqueue({ a: 'agregarMov', mov }); toast('Sumado a este mes', () => enqueue({ a: 'borrarMov', id: mov.id })); },
  dona: (el) => { const i = +el.dataset.i; S.f.dona = S.f.dona === i ? null : i; render(); },
  verCat: (el) => { S.f.selCat = el.dataset.id; S.f.per = 'Este mes'; go('analisis', 'resumen'); },
  selCat: (el) => { S.f.selCat = S.f.selCat === el.dataset.id ? null : el.dataset.id; render(); },
  per: (el) => { S.f.per = el.dataset.v; S.f.dona = null; render(); },
  rep: (el) => { repCfg()[el.dataset.k] = el.dataset.v; render(); },
  repTipo: (el) => { const R = repCfg(); R.tipos[el.dataset.v] = !R.tipos[el.dataset.v]; render(); },
  repTodas: () => { const R = repCfg(); R.sel = R.sel ? null : []; render(); },
  repCat: (el) => { const R = repCfg(), id = el.dataset.id; if (!R.sel) R.sel = cats(null).filter((c) => R.tipos[c.tipo]).map((c) => c.id); R.sel = R.sel.includes(id) ? R.sel.filter((x) => x !== id) : [...R.sel, id]; render(); },
  repComp: () => { const R = repCfg(); R.comp = !R.comp; render(); },
  favRep: () => { const R = repCfg(); const s = JSON.stringify(R); if (S.favs.some((f) => JSON.stringify(f.cfg) === s)) { S.favs = S.favs.filter((f) => JSON.stringify(f.cfg) !== s); } else S.favs.unshift({ nombre: repNombre(R), cfg: JSON.parse(s) }); ls.set('favs', S.favs); render(); },
  abrirFav: (el) => { S.f.rep = JSON.parse(JSON.stringify(S.favs[+el.dataset.i].cfg)); render(); },
  borrarFav: (el) => { S.favs.splice(+el.dataset.i, 1); ls.set('favs', S.favs); render(); },
  pdf: () => entregar(pdfDesdeCanvas(dibujarReporte(repCfg())), 'reporte.pdf'),
  compartir: () => entregar(pngDesdeCanvas(dibujarReporte(repCfg())), 'reporte.png'),
  catTab: (el) => { S.f.catTab = el.dataset.v; render(); },
  editCat: (el) => sheetCat(el.dataset.id || null),
  detalle: (el) => sheetDetalle(el.dataset.v),
  fijoAdelante: () => aplicarFijo(true),
  fijoMes: () => aplicarFijo(false),
  instalarApp: () => ofrecerInstalar(true),
  instalar: () => instalarAhora(),
  instNo: () => { ls.set('instNo', Date.now()); S.sheet = null; renderLayer(); },
  copiarLink: () => { try { navigator.clipboard.writeText(location.href.split('#')[0]); toast(esIOS() ? 'Link copiado: pegalo en Safari' : 'Link copiado: pegalo en Chrome'); } catch (e) { toast('Copiá el link de arriba y abrilo en Safari'); } },
  crearUsd: () => {
    if (cats('ahorro', true).some((c) => c.moneda === 'USD')) return;
    const id = 'dolares-' + uid().slice(-4);
    enqueue({ a: 'guardarCat', cat: { id, nombre: 'Dólares', tipo: 'ahorro', grupo: 'meta', color: '#7CF2B5', icono: 'wallet', orden: S.data.categorias.length + 1, archivada: false, moneda: 'USD', cuota_n: '', cuota_total: '', cuota_mes: '' } });
    toast('Listo: cuenta en dólares creada. Cargala desde Ahorro', () => enqueue({ a: 'borrarCat', id }));
  },
  detAb: (el) => { const D = S.f.det; D.ab = D.ab === el.dataset.id ? null : el.dataset.id; renderLayer(); },
  editTarjeta: (el) => sheetTarjeta(el.dataset.id || null),
  tjColor: (el) => { S.f.tj.color = el.dataset.v; renderLayer(); },
  guardarTarjeta: () => guardarTarjeta(false),
  archivarTarjeta: () => guardarTarjeta(true),
  pagoCon: (el) => { const F = S.f.cargar; F.tarjeta = el.dataset.v || null; if (!F.tarjeta) F.cuotas = 1; renderLayer(); },
  cuotasCon: (el) => { S.f.cargar.cuotas = +el.dataset.v; renderLayer(); },
  ceMoneda: (el) => { S.f.ce.c.moneda = el.dataset.v; S.f.ce.c.objetivo = null; renderLayer(); },
  closeSheet: () => { S.sheet = null; renderLayer(); },
  ceColor: (el) => { S.f.ce.c.color = el.dataset.v; renderLayer(); },
  ceIcon: (el) => { S.f.ce.c.icono = el.dataset.v; renderLayer(); },
  ceGrupo: (el) => { const E = S.f.ce; E.c.grupo = el.dataset.v; if (el.dataset.v === 'fijo' && E.modo === 'rango') E.modo = 'adelante'; renderLayer(); },
  guardarCat: () => guardarCat(),
  archivarCat: (el) => {
    // Al archivar, se saca su monto desde el mes que viene (el pasado y este mes quedan), así no sigue restando en Inicio ni en la Proyección.
    const id = el.dataset.id, desde = mesSum(mesActual(), 1), futuros = mesesPlan().filter((m) => m >= desde && plan(m, id) !== 0);
    const tramos = []; futuros.forEach((m) => { const v = plan(m, id), t = tramos[tramos.length - 1]; if (t && t.monto === v && mesSum(t.hasta, 1) === m) t.hasta = m; else tramos.push({ a: 'fijarPresupuesto', categoria: id, monto: v, desde: m, hasta: m, nota: notaPlan(m, id) }); });
    S.sheet = null;
    const ops = [{ a: 'archivarCat', id, archivada: true }];
    if (futuros.length) ops.push({ a: 'fijarPresupuesto', categoria: id, monto: 0, desde, hasta: futuros[futuros.length - 1] });
    enqueue(...ops);
    toast(futuros.length ? 'Categoría archivada · saqué su monto desde ' + mesNombre(desde).toLowerCase() : 'Categoría archivada', () => enqueue({ a: 'archivarCat', id, archivada: false }, ...tramos.map((t) => ({ ...t }))));
  },
  borrarCat: (el) => borrarCat(el.dataset.id),
  borrarCatOk: (el) => borrarCatOk(el.dataset.id),
  restaurarCat: (el) => { enqueue({ a: 'archivarCat', id: el.dataset.id, archivada: false }); toast('Categoría restaurada'); },
  desconectar: () => { ['cfg', 'data', 'queue', 'lastSync', 'nombre', 'favs', 'dismiss', 'modo', 'modoPend'].forEach((k) => localStorage.removeItem('fin.' + k)); location.reload(); }
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = actions[el.dataset.act]; if (fn) { e.preventDefault(); fn(el); }
});
// Teclado físico (compu): Esc cierra; en Cargar se puede tipear el monto, Borrar borra y Enter guarda.
document.addEventListener('paste', (e) => {
  const t = e.target; if (!S.f.cargar || S.sheet || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) return;
  e.preventDefault(); pegarMontoTxt((e.clipboardData || window.clipboardData).getData('text'));
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target, enCampo = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
  if (e.key === 'Escape') {
    if (S.sheet) { e.preventDefault(); actions.closeSheet(); }
    else if (S.f.cargar) { e.preventDefault(); actions.cerrarCargar(); }
    return;
  }
  if (!S.f.cargar && !S.sheet && !enCampo && S.cfg) {
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); abrirCargar(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (S.view === 'inicio' || S.view === 'movs')) { e.preventDefault(); actions.mes({ dataset: { k: e.key === 'ArrowLeft' ? -1 : 1 } }); }
    return;
  }
  if (!S.f.cargar || S.sheet) return;
  if (e.key === 'Enter' && (!enCampo || t.dataset.in === 'nota')) { e.preventDefault(); if (t.blur) t.blur(); guardarMov(); return; }
  if (enCampo) return;
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); actions.key({ dataset: { k: e.key } }); }
  else if (e.key === ',' || e.key === '.') { e.preventDefault(); actions.key({ dataset: { k: ',' } }); }
  else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); actions.key({ dataset: { k: '⌫' } }); }
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.in) {
    const k = el.dataset.in;
    if (k === 'q') { S.f.q = el.value; const pos = el.selectionStart; render(); const n = document.querySelector('[data-in="q"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
    else if (k === 'nota') S.f.cargar.nota = el.value;
    else if (k === 'usd' && S.f.cargar) { S.f.cargar.usd = el.value.replace(/[^\d,]/g, '').slice(0, 12); renderLayer(); const n = document.querySelector('[data-in="usd"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
    else if (k === 'horiz') { const N = +el.value; S.horizonte = N; ls.set('horizonte', N); S.f.tip = null; el.style.setProperty('--p', ((N - 1) / 23 * 100).toFixed(2) + '%'); el.setAttribute('aria-valuetext', hzTxt(N)); $('#hzTxt').textContent = hzTxt(N); $('#hzRango').textContent = hzRango(N); document.querySelectorAll('.hzticks button').forEach((b) => b.classList.toggle('on', +b.dataset.v === N)); const pb = $('#proyBody'); pb.classList.remove('anim'); pb.innerHTML = proyBody(); }
    else if (k === 'fecha') { if (el.value) { S.f.cargar.fecha = el.value; renderLayer(); } }
    else if (k === 'repDesde') { repCfg().desde = el.value; render(); }
    else if (k === 'repHasta') { repCfg().hasta = el.value; render(); }
    else if (k === 'nombre') { S.nombre = el.value.trim(); ls.set('nombre', S.nombre); }
    else if (k === 'nuevaPass') S.f.nuevaPass = el.value;
  }
  if (el.dataset.pmn === 'monto' && S.f.pm) { const d = el.value.replace(/\D/g, '').slice(0, 10); S.f.pm.nn.monto = d; el.value = d ? fmtN(+d) : ''; }
  else if (el.dataset.pmn && S.f.pm) S.f.pm.nn.nombre = el.value;
  if (el.dataset.tj && S.f.tj) { const k = el.dataset.tj; S.f.tj[k] = k === 'nombre' ? el.value : el.value.replace(/\D/g, '').slice(0, 2); if (k !== 'nombre') el.value = S.f.tj[k]; const a = document.getElementById('tjAyuda'); if (a) a.textContent = tjAyuda(); }
  if (el.dataset.pmajv !== undefined && S.f.pm) { const d = el.value.replace(/\D/g, '').slice(0, 10); S.f.pm.ajv = d; el.value = d ? fmtN(+d) : ''; }
  if (el.dataset.pm && S.f.pm && /\d[+\-]|^[+\-]/.test(el.value.replace(/\./g, ''))) return; // "+20000": se calcula al salir del campo
  if (el.dataset.pm && S.f.pm) {
    const P = S.f.pm, id = el.dataset.pm, d = el.value.replace(/\D/g, '').slice(0, 10);
    P.vals[id] = (+d || 0) * (P.neg[id] ? -1 : 1); el.value = d ? fmtN(+d) : '';
    const t = document.getElementById('pmTot'); if (t) t.innerHTML = pmTotales();
  }
  if (el.dataset.ce && S.f.ce) {
    const k = el.dataset.ce, E = S.f.ce;
    if (k === 'nombre') E.c.nombre = el.value;
    else if (k === 'objetivo') { const d = el.value.replace(/\D/g, '').slice(0, 12); E.c.objetivo = d ? +d : null; el.value = d ? fmtN(+d) : ''; }
    else if (k === 'monto') { const d = el.value.replace(/\D/g, '').slice(0, 10); E.monto = d; E.montoTocado = true; E.tocado = true; el.value = d ? fmtN(+d) : ''; }
    else if (k === 'cn' || k === 'ct') { const d = el.value.replace(/\D/g, '').slice(0, 3); E[k] = d; el.value = d; }
    else if (k === 'cm') E.cm = el.value;
    else cambioMesCat(k, el.value, false);
    const cr = document.getElementById('cuotaRes'); if (cr) cr.innerHTML = cuotaResumen();
  }
});
// En iPhone el selector de mes avisa recién al cerrarlo: por eso también se escucha "change".
function cambioMesCat(k, v, redibujar) {
  const E = S.f.ce; if (!E || !/^\d{4}-\d{2}$/.test(v)) return;
  E[k] = v; E.tocado = true;
  if (k === 'desde') { if (!E.montoTocado && E.c.id) { const p = Math.abs(plan(v, E.c.id)); E.monto = p ? String(p) : ''; } if (E.hasta < v) E.hasta = v; }
  if (k === 'hasta' && v < E.desde) E.desde = v;
  if (redibujar) renderLayer();
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.pm && S.f.pm) { pmExpr(el); return; }
  if (el.type !== 'month' && el.type !== 'date') return;
  if (el.dataset.ce && S.f.ce) { if (el.dataset.ce === 'cm') { S.f.ce.cm = el.value; const cr = document.getElementById('cuotaRes'); if (cr) cr.innerHTML = cuotaResumen(); } else cambioMesCat(el.dataset.ce, el.value, true); }
  else if (el.dataset.in === 'fecha' && el.value && S.f.cargar) { S.f.cargar.fecha = el.value; renderLayer(); }
  else if (el.dataset.in === 'repDesde') { repCfg().desde = el.value; render(); }
  else if (el.dataset.in === 'repHasta') { repCfg().hasta = el.value; render(); }
});
document.addEventListener('submit', (e) => { if (e.target.dataset.form === 'login') { e.preventDefault(); doLogin(e.target); } });
