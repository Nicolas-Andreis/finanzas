'use strict';
// Tarjetas de crédito (solo modo avanzado).

/* ---------- tarjetas de crédito ---------- */
function seccionTarjetas() {
  const ts = tarjetas(true);
  return `<section class="card col" style="padding:16px;gap:10px"><div class="between"><span style="font-size:16px;font-weight:600">Tarjetas de crédito</span><button class="link" data-act="editTarjeta" data-id="">${svg('plus', 14, 'currentColor', 2.4)} Agregar</button></div>
    ${ts.length ? `<div class="list">${ts.map((t) => `<button class="item" data-act="editTarjeta" data-id="${esc(t.id)}" style="${t.archivada ? 'opacity:.55' : ''}"><span class="ico" style="background:${tint(t.color)};color:${col(t.color)}">${svg('card', 18)}</span><span class="col" style="flex:1;gap:1px;text-align:left"><span style="font-size:14px;font-weight:600">${esc(t.nombre)}${t.archivada ? ' · archivada' : ''}</span><span style="font-size:12px;color:var(--mut)">Cierra el ${t.cierre} · vence el ${t.vence}</span></span>${svg('edit', 16, 'var(--mut2)', 2)}</button>`).join('')}</div>`
      : '<span style="font-size:12px;color:var(--mut);line-height:1.45">Si pagás con tarjeta, agregala acá. Al cargar un gasto vas a poder elegirla (y las cuotas), y el gasto cuenta en el mes en que vence el resumen, que es cuando sale la plata.</span>'}</section>`;
}
function sheetTarjeta(id) {
  const t = id ? { ...tarjetas(true).find((x) => x.id === id) } : { id: '', nombre: '', cierre: '', vence: '', color: SWATCHES[2], archivada: false };
  S.f.tj = t;
  S.sheet = () => { const T = S.f.tj; return `<span class="grab"></span><div class="between"><h2 class="h2" style="font-size:16px;font-weight:700">${T.id ? 'Editar tarjeta' : 'Nueva tarjeta'}</h2><button class="iconbtn" style="width:36px;height:36px;border-radius:12px;background:var(--raised);border:0" data-act="closeSheet" aria-label="Cerrar">${svg('x', 16, 'currentColor', 2.2)}</button></div>
    <label class="fld"><span class="lbl">Nombre</span><input data-tj="nombre" value="${esc(T.nombre)}" placeholder="Ej. Visa Galicia" maxlength="40"></label>
    <div class="grid2"><label class="fld"><span class="lbl">Día de cierre</span><input data-tj="cierre" inputmode="numeric" class="num" value="${esc(String(T.cierre))}" placeholder="25"></label><label class="fld"><span class="lbl">Día de vencimiento</span><input data-tj="vence" inputmode="numeric" class="num" value="${esc(String(T.vence))}" placeholder="5"></label></div>
    <span id="tjAyuda" style="font-size:12px;color:var(--mut);line-height:1.45">${tjAyuda()}</span>
    <div class="col" style="gap:8px"><span class="lbl">Color</span><div class="row" style="gap:8px;flex-wrap:wrap">${SWATCHES.map((h) => `<button data-act="tjColor" data-v="${h}" aria-label="Color ${h}" style="width:30px;height:30px;border-radius:10px;background:${col(h)};box-shadow:0 0 0 ${T.color === h ? 3 : 0}px var(--tx)"></button>`).join('')}</div></div>
    <div class="row savebar" style="gap:10px">${T.id ? `<button class="btn sec" style="width:auto;padding:0 16px" data-act="archivarTarjeta">${svg('archive', 16, 'currentColor', 2)}${T.archivada ? 'Restaurar' : 'Archivar'}</button>` : ''}<button class="btn pri" data-act="guardarTarjeta">Guardar</button></div>`; };
  renderLayer();
}
function tjAyuda() {
  const T = S.f.tj, c = +T.cierre, v = +T.vence;
  if (!(c >= 1 && c <= 31 && v >= 1 && v <= 31)) return 'Los dos días están en el resumen de la tarjeta. Si cambian un poco cada mes, poné los de costumbre.';
  const ej = venceResumen(T, mesActual() + '-' + pad(Math.min(c, 28)));
  return `Lo que compres hasta el ${c} lo pagás el ${v} de ${MESES[+ej.slice(5) - 1]}; lo que compres después, al mes siguiente.`;
}
function guardarTarjeta(archivar) {
  const T = { ...S.f.tj }; T.nombre = String(T.nombre).trim();
  if (!T.nombre) { toast('Poné un nombre'); return; }
  T.cierre = parseInt(T.cierre, 10); T.vence = parseInt(T.vence, 10);
  if (!(T.cierre >= 1 && T.cierre <= 31) || !(T.vence >= 1 && T.vence <= 31)) { toast('Revisá los días: van del 1 al 31'); return; }
  if (!T.id) T.id = T.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + uid().slice(-4);
  if (archivar) T.archivada = !T.archivada;
  S.sheet = null; S.f.tj = null; enqueue({ a: 'guardarTarjeta', t: T });
  toast(archivar ? (T.archivada ? T.nombre + ' archivada' : T.nombre + ' restaurada') : 'Tarjeta guardada');
}
